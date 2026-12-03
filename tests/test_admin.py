"""Tests for the system administrator: block / unblock and password-reset links (FR-03, FR-39, UC-12, US-20).

Test IDs come from docs/11-test-plan-and-test-cases.md (TC-03.x, TC-39.x).
"""
from datetime import timedelta

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.models import AuditLog, Base, utcnow
from app.models_auth import User
from app.routes_admin import admin_router, reset_router
from app.routes_auth import install_auth
from app.routes_children import router as children_router
from app.security import get_db
from app.services import admin

PASSWORD = "Good1password"
NEW_PASSWORD = "NewPass99"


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
    app = FastAPI()
    app.include_router(children_router)
    app.include_router(admin_router)
    app.include_router(reset_router)

    def _get_db():
        with make_session() as session:
            yield session

    app.dependency_overrides[get_db] = _get_db
    install_auth(app)
    return app


def new_client(app):
    return TestClient(app)


def register(client, email, name="User"):
    r = client.post("/auth/register", json={"full_name": name, "email": email, "password": PASSWORD,
                                            "accept_privacy": True})
    assert r.status_code == 201
    return r.json()["user_id"]


def login(client, email, password=PASSWORD):
    return client.post("/auth/login", json={"email": email, "password": password})


@pytest.fixture
def admin_client(app, db):
    """admin@test.kz: is_system_admin = true, in no family (doc 11 §3)."""
    client = new_client(app)
    user_id = register(client, "admin@test.kz", "Admin")
    db.get(User, user_id).is_system_admin = True
    db.commit()
    return client


@pytest.fixture
def daulet(app):
    """A normal user; returns (client, user_id)."""
    client = new_client(app)
    return client, register(client, "daulet@test.kz", "Daulet")


def audit_rows(db, user_id):
    db.expire_all()
    return db.scalars(select(AuditLog).where(AuditLog.entity_type == "USER", AuditLog.entity_id == user_id)
                      .order_by(AuditLog.log_id)).all()


# ---------------------------------------------------------------- FR-39 block / unblock

@pytest.mark.tc("TC-39.1")
def test_fr39_admin_blocks_a_user_with_a_reason(admin_client, daulet, db, app):
    client, user_id = daulet
    r = admin_client.post(f"/admin/users/{user_id}/block", json={"reason": "Account looks compromised"})
    assert r.status_code == 200 and r.json()["is_active"] is False

    db.expire_all()
    assert db.get(User, user_id).is_active is False
    [entry] = audit_rows(db, user_id)
    assert entry.action == "BLOCK" and entry.family_id is None
    assert entry.new_value["reason"] == "Account looks compromised"

    r = login(new_client(app), "daulet@test.kz")
    assert r.status_code == 403 and r.json()["detail"] == "Your account has been blocked"  # US-20.1


@pytest.mark.tc("TC-39.2")
def test_fr39_block_works_at_the_next_request_of_a_logged_in_user(admin_client, daulet):
    client, user_id = daulet
    assert client.get("/auth/me").status_code == 200
    admin_client.post(f"/admin/users/{user_id}/block", json={"reason": "Abuse"})
    r = client.get("/auth/me")
    assert r.status_code == 403 and r.json()["detail"] == "Your account has been blocked"


@pytest.mark.tc("TC-39.3")
def test_fr39_unblocked_user_can_log_in_again(admin_client, daulet, db, app):
    _, user_id = daulet
    admin_client.post(f"/admin/users/{user_id}/block", json={"reason": "Abuse"})
    r = admin_client.post(f"/admin/users/{user_id}/unblock")
    assert r.status_code == 200 and r.json()["is_active"] is True
    assert login(new_client(app), "daulet@test.kz").status_code == 200
    assert [e.action for e in audit_rows(db, user_id)] == ["BLOCK", "UNBLOCK"]


@pytest.mark.tc("TC-39.4")
def test_fr39_admin_cannot_use_family_endpoints(admin_client):
    # Privacy (US-20.3): the administrator has no family role, so family endpoints refuse.
    assert admin_client.get("/children/1/accounts").status_code == 403
    assert admin_client.get("/children/1/limit").status_code == 403


@pytest.mark.tc("TC-39.5", "TC-03.6")
@pytest.mark.parametrize("call", [
    ("get", "/admin/users"),
    ("post", "/admin/users/1/block"),
    ("post", "/admin/users/1/unblock"),
    ("post", "/admin/users/1/reset-link"),
])
def test_fr39_fr03_non_admin_is_refused(daulet, call):
    client, _ = daulet
    method, url = call
    kwargs = {"json": {"reason": "x"}} if url.endswith("/block") else {}
    assert getattr(client, method)(url, **kwargs).status_code == 403


def test_fr39_anonymous_is_refused(app):
    assert new_client(app).get("/admin/users").status_code == 401


def test_uc12_admin_searches_users_by_email_and_sees_no_money(admin_client, daulet):
    r = admin_client.get("/admin/users", params={"email": "DAULET"})
    assert r.status_code == 200
    [row] = r.json()
    assert row["email"] == "daulet@test.kz"
    assert set(row) == {"user_id", "email", "full_name", "is_active", "is_system_admin", "created_at", "last_login_at"}


@pytest.mark.parametrize("reason", ["", "   ", "x" * 501])
def test_uc12_block_needs_a_reason(admin_client, daulet, reason):
    _, user_id = daulet
    r = admin_client.post(f"/admin/users/{user_id}/block", json={"reason": reason})
    assert r.status_code == 400


def test_fr39_admin_cannot_be_blocked(admin_client, db):
    admin_id = db.scalar(select(User.user_id).where(User.email == "admin@test.kz"))
    r = admin_client.post(f"/admin/users/{admin_id}/block", json={"reason": "test"})
    assert r.status_code == 400 and r.json()["detail"] == "A system administrator cannot be blocked"


def test_fr39_blocking_twice_or_unblocking_an_active_user_is_refused(admin_client, daulet):
    _, user_id = daulet
    assert admin_client.post(f"/admin/users/{user_id}/unblock").status_code == 409
    admin_client.post(f"/admin/users/{user_id}/block", json={"reason": "Abuse"})
    assert admin_client.post(f"/admin/users/{user_id}/block", json={"reason": "Abuse"}).status_code == 409


def test_fr39_unknown_user_is_not_found(admin_client):
    assert admin_client.post("/admin/users/999/block", json={"reason": "x"}).status_code == 404


# ---------------------------------------------------------------- FR-03 password-reset link

@pytest.mark.tc("TC-03.1")
def test_fr03_reset_link_is_shown_once_and_only_its_hash_is_stored(admin_client, daulet, db):
    _, user_id = daulet
    before = utcnow()
    r = admin_client.post(f"/admin/users/{user_id}/reset-link")
    assert r.status_code == 201
    token = r.json()["token"]
    assert r.json()["path"] == f"/reset/{token}"

    db.expire_all()
    user = db.get(User, user_id)
    assert user.reset_token_hash != token and len(user.reset_token_hash) == 64  # SHA-256 hex
    expires = admin.auth._aware(user.reset_token_expires_at)
    assert before + timedelta(hours=24) <= expires <= utcnow() + timedelta(hours=24)


@pytest.mark.tc("TC-03.2", "TC-03.8")
def test_fr03_reset_link_sets_a_new_password_and_clears_the_lock(admin_client, daulet, db, app):
    _, user_id = daulet
    db.get(User, user_id).failed_login_count = 3
    db.get(User, user_id).locked_until = utcnow() + timedelta(minutes=10)
    db.commit()
    token = admin_client.post(f"/admin/users/{user_id}/reset-link").json()["token"]

    r = new_client(app).post("/auth/reset-password", json={"token": token, "new_password": NEW_PASSWORD})
    assert r.status_code == 204
    assert login(new_client(app), "daulet@test.kz", NEW_PASSWORD).status_code == 200
    assert login(new_client(app), "daulet@test.kz", PASSWORD).status_code == 401

    db.expire_all()
    user = db.get(User, user_id)
    assert user.reset_token_hash is None and user.reset_token_expires_at is None
    entries = audit_rows(db, user_id)
    assert [e.new_value for e in entries][-1] == {"password_reset_with_link": True}
    assert len(entries) == 2  # link created + link used


@pytest.mark.tc("TC-03.3")
def test_fr03_reset_link_works_only_once(admin_client, daulet, app):
    _, user_id = daulet
    token = admin_client.post(f"/admin/users/{user_id}/reset-link").json()["token"]
    anon = new_client(app)
    anon.post("/auth/reset-password", json={"token": token, "new_password": NEW_PASSWORD})
    r = anon.post("/auth/reset-password", json={"token": token, "new_password": "Other1pass"})
    assert r.status_code == 400 and r.json()["detail"] == "This link is not valid or has expired"


@pytest.mark.tc("TC-03.4")
def test_fr03_expired_reset_link_is_refused(admin_client, daulet, db, app):
    _, user_id = daulet
    token = admin_client.post(f"/admin/users/{user_id}/reset-link").json()["token"]
    db.get(User, user_id).reset_token_expires_at = utcnow() - timedelta(seconds=1)
    db.commit()
    r = new_client(app).post("/auth/reset-password", json={"token": token, "new_password": NEW_PASSWORD})
    assert r.status_code == 400 and r.json()["detail"] == "This link is not valid or has expired"
    assert login(new_client(app), "daulet@test.kz").status_code == 200  # password unchanged


@pytest.mark.tc("TC-03.5")
def test_fr03_new_reset_link_replaces_the_old_one(admin_client, daulet, app):
    _, user_id = daulet
    old = admin_client.post(f"/admin/users/{user_id}/reset-link").json()["token"]
    new = admin_client.post(f"/admin/users/{user_id}/reset-link").json()["token"]
    anon = new_client(app)
    assert anon.post("/auth/reset-password", json={"token": old, "new_password": NEW_PASSWORD}).status_code == 400
    assert anon.post("/auth/reset-password", json={"token": new, "new_password": NEW_PASSWORD}).status_code == 204


def test_fr03_reset_link_still_checks_the_password_rules(admin_client, daulet, app):
    _, user_id = daulet
    token = admin_client.post(f"/admin/users/{user_id}/reset-link").json()["token"]
    r = new_client(app).post("/auth/reset-password", json={"token": token, "new_password": "short"})
    assert r.status_code == 400 and "at least 8 characters" in r.json()["detail"]


def test_fr03_unknown_token_is_refused(app):
    r = new_client(app).post("/auth/reset-password", json={"token": "nope", "new_password": NEW_PASSWORD})
    assert r.status_code == 400 and r.json()["detail"] == "This link is not valid or has expired"
