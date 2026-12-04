# AI Usage

How the team used AI tools in this project, for what, and what we checked or changed ourselves.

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
| ChatGPT (OpenAI) | `NuradinAlinurKBTU` | Development assistance, code suggestions, debugging support and documentation drafting for Security & Architecture tasks. |
| Claude (Anthropic) | `NuradinAlinurKBTU` | Earlier architecture and backend work: reviewing designs, checking requirements, finding missing cases and suggesting small Python snippets and tests. |
| Claude (claude.ai chat) | `kairat092006-cmd` | Code of the Telegram bot and its tests, draft of the test cases, commands for running and fixing the bot |

## By member

### `mnurai` (24B031895) — Systems Analysis & Requirements; Frontend

I used **Claude Code** in several sessions on 6, 13 – 20 and 30 November and on 3 – 4 December. The table lists every piece of my work and whether AI was used. The numbers of tests come from the runs recorded in those sessions and in the pull-request descriptions.

**Where AI was used**

| Work | Pull request | What the AI did | What I decided, checked or changed |
|---|---|---|---|
| First requirements documents (docs 01 – 09, diagrams) and aligning doc 10 | #1, #3 (5 Nov) | **No AI.** I did not use Claude Code or any AI chat for these | I wrote the documents and made decisions D-1 – D-4 with the team |
| Checking the repository and the docs; resolving the test-plan findings I-1 – I-13 (doc 11 §10) | #5, #6 (6 Nov) | Read the repo and the docs, listed inconsistencies, drafted the doc changes | I chose the answers to the open questions; I asked the AI to compare MySQL and PostgreSQL, and the team kept PostgreSQL (D-4) |
| Fixing Aziza's PR "record income, expenses and transfers" | #4 (6 Nov) | Fixed the review points in my name: saving transactions and BR-03 – BR-10 | I asked for the fix and merged after the tests passed |
| The web app: all main screens on a demo API | #8 (6 Nov) | I first asked it to follow our Figma prototype, then decided against it and asked it to design the screens itself. It wrote the React app, the demo API and the tests | I chose the approach; the build and the frontend tests passed before the PR |
| Gamification: badges, levels, kids' savings challenges | #12 (13 Nov) | The teacher asked for gamification. The AI listed options; I picked several. It wrote the requirements (FR-43 – FR-46, BR-29 – BR-32) and the code and tests | I chose which features to build; `npm test` and `npm run build` passed |
| Frontend ownership in the docs (v1.6) | #14 (20 Nov) | Updated the role lines in README, CLAUDE.md, docs 08 and 10 and the frontend README | I asked for it because the docs did not show that I built the frontend |
| Telegram bot: committed bot token removed, `.env.example` | #17 (20 Nov) | Found the committed `env` file with a real token, removed it, added `.env.example`, `.gitignore` rules and a note in `bot/README.md`; ran the bot tests (14 passed) | The token is still in git history; Kairat revoked it in @BotFather on 4 December |
| Shared goals, family leaderboard, monthly family challenge | #18 (20 Nov) | Wrote FR-47 – FR-49, BR-33 – BR-35 and the code and tests | I chose these from the gamification options; tests and build passed |
| Reviewing teammates' pull requests | #2, #7, #9, #10, #11, #13, #15, #16 | Helped me check them: read the changes, ran their tests and drafted review comments | I decided what to post and whether to approve: 12 reviews on 8 PRs |
| Kazakh, Russian and English interface | #19 (30 Nov) | Built the translation system and all three languages; brought back the Telegram page that had been deleted | I asked for the feature; `npm test` and the type check passed |
| Repository clean-up: pytest did not run, 56 backend tests had been deleted | #20 (30 Nov) | Found why `python -m pytest` failed, restored the deleted tests, moved stray files into `docs/`, `scripts/`, `tests/` | I asked to check that my work is visible and the repo is clean; 140 backend tests passed after the fix |
| Review points on Aziza's API and Nuradin's child spending limit | #11, #15 (30 Nov) | Fixed the review points in my name (cookie auth on accounts and transactions; child limit) and documented FR-50, BR-36, US-33 (v1.9) | Merged after the backend tests passed |
| Admin panel: block / unblock users, password-reset links (FR-03, FR-39) | #21 (3 Dec) | Wrote the API, the admin screen, the reset page, the translations and the tests from UC-12, US-20 and doc 11 | 263 backend tests pass (23 new); I checked block, unblock and a reset link in the browser in English and Russian. Three decisions the docs did not cover were written into docs 04, 05 and 07 |
| Demo-data bug: a test failed on the 1st – 4th of each month | #23 (3 Dec) | Found the cause and fixed the seed; added a test with a fixed date | The new test fails on the old code and passes on the fix; 57 of 57 frontend tests pass |
| End-term documents: README, aim and objectives, competitors and SWOT, this file, `seed/`, `.env.example` | #22 (3 Dec) | Drafted them from docs 01 – 03, the code, git history and my session history | I gave the team data (IDs, lecture time, team number); every FR / NFR / BR ID was checked against doc 03. Competitor features re-checked on the official sites on 4 December |
| Removing Claude from the contributor list | — (3 Dec) | Rewrote the messages of 4 commits on `main` to remove "Co-Authored-By: Claude" and cleaned 4 PR descriptions. File contents did not change | I asked for it. This file is where the AI work is disclosed instead |
| Review and fix of Nuradin's PR "Security & Architecture" | #25 (4 Dec) | Ran the tests and checked the Child view in the browser; found that hiding the Transactions screen from a Child breaks BR-10. After my review it fixed this in his branch (commit `9dd239c`) and merged `main` into it, keeping every member's section of this file | I requested changes, asked for the fix, and approved and merged after CI passed (298 backend and 61 web app tests) |
| Test status in the traceability matrix (doc 08 v1.9) | #28 (4 Dec) | Ran all tests, set the status of each requirement from them and wrote the "Test status" section; updated it after #25 was merged | I chose the rules for each status; checked that `main` has no branch protection (NFR-19 ❌). Result: 21 ✅, 26 🟨, 18 ⬜, 1 ❌ |
| Competitor analysis out of draft; Tools table clean-up | #29 (4 Dec) | Removed the draft label, updated the date and the change log | I re-checked the competitor details on the official sites myself |
| End-term group report and my individual report (PDF, not in the repository) | — (4 Dec) | Filled both templates from docs 01 – 13, the code, git history and test runs; rendered the diagrams and took screenshots of the app | I gave the facts (IDs, roles, decisions) and checked every link and number. Teammates' AI use in the group report is taken from their own sections of this file |

**What AI was not used for:** choosing what to build and in which order, the decisions D-1 – D-4, the choice of gamification features, which review comments to post and which pull requests to approve. The first requirements documents and diagrams (#1, #3) were written without any AI tool.

**Mistakes the AI made and how I found them**

1. **Co-author lines.** I told Claude Code not to add itself as a co-author, but 4 commits (#12, #14, #17, #18) still ended with "Co-Authored-By: Claude". I noticed it because GitHub listed Claude as a contributor. The lines were removed on 3 December.
2. **Demo data in the future.** The demo seed it wrote in #8 gave some records a time later than "now" on the 1st – 4th of a month, so an old notification stayed on top and a test failed on 3 December. Fixed in #23 with a test that freezes the date.
3. **Silent failure.** In the first version of the admin panel, switching to a blocked demo user logged the admin out without any message. Found when checking the screen in the browser; fixed before #21 was opened.

### `NuradinAlinurKBTU` — Architecture & Security

I was responsible for Architecture & Security throughout the project. My work started with the initial security architecture and continued through role-based access control, child account restrictions, authentication, sessions, invitation integration and HTTP security improvements.

I used Claude (Anthropic) during the earlier development work in November and ChatGPT (OpenAI) during later development, verification and documentation. AI tools were used as supporting assistants for reviewing code, checking requirements, identifying missing cases, suggesting small code snippets and helping with tests. I remained responsible for the implementation, technical decisions and verification.

**Where AI was used**

| Work | Evidence (commit / PR) | What the AI contributed | What I decided, checked or changed |
|---|---|---|---|
| Architecture and security design | `16cf165` (5 Nov) | Claude helped review architecture and security requirements, check the token design and identify possible omissions. It also suggested small technical examples. | I prepared the architecture and security documentation and checked it against NFR-01–NFR-07, FR-03 and FR-06. |
| Permission matrix as code | `d32c53f`, `e98c608` (6 Nov) | Claude helped review role/action combinations, identify missing permission cases and suggest small Python code snippets and test ideas. | I implemented and refined the permission matrix for OWNER, ADULT, CHILD and ADMIN, following NFR-02, BR-10, BR-11 and BR-13. |
| Parent control of child account access | `2685889`, `0f83499`, `0401854` (13 Nov) | Claude helped review the `require()` permission flow, family/account restrictions and edge cases involving accounts not shared with a child. | I implemented child account access restrictions, refined permission checks and clarified the purpose of `require()`, following FR-13, NFR-02 and BR-10. |
| Monthly spending limit for a child | `218b4bd` (20 Nov) | Claude helped check validation logic, monthly-limit conditions and possible edge cases, and suggested small code and test examples. | I implemented the Owner-controlled monthly spending limit and its enforcement when a child records an expense, following FR-50 and related business rules. |
| Registration, login, lock-out and sessions | `225a95d` (20 Nov) | Claude helped review authentication logic and suggest implementation approaches for password verification, failed-login handling and session expiry. | I implemented registration, login, lock-out after five failed attempts and 30-minute sessions, following NFR-01, NFR-05 and NFR-06. |
| Invitation integration and HTTP security | PR #25, `1ff482b` (3 Dec) | ChatGPT helped review implementation options, suggest code improvements and check security-related logic. | I integrated invitation functionality and security improvements into the existing application and checked them against the project requirements. |
| Security documentation and AI disclosure | PR #25, `aaff017`, `b731e69`, `448a3fa` | ChatGPT helped organize technical explanations, review documentation drafts and prepare verification notes. | I checked the documentation against the actual implementation, commits and test results. |
| Continuous integration | PR #25, `2be378a` (4 Dec) | ChatGPT helped prepare the GitHub Actions workflow for backend tests and frontend build checks. | I reviewed the workflow and verified that all four GitHub Actions checks passed. |
| Personal contribution report | `7f7fb3e` (4 Dec) | ChatGPT helped organize my contribution history and explain the technical work. | I checked the report against my Git history and corrected claims that were not supported by my actual contributions. |

**What AI was not used for:** deciding my assigned role, independently choosing the project's requirements and priorities, making final architecture decisions, approving my own changes or replacing my responsibility for implementation and testing. I made the final technical decisions and checked the code against the requirements in `docs/`. I did not provide passwords, tokens or real personal data to AI tools.

**Mistakes made by AI and how I found them**

During a later experiment with an additional API endpoint, ChatGPT suggested a file-editing command that inserted the literal characters `\n` into `app/routers/api.py` instead of creating a newline. Python reported a `SyntaxError` during test collection. I identified the problem using `py_compile` and `pytest`, corrected the malformed edit and reran the backend suite: 298 tests passed. After reviewing whether the experimental endpoint was necessary for my assigned work, I removed the unnecessary change rather than adding it to the project.

**Verification and responsibility**

- Backend tests: 298 passed.
- Frontend production build: successful.
- npm dependency audit: 0 vulnerabilities.
- PostgreSQL migrations V1–V5: applied successfully to the isolated local test database `fbt_test`.
- Local API checks: health endpoint, registration, session cookie and authenticated `/auth/me`.
- GitHub Actions: all four CI checks passed.
- PR #25: invitation integration, HTTP security improvements, documentation and CI.

AI tools assisted with development and review, but I was responsible for understanding the requirements, deciding which suggestions to accept, integrating the changes and checking the final results.

### `gulyakrutaya` — Data & Database

| Work | PR | What AI did | What I decided, checked or fixed |
|---|---|---|---|
| Moved the database script from MySQL to PostgreSQL (V1, V3) | #9, #13 | Helped with syntax that is different in MySQL and PostgreSQL, for example `AUTO_INCREMENT` → `SERIAL`, `DATETIME` → `TIMESTAMPTZ` | I wrote the first version myself, in MySQL. I checked every line after the move and compared it with the requirements in `docs/` (including `07-data-dictionary.md`) |
| Fixed the id counters after the seed data (V2) | #9, #13 | AI was not used | I found the problem myself: new users got id 1 again. I understood that the seed data sets ids by hand and the counters do not move, and I wrote V2 with `setval()` |
| Ran the project on my computer and tested the database connection (no PR) | — | Claude gave step-by-step commands: starting the backend, setting `DATABASE_URL` and `SESSION_SECRET`, and help with Git errors | I ran every step myself. I checked in pgAdmin that new users really are saved in the database |

AI was not used for: the table structure, the relations and the database rules (ENUM types, CHECK constraints). I made them myself from the documents in `docs/`. AI helped only with PostgreSQL syntax.

### `kairat092006-cmd` (24B031729) — Testing, Analytics & Integration

I used **Claude** (claude.ai chat, not Claude Code) for the Telegram alert bot and for drafting the test cases. The table lists my work and where AI was involved.

| Work | PR | What the AI did | What I decided, checked or fixed |
|---|---|---|---|
| Telegram alert bot: `bot/alerts.py`, bot setup, chat link code, tests `tests/test_bot_alerts.py` | No PR; commit [`6807652`](https://github.com/mnurai/family_money/commit/6807652) (19 Nov) | Claude wrote the bot code: the alert rules (transaction over 50 000 ₸, low balance), linking a chat with a one-time code, and the tests | I defined what the bot must do. I created the bot with @BotFather, installed and ran it on my own Mac, and sent every error from the terminal back to Claude until the bot connected to Telegram |
| Test cases TC-01 … TC-39 and TC-N01 … TC-N20 (`docs/11-test-plan-and-test-cases.md`), the worked example as the first automated test, statuses in `docs/08` | No PR; commit [`af5feaa`](https://github.com/mnurai/family_money/commit/af5feaa) (6 Nov) | Claude drafted the test cases from documents 01–10 at my request | I asked for the test cases to fill the IDs reserved in doc 08, and I committed the result. Later I marked FR-03 and FR-39 as passed in doc 08 after the admin-panel tests passed |

**What AI was not used for:** creating the bot account in Telegram, keeping the token in a local `.env` file, installing the packages, running the bot on my own computer, reading the errors, and presenting the work. The decisions about what the bot should do were mine.

**Mistake the AI made and how I found it:** the first version of the bot did not answer on my Mac. The terminal printed `getUpdates failed: URLError` every few seconds. I sent the logs to Claude. The cause was that Python on macOS had no trusted SSL certificates, and the bot used a client without them. Claude changed the client to use the `certifi` certificates and to show the real reason of an error. After that the bot started without warnings.

### `azizamyrzakhanova24` (24B031912) — Application & Development (Backend)

I used **AI (Claude / ChatGPT)** during the development of the backend API, transaction business logic, security authentication, and cloud server integration. The table lists every piece of my core work based on my commits, and where AI was involved.

**Where AI was used**

| Work | Commit / PR | What the AI did | What I decided, checked or changed |
|---|---|---|---|
| Financial Business Logic (`transactions.py`) | `76e402a`, #4 (6 Nov) | Wrote basic database CRUD templates for account changes | The AI broke financial statistics by treating transfers as expenses. I manually rewrote the engine to execute atomic dual-balance updates without creating false expense records (BR-03 – BR-10, BR-12) |
| Auth, accounts, and FastAPI frontend integration | `ad2e711` (13 Nov) | Provided generic dependency blocks for token validation and API routing | The AI's code caused hard server crashes. I rewrote the auth logic to cleanly return `401 Unauthorized` and enforced NFR-03 so users strictly access only their own family group |
| Backend architecture & Render deployment prep | `61692c4`, `9f28b57` (20 Nov) | Suggested standard FastAPI project structures and required web server packages | I decided to restructure the repository by moving backend files into a root `app` package and manually adding `uvicorn` to `requirements.txt` to enable cloud deployment |
| Cross-Origin Integration (CORS) for live server | `073f617` (27 Nov) | Provided setup snippets for `CORSMiddleware` | Configured the exact origins and headers needed to connect our React frontend to the live Render backend, manually debugging preflight `OPTIONS` requests |

**What AI was not used for:** Manual testing of the API endpoints via Swagger UI (`/docs`), verifying the mathematical accuracy of balance updates directly in the database, setting up the repository environment (`git stash`, resolving merge conflicts), and debugging CORS network payloads in browser developer tools.

**Mistakes the AI made and how I found them**

1. **Treating transfers as expenses.** The AI's initial CRUD logic treated an internal transfer as two disconnected operations (one withdrawal and one deposit), which distorted family expense statistics. I caught this during testing and rewrote it as a single transfer operation that updates both account balances simultaneously (BR-12).
2. **Generic authentication blocks.** The AI suggested blocking unauthorized requests with a rigid dependency that triggered 500 Internal Server Errors and CORS failures in the browser. I adapted the dependency to our permission flow so the frontend cleanly receives the correct authorization status.
