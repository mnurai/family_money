# Personal Contribution Report — Nuradin Alinur

| Field | Details |
|---|---|
| Course | Basics of Information Systems |
| Project | Family Budget Tracker |
| Student | Nuradin Alinur |
| Student ID | 24B030309 |
| GitHub account | [@NuradinAlinurKBTU](https://github.com/NuradinAlinurKBTU) |
| Team role | Architecture & Security |

## 1. My contribution

My assigned area was the backend architecture and security of the Family Budget Tracker. My work covered:

- defining the backend stack and documenting the system architecture;
- implementing the role-based permission matrix for Owner, Adult, Child and System Administrator;
- implementing registration, login, password hashing, failed-login lockout and signed sessions;
- implementing child account access checks and the monthly child spending limit;
- integrating invitation creation, replacement, acceptance and decline;
- adding HTTP security headers and request rate limiting;
- writing and updating security documentation and automated tests.

The permission matrix is kept in `app/services/permissions.py`, while authentication is implemented in `app/services/auth.py`. Invitation and HTTP hardening are implemented in `app/services/invitations.py`, `app/routes_invitations.py` and `app/security_http.py`.

## 2. Code example 1 — Login lockout

File: `app/services/auth.py`

```python
MAX_FAILED_LOGINS = 5
LOCK_MINUTES = 15

if not password_ok:
    user.failed_login_count = (user.failed_login_count or 0) + 1
    if user.failed_login_count >= MAX_FAILED_LOGINS:
        user.locked_until = now + timedelta(minutes=LOCK_MINUTES)
        user.failed_login_count = 0
    db.commit()
    raise HTTPException(status.HTTP_401_UNAUTHORIZED, MSG_BAD_LOGIN)
```

This code counts unsuccessful login attempts. After five failures, the account is locked for 15 minutes. The failed-attempt state is committed before the error is returned, so the counter is not lost when the request ends. While the lock is active, the correct password is also refused. This implements the lockout rule in NFR-06.

## 3. Code example 2 — Role-based access control

File: `app/services/permissions.py`

```python
ALLOWED = {
    "invite_member": {OWNER},
    "view_accounts": {OWNER, ADULT, CHILD},
    "manage_budgets": {OWNER, ADULT},
    "view_family_total": {OWNER, ADULT},
    "block_user": {ADMIN},
    "create_reset_link": {ADMIN},
}

def can(role, action):
    return role in ALLOWED.get(action, set())
```

The permission matrix defines which roles can perform each action. A Child can view accounts, but cannot manage budgets or view the family total. The web demo hides the family-wide transaction journal; the backend still follows BR-10 and returns only transactions connected to accounts shared with that Child. Only a System Administrator can block users and create password-reset links. Unknown actions are denied by default because `get(action, set())` returns an empty set.

The matrix is only the role check. Additional checks are still required where access depends on the specific account or transaction, for example `can_use_account()` for a Child.

## 4. Testing and verification

After integrating the invitation and HTTP-security work into the full project snapshot, I ran the backend test suite:

```bash
python -m pytest -q
```

**Result: 298 passed.**

The run used SQLite and automated unit/API tests. I also applied migrations V1–V5 to the isolated local PostgreSQL test database `fbt_test` and verified the V5 indexes. This does not replace verification in the team's shared or deployed environment. The frontend uses its own in-browser demo API and is not yet connected to the FastAPI backend.

## 5. AI tool usage

I used ChatGPT (OpenAI) to review the complete project snapshot and the separate invitation/security feature snapshot, identify integration issues, help harden the invitation lifecycle and rate limiter, add tests, and draft documentation.

I checked the generated changes by reviewing the affected code and Git diff, running the backend tests (298 passed), applying migrations V1–V5 to the isolated PostgreSQL test database `fbt_test`, and verifying the V5 indexes. I also started the backend locally and checked health, registration, session cookie issuance and the authenticated `/auth/me` endpoint. The frontend demo and the team's shared deployment still require separate verification.

## 6. Pull requests and commits

The invitation and security integration is pushed to my branch `nuradin-architecture-security` and included in the existing pull request:

- PR: [#25 — invitation integration and security improvements](https://github.com/mnurai/family_money/pull/25)
- Commits:
  - `1ff482b` — Add invitation integration and security improvements
  - `aaff017` — docs: clarify security AI usage
  - `b731e69` — docs: complete security AI usage disclosure

These commits are part of PR #25; no duplicate pull request was created.

## 7. What remains to verify

- Apply and verify migration V5 in the team's shared PostgreSQL environment; it has already been tested on the isolated local database `fbt_test`.
- Confirm the reverse proxy overwrites `X-Forwarded-For` before setting `TRUST_PROXY=1`.
- Use a shared rate-limit store such as Redis if the API is deployed with multiple worker processes.
- Decide how privacy-notice acceptance is persisted (`privacy_accepted_at`, NFR-07).
- Verify the frontend demo and the backend API separately, because they are not connected yet.
