"""API entry point: uvicorn app.main:app

Environment:
    DATABASE_URL    PostgreSQL connection string (required, see app/database.py)
    SESSION_SECRET  key that signs the session cookie, 32+ characters (required, see app/services/auth.py)
    CORS_ORIGINS    comma-separated web app origins allowed to call the API with the cookie,
                    default http://localhost:5173 (the Vite dev server)
    COOKIE_SECURE   set to 0 only for local plain-http development

No create_all here: the schema comes only from the migrations in db/migrations.
"""
import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app import database
from app.routers.api import router as api_router
from app.routes_admin import admin_router, reset_router
from app.routes_auth import install_auth
from app.routes_children import router as children_router
from app.security import get_db

DEFAULT_CORS_ORIGINS = "http://localhost:5173"


def cors_origins() -> list[str]:
    raw = os.environ.get("CORS_ORIGINS", DEFAULT_CORS_ORIGINS)
    return [origin.strip() for origin in raw.split(",") if origin.strip()]


def create_app() -> FastAPI:
    app = FastAPI(title="Family Budget Tracker API", version="1.0.0")

    # Cookie auth needs credentials, so the origins must be listed explicitly (never "*").
    app.add_middleware(
        CORSMiddleware,
        allow_origins=cors_origins(),
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
        allow_headers=["Content-Type"],
    )

    app.dependency_overrides[get_db] = database.get_db
    install_auth(app)  # /auth/* and the real get_current_principal (NFR-05)
    app.include_router(children_router)
    app.include_router(api_router)
    app.include_router(admin_router)  # system administrator (FR-03, FR-39)
    app.include_router(reset_router)  # password-reset link (FR-03)

    @app.get("/health")
    def health_check():
        return {"status": "ok"}

    return app


app = create_app()
