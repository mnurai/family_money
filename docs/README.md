# Family Budget Tracker — Analysis & Requirements

**Author:** Nuray Mukhambet — Systems Analysis & Requirements
**Course:** Basics of Information Systems · **Version:** 1.12 · **Date:** 2026-12-04

This folder contains the systems analysis of the Family Budget Tracker: what the system must do, for whom, under which rules, and with which data. All other parts of the project (architecture, database, application, tests) are built from these documents.

> **Key idea:** a *transaction* is any money movement — `INCOME`, `EXPENSE` or `TRANSFER`. Transfers between the family's own accounts change balances but are never counted as spending.

## Documents

| # | Document | Contents |
|---|---|---|
| 01 | [Vision and Scope](01-vision-and-scope.md) | Problem, goals, scope, transaction types, assumptions, resolved decisions D-1 – D-4 |
| 02 | [Stakeholders and Users](02-stakeholders-and-users.md) | Roles, permission matrix, personas |
| 03 | [Requirements Specification](03-requirements.md) | 46 functional (+ 4 Won't) and 20 non-functional requirements with MoSCoW priorities |
| 04 | [Use Cases](04-use-cases.md) | 12 use cases with main and alternative flows |
| 05 | [User Stories](05-user-stories.md) | 33 user stories with Given/When/Then acceptance criteria |
| 06 | [Business Rules](06-business-rules.md) | 36 rules + worked numeric example |
| 07 | [Data Dictionary](07-data-dictionary.md) | 16 entities, attributes, constraints, enums, sample data |
| 08 | [Traceability Matrix](08-traceability-matrix.md) | Requirement → use case → story → rule → entity → owner → test |
| 09 | [Glossary](09-glossary.md) | Definitions of all domain terms |
| 10 | [Architecture and Security](10-architecture-and-security.md) | Stack, RBAC, sessions, invitation and reset tokens (owner: Nuradin Alinur) |
| 11 | [Test Plan and Test Cases](11-test-plan-and-test-cases.md) | Test plan, test cases and analytics verification (owner: Daniyarbekov Kairat) |
| 12 | [Aim and Objectives](12-aim-and-objectives.md) | Aim of the project and nine measurable objectives O-1 – O-9, traced to goals, requirements and tests |
| 13 | [Competitor Analysis and SWOT](13-competitor-analysis-and-swot.md) | Alternatives families use today, feature comparison, SWOT and what it means for the project |

## Diagrams

GitHub renders these automatically (Mermaid).

| Diagram | File |
|---|---|
| Use case diagram | [diagrams/use-case-diagram.md](diagrams/use-case-diagram.md) |
| Context diagram (DFD level 0) | [diagrams/context-diagram-dfd0.md](diagrams/context-diagram-dfd0.md) |
| Data flow diagram level 1 | [diagrams/dfd-level1.md](diagrams/dfd-level1.md) |
| Activity diagram: record a transaction | [diagrams/activity-record-transaction.md](diagrams/activity-record-transaction.md) |
| State diagrams: invitation, budget, savings goal | [diagrams/state-diagrams.md](diagrams/state-diagrams.md) |
| Entity-relationship diagram | [diagrams/erd.md](diagrams/erd.md) |
| System architecture | [diagrams/architecture.md](diagrams/architecture.md) |

## How these documents feed the team

| Team member | Role | Uses from this folder |
|---|---|---|
| Nuradin Alinur | Architecture & Security | Permission matrix (02 §3), NFR-01 – NFR-07, DFD level 1 for component boundaries |
| Gulnaz Bekturgan | Data & Database | Data dictionary (07), ERD, business rules marked `DB` (06) |
| Daniyarbekov Kairat | Testing, Analytics & Integration | Acceptance criteria (05), worked example (06), test IDs in traceability matrix (08), report rules BR-12 – BR-13 |
| Myrzakhanova Aziza | Application & Development | Use cases (04), activity diagram, validation messages, user stories as GitHub Issues |
| Nuray Mukhambet | Frontend | Use cases (04) and user stories (05) for the screens, permission matrix (02 §3) for what each role sees, error messages (NFR-15), money format (NFR-20) |

## Change log

| Version | Date | Author | Change |
|---|---|---|---|
| 1.0 | 2026-11-05 | Nuray Mukhambet | First complete version for team review |
| 1.1 | 2026-11-05 | Nuray Mukhambet | Resolved open questions D-1 – D-4: refunds as INCOME (BR-28), no family total for children, in-app notifications only (FR-36 → Won't, invitation links, admin password reset), PostgreSQL |
| 1.2 | 2026-11-05 | Nuray Mukhambet | Added doc 10 v1.0 (Architecture & Security), aligned to v1.1: Child reports 🔸 own data, EXPIRED invitation status, UC-02 error message, FR-04 in known limit. Invitation token stored as SHA-256 hash (doc 07 v1.2); resend creates a new link (state diagram) |
| 1.3 | 2026-11-06 | Nuray Mukhambet | Resolved test-plan findings I-2, I-3, I-5 (doc 11 §10): login error text aligned with doc 10 (US-02.2); existing pending invitation gets a new link instead of the old one, which cannot be shown again (UC-02 3a, US-04.5); budget alerts go to Owner and Adults only (FR-26, US-15). Docs 03, 04, 05 → v1.2 |
| 1.4 | 2026-11-06 | Nuray Mukhambet | Resolved test-plan findings I-1, I-4, I-6, I-7, I-10, I-11, I-13 (doc 11 §10): password ≥ 8 with a letter and a digit (US-01.3, doc 10); a Child sees all transactions on shared accounts (BR-10, doc 02, UC-09, US-18, doc 10); scheduler idempotent with catch-up (BR-26, UC-11); one "exceeded" alert when both thresholds are crossed (BR-16, UC-08, US-15); CSV number format (US-19); new stories US-21 – US-26 for FR-04, FR-09, FR-15, FR-27, FR-33, FR-38 (doc 08, create_issues.sh). Docs 02, 06, 08 → v1.2; docs 04, 05 → v1.3 |
| 1.5 | 2026-11-13 | Nuray Mukhambet | Gamification, added at the course teacher's request: achievement badges (FR-43), savings-goal milestones (FR-44), points and levels (FR-45) and kids' savings challenges (FR-46), all Should; rules BR-29 (badges are derived, ended months only, transfers never count), BR-30 (family badges only for Owner and Adults), BR-31 (points and levels) and BR-32 (challenges); stories US-27 – US-29 in new epic E6; new entity SAVINGS_CHALLENGE (doc 07, ERD); permission-matrix rows for achievements and challenges. Docs 02, 03, 06, 07, 08 → v1.3; doc 05 → v1.4 |
| 1.6 | 2026-11-20 | Nuray Mukhambet | Team roles: Nuray Mukhambet also owns the frontend (web app in `frontend/`); Application & Development is the backend. Doc 08 → v1.4 (team roles, "SA (frontend)"), doc 10 §1 and §6 frontend stack confirmed (React + TypeScript + Vite) |
| 1.7 | 2026-11-20 | Nuray Mukhambet | Gamification, part 2: savings goals shared by several members with each member's contribution (FR-47, BR-33), family leaderboard visible to every member (FR-48, BR-34) and a monthly family savings challenge with the family badge "Saved together" (FR-49, BR-35); stories US-30 – US-32; new entity FAMILY_CHALLENGE (doc 07, ERD); permission-matrix rows. Docs 02, 03, 06, 07 → v1.4; docs 05, 08 → v1.5 |
| 1.8 | 2026-11-30 | Nuray Mukhambet | Web app in Kazakh, Russian and English (NFR-16, Could part done): language switch, translated error messages and notifications, system categories and dates; money format unchanged (NFR-20). Doc 08 → v1.6: NFR-14, NFR-16 and NFR-20 implemented by SA (frontend); NFR-20 also AD for server-side texts |
| 1.9 | 2026-11-30 | Nuray Mukhambet | Child monthly spending limit (PR #15): FR-50, BR-36, US-33, UC-04 alternative flow 5f with the error message, permission-matrix row (Owner only), new entity CHILD_SPENDING_LIMIT (doc 07, ERD) and audit entity type `CHILD_LIMIT`, traceability row TC-50, glossary term. Fixed the counts in doc 03 §4 and in this index (they were not updated for gamification). Decisions: Owner only; only expenses the child recorded count; income and refunds do not reduce the amount spent. Docs 02, 03, 06, 07 → v1.5; 04 → v1.4; 05 → v1.6; 08 → v1.7; 09 → v1.2 |
| 1.10 | 2026-12-03 | Nuray Mukhambet | End-term documents: aim and objectives (doc 12 v1.0, summarises doc 01 §1, §2, §4) and competitor analysis and SWOT (doc 13 v1.0 draft, competitor features to be re-checked before submission). Admin panel (FR-03, FR-39, PR #21): decisions written down: a system administrator cannot be blocked (UC-12 2c, US-20.6); the block reason is required and kept in the audit entry (UC-12 3a, US-20.5, doc 07); reset-link creation and use are audited as `UPDATE` (doc 07); reset page flow (UC-12 4a). Docs 04 → v1.5, 05 → v1.7, 07 → v1.6, 08 → v1.8 (FR-03, FR-39 in progress, implemented by SA) |
| 1.11 | 2026-12-04 | Nuray Mukhambet | Test status in the traceability matrix from the automated run on `main` at `1face95`, after PR #25 (298 backend + 61 web app tests, all passed): 21 requirements ✅, 26 🟨 (web app only, permission check only, reference model only, or some sub-cases missing), 18 ⬜, NFR-19 ❌ (`main` has no branch protection; CI runs but is not required). New section "Test status" in doc 08 with the rule for each status, the limits of the run (SQLite, reference model, demo API) and the tests behind every status. Doc 08 → v1.9 |
| 1.12 | 2026-12-04 | Nuray Mukhambet | Competitor analysis and SWOT: competitor details re-checked on the official sites, "draft" label and the "before submission" note removed. Doc 13 → v1.1 |


## Individual hand-in materials

- [Nuradin's personal contribution report](nuradin-personal-report.md)
- [Nuradin's five-minute demo checklist](nuradin-demo-checklist.md)
