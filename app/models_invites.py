"""ORM models for invitations and notifications (V1 schema, docs/07 and docs/10).

PostgreSQL already defines native enum types in V1. The SQLite variant keeps the same
models usable by the unit-test suite without creating PostgreSQL types.
"""
from datetime import datetime
from typing import Optional

from sqlalchemy import Boolean, CheckConstraint, DateTime, ForeignKey, Index, Integer, String, text
from sqlalchemy.dialects.postgresql import ENUM as PGEnum
from sqlalchemy.orm import Mapped, mapped_column

from app.models import Base, utcnow

_invitation_role = PGEnum("OWNER", "ADULT", "CHILD", name="member_role", create_type=False).with_variant(
    String(10), "sqlite"
)
_invitation_status = PGEnum(
    "PENDING", "ACCEPTED", "DECLINED", "EXPIRED", name="invitation_status", create_type=False
).with_variant(String(10), "sqlite")
_notification_type = PGEnum(
    "BUDGET_80", "BUDGET_100", "INVITE_ACCEPTED", "INVITE_DECLINED",
    "RECURRING_CREATED", "RECURRING_SKIPPED", "GOAL_ACHIEVED",
    name="notification_type", create_type=False
).with_variant(String(30), "sqlite")


class Invitation(Base):
    __tablename__ = "invitations"

    invitation_id: Mapped[int] = mapped_column(Integer, primary_key=True)
    family_id: Mapped[int] = mapped_column(Integer, nullable=False)
    email: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(_invitation_role, nullable=False)
    token: Mapped[str] = mapped_column(String(64), nullable=False, unique=True)
    invited_by: Mapped[int] = mapped_column(ForeignKey("family_members.member_id"), nullable=False)
    status: Mapped[str] = mapped_column(_invitation_status, nullable=False, default="PENDING")
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)

    __table_args__ = (
        CheckConstraint("role IN ('ADULT', 'CHILD')", name="chk_invitation_role"),
        Index(
            "uq_invitations_pending_family_email",
            "family_id", text("lower(email)"), unique=True,
            postgresql_where=text("status = 'PENDING'"),
            sqlite_where=text("status = 'PENDING'"),
        ),
    )


class Notification(Base):
    __tablename__ = "notifications"

    notification_id: Mapped[int] = mapped_column(Integer, primary_key=True)
    member_id: Mapped[int] = mapped_column(ForeignKey("family_members.member_id"), nullable=False)
    type: Mapped[str] = mapped_column(_notification_type, nullable=False)
    message: Mapped[str] = mapped_column(String(255), nullable=False)
    related_entity: Mapped[Optional[str]] = mapped_column(String(30))
    related_id: Mapped[Optional[int]] = mapped_column(Integer)
    is_read: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)
