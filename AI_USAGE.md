# AI Usage

How the team used AI tools in this project, for what, and what we checked or changed ourselves.

> **Draft.** Each member fills in their own section. Write only what you actually did; "we did not use AI for X" is a valid answer. Replace every `TODO` before submission.

## Rules

- AI output is a draft. A person reads it, runs it and is responsible for it before it goes into a pull request.
- The requirements in `docs/` are the source of truth. When AI output contradicted them, we changed the output, not the docs. Docs changes go through the Systems Analysis owner with a change-log entry (`docs/README.md`).
- Pull requests should be reviewed by another team member before merging (NFR-19).
- We never paste passwords, tokens or real personal data into an AI tool. The demo data uses invented people (doc 02 §4).
- `CLAUDE.md` in the repository root holds the project rules for the AI coding assistant: transaction types, money as decimals, access rules, no email, test naming.

## Tools

| Tool | Who used it | Used for |
|---|---|---|
| Claude Code (Anthropic), in the terminal and the desktop app | `mnurai` | Web app code and tests, documentation drafts, reviewing pull requests, repository clean-up (details below) |
| ChatGPT (OpenAI), this conversation | `NuradinAlinurKBTU` | Backend review, integration of invitation and HTTP-hardening work, test additions, and drafting security/demo documentation (details below) |

## By member

### `mnurai` (24B031895) — Systems Analysis & Requirements; Frontend

I used **Claude Code** in several sessions on 6, 13 – 20 and 30 November and on 3 December. The table lists every piece of my work and whether AI was used. The numbers of tests come from the runs recorded in those sessions and in the pull-request descriptions.

**Where AI was used**

| Work | Pull request | What the AI did | What I decided, checked or changed |
|---|---|---|---|
| First requirements documents (docs 01 – 09, diagrams) and aligning doc 10 | #1, #3 (5 Nov) | **No AI.** I did not use Claude Code or any AI chat for these | I wrote the documents and made decisions D-1 – D-4 with the team |
| Checking the repository and the docs; resolving the test-plan findings I-1 – I-13 (doc 11 §10) | #5, #6 (6 Nov) | Read the repo and the docs, listed inconsistencies, drafted the doc changes | I chose the answers to the open questions; I asked the AI to compare MySQL and PostgreSQL, and the team kept PostgreSQL (D-4) |
| Fixing Aziza's PR "record income, expenses and transfers" | #4 (6 Nov) | Fixed the review points in my name: saving transactions and BR-03 – BR-10 | I asked for the fix and merged after the tests passed |
| The web app: all main screens on a demo API | #8 (6 Nov) | I first asked it to follow our Figma prototype, then decided against it and asked it to design the screens itself. It wrote the React app, the demo API and the tests | I chose the approach; the build and the frontend tests passed before the PR |
| Gamification: badges, levels, kids' savings challenges | #12 (13 Nov) | The teacher asked for gamification. The AI listed options; I picked several. It wrote the requirements (FR-43 – FR-46, BR-29 – BR-32) and the code and tests | I chose which features to build; `npm test` and `npm run build` passed |
| Frontend ownership in the docs (v1.6) | #14 (20 Nov) | Updated the role lines in README, CLAUDE.md, docs 08 and 10 and the frontend README | I asked for it because the docs did not show that I built the frontend |
| Telegram bot: committed bot token removed, `.env.example` | #17 (20 Nov) | Found the committed `env` file with a real token, removed it, added `.env.example`, `.gitignore` rules and a note in `bot/README.md`; ran the bot tests (14 passed) | The token itself is still in git history. TODO: confirm it was revoked in @BotFather |
| Shared goals, family leaderboard, monthly family challenge | #18 (20 Nov) | Wrote FR-47 – FR-49, BR-33 – BR-35 and the code and tests | I chose these from the gamification options; tests and build passed |
| Reviewing teammates' pull requests | #2, #7, #9, #10, #11, #13, #15, #16 | Helped me check them: read the changes, ran their tests and drafted review comments | I decided what to post and whether to approve: 12 reviews on 8 PRs |
| Kazakh, Russian and English interface | #19 (30 Nov) | Built the translation system and all three languages; brought back the Telegram page that had been deleted | I asked for the feature; `npm test` and the type check passed |
| Repository clean-up: pytest did not run, 56 backend tests had been deleted | #20 (30 Nov) | Found why `python -m pytest` failed, restored the deleted tests, moved stray files into `docs/`, `scripts/`, `tests/` | I asked to check that my work is visible and the repo is clean; 140 backend tests passed after the fix |
| Review points on Aziza's API and Nuradin's child spending limit | #11, #15 (30 Nov) | Fixed the review points in my name (cookie auth on accounts and transactions; child limit) and documented FR-50, BR-36, US-33 (v1.9) | Merged after the backend tests passed |
| Admin panel: block / unblock users, password-reset links (FR-03, FR-39) | #21 (3 Dec) | Wrote the API, the admin screen, the reset page, the translations and the tests from UC-12, US-20 and doc 11 | 263 backend tests pass (23 new); I checked block, unblock and a reset link in the browser in English and Russian. Three decisions the docs did not cover were written into docs 04, 05 and 07 |
| Demo-data bug: a test failed on the 1st – 4th of each month | #23 (3 Dec) | Found the cause and fixed the seed; added a test with a fixed date | The new test fails on the old code and passes on the fix; 57 of 57 frontend tests pass |
| End-term documents: README, aim and objectives, competitors and SWOT, this file, `seed/`, `.env.example` | #22 (3 Dec) | Drafted them from docs 01 – 03, the code, git history and my session history | I gave the team data (IDs, lecture time, team number); every FR / NFR / BR ID was checked against doc 03. Competitor features still to be re-checked on the official sites |
| Removing Claude from the contributor list | — (3 Dec) | Rewrote the messages of 4 commits on `main` to remove "Co-Authored-By: Claude" and cleaned 4 PR descriptions. File contents did not change | I asked for it. This file is where the AI work is disclosed instead |

**What AI was not used for:** choosing what to build and in which order, the decisions D-1 – D-4, the choice of gamification features, which review comments to post and which pull requests to approve. The first requirements documents and diagrams (#1, #3) were written without any AI tool.

**Mistakes the AI made and how I found them**

1. **Co-author lines.** I told Claude Code not to add itself as a co-author, but 4 commits (#12, #14, #17, #18) still ended with "Co-Authored-By: Claude". I noticed it because GitHub listed Claude as a contributor. The lines were removed on 3 December.
2. **Demo data in the future.** The demo seed it wrote in #8 gave some records a time later than "now" on the 1st – 4th of a month, so an old notification stayed on top and a test failed on 3 December. Fixed in #23 with a test that freezes the date.
3. **Silent failure.** In the first version of the admin panel, switching to a blocked demo user logged the admin out without any message. Found when checking the screen in the browser; fixed before #21 was opened.

### `NuradinAlinurKBTU` — Architecture & Security

I used **ChatGPT (OpenAI)** in this conversation to review the complete project snapshot and the separate `fbt-update-v2.zip` feature snapshot, then to integrate and harden the invitation and HTTP-security work.

| Work | Pull request | What the AI helped with | What I must verify / decide |
|---|---|---|---|
| Review of the backend and security implementation | Not created yet | Compared the full project with the separate invitation/security files; checked the auth and permission integration; identified that the full snapshot did not yet include the invitation router or HTTP middleware | I reviewed the findings and must inspect the final diff before committing |
| Invitation feature integration (FR-06, FR-07, BR-17, BR-19) | Not created yet | Integrated invitation models, routes and service; added PostgreSQL enum mappings, owner/user row locking, expiry handling and a partial unique index migration | Run the migrations against the team's PostgreSQL database and verify invitation flows in the actual deployment |
| HTTP hardening and child-facing demo restrictions (NFR-04, NFR-06, BR-10) | Not created yet | Integrated security headers and rate limiting; changed the limiter to a shared per-IP budget across protected endpoints, added inactive-key cleanup, clarified trusted-proxy requirements, and hid the family-wide transaction journal from the Child demo UI while preserving BR-10 scoped backend reads | Confirm production proxy configuration overwrites `X-Forwarded-For`; use Redis/shared storage if deploying multiple workers |
| Tests and documentation | Not created yet | Added invitation/security tests and updated architecture/security documentation and the migration list | Re-run backend tests after any local changes; check frontend/backend integration and the final demo |

**What I checked:** the integrated backend test suite passed locally: **295 passed**. This was a SQLite/unit-test run; it is not a PostgreSQL integration test and does not prove the frontend is connected to the backend.

**Limitations still to verify:** the ZIP snapshots do not contain `.git` history, so I could not verify Nuradin's branch names, commit SHAs or personal pull-request links. Add the real PR/commit links after checking GitHub; do not invent them. The team should also decide how to record privacy-notice acceptance (`privacy_accepted_at`, NFR-07), which remains an open point in the architecture document.

**AI output and responsibility:** I reviewed the suggested changes and used the test results as a check. I remain responsible for reading the final diff, running the PostgreSQL migrations, and making the commits/PR under my GitHub account.

### `gulyakrutaya` — Data & Database

TODO: tools, what for, what you checked or changed.

### `kairat092006-cmd` — Testing, Analytics & Integration

TODO: tools, what for, what you checked or changed.

### `azizamyrzakhanova24` — Application & Development

TODO: tools, what for, what you checked or changed.
