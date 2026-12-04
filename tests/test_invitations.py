"""Tests for inviting a family member (UC-02, FR-06, FR-07, BR-17, BR-19, NFR-02, NFR-03, FR-37)."""
from datetime import timedelta

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.models import AuditLog, Base, FamilyMember, utcnow
from app.models_auth import User
from app.models_invites import Invitation, Notification
from app.routes_auth import install_auth
from app.routes_invitations import router
from app.security import get_db
from app.services import auth, invitations

PASSWORD = "Good1password"
FAMILY = 1


@pytest.fixture(autouse=True)
def _env(monkeypatch):
    monkeypatch.setenv("SESSION_SECRET", "x" * 40)
    monkeypatch.setenv("COOKIE_SECURE", "0")


@pytest.fixture
def make_session():
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(engine)
    return sessionmaker(engine)


@pytest.fixture
def db(make_session):
    with make_session() as session:
        yield session


@pytest.fixture
def app(make_session):
    application = FastAPI()
    application.include_router(router)

    def _get_db():
        with make_session() as session:
            yield session

    application.dependency_overrides[get_db] = _get_db
    install_auth(application)
    return application


def _user(db, email, role=None, family=FAMILY):
    user = User(email=email, password_hash=auth.hash_password(PASSWORD), full_name=email.split("@")[0],
                is_active=True, is_system_admin=False, failed_login_count=0)
    db.add(user)
    db.commit()
    member = None
    if role:
        member = FamilyMember(family_id=family, user_id=user.user_id, role=role)
        db.add(member)
        db.commit()
    return user, member


def _client(app, email):
    client = TestClient(app)
    assert client.post("/auth/login", json={"email": email, "password": PASSWORD}).status_code == 200
    return client


@pytest.fixture
def owner(db, app):
    _user(db, "owner@x.kz", "OWNER")
    return _client(app, "owner@x.kz")


def _invite(owner, email="aidar@x.kz", role="CHILD"):
    return owner.post("/invitations", json={"email": email, "role": role})


# ---- FR-06 create ----

def test_fr06_owner_creates_an_invitation_with_a_link_token(db, owner):
    r = _invite(owner)
    assert r.status_code == 201
    data = r.json()
    assert data["status"] == "PENDING" and data["role"] == "CHILD" and len(data["token"]) >= 40
    assert owner.get("/invitations").json()[0]["email"] == "aidar@x.kz"
    assert "token" not in owner.get("/invitations").json()[0]


def test_nfr01_only_the_hash_of_the_token_is_stored(db, owner):
    token = _invite(owner).json()["token"]
    stored = db.scalar(select(Invitation.token))
    assert stored == invitations.hash_token(token) and len(stored) == 64 and stored != token
    assert token not in str([(a.old_value, a.new_value) for a in db.scalars(select(AuditLog))])


def test_fr06_email_is_stored_lower_case(db, owner):
    assert _invite(owner, "Aidar@X.KZ").json()["email"] == "aidar@x.kz"


@pytest.mark.parametrize("role", ["OWNER", "ADMIN", "", "adult"])
def test_br18_only_adult_or_child_can_be_invited(owner, role):
    r = _invite(owner, role=role)
    assert (r.status_code, r.json()["detail"]) == (400, invitations.MSG_BAD_ROLE)


@pytest.mark.parametrize("who", ["ADULT", "CHILD"])
def test_nfr02_only_the_owner_may_invite_or_list(db, app, who):
    _user(db, f"{who.lower()}@x.kz", who)
    client = _client(app, f"{who.lower()}@x.kz")
    assert _invite(client).status_code == 403
    assert client.get("/invitations").status_code == 403


def test_nfr02_a_user_without_a_family_may_not_invite(db, app):
    _user(db, "lone@x.kz")
    assert _invite(_client(app, "lone@x.kz")).status_code == 403


def test_nfr03_the_owner_sees_only_his_own_family_invitations(db, app, owner):
    _invite(owner)
    _user(db, "other@x.kz", "OWNER", family=2)
    assert _client(app, "other@x.kz").get("/invitations").json() == []


def test_br17_a_user_who_is_already_in_a_family_cannot_be_invited(db, owner):
    _user(db, "busy@x.kz", "ADULT", family=2)
    assert _invite(owner, "busy@x.kz").status_code == 409


def test_fr37_creating_an_invitation_is_audited(db, owner):
    _invite(owner)
    log = db.scalars(select(AuditLog)).all()
    assert [(a.entity_type, a.action, a.family_id) for a in log] == [("INVITATION", "CREATE", FAMILY)]


# ---- BR-19 one pending invitation, new link replaces the old ----

def test_br19_a_new_link_replaces_the_old_one(db, app, owner):
    first = _invite(owner).json()
    second = _invite(owner, role="ADULT").json()
    assert second["invitation_id"] == first["invitation_id"] and second["token"] != first["token"]
    assert len(owner.get("/invitations").json()) == 1
    _user(db, "aidar@x.kz")
    guest = _client(app, "aidar@x.kz")
    old = guest.post("/invitations/accept", json={"token": first["token"]})
    assert (old.status_code, old.json()["detail"]) == (400, invitations.MSG_BAD_LINK)
    assert guest.post("/invitations/accept", json={"token": second["token"]}).json()["role"] == "ADULT"


def test_br19_the_invitation_is_valid_for_7_days(db, owner):
    inv = _invite(owner).json()
    row = db.get(Invitation, inv["invitation_id"])
    assert timedelta(days=6, hours=23) < row.expires_at.replace(tzinfo=utcnow().tzinfo) - utcnow() <= timedelta(days=7)


def test_br19_an_expired_invitation_is_refused_and_marked(db, app, owner):
    token = _invite(owner).json()["token"]
    row = db.scalar(select(Invitation))
    row.expires_at = utcnow() - timedelta(seconds=1)
    db.commit()
    _user(db, "aidar@x.kz")
    r = _client(app, "aidar@x.kz").post("/invitations/accept", json={"token": token})
    assert (r.status_code, r.json()["detail"]) == (400, invitations.MSG_EXPIRED)
    db.expire_all()
    assert db.scalar(select(Invitation.status)) == "EXPIRED"


# ---- FR-07 accept / decline ----

def test_fr07_accept_creates_the_member_and_notifies_the_owner(db, app, owner):
    token = _invite(owner).json()["token"]
    _user(db, "aidar@x.kz")
    guest = _client(app, "aidar@x.kz")
    r = guest.post("/invitations/accept", json={"token": token})
    assert r.status_code == 200 and (r.json()["family_id"], r.json()["role"]) == (FAMILY, "CHILD")
    assert guest.get("/auth/me").json()["role"] == "CHILD"  # role is read from the database
    note = db.scalar(select(Notification))
    assert note.type == "INVITE_ACCEPTED" and note.related_entity == "INVITATION"
    owner_member = db.scalar(select(FamilyMember).where(FamilyMember.role == "OWNER"))
    assert note.member_id == owner_member.member_id
    assert db.scalar(select(Invitation.status)) == "ACCEPTED"


def test_fr07_the_link_works_once(db, app, owner):
    token = _invite(owner).json()["token"]
    _user(db, "aidar@x.kz")
    guest = _client(app, "aidar@x.kz")
    assert guest.post("/invitations/accept", json={"token": token}).status_code == 200
    again = guest.post("/invitations/accept", json={"token": token})
    assert (again.status_code, again.json()["detail"]) == (400, invitations.MSG_BAD_LINK)


def test_fr07_decline_marks_it_and_notifies_the_owner(db, app, owner):
    token = _invite(owner).json()["token"]
    _user(db, "aidar@x.kz")
    guest = _client(app, "aidar@x.kz")
    assert guest.post("/invitations/decline", json={"token": token}).status_code == 204
    assert db.scalar(select(Invitation.status)) == "DECLINED"
    assert db.scalar(select(Notification.type)) == "INVITE_DECLINED"
    assert db.scalar(select(FamilyMember).where(FamilyMember.role == "CHILD")) is None
    assert guest.post("/invitations/accept", json={"token": token}).status_code == 400


def test_fr07_only_the_invited_email_may_use_the_link_case_insensitive(db, app, owner):
    token = _invite(owner, "Aidar@X.kz").json()["token"]
    _user(db, "stranger@x.kz")
    r = _client(app, "stranger@x.kz").post("/invitations/accept", json={"token": token})
    assert (r.status_code, r.json()["detail"]) == (403, invitations.MSG_OTHER_EMAIL)
    assert db.scalar(select(Invitation.status)) == "PENDING"  # a stranger cannot use it up
    _user(db, "aidar@x.kz")
    assert _client(app, "aidar@x.kz").post("/invitations/accept", json={"token": token}).status_code == 200


def test_fr07_garbage_and_missing_tokens_look_the_same(app, db):
    _user(db, "aidar@x.kz")
    guest = _client(app, "aidar@x.kz")
    for token in ("", "nonsense", "A" * 43):
        r = guest.post("/invitations/accept", json={"token": token})
        assert (r.status_code, r.json()["detail"]) == (400, invitations.MSG_BAD_LINK)


def test_fr07_accepting_needs_a_login(app):
    assert TestClient(app).post("/invitations/accept", json={"token": "x"}).status_code == 401


def test_br17_a_user_who_joined_another_family_meanwhile_cannot_accept(db, app, owner):
    token = _invite(owner).json()["token"]
    user, _ = _user(db, "aidar@x.kz")
    db.add(FamilyMember(family_id=2, user_id=user.user_id, role="ADULT"))
    db.commit()
    r = _client(app, "aidar@x.kz").post("/invitations/accept", json={"token": token})
    assert (r.status_code, r.json()["detail"]) == (409, invitations.MSG_HAS_FAMILY)
    assert db.scalar(select(Invitation.status)) == "PENDING"


def test_br17_a_removed_member_can_join_again_through_the_same_row(db, app, owner):
    token = _invite(owner).json()["token"]
    user, member = _user(db, "aidar@x.kz", "ADULT", family=2)
    member.removed_at = utcnow()
    db.commit()
    r = _client(app, "aidar@x.kz").post("/invitations/accept", json={"token": token})
    assert r.status_code == 200 and (r.json()["family_id"], r.json()["role"]) == (FAMILY, "CHILD")
    assert db.scalars(select(FamilyMember).where(FamilyMember.user_id == user.user_id)).all().__len__() == 1


def test_fr37_accept_and_decline_are_audited(db, app, owner):
    token = _invite(owner).json()["token"]
    _user(db, "aidar@x.kz")
    _client(app, "aidar@x.kz").post("/invitations/accept", json={"token": token})
    assert [a.action for a in db.scalars(select(AuditLog).order_by(AuditLog.log_id))] == ["CREATE", "UPDATE"]


def test_br19_expired_invitations_disappear_from_owner_list_and_are_marked(db, owner):
    token = _invite(owner).json()["token"]
    row = db.scalar(select(Invitation))
    row.expires_at = utcnow() - timedelta(seconds=1)
    db.commit()

    assert owner.get("/invitations").json() == []
    db.expire_all()
    assert db.scalar(select(Invitation.status)) == "EXPIRED"
