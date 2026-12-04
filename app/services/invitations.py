"""Invitation lifecycle service (UC-02, FR-06, FR-07, BR-17, BR-19, NFR-03).

Secrets are shown once and only SHA-256 hashes are stored. PostgreSQL row locks serialize
accept/decline and invitation replacement; a partial unique index is the final guard against
two pending invitations for the same family and email.
"""
import hashlib
import secrets
from datetime import datetime, timedelta
from typing import Optional

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import AuditLog, FamilyMember, utcnow
from app.models_auth import User
from app.models_invites import Invitation, Notification
from app.services import auth

INVITE_DAYS = 7
INVITE_ROLES = ("ADULT", "CHILD")
MSG_BAD_LINK = "This link is not valid or has expired"
MSG_EXPIRED = "This invitation has expired, ask the family owner for a new one"
MSG_OTHER_EMAIL = "This invitation was sent to another email address"
MSG_HAS_FAMILY = "You already belong to a family. Leave it first to accept this invitation"
MSG_BAD_ROLE = "The role must be Adult or Child"
MSG_ALREADY_MEMBER = "A user with this email is already a member of a family"


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def _audit(db: Session, family_id: int, actor_user_id: int, invitation: Invitation, action: str,
           old: Optional[dict], new: dict) -> None:
    db.add(AuditLog(family_id=family_id, actor_user_id=actor_user_id, entity_type="INVITATION",
                    entity_id=invitation.invitation_id, action=action, old_value=old, new_value=new))


def _public(inv: Invitation) -> dict:
    return {"invitation_id": inv.invitation_id, "email": inv.email, "role": inv.role,
            "status": inv.status, "expires_at": inv.expires_at.isoformat()}


def create_invitation(db: Session, *, family_id: int, owner_member_id: int, actor_user_id: int, email: str,
                      role: str, now: Optional[datetime] = None) -> dict:
    """Create or replace the family's pending invitation; return the raw secret exactly once."""
    now = now or utcnow()
    email = auth.normalize_email(email)
    role = role or ""
    if role not in INVITE_ROLES:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, MSG_BAD_ROLE)

    # Serialize all invitation creation by this Owner. The partial unique index below is the
    # database-level protection if requests arrive through different application workers.
    owner_member = db.scalar(
        select(FamilyMember).where(
            FamilyMember.member_id == owner_member_id,
            FamilyMember.family_id == family_id,
            FamilyMember.role == "OWNER",
            FamilyMember.removed_at.is_(None),
        ).with_for_update()
    )
    if owner_member is None:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Only an active family owner may invite members")

    taken = db.scalar(
        select(FamilyMember.member_id)
        .join(User, User.user_id == FamilyMember.user_id)
        .where(User.email == email, FamilyMember.removed_at.is_(None))
    )
    if taken is not None:
        raise HTTPException(status.HTTP_409_CONFLICT, MSG_ALREADY_MEMBER)

    # Expired rows no longer count as pending, even if no one tried to open their links.
    expired = db.scalars(select(Invitation).where(
        Invitation.family_id == family_id,
        Invitation.email == email,
        Invitation.status == "PENDING",
        Invitation.expires_at <= now,
    ).with_for_update()).all()
    for row in expired:
        row.status = "EXPIRED"

    pending = db.scalar(select(Invitation).where(
        Invitation.family_id == family_id,
        Invitation.email == email,
        Invitation.status == "PENDING",
    ).with_for_update())

    token = secrets.token_urlsafe(32)
    if pending is not None:
        old = {"role": pending.role, "expires_at": pending.expires_at.isoformat()}
        pending.token = hash_token(token)
        pending.role = role
        pending.invited_by = owner_member_id
        pending.expires_at = now + timedelta(days=INVITE_DAYS)
        pending.created_at = now
        db.flush()
        _audit(db, family_id, actor_user_id, pending, "UPDATE", old, {"email": email, "role": role})
        invitation = pending
    else:
        invitation = Invitation(
            family_id=family_id, email=email, role=role, token=hash_token(token),
            invited_by=owner_member_id, status="PENDING",
            expires_at=now + timedelta(days=INVITE_DAYS), created_at=now,
        )
        db.add(invitation)
        db.flush()
        _audit(db, family_id, actor_user_id, invitation, "CREATE", None, {"email": email, "role": role})

    db.commit()
    return {**_public(invitation), "token": token}


def list_pending(db: Session, *, family_id: int, now: Optional[datetime] = None) -> list:
    """Return only live pending invitations; persist EXPIRED status for stale rows."""
    now = now or utcnow()
    rows = db.scalars(select(Invitation).where(
        Invitation.family_id == family_id, Invitation.status == "PENDING"
    ).order_by(Invitation.invitation_id).with_for_update()).all()
    active = []
    for row in rows:
        if auth._aware(row.expires_at) <= now:
            row.status = "EXPIRED"
        else:
            active.append(_public(row))
    if any(auth._aware(row.expires_at) <= now for row in rows):
        db.commit()
    return active


def _find_for_user(db: Session, token: str, user_email: str, now: datetime) -> Invitation:
    if not isinstance(token, str) or not token:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, MSG_BAD_LINK)
    inv = db.scalar(select(Invitation).where(
        Invitation.token == hash_token(token)
    ).with_for_update())
    if inv is None or inv.status != "PENDING":
        raise HTTPException(status.HTTP_400_BAD_REQUEST, MSG_BAD_LINK)
    if inv.email != (user_email or "").strip().lower():
        raise HTTPException(status.HTTP_403_FORBIDDEN, MSG_OTHER_EMAIL)
    if auth._aware(inv.expires_at) <= now:
        inv.status = "EXPIRED"
        db.commit()
        raise HTTPException(status.HTTP_400_BAD_REQUEST, MSG_EXPIRED)
    return inv


def _notify_owner(db: Session, inv: Invitation, kind: str, who: str, verb: str) -> None:
    db.add(Notification(
        member_id=inv.invited_by, type=kind,
        message=f"{who} {verb} the invitation"[:255],
        related_entity="INVITATION", related_id=inv.invitation_id,
    ))


def accept(db: Session, *, user_id: int, user_email: str, full_name: str, token: str,
           now: Optional[datetime] = None) -> dict:
    """Accept a pending invitation once, creating or restoring the family-member row."""
    now = now or utcnow()
    inv = _find_for_user(db, token, user_email, now)

    # Serialize acceptance of different invitations by the same account.
    user = db.scalar(select(User).where(User.user_id == user_id).with_for_update())
    if user is None or user.email.lower() != (user_email or "").strip().lower():
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, auth.MSG_SESSION_ENDED)

    existing = db.scalar(select(FamilyMember).where(
        FamilyMember.user_id == user_id
    ).with_for_update())
    if existing is not None and existing.removed_at is None:
        raise HTTPException(status.HTTP_409_CONFLICT, MSG_HAS_FAMILY)

    if existing is not None:
        existing.family_id, existing.role, existing.removed_at = inv.family_id, inv.role, None
        member = existing
    else:
        member = FamilyMember(family_id=inv.family_id, user_id=user_id, role=inv.role)
        db.add(member)

    inv.status = "ACCEPTED"
    db.flush()
    _notify_owner(db, inv, "INVITE_ACCEPTED", full_name, "accepted")
    _audit(db, inv.family_id, user_id, inv, "UPDATE", {"status": "PENDING"}, {"status": "ACCEPTED"})
    db.commit()
    return {"family_id": member.family_id, "member_id": member.member_id, "role": member.role}


def decline(db: Session, *, user_id: int, user_email: str, full_name: str, token: str,
            now: Optional[datetime] = None) -> None:
    """Decline a pending invitation once."""
    now = now or utcnow()
    inv = _find_for_user(db, token, user_email, now)
    inv.status = "DECLINED"
    _notify_owner(db, inv, "INVITE_DECLINED", full_name, "declined")
    _audit(db, inv.family_id, user_id, inv, "UPDATE", {"status": "PENDING"}, {"status": "DECLINED"})
    db.commit()
