"""System administrator: find users, block / unblock them, create password-reset links (FR-03, FR-39, UC-12, US-20).

Rules (docs/02 §2.4 and §3, docs/10 §3.2 and §5):
  - only the system administrator (role ADMIN) may do this; the caller checks can(role, ...) first;
  - the administrator sees account data only (name, email, status), never a family's money (US-20.3);
  - a block works at the next request, because is_active is read from the database every time (FR-39);
  - the administrator cannot block another administrator or themself, so the system never loses its admin;
  - a reset link is 32 random bytes; only the SHA-256 hash is stored, it is valid 24 hours, single use,
    and a new link replaces the old one (doc 10 §5);
  - every block, unblock, link creation and link use writes an audit entry with family_id NULL (FR-37, BR-27).
    The reason for a block is kept in the audit entry; USER has no column for it (doc 07).
"""
import hashlib
import secrets
from datetime import datetime, timedelta
from typing import Optional

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import AuditLog, utcnow
from app.models_auth import User
from app.services import auth

RESET_LINK_HOURS = 24
MAX_REASON_LENGTH = 500
SEARCH_LIMIT = 50

MSG_USER_NOT_FOUND = "User not found"
MSG_REASON_REQUIRED = "Enter a reason for blocking (up to 500 characters)"
MSG_CANNOT_BLOCK_ADMIN = "A system administrator cannot be blocked"
MSG_ALREADY_BLOCKED = "This account is already blocked"
MSG_NOT_BLOCKED = "This account is not blocked"
MSG_RESET_INVALID = "This link is not valid or has expired"


def _hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def public_user(user: User) -> dict:
    """What the administrator may see about a user: account data only, no money (US-20.3)."""
    return {
        "user_id": user.user_id,
        "email": user.email,
        "full_name": user.full_name,
        "is_active": user.is_active,
        "is_system_admin": user.is_system_admin,
        "created_at": user.created_at.isoformat() if user.created_at else None,
        "last_login_at": user.last_login_at.isoformat() if user.last_login_at else None,
    }


def _audit(db: Session, *, actor_user_id: int, user_id: int, action: str,
           old_value: Optional[dict] = None, new_value: Optional[dict] = None) -> None:
    # Platform action: no family (doc 07, AUDIT_LOG.family_id NULL).
    db.add(AuditLog(family_id=None, actor_user_id=actor_user_id, entity_type="USER", entity_id=user_id,
                    action=action, old_value=old_value, new_value=new_value))


def _get_user(db: Session, user_id: int) -> User:
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, MSG_USER_NOT_FOUND)
    return user


def search_users(db: Session, email: str = "") -> list[dict]:
    """UC-12 step 1: find users by (part of) their email, case-insensitive."""
    query = select(User).order_by(User.email).limit(SEARCH_LIMIT)
    text = (email or "").strip().lower()
    if text:
        query = query.where(func.lower(User.email).contains(text, autoescape=True))
    return [public_user(u) for u in db.scalars(query)]


def block_user(db: Session, *, actor_user_id: int, user_id: int, reason: str) -> dict:
    """UC-12 steps 2-3: is_active = false and an audit entry with the reason."""
    reason = (reason or "").strip()
    if not reason or len(reason) > MAX_REASON_LENGTH:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, MSG_REASON_REQUIRED)
    user = _get_user(db, user_id)
    if user.is_system_admin:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, MSG_CANNOT_BLOCK_ADMIN)
    if not user.is_active:
        raise HTTPException(status.HTTP_409_CONFLICT, MSG_ALREADY_BLOCKED)
    user.is_active = False
    _audit(db, actor_user_id=actor_user_id, user_id=user_id, action="BLOCK",
           old_value={"is_active": True}, new_value={"is_active": False, "reason": reason})
    db.commit()
    return public_user(user)


def unblock_user(db: Session, *, actor_user_id: int, user_id: int) -> dict:
    """UC-12 alternative flow 2a."""
    user = _get_user(db, user_id)
    if user.is_active:
        raise HTTPException(status.HTTP_409_CONFLICT, MSG_NOT_BLOCKED)
    user.is_active = True
    _audit(db, actor_user_id=actor_user_id, user_id=user_id, action="UNBLOCK",
           old_value={"is_active": False}, new_value={"is_active": True})
    db.commit()
    return public_user(user)


def create_reset_link(db: Session, *, actor_user_id: int, user_id: int,
                      now: Optional[datetime] = None) -> dict:
    """UC-12 alternative flow 2b / FR-03. The token is returned once and never stored or logged."""
    now = now or utcnow()
    user = _get_user(db, user_id)
    token = secrets.token_urlsafe(32)
    expires_at = now + timedelta(hours=RESET_LINK_HOURS)
    user.reset_token_hash = _hash_token(token)  # replaces any earlier link
    user.reset_token_expires_at = expires_at
    _audit(db, actor_user_id=actor_user_id, user_id=user_id, action="UPDATE",
           new_value={"reset_link_created": True, "expires_at": expires_at.isoformat()})
    db.commit()
    return {"token": token, "path": f"/reset/{token}", "expires_at": expires_at.isoformat()}


def reset_password(db: Session, *, token: str, new_password: str, now: Optional[datetime] = None) -> None:
    """The user opens the link and sets a new password (FR-03, TC-03.2 - TC-03.5)."""
    now = now or utcnow()
    if not token:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, MSG_RESET_INVALID)
    user = db.scalar(select(User).where(User.reset_token_hash == _hash_token(token)))
    if user is None or user.reset_token_expires_at is None or auth._aware(user.reset_token_expires_at) <= now:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, MSG_RESET_INVALID)
    auth.validate_password(new_password)
    user.password_hash = auth.hash_password(new_password)
    user.reset_token_hash = None
    user.reset_token_expires_at = None
    user.failed_login_count = 0
    user.locked_until = None
    # The user is not logged in, so the actor is the user themself.
    _audit(db, actor_user_id=user.user_id, user_id=user.user_id, action="UPDATE",
           new_value={"password_reset_with_link": True})
    db.commit()
