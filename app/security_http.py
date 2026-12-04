"""HTTP hardening: rate limiting and security headers (NFR-04, NFR-06).

The limit is shared across the protected authentication/token endpoints for each client IP.
Counters are process-local; multi-worker deployments should use a shared store such as Redis.
When TRUST_PROXY=1, the reverse proxy MUST overwrite (not merely append to) X-Forwarded-For.
"""
import ipaddress
import math
import os
import time

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import JSONResponse

MSG_TOO_MANY = "Too many requests. Please try again in a minute"
WINDOW_SECONDS = 60
DEFAULT_LIMIT = 10
LIMITED_PATHS = {
    "/auth/login",
    "/auth/register",
    "/auth/reset-password",
    "/invitations/accept",
    "/invitations/decline",
}


def client_ip(request: Request) -> str:
    if os.environ.get("TRUST_PROXY") == "1":
        forwarded = request.headers.get("x-forwarded-for", "")
        if forwarded:
            candidate = forwarded.split(",")[0].strip()
            try:
                return str(ipaddress.ip_address(candidate))
            except ValueError:
                pass
    return request.client.host if request.client else "unknown"


class RateLimitMiddleware(BaseHTTPMiddleware):
    def __init__(self, app, limit: int = DEFAULT_LIMIT, window: int = WINDOW_SECONDS):
        super().__init__(app)
        self.limit = limit
        self.window = window
        self._hits: dict[str, list[float]] = {}
        self._last_cleanup = 0.0

    async def dispatch(self, request: Request, call_next):
        path = request.url.path.rstrip("/") or "/"
        if request.method == "POST" and path in LIMITED_PATHS:
            now = time.monotonic()
            # Periodically remove inactive IPs so the dictionary cannot grow forever.
            if now - self._last_cleanup >= self.window:
                cutoff = now - self.window
                for ip, timestamps in list(self._hits.items()):
                    alive = [stamp for stamp in timestamps if stamp > cutoff]
                    if alive:
                        self._hits[ip] = alive
                    else:
                        self._hits.pop(ip, None)
                self._last_cleanup = now

            ip = client_ip(request)
            hits = self._hits.setdefault(ip, [])
            cutoff = now - self.window
            hits[:] = [stamp for stamp in hits if stamp > cutoff]
            if len(hits) >= self.limit:
                retry_after = max(1, math.ceil(self.window - (now - hits[0])))
                return JSONResponse(
                    {"detail": MSG_TOO_MANY}, status_code=429,
                    headers={"Retry-After": str(retry_after)},
                )
            hits.append(now)
        return await call_next(request)


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    """Apply privacy and browser-hardening headers to normal and preflight responses."""

    async def dispatch(self, request: Request, call_next):
        response = await call_next(request)
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("X-Frame-Options", "DENY")
        response.headers.setdefault("Referrer-Policy", "no-referrer")
        response.headers.setdefault("Cache-Control", "no-store")
        if os.environ.get("COOKIE_SECURE", "1") != "0":
            response.headers.setdefault("Strict-Transport-Security", "max-age=31536000; includeSubDomains")
        return response
