# Individual Contribution Report

**Course:** Basics of Information Systems  
**Student:** Nuradin Alinur  
**Student ID:** 24B030309  
**GitHub:** [@NuradinAlinurKBTU](https://github.com/NuradinAlinurKBTU)  
**Assigned role:** Architecture & Security  
**Project:** [Family Budget](https://github.com/mnurai/family_money)  
**Main security pull request:** [PR #25 — Security & Architecture](https://github.com/mnurai/family_money/pull/25)  
**Period covered:** 5 November – 4 December 2026

## 1. Overview of my contribution

My assigned responsibility in the Family Budget project was **Architecture & Security**. My contribution started with the security and token design and continued through implementation of role-based access control, child account access restrictions, monthly spending limits, registration, authentication, account lock-out and session handling. Later, I contributed invitation integration and HTTP security improvements, updated security documentation and added continuous-integration checks.

My work was intended to support the project requirements, especially the requirements and business rules concerning authentication, authorization, family-data isolation and child access. The main areas were:

- defining and documenting the security architecture and token/session approach;
- implementing the permission matrix in code and checking role/action combinations;
- enforcing family scoping and parent-controlled access to children's accounts;
- implementing the monthly spending limit for a child;
- implementing registration, login, failed-login lock-out and time-limited sessions;
- contributing invitation integration and HTTP security improvements;
- documenting verification and adding backend/frontend CI checks.

The individual commits below are linked directly to GitHub so that the work can be checked against the repository history.

## 2. Work completed across the project

### 2.1 Architecture and security design — 5 November

**Evidence:** [`16cf165`](https://github.com/mnurai/family_money/commit/16cf165)

I prepared architecture and security documentation covering the application's security design and token approach. The work was connected to NFR-01–NFR-07, FR-03 and FR-06. This established the design basis for later authentication, authorization and account-security implementation.

### 2.2 Permission matrix and role-based access control — 6 November

**Evidence:** [`d32c53f`](https://github.com/mnurai/family_money/commit/d32c53f), [`e98c608`](https://github.com/mnurai/family_money/commit/e98c608)

I implemented the permission matrix as code and added tests for permission decisions. I then completed the matrix, addressed BR-11, added the administrator audit-log permission distinctions and updated the architecture documentation and technology-stack references.

The matrix distinguishes the responsibilities of `OWNER`, `ADULT`, `CHILD` and `ADMIN`. It centralizes permission decisions instead of scattering role checks throughout route handlers. The implementation supports NFR-02 and the relevant family-access rules, including BR-10, BR-11 and BR-13.

### 2.3 Parent-controlled access to children's accounts — 13 November

**Evidence:** [`2685889`](https://github.com/mnurai/family_money/commit/2685889), [`0f83499`](https://github.com/mnurai/family_money/commit/0f83499), [`0401854`](https://github.com/mnurai/family_money/commit/0401854)

I implemented parent control over which family accounts a child can access and added permission checks through the `require()` mechanism. I also refined `child_access.py` and clarified the purpose of the permission dependency in code comments.

The key rule is that a child must not automatically see every account in the family. Access depends on the accounts explicitly shared with that child. This work relates to FR-13, NFR-02 and BR-10.

### 2.4 Monthly spending limit for a child — 20 November

**Evidence:** [`218b4bd`](https://github.com/mnurai/family_money/commit/218b4bd)

I implemented a monthly spending limit that can be set by the Owner and checked when a child records an expense. This connects the family-role model to an actual financial restriction and supports FR-50 and the corresponding business rules.

### 2.5 Registration, login, lock-out and sessions — 20 November

**Evidence:** [`225a95d`](https://github.com/mnurai/family_money/commit/225a95d)

I implemented registration and login, handling for repeated failed login attempts, and 30-minute sessions. The lock-out behavior is triggered after five failed attempts. This work supports NFR-01, NFR-05 and NFR-06 and provides the authentication context used by protected application routes.

### 2.6 Invitation integration and HTTP security — 3 December

**Evidence:** [PR #25](https://github.com/mnurai/family_money/pull/25), [`1ff482b`](https://github.com/mnurai/family_money/commit/1ff482b)

I contributed invitation integration and security improvements in the existing application. This work extended the security-related backend implementation and was submitted as part of PR #25. PR #25 was subsequently merged into `main`.

### 2.7 Security documentation and verification — 3–4 December

**Evidence:** [`aaff017`](https://github.com/mnurai/family_money/commit/aaff017), [`b731e69`](https://github.com/mnurai/family_money/commit/b731e69), [`448a3fa`](https://github.com/mnurai/family_money/commit/448a3fa)

I clarified and completed the disclosure of AI assistance and updated the security verification report. I documented which checks had been run and distinguished local verification from checks that would still need to be performed in the team's shared environment.

### 2.8 Continuous integration — 4 December

**Evidence:** [`2be378a`](https://github.com/mnurai/family_money/commit/2be378a)

I added GitHub Actions checks for the backend test suite and frontend production build. The workflow runs on pull requests and pushes to the configured branches. The corresponding PR checks completed successfully.

### 2.9 Personal report update — 4 December

**Evidence:** [`7f7fb3e`](https://github.com/mnurai/family_money/commit/7f7fb3e)

I updated the repository's personal contribution report so that it reflected the broader history of my work rather than only the latest security pull request.

### 2.10 Integration activity

**Evidence:** [Merge commit `7577650`](https://github.com/mnurai/family_money/commit/7577650)

The repository history also records my merge of PR #28, which integrated the traceability-status documentation branch. I list this separately as an integration/merge activity, not as original authorship of the document changes in that pull request.

## 3. Two examples of code and design decisions

### Example 1 — Centralized role-based permission matrix

**File:** `app/services/permissions.py`  
**Related requirements:** NFR-02, BR-10, BR-11, BR-13

The permission matrix stores the allowed roles for each action in one place. A simplified excerpt from the implementation is:

```python
ALLOWED = {
    "create_family": {None},
    "invite_member": {OWNER},
    "remove_member": {OWNER},
    "create_account": {OWNER, ADULT},
    "view_accounts": {OWNER, ADULT, CHILD},
    "manage_categories": {OWNER, ADULT},
    "view_audit_log": {OWNER, ADMIN},
    "block_user": {ADMIN},
    "create_reset_link": {ADMIN},
}

def can(role, action):
    return role in ALLOWED.get(action, set())
```

This design makes authorization rules explicit and centrally reviewable. Unknown actions are denied because `ALLOWED.get(action, set())` returns an empty set. The matrix also separates family roles from system-administrator actions. For example, `ADMIN` may block accounts and create reset links, while family financial access is governed by family-role permissions. This reduces the risk of inconsistent role checks across endpoints.

### Example 2 — Family scope derived from the authenticated principal

**File:** `app/services/accounts.py`  
**Related requirement:** NFR-03

The service derives the family identifier from the authenticated `Principal` and refuses the operation when the user has no family:

```python
def _family_id(principal: Principal) -> int:
    """NFR-03: everything below is scoped to the principal's family. No family -> 403."""
    if principal.family_id is None:
        raise HTTPException(status.HTTP_403_FORBIDDEN, MSG_FORBIDDEN)
    return principal.family_id
```

This is an important security boundary. The service does not accept a `family_id` supplied by the browser as the authority for which family's records to access. Instead, the family scope comes from the server-side authenticated principal. If the principal has no family, the service rejects the request with HTTP 403. This helps prevent a user from changing a request parameter to access another family's accounts.

## 4. Testing and verification

The following checks were performed during development. They are reported with their actual scope so that local test results are not confused with checks against the team's shared environment.

| Check | Result | Scope / note |
|---|---|---|
| Backend automated tests | `298 passed` | Local run on 4 December 2026; one Starlette deprecation warning was reported. |
| Frontend production build | Passed | `npm.cmd run build` completed successfully. |
| Dependency audit | `0 vulnerabilities` | Reported after frontend dependency installation/audit. |
| GitHub Actions | `4/4` checks passed | Backend tests and frontend build ran for push and pull-request events on PR #25. |
| PostgreSQL migrations V1–V5 | Completed | Applied to the isolated local test database `fbt_test`; this does not claim the team's shared database was migrated. |
| Invitation indexes | Verified | The pending-invitation unique index and family/status/expiry index were present in `fbt_test`. |
| Local API checks | Passed | Checked `/health`, registration, session-cookie issuance and authenticated `/auth/me` against the locally running backend. |
| Child demo scenario | Checked in browser | Signed in as the demo child and confirmed that the dashboard displayed the child's own pocket-money account rather than the family total. The `br10` automated test also checks shared-account visibility, absence of family-total access and refusal of child transfers. |
| Administrator demo scenario | Demonstrated in browser | Signed in as the system administrator and completed the assigned block/unblock and password-reset-link demonstration. These are team application features; I do not claim sole authorship of the administrator panel. |

The frontend currently uses the browser-based `demoApi` for the demonstration screens. The backend API and its session/security behavior were tested separately. Therefore, the browser demo should not be described as a complete live integration of every frontend screen with FastAPI.

## 5. Use of AI tools

I used **Claude (Anthropic)** during earlier development work in November and **ChatGPT (OpenAI)** during later development, verification and documentation work. The tools assisted with reviewing designs and code, checking requirements, identifying possible omissions and edge cases, suggesting small Python snippets and test ideas, debugging and organizing documentation.

AI output was treated as a draft. I remained responsible for deciding which suggestions were appropriate, integrating accepted changes, checking them against the project requirements and running tests. I did not provide passwords, tokens or real personal data to AI tools.

### A concrete AI mistake and how I found it

During a later experiment with an additional API endpoint, a ChatGPT-provided file-editing command inserted the literal characters `\n` into `app/routers/api.py` instead of creating a newline. Python reported a `SyntaxError` during test collection. I identified the problem by running `py_compile` and `pytest`, corrected the malformed edit, and reran the backend suite, which reported 298 passing tests. After evaluating whether that experimental endpoint was required for my assigned work, I removed the unnecessary change rather than including it in the project.

## 6. Summary

My contribution covered the security architecture and its implementation over the project period, not only PR #25. The Git history shows 14 individual commits authored under my GitHub email between 5 November and 4 December 2026, plus a separate merge commit for PR #28. The main technical outcomes were the documented security design, centralized permission matrix, parent-controlled child account access, child spending limits, authentication and session handling, invitation/security integration and CI checks.

The strongest evidence is the linked commit history, the implementation files under `app/`, the corresponding requirements in `docs/`, the passing test and CI results, and the merged security pull request.
