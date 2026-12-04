"""Tests for the rate limit, the security headers and the closed API docs (NFR-04, NFR-06, NFR-02, docs/10 §4, §5)."""
from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.main import create_app
from app.security_http import MSG_TOO_MANY, RateLimitMiddleware, SecurityHeadersMiddleware


def _app(limit=3):
    app = FastAPI()
    app.add_middleware(SecurityHeadersMiddleware)
    app.add_middleware(RateLimitMiddleware, limit=limit)

    @app.post("/auth/login")
    def login():
        return {"ok": True}

    @app.post("/auth/register")
    def register():
        return {"ok": True}

    @app.post("/api/v1/transactions")
    def other():
        return {"ok": True}

    return TestClient(app)


def test_nfr06_login_is_limited_per_ip():
    client = _app(limit=3)
    assert [client.post("/auth/login").status_code for _ in range(3)] == [200, 200, 200]
    blocked = client.post("/auth/login")
    assert blocked.status_code == 429
    assert blocked.json()["detail"] == MSG_TOO_MANY
    assert blocked.headers["retry-after"] == "60"


def test_nfr06_other_routes_are_not_limited():
    client = _app(limit=1)
    assert all(client.post("/api/v1/transactions").status_code == 200 for _ in range(5))


def test_nfr06_forged_forwarded_header_is_ignored_by_default(monkeypatch):
    monkeypatch.delenv("TRUST_PROXY", raising=False)
    client = _app(limit=1)
    assert client.post("/auth/login", headers={"X-Forwarded-For": "1.1.1.1"}).status_code == 200
    assert client.post("/auth/login", headers={"X-Forwarded-For": "2.2.2.2"}).status_code == 429


def test_nfr06_forwarded_header_used_behind_a_trusted_proxy(monkeypatch):
    monkeypatch.setenv("TRUST_PROXY", "1")
    client = _app(limit=1)
    assert client.post("/auth/login", headers={"X-Forwarded-For": "1.1.1.1"}).status_code == 200
    assert client.post("/auth/login", headers={"X-Forwarded-For": "2.2.2.2"}).status_code == 200
    assert client.post("/auth/login", headers={"X-Forwarded-For": "1.1.1.1"}).status_code == 429


def test_nfr04_security_headers_and_hsts_only_on_https(monkeypatch):
    monkeypatch.setenv("COOKIE_SECURE", "1")
    headers = _app().post("/auth/login").headers
    assert headers["x-content-type-options"] == "nosniff"
    assert headers["x-frame-options"] == "DENY"
    assert headers["cache-control"] == "no-store"
    assert "strict-transport-security" in headers
    monkeypatch.setenv("COOKIE_SECURE", "0")
    assert "strict-transport-security" not in _app().post("/auth/login").headers


def test_nfr02_api_docs_are_closed_by_default(monkeypatch):
    monkeypatch.delenv("ENABLE_DOCS", raising=False)
    client = TestClient(create_app())
    assert [client.get(p).status_code for p in ("/docs", "/redoc", "/openapi.json")] == [404, 404, 404]


def test_nfr02_api_docs_can_be_enabled_for_development(monkeypatch):
    monkeypatch.setenv("ENABLE_DOCS", "1")
    assert TestClient(create_app()).get("/docs").status_code == 200


def test_nfr06_protected_endpoints_share_one_ip_budget():
    client = _app(limit=1)
    assert client.post("/auth/login").status_code == 200
    assert client.post("/auth/register").status_code == 429


def test_nfr04_security_headers_are_added_to_cors_preflight(monkeypatch):
    monkeypatch.setenv("COOKIE_SECURE", "0")
    monkeypatch.setenv("CORS_ORIGINS", "http://localhost:5173")
    client = TestClient(create_app())
    response = client.options(
        "/auth/login",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "POST",
        },
    )
    assert response.status_code == 200
    assert response.headers["x-content-type-options"] == "nosniff"
    assert response.headers["cache-control"] == "no-store"
