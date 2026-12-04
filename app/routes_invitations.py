"""Invitation endpoints (UC-02, FR-06, FR-07, BR-19, NFR-02, NFR-03).

family_id and member_id come from the session (Principal), never from the request. The token travels in the
request body, so it does not end up in access logs. A user without a family is allowed to accept or decline
(any logged-in person), but only the Owner may invite and list.
"""
from fastapi import APIRouter, Depends, Response, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.models_auth import User
from app.security import Principal, get_current_principal, get_db, require
from app.services import invitations

router = APIRouter(prefix="/invitations")


class InviteRequest(BaseModel):
    email: str
    role: str


class TokenRequest(BaseModel):
    token: str


@router.post("", status_code=status.HTTP_201_CREATED)
def create_route(body: InviteRequest, principal: Principal = Depends(require("invite_member")),
                 db: Session = Depends(get_db)):
    return invitations.create_invitation(
        db, family_id=principal.family_id, owner_member_id=principal.member_id,
        actor_user_id=principal.user_id, email=body.email, role=body.role)


@router.get("")
def list_route(principal: Principal = Depends(require("invite_member")), db: Session = Depends(get_db)):
    return invitations.list_pending(db, family_id=principal.family_id)


@router.post("/accept")
def accept_route(body: TokenRequest, principal: Principal = Depends(get_current_principal),
                 db: Session = Depends(get_db)):
    user = db.get(User, principal.user_id)
    return invitations.accept(db, user_id=user.user_id, user_email=user.email, full_name=user.full_name,
                              token=body.token)


@router.post("/decline", status_code=status.HTTP_204_NO_CONTENT)
def decline_route(body: TokenRequest, principal: Principal = Depends(get_current_principal),
                  db: Session = Depends(get_db)):
    user = db.get(User, principal.user_id)
    invitations.decline(db, user_id=user.user_id, user_email=user.email, full_name=user.full_name,
                        token=body.token)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
