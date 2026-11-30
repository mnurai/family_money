"""Tests for the API entry point (app/main.py) and the database setup (app/database.py): D-4, and the cookie
session of docs/10-architecture-and-security.md (CORS with credentials needs explicit origins).

Importing the app must not need a database; a missing DATABASE_URL fails with a clear message.
"""
import pytest
from fastapi.testclient import TestClient

from app import database
from app.main import create_app


def test_health_works_without_database(monkeypatch):
    monkeypatch.delenv("DATABASE_URL", raising=False)
    assert TestClient(create_app()).get("/health").json() == {"status": "ok"}


def test_d4_missing_database_url_fails_clearly(monkeypatch):
    monkeypatch.delenv("DATABASE_URL", raising=False)
    monkeypatch.setattr(database, "_engine", None)
    with pytest.raises(RuntimeError, match="DATABASE_URL"):
        next(database.get_db())


def test_cors_allows_only_configured_origins_with_credentials(monkeypatch):
    monkeypatch.setenv("CORS_ORIGINS", "https://fbt.example.com, http://localhost:5173")
    client = TestClient(create_app())
    ok = client.get("/health", headers={"Origin": "https://fbt.example.com"})
    assert ok.headers["access-control-allow-origin"] == "https://fbt.example.com"
    assert ok.headers["access-control-allow-credentials"] == "true"
    other = client.get("/health", headers={"Origin": "https://evil.example.com"})
    assert "access-control-allow-origin" not in other.headers


def test_routes_are_installed():
    paths = set(create_app().openapi()["paths"])
    assert {"/auth/login", "/api/v1/accounts", "/api/v1/transactions",
            "/children/{child_member_id}/accounts"} <= paths
