# Personal Contribution Report — Family Budget Tracker

**Course:** Basics of Information Systems  
**Student:** Nuradin Alinur  
**Student ID:** 24B030309  
**GitHub:** [@NuradinAlinurKBTU](https://github.com/NuradinAlinurKBTU)  
**Assigned role:** Architecture & Security  
**Project repository:** https://github.com/mnurai/family_money  
**Main evidence:** [Pull Request #25 — Security & Architecture](https://github.com/mnurai/family_money/pull/25)  
**Working branch:** `nuradin-architecture-security`  
**Report date:** 4 December 2026

## Executive summary

My assigned area in the Family Budget Tracker project was backend architecture and security. My work focused on the structure of authentication and authorization, role-based access control, child account restrictions and spending limits, invitation integration, HTTP-level protection, and the documentation and automated checks needed to validate these parts.

The most recent integration was submitted through PR #25. It adds invitation models, services and routes; integrates rate limiting and security headers into the FastAPI application; includes the PostgreSQL V5 invitation indexes; updates security and project documentation; adds invitation and HTTP-security tests; and adds CI checks for the backend test suite and frontend production build.

I also verified the integration locally. The backend test suite completed with **298 passed**. The frontend production build completed successfully. Migrations V1–V5 were applied to an isolated local PostgreSQL database named `fbt_test`, and the V5 indexes were checked. A local API smoke test verified `/health`, registration, session-cookie issuance and authenticated `/auth/me`. These are local checks; they are not claims that the team's shared or production environment was deployed or tested.

## 1. Project and assigned responsibility

Family Budget Tracker is a family finance information system. It supports family accounts and transactions, budgets, savings goals, reports, notifications, an audit log and several user roles. The security model distinguishes family roles (`OWNER`, `ADULT`, `CHILD`) from the system administrator (`ADMIN`).

My assigned responsibility was **Architecture & Security**. According to the team's contribution table in `README.md`, this area includes the backend stack and architecture, the permission matrix as code, registration and login, failed-login lockout, sessions, child account access and spending limits, and the security architecture documentation.

I did not claim ownership of the complete frontend, the database design, the Telegram bot, or the system-administrator interface. For example, the administrator screen for blocking users and creating reset links is a team feature that I exercised as part of the assigned demo scenario; it is not presented here as a feature I independently authored.

## 2. Work completed

### 2.1. Role-based permission model

The permission matrix is implemented in `app/services/permissions.py`. It centralizes allowed actions in the `ALLOWED` mapping and exposes helper checks such as `can()`, `can_use_account()` and `can_modify_transaction()`.

The role distinctions are important:

- `OWNER` can manage family membership, invitations, family accounts and family-level settings.
- `ADULT` can perform normal family finance tasks, but some owner-only actions remain restricted.
- `CHILD` can use only accounts shared with that child, cannot record transfers, and cannot see family-wide totals or family-level reports.
- `ADMIN` is a system role for administrative account actions. It does not provide access to a family's balances or transactions.

The matrix follows a deny-by-default rule: an unknown action is not present in `ALLOWED`, so `can()` returns `False`. Some permissions require a second object-level check. For example, `can_use_account()` ensures that a child's account is actually shared with that child. `can_modify_transaction()` restricts adults to their own transactions and denies changes by children and administrators.

The authenticated `Principal` is used as the source of user, family and role information. Request bodies are not trusted to choose another family or role. This supports family data isolation and the access-control requirements in `docs/02-stakeholders-and-users.md` and `docs/10-architecture-and-security.md`.

### 2.2. Authentication, password handling and sessions

Authentication logic is implemented in `app/services/auth.py` and connected to the authentication routes. The implementation includes:

- email normalization and validation;
- password validation (minimum length and a combination of letters and digits);
- password hashing with Argon2id rather than storing plaintext passwords;
- a generic error message for an unknown email or an incorrect password, reducing account enumeration;
- a dummy password-hash verification when an email is not found, helping keep the work performed similar;
- lockout after five unsuccessful password attempts for 15 minutes;
- signed session tokens using HS256, with a 30-minute validity period and the signing secret supplied through the `SESSION_SECRET` environment variable;
- rejection of blocked users at login and on subsequent authenticated requests.

These controls implement the authentication and session requirements documented in `docs/10-architecture-and-security.md`, including NFR-01, NFR-05 and NFR-06.

### 2.3. Child account access and spending limits

The child access logic applies restrictions at the account level, not only by hiding navigation elements. A child may see and use only accounts shared with their family membership. Child access to family totals and family-wide information is restricted. The permission model also prevents children from recording transfers and applies additional checks for shared accounts.

The child spending-limit functionality is represented by the child access and child limits services and the corresponding routes. The role matrix marks management of a child's monthly limit as an owner-only action (`manage_child_limit`). This aligns with the assigned security scope and the relevant functional and business rules, including BR-10 and the child-limit requirement.

### 2.4. Invitation lifecycle integration — PR #25

A major part of PR #25 was integrating the invitation feature into the existing FastAPI application. The relevant files include:

- `app/models_invites.py` — invitation and notification data models;
- `app/services/invitations.py` — invitation lifecycle and validation logic;
- `app/routes_invitations.py` — API routes for creating, listing, accepting and declining invitations;
- `app/main.py` — application-level router and middleware integration.

The service supports creating an invitation and replacing an existing pending invitation, listing live pending invitations, accepting or declining an invitation, and handling expiration. Invitations are limited to the supported family roles (`ADULT` and `CHILD`) and are associated with the authenticated family owner. A token is returned once, while its hash is stored in the database. Acceptance checks the token, expiry and invited email. The lifecycle also writes audit information.

The invitation lifetime is seven days. Database row locks are used in critical invitation operations, and the PostgreSQL migration adds a partial unique index for a pending invitation per family and normalized email. This provides a final database-level guard against duplicate pending invitations, including concurrent requests. A second index supports lookups by family, status and expiry.

### 2.5. HTTP security and request protection — PR #25

The PR adds `app/security_http.py` and integrates its middleware in `app/main.py`.

The security-header middleware adds browser-facing protections including:

- `X-Content-Type-Options: nosniff`;
- `X-Frame-Options: DENY`;
- `Referrer-Policy: no-referrer`;
- `Cache-Control: no-store`;
- `Strict-Transport-Security` when secure-cookie mode is enabled.

The rate-limiting middleware protects sensitive POST operations such as login, registration, password reset, invitation acceptance and invitation decline. The current in-process configuration uses a 60-second window and a default limit of 10 requests, with a `429` response and `Retry-After` information after the limit is reached.

The proxy-related behavior is deliberately guarded by configuration. `TRUST_PROXY=1` should only be enabled when a trusted reverse proxy overwrites the forwarded client-IP header. For a multi-worker deployment, an in-process rate-limit counter would need a shared store such as Redis.

### 2.6. Documentation, database migration and CI

I updated the security architecture documentation and project documentation to record the invitation and HTTP-security behavior, verification results, implementation scope, AI usage and demo steps. The relevant documentation includes `docs/10-architecture-and-security.md`, `docs/nuradin-personal-report.md`, `docs/nuradin-demo-checklist.md`, `AI_USAGE.md`, and the relevant README files.

The PostgreSQL migration `db/migrations/V5__pending_invitation_unique_index.sql` handles any older duplicate pending rows before creating the partial unique index and the family/status/expiry index.

I also added `.github/workflows/ci.yml` with separate backend and frontend jobs. The backend job installs Python dependencies and runs `python -m pytest -q`. The frontend job installs locked npm dependencies and runs the production build. GitHub showed four successful check results in the PR: the two jobs ran for both the push and pull-request events.

## 3. Two code examples

### Example 1 — Login lockout (`app/services/auth.py`)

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

This code records unsuccessful login attempts. When the fifth failed attempt is reached, the account receives a 15-minute lock. The database commit happens before the error is returned, so the failed-attempt counter is not lost when the request ends. While the lock is active, even a correct password is refused. This is tied to NFR-06 in the security architecture.

### Example 2 — Default-deny permission check (`app/services/permissions.py`)

```python
ALLOWED = {
    "view_accounts": {OWNER, ADULT, CHILD},
    "manage_budgets": {OWNER, ADULT},
    "view_family_total": {OWNER, ADULT},
    "block_user": {ADMIN},
    "create_reset_link": {ADMIN},
}

def can(role, action):
    return role in ALLOWED.get(action, set())
```

The mapping is a central allow-list. The caller asks whether a role may perform an action; an unknown action produces an empty set and is therefore denied. This reduces scattered, inconsistent role checks. It is the code-level expression of the role matrix documented in section 3.2 of `docs/10-architecture-and-security.md` and supports NFR-02. Object-specific restrictions still require additional checks, such as `can_use_account()` for a child.

## 4. Testing and verification

The following checks were performed and their scope is recorded explicitly.

| Check | Result | Scope |
|---|---|---|
| `python -m pytest -q` | **298 passed**, 1 Starlette deprecation warning | Local backend unit/API test suite; SQLite test setup |
| `python -m py_compile app/routers/api.py app/services/categories.py` during debugging | Passed after correction | Temporary experiment only; the categories experiment was later fully reverted and is not part of PR #25 |
| `npm.cmd run build` | Successful | Frontend TypeScript/Vite production build |
| `npm audit` | 0 vulnerabilities reported | Installed frontend dependencies at the time of the check |
| GitHub Actions | 4/4 checks passed in the PR UI | Backend tests and frontend build for push and pull-request events |
| PostgreSQL migrations V1–V5 | Completed successfully | Isolated local PostgreSQL database `fbt_test`, not the team's shared database |
| V5 indexes | Both expected indexes found | `uq_invitations_pending_family_email` and `idx_invitations_family_status_expiry` in `fbt_test` |
| Local API smoke test | `/health`, registration, session cookie and authenticated `/auth/me` checked | Local Uvicorn process and isolated test database |
| HTTP response headers | Expected security headers observed | Local HTTP response inspection |

The isolated PostgreSQL test database was created for verification. Migrations V1–V5 were applied there and the V5 indexes were inspected. This does not mean that V5 was applied to the team's shared or deployed database. The cleanup statement affected zero rows in the current test data; this only means no duplicate pending invitations were present in that dataset.

I also separately ran the frontend demo in the browser. The web frontend currently uses the in-browser `demoApi` and local demo storage; it is not yet connected to the FastAPI backend. Therefore, browser demonstration results and backend API test results are separate forms of verification and should not be described as one end-to-end production integration test.

As part of the assigned demo, I checked the Child account view and the system-administrator scenarios. The Child view showed only the child's pocket-money account and did not show the family total. I also exercised the team's administrator screen for blocking and unblocking a demo user and creating/opening a one-time password-reset link. These steps verify the demo behavior; they do not change the ownership of the administrator UI implementation.

## 5. Use of AI and my verification responsibility

I used ChatGPT (OpenAI) as a supporting tool for understanding the existing codebase, reviewing requirements and repository structure, proposing implementation approaches, debugging errors, drafting tests and preparing security documentation. I reviewed the suggestions against the actual project files and requirements, ran the tests and decided which changes should remain in scope.

AI was not used to make the final decisions about project scope, the security rules, the role model or whether an implementation was acceptable. Those decisions and the responsibility for checking the result remained mine.

**One concrete AI mistake and how I found it:** during an unrelated experiment with a new category endpoint, an AI-generated PowerShell/Python editing command wrote the literal characters `\n` at the end of `app/routers/api.py` instead of a real newline. Running `python -m pytest -q` exposed a `SyntaxError` during test collection, pointing to the end of that file. I used the error output to identify the exact problem, removed the two stray characters, ran `py_compile`, and reran the full test suite successfully (298 passed). I then decided that the extra category endpoint was outside the project's immediate submission task and reverted the experiment. It is not included in PR #25. This illustrates why generated code and commands must be reviewed and tested rather than accepted automatically.

## 6. Pull request and commit evidence

All five commits below were pushed to my branch and included in the existing PR #25. I did not create a duplicate pull request.

| Commit | Message | Evidence |
|---|---|---|
| `1ff482b` | Add invitation integration and security improvements | [Commit](https://github.com/mnurai/family_money/commit/1ff482b) |
| `aaff017` | docs: clarify security AI usage | [Commit](https://github.com/mnurai/family_money/commit/aaff017) |
| `b731e69` | docs: complete security AI usage disclosure | [Commit](https://github.com/mnurai/family_money/commit/b731e69) |
| `448a3fa` | docs: update security verification report | [Commit](https://github.com/mnurai/family_money/commit/448a3fa) |
| `2be378a` | ci: add backend and frontend checks | [Commit](https://github.com/mnurai/family_money/commit/2be378a) |

**Pull request:** [#25 — feat(security): integrate invitations, access control and HTTP security](https://github.com/mnurai/family_money/pull/25). At the time of preparing this report, PR #25 remained open and was awaiting the requested teammate review. The five commits were already pushed and the CI checks had passed; the PR had not yet been merged.

## 7. Remaining limitations and follow-up items

The work was verified locally, but several deployment-level items remain outside the checks recorded above:

1. Apply and verify migration V5 in the team's shared PostgreSQL environment.
2. Configure the reverse proxy correctly before enabling `TRUST_PROXY=1`.
3. Use a shared rate-limit store such as Redis if multiple API worker processes are deployed.
4. Decide how acceptance of the privacy notice is persisted (`privacy_accepted_at`, NFR-07).
5. Connect the browser frontend to the FastAPI backend and then run separate end-to-end integration tests.
6. Complete the teammate review and merge PR #25.

## Conclusion

My individual contribution focused on making the Family Budget Tracker's backend security model explicit, enforceable and testable. I worked on role-based access rules, authentication and session protections, child access restrictions and spending limits, invitation lifecycle integration, HTTP request protections, related PostgreSQL constraints, automated tests, CI and security documentation. I verified the available local implementation and recorded the limits of that verification rather than claiming that the shared deployment had been tested.

## References

- [Project repository](https://github.com/mnurai/family_money)
- [PR #25](https://github.com/mnurai/family_money/pull/25)
- [`app/services/auth.py`](https://github.com/mnurai/family_money/blob/nuradin-architecture-security/app/services/auth.py)
- [`app/services/permissions.py`](https://github.com/mnurai/family_money/blob/nuradin-architecture-security/app/services/permissions.py)
- [`app/services/invitations.py`](https://github.com/mnurai/family_money/blob/nuradin-architecture-security/app/services/invitations.py)
- [`app/security_http.py`](https://github.com/mnurai/family_money/blob/nuradin-architecture-security/app/security_http.py)
- [`db/migrations/V5__pending_invitation_unique_index.sql`](https://github.com/mnurai/family_money/blob/nuradin-architecture-security/db/migrations/V5__pending_invitation_unique_index.sql)
- [`docs/10-architecture-and-security.md`](https://github.com/mnurai/family_money/blob/nuradin-architecture-security/docs/10-architecture-and-security.md)
