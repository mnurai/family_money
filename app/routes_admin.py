"""API routes for the system administrator (FR-03, FR-39, UC-12, US-20) and the password-reset link.

Include both routers in the application:
    app.include_router(admin_router)   # /admin/*, system administrator only (NFR-02)
    app.include_router(reset_router)   # /auth/reset-password, for a user who cannot log in

Admin endpoints are separate from family endpoints and return no family money (doc 10 §3.2).
"""
from fastapi import APIRouter, Depends, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.security import Principal, get_db, require
from app.services import admin

admin_router = APIRouter(prefix="/admin")
reset_router = APIRouter(prefix="/auth")


class BlockRequest(BaseModel):
    reason: str


class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str


@admin_router.get("/users")
def search_users_route(email: str = "", principal: Principal = Depends(require("block_user")),
                       db: Session = Depends(get_db)):
    return admin.search_users(db, email)


@admin_router.post("/users/{user_id}/block")
def block_user_route(user_id: int, body: BlockRequest, principal: Principal = Depends(require("block_user")),
                     db: Session = Depends(get_db)):
    return admin.block_user(db, actor_user_id=principal.user_id, user_id=user_id, reason=body.reason)


@admin_router.post("/users/{user_id}/unblock")
def unblock_user_route(user_id: int, principal: Principal = Depends(require("block_user")),
                       db: Session = Depends(get_db)):
    return admin.unblock_user(db, actor_user_id=principal.user_id, user_id=user_id)


@admin_router.post("/users/{user_id}/reset-link", status_code=status.HTTP_201_CREATED)
def create_reset_link_route(user_id: int, principal: Principal = Depends(require("create_reset_link")),
                            db: Session = Depends(get_db)):
    return admin.create_reset_link(db, actor_user_id=principal.user_id, user_id=user_id)


@reset_router.post("/reset-password", status_code=status.HTTP_204_NO_CONTENT)
def reset_password_route(body: ResetPasswordRequest, db: Session = Depends(get_db)):
    admin.reset_password(db, token=body.token, new_password=body.new_password)
