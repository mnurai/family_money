# 08 — Requirements Traceability Matrix

| | |
|---|---|
| **Document owner** | Nuray Mukhambet — Systems Analysis & Requirements |
| **Version** | 1.9 |
| **Date** | 2026-12-04 |

The matrix links every requirement to the use case and user story it comes from, the business rules and data it depends on, the team member who implements it and the test that verifies it. **Test case IDs are reserved here; the Testing role fills in the test details and the Status column.**

## Team roles

| Member | Role | Abbreviation in matrix |
|---|---|---|
| Nuray Mukhambet | Systems Analysis & Requirements; Frontend (web app) | **SA** |
| Nuradin Alinur | Architecture & Security | **AS** |
| Gulnaz Bekturgan | Data & Database | **DB** |
| Daniyarbekov Kairat | Testing, Analytics & Integration | **TI** |
| Myrzakhanova Aziza | Application & Development (backend) | **AD** |

**Frontend:** Nuray Mukhambet (SA) built the web app in `frontend/`, the screens for every requirement in this matrix. Where "Implemented by" does not name SA, it lists who builds the server side; the screens are always SA (frontend).

## Functional requirements

| Req | Short name | Pri | Use case | User story | Business rules | Entities | Implemented by | Test case | Status |
|---|---|:-:|---|---|---|---|---|---|---|
| FR-01 | Register | M | UC-01 | US-01 | — | USER | AD, AS | TC-01 | ✅ |
| FR-02 | Log in / out | M | UC-01 | US-02 | — | USER | AD, AS | TC-02 | ✅ |
| FR-03 | Admin-generated password-reset link | S | UC-12 | US-20 | — | USER, AUDIT_LOG | SA (frontend and API) | TC-03 | ✅ |
| FR-04 | Edit profile | S | — | US-21 | — | USER | AD | TC-04 | ⬜ |
| FR-05 | Create family | M | UC-01 | US-03 | BR-17, BR-18 | FAMILY, FAMILY_MEMBER | AD, DB | TC-05 | 🟨 |
| FR-06 | Invite member (copyable link) | M | UC-02 | US-04 | BR-19 | INVITATION | AD | TC-06 | ✅ |
| FR-07 | Accept / decline invitation | M | UC-02 | US-04 | BR-17, BR-19 | INVITATION, FAMILY_MEMBER | AD | TC-07 | 🟨 |
| FR-08 | Change role / remove member | S | — | US-05 | BR-18, BR-20 | FAMILY_MEMBER | AD, AS | TC-08 | 🟨 |
| FR-09 | Transfer ownership | C | — | US-22 | BR-18 | FAMILY_MEMBER | AD | TC-09 | ⬜ |
| FR-10 | Create account | M | UC-03 | US-06 | BR-24 | ACCOUNT | AD, DB | TC-10 | ✅ |
| FR-11 | Calculate balances | M | UC-03 | US-06, US-07 | BR-07, BR-13 | ACCOUNT, TRANSACTION | DB, AD | TC-11 | ✅ |
| FR-12 | Edit / archive account | S | UC-03 | — | BR-21 | ACCOUNT | AD | TC-12 | 🟨 |
| FR-13 | Share account with child | S | UC-03 | US-07 | BR-10 | ACCOUNT_ACCESS | AD, AS | TC-13 | ✅ |
| FR-14 | Default categories | M | UC-01 | US-03 | BR-22 | CATEGORY | DB | TC-14 | ⬜ |
| FR-15 | Custom categories | S | — | US-23 | BR-22, BR-23 | CATEGORY | AD | TC-15 | ⬜ |
| FR-16 | Record INCOME | M | UC-04 | US-09 | BR-01 – BR-03, BR-06, BR-09, BR-10, BR-28 | TRANSACTION | AD, DB | TC-16 | ✅ |
| FR-17 | Record EXPENSE | M | UC-04 | US-08 | BR-01, BR-02, BR-04, BR-06, BR-08 – BR-10 | TRANSACTION | AD, DB | TC-17 | ✅ |
| FR-18 | Record TRANSFER | M | UC-05 | US-10 | BR-01, BR-02, BR-05, BR-06, BR-08, BR-09 | TRANSACTION | AD, DB | TC-18 | ✅ |
| FR-19 | Validate transactions | M | UC-04, UC-05 | US-08 – US-10 | BR-01 – BR-10 | TRANSACTION | AD, DB | TC-19 | ✅ |
| FR-20 | Edit / delete transaction | M | UC-06 | US-11 | BR-11 | TRANSACTION, AUDIT_LOG | AD, AS | TC-20 | 🟨 |
| FR-21 | Filter / search transactions | M | UC-09 | US-12 | — | TRANSACTION | AD, DB | TC-21 | 🟨 |
| FR-22 | Define recurring rule | S | UC-11 | US-13 | BR-26 | RECURRING_RULE | AD | TC-22 | ⬜ |
| FR-23 | Run recurring rules | S | UC-11 | US-13 | BR-26 | RECURRING_RULE, TRANSACTION | AD, TI | TC-23 | ⬜ |
| FR-24 | Set budget | M | UC-07 | US-14 | BR-14 | BUDGET | AD, DB | TC-24 | 🟨 |
| FR-25 | Budget progress | M | UC-07 | US-14 | BR-15 | BUDGET, TRANSACTION | AD, DB | TC-25 | 🟨 |
| FR-26 | Budget alerts | S | UC-08 | US-15 | BR-16 | BUDGET, NOTIFICATION | AD | TC-26 | 🟨 |
| FR-27 | Copy budget to next month | C | UC-07 | US-24 | BR-14 | BUDGET | AD | TC-27 | ⬜ |
| FR-50 | Child monthly spending limit | S | UC-04 | US-33 | BR-02, BR-10, BR-36 | CHILD_SPENDING_LIMIT, TRANSACTION, FAMILY_MEMBER, AUDIT_LOG | AS, AD, DB | TC-50 | ✅ |
| FR-28 | Create savings goal | S | UC-10 | US-16 | BR-25 | SAVINGS_GOAL | AD | TC-28 | ⬜ |
| FR-29 | Goal progress | S | UC-10 | US-16 | BR-25 | SAVINGS_GOAL, ACCOUNT | AD | TC-29 | 🟨 |
| FR-30 | Monthly summary | M | UC-09 | US-17 | BR-12, BR-13 | TRANSACTION, ACCOUNT | AD, TI | TC-30 | 🟨 |
| FR-31 | Expenses by category | M | UC-09 | US-18 | BR-12 | TRANSACTION, CATEGORY | AD, TI | TC-31 | 🟨 |
| FR-32 | By member report | S | UC-09 | US-18 | BR-12 | TRANSACTION, FAMILY_MEMBER | AD, TI | TC-32 | ⬜ |
| FR-33 | Balance history | C | UC-09 | US-25 | BR-07 | TRANSACTION, ACCOUNT | AD, TI | TC-33 | ⬜ |
| FR-34 | CSV export | C | UC-09 | US-19 | — | TRANSACTION | AD, TI | TC-34 | ⬜ |
| FR-35 | In-app notifications | S | UC-08 | US-15 | — | NOTIFICATION | AD | TC-35 | 🟨 |
| FR-37 | Audit log | S | UC-06 | US-11 | BR-27 | AUDIT_LOG | AS, DB | TC-37 | 🟨 |
| FR-38 | View audit log | C | — | US-26 | BR-27 | AUDIT_LOG | AD | TC-38 | 🟨 |
| FR-39 | Block / unblock user | S | UC-12 | US-20 | — | USER, AUDIT_LOG | SA (frontend and API) | TC-39 | ✅ |
| FR-43 | Achievement badges | S | — | US-27 | BR-12, BR-13, BR-29, BR-30 | TRANSACTION, BUDGET, SAVINGS_GOAL | SA (frontend), AD | TC-43 | 🟨 |
| FR-44 | Savings-goal milestones | S | UC-10 | US-27 | BR-25, BR-29, BR-30 | SAVINGS_GOAL, ACCOUNT | SA (frontend), AD | TC-44 | 🟨 |
| FR-45 | Points and levels | S | — | US-28 | BR-29, BR-31 | TRANSACTION, BUDGET, SAVINGS_GOAL | SA (frontend), AD | TC-45 | 🟨 |
| FR-46 | Kids' savings challenge | S | — | US-29 | BR-10, BR-25, BR-32 | SAVINGS_CHALLENGE, ACCOUNT, ACCOUNT_ACCESS, NOTIFICATION | SA (frontend), AD, DB | TC-46 | 🟨 |
| FR-47 | Goal contributions per member | S | UC-10 | US-30 | BR-07, BR-13, BR-25, BR-33 | SAVINGS_GOAL, TRANSACTION, FAMILY_MEMBER | SA (frontend), AD | TC-47 | 🟨 |
| FR-48 | Family leaderboard | S | — | US-31 | BR-30, BR-31, BR-34 | FAMILY_MEMBER, TRANSACTION | SA (frontend), AD | TC-48 | 🟨 |
| FR-49 | Monthly family challenge | S | — | US-32 | BR-12, BR-13, BR-35 | FAMILY_CHALLENGE, TRANSACTION, ACCOUNT, NOTIFICATION | SA (frontend), AD, DB | TC-49 | 🟨 |

## Non-functional requirements

| Req | Short name | Pri | Responsible | Verification method | Test case | Status |
|---|---|:-:|---|---|---|---|
| NFR-01 | Password hashing | M | AS | Code review + DB inspection | TC-N01 | ✅ |
| NFR-02 | Server-side RBAC | M | AS, AD | API tests for every role in the permission matrix | TC-N02 | 🟨 |
| NFR-03 | Tenant isolation | M | AS, DB | API test: user A requests family B data → 403/404 | TC-N03 | ✅ |
| NFR-04 | HTTPS | S | AS | Deployment check | TC-N04 | 🟨 |
| NFR-05 | Session timeout | S | AS | Manual test | TC-N05 | ✅ |
| NFR-06 | Login lock-out | S | AS | Automated test | TC-N06 | ✅ |
| NFR-07 | Personal data compliance | S | AS, SA | Review of privacy notice | TC-N07 | 🟨 |
| NFR-08 | Decimal money type | M | DB | Schema review | TC-N08 | ✅ |
| NFR-09 | Atomic saves | M | DB, AD | Fault-injection test | TC-N09 | ✅ |
| NFR-10 | Daily backups | C | DB | Restore test | TC-N10 | ⬜ |
| NFR-11 | < 2 s response | S | TI, DB | Load test with 10 000 transactions | TC-N11 | ⬜ |
| NFR-12 | 50 concurrent users | C | TI | Load test | TC-N12 | ⬜ |
| NFR-13 | ≤ 3 screens / 30 s | M | AD, SA | Usability test with 3 users | TC-N13 | ⬜ |
| NFR-14 | Responsive UI | S | SA (frontend) | Test at 360 px, 768 px, 1440 px | TC-N14 | ⬜ |
| NFR-15 | Clear error messages | M | AD, SA | Review of all validation messages | TC-N15 | 🟨 |
| NFR-16 | Languages | S | SA (frontend) | Manual check | TC-N16 | ✅ |
| NFR-17 | Browser support | S | TI | Cross-browser test | TC-N17 | ⬜ |
| NFR-18 | ≥ 70 % test coverage | S | TI | Coverage report in CI | TC-N18 | ⬜ |
| NFR-19 | PR review | M | All | GitHub branch protection | TC-N19 | ❌ |
| NFR-20 | Money formatting | S | SA (frontend), AD | UI check | TC-N20 | ✅ |

**Status legend:** ⬜ not started · 🟨 in progress · ✅ passed · ❌ failed

## Test status (run of 2026-12-04)

Statuses above come from the automated test run on `main` at commit `1face95` (after PR #25 was merged): **298 backend tests** (`python -m pytest`) and **61 web app tests** (`cd frontend && npm test`), all passed. The same backend tests and the web app build also run in GitHub Actions on every pull request and on every push to `main` (`.github/workflows/ci.yml`, added in PR #25); the web app unit tests are not in CI yet. They were set by SA from that run; the Testing role (TI) confirms them and adds the manual test cases from doc 11.

**How a status was chosen**

- ✅ the main behaviour of the requirement is covered by passing automated tests of the real API or service layer (`app/`).
- 🟨 only partly covered: the web app works and has tests, but there is no API endpoint yet; or only the permission check (`app/services/permissions.py`) is tested; or only the reference model (`reference_fbt.py`) is tested; or only some of the sub-cases in doc 11.
- ⬜ no automated test yet.
- ❌ checked and not met.

**Limits of this run.** Backend tests use an in-memory SQLite database, not PostgreSQL, so the PostgreSQL constraints in `db/migrations/` are not tested yet. `tests/test_worked_example.py` checks the worked example (doc 06) against the reference model `reference_fbt.py`, not against the API. The web app runs on the in-browser demo API (`frontend/src/api/demoApi.ts`).

**Evidence**

| Req | Status | Tests that cover it | What is missing |
|---|:-:|---|---|
| FR-01 | ✅ | `tests/test_auth.py` `test_us01_*` | — |
| FR-02 | ✅ | `tests/test_auth.py` `test_us02_*` | — |
| FR-03 | ✅ | `tests/test_admin.py` `test_fr03_*`; `demoApi.test.ts` tc03.1 – tc03.5 | — |
| FR-05 | 🟨 | `test_permissions.py` `test_br17_*` | no create-family endpoint |
| FR-06 | ✅ | `tests/test_invitations.py` `test_fr06_*`, `test_br18_*`, `test_br19_*`; `demoApi.test.ts` br19 | — |
| FR-07 | 🟨 | `tests/test_invitations.py` `test_fr07_*`, `test_br17_*` (accept, decline, link works once, expired link refused) | US-04.2: no API endpoint shows a logged-in user their pending invitation without the link |
| FR-08 | 🟨 | `test_permissions.py` `test_only_owner_manages_members`; `test_auth.py` `test_us04_*`, `test_nfr02_a_removed_member_has_no_family` | no member-management endpoint |
| FR-10 | ✅ | `tests/test_accounts_api.py` `test_us06_*` | — |
| FR-11 | ✅ | `test_accounts_api.py` `test_br07_*`, `test_br13_*`; `test_transactions.py` `test_worked_example_balances` | — |
| FR-12 | 🟨 | `test_permissions.py` (Adult cannot archive); `demoApi.test.ts` br21 | no edit/archive endpoint |
| FR-13 | ✅ | `tests/test_child_access.py` `test_fr13_*` | — |
| FR-16 – FR-19 | ✅ | `tests/test_transactions.py` `test_br01_*` – `test_br10_*`; `test_accounts_api.py` `test_us08_*`; `test_permissions.py` `test_br10_*` | — |
| FR-20 | 🟨 | `test_permissions.py` `test_br11_*`; `demoApi.test.ts` br11 | no edit/delete endpoint |
| FR-21 | 🟨 | `test_accounts_api.py` (list, Child sees shared accounts only) | no filter or search on `GET /transactions` |
| FR-24, FR-25 | 🟨 | `test_worked_example.py` `test_fr25_*`, `test_br15_*` (reference model); `demoApi.test.ts` worked example | no budget endpoint |
| FR-26 | 🟨 | `test_worked_example.py` `test_br16_*` (reference model); `demoApi.test.ts` br16 | not in the API (`app/services/transactions.py` TODO UC-08) |
| FR-29 | 🟨 | `achievements.test.ts` fr44 (milestones of goal progress) | no goal endpoint |
| FR-30, FR-31 | 🟨 | `test_accounts_api.py` `test_br12_*`, `test_br13_*`; `test_worked_example.py` `test_br12_*` (reference model) | no report endpoints |
| FR-35 | 🟨 | `demoApi.test.ts` br16; `i18n.test.ts` `test_fr35_*` | no notification endpoint |
| FR-37 | 🟨 | `test_transactions.py` `test_nfr09_transaction_saved_with_audit_entry`; `test_fr37_*` in `test_accounts_api.py`, `test_child_access.py`, `test_child_limits.py`, `test_invitations.py` | append-only (BR-27) not tested |
| FR-38 | 🟨 | `test_permissions.py` `test_audit_log_*`, `test_adult_and_child_cannot_view_audit_log` | no audit-log endpoint |
| FR-39 | ✅ | `tests/test_admin.py` `test_fr39_*`, `test_uc12_*`; `test_auth.py` `test_fr39_*` | — |
| FR-43 – FR-49 | 🟨 | `achievements.test.ts`, `saveTogether.test.ts`, `demoApi.test.ts` (fr43 – fr49, br29 – br35) | web app only, no API |
| FR-50 | ✅ | `tests/test_child_limits.py` (`test_br36_*`, `test_us33_*`, `test_fr50_*`) | — |
| NFR-01 | ✅ | `test_auth.py` `test_nfr01_*` (Argon2) | — |
| NFR-02 | 🟨 | `test_permissions.py` (every matrix row); `test_auth.py`, `test_accounts_api.py`, `test_child_access.py`, `test_invitations.py`, `test_security_http.py` `test_nfr02_*` | API tests only for endpoints that exist |
| NFR-03 | ✅ | `test_nfr03_*` in `test_accounts_api.py`, `test_auth.py`, `test_child_access.py`, `test_child_limits.py`, `test_invitations.py` | — |
| NFR-04 | 🟨 | `test_security_http.py` `test_nfr04_*` (security headers; HSTS only over HTTPS) | deployment check that the site is served only over HTTPS |
| NFR-05 | ✅ | `test_auth.py` `test_nfr05_*` (valid at 29 min, refused at 31) | — |
| NFR-06 | ✅ | `test_auth.py` `test_nfr06_*` (lock-out per account); `test_security_http.py` `test_nfr06_*` (limit per IP address) | — |
| NFR-07 | 🟨 | `test_auth.py` `test_nfr07_privacy_notice_must_be_accepted` | review of the notice text |
| NFR-08 | ✅ | `numeric(14,2)` in `db/migrations/V1__init_schema.sql`, no float columns; `test_worked_example.py` `test_nfr08_*`; `test_accounts_api.py` `test_nfr08_*` | — |
| NFR-09 | ✅ | `test_transactions.py` `test_nfr09_*` | not yet on PostgreSQL |
| NFR-15 | 🟨 | `money.test.ts` (use case message); `i18n.test.ts` `test_nfr15_*` | review of all messages |
| NFR-16 | ✅ | `i18n.test.ts` `test_nfr16_*` | — |
| NFR-18 | ⬜ | — | no coverage report yet: CI runs the tests but `pytest-cov` is not installed |
| NFR-19 | ❌ | GitHub: `main` has no branch protection (checked 2026-12-04, after CI was added) | turn on "require a pull request with 1 approval" for `main` and make the CI checks required |
| NFR-20 | ✅ | `money.test.ts` formatMoney; `i18n.test.ts` `test_nfr20_*` | — |

Rows not listed are ⬜: no automated test yet.

## Coverage check

- Every Must requirement has at least one use case or user story ✅
- Every use case is linked to at least one requirement ✅
- FR-36 (email) is Won't in v1 (D-3) and is not traced
- Every business rule BR-01 – BR-36 is referenced by at least one requirement ✅
- Every entity in the data dictionary is used by at least one requirement ✅
