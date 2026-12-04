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
| ChatGPT (OpenAI) | `NuradinAlinurKBTU` | Development assistance, code suggestions, debugging support and documentation drafting for Security & Architecture tasks. |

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
| Telegram bot: committed bot token removed, `.env.example` | #17 (20 Nov) | Found the committed `env` file with a real token, removed it, added `.env.example`, `.gitignore` rules and a note in `bot/README.md`; ran the bot tests (14 passed) | The token itself is still in git history. TODO: confirm it was revoked in @BotFather |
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

I was responsible for the Security & Architecture part of the project. I worked on integrating invitation functionality, improving HTTP security and maintaining role-based access restrictions.

**AI tool used:** ChatGPT (OpenAI), as a supporting development tool.

| Work | Pull request | My contribution | AI assistance |
|---|---|---|---|
| Backend security and access control | #25 | Reviewed the existing implementation and identified the changes needed for the project | Helped with code suggestions and implementation details |
| Invitation integration | #25 | Integrated invitation models, routes and services into the existing application | Assisted with writing parts of the implementation |
| HTTP security | #25 | Worked on security headers, rate limiting and access restrictions | Assisted with code drafting and technical suggestions |
| Tests and documentation | #25 | Added and reviewed tests, updated architecture and security documentation | Helped draft some test and documentation content |

**What AI was not used for:** deciding the scope and priorities of my work, choosing the required security changes, making final architecture and implementation decisions, integrating the changes into the existing project, or taking responsibility for testing and submitting the work. These decisions and responsibilities remained mine.

**Mistake AI made and how I found it:**

During the preparation of an earlier AI-generated draft, the assistant included information from a different project in the description of `family_money` and overstated the amount of work performed by AI. I noticed the mistake by comparing the draft with my actual code changes, commits and responsibilities in this project. I corrected the description so that it reflects the work I actually completed and the supporting role AI played.

**My responsibility:** I determined the scope of my work, selected the required changes, integrated them into the existing project and checked the resulting implementation. AI-generated suggestions and code were reviewed and adjusted before being included.

**Verification:**
- Backend tests: **298 passed**.
- Frontend production build: successful (`npm.cmd run build`).
- npm dependency audit: **0 vulnerabilities**.
- Git working tree: clean after pushing the changes.
- Pull request: [#25 — Security & Architecture](https://github.com/mnurai/family_money/pull/25).
- Implementation commit: `1ff482b` — Add invitation integration and security improvements.
- Documentation commit: `aaff017` — docs: clarify security AI usage.

**Remaining verification:** PostgreSQL migration V5 and invitation flows still need to be checked against the team's actual PostgreSQL environment. The frontend production build passed, but full manual integration testing remains separate.

AI was used as an assistant during development, not as a replacement for my own implementation work, technical decisions or responsibility for the submitted changes.

### `gulyakrutaya` — Data & Database

| Work | PR | What AI did | What I decided, checked or fixed |
|---|---|---|---|
| Moved the database script from MySQL to PostgreSQL (V1, V3) | #9, #13 | Helped with syntax that is different in MySQL and PostgreSQL, for example `AUTO_INCREMENT` → `SERIAL`, `DATETIME` → `TIMESTAMPTZ` | I wrote the first version myself, in MySQL. I checked every line after the move and compared it with the requirements in `docs/` (including `07-data-dictionary.md`) |
| Fixed the id counters after the seed data (V2) | #9, #13 | AI was not used | I found the problem myself: new users got id 1 again. I understood that the seed data sets ids by hand and the counters do not move, and I wrote V2 with `setval()` |
| Ran the project on my computer and tested the database connection (no PR) | — | Claude gave step-by-step commands: starting the backend, setting `DATABASE_URL` and `SESSION_SECRET`, and help with Git errors | I ran every step myself. I checked in pgAdmin that new users really are saved in the database |

AI was not used for: the table structure, the relations and the database rules (ENUM types, CHECK constraints). I made them myself from the documents in `docs/`. AI helped only with PostgreSQL syntax.

### `kairat092006-cmd` — Testing, Analytics & Integration

kairat092006-cmd (24B031729) — Testing, Analytics & Integration
Work	PR	What the AI did	What I decided, checked or fixed
Telegram alert bot (bot/alerts.py, bot setup, link code, tests tests/test_bot_alerts.py)	no PR, commit 6807652 (19 Nov)	Claude (claude.ai chat) wrote the bot code: the alert rules (transaction over 50 000 ₸, low balance), linking a chat with a one-time code, and the tests.	I defined what the bot must do. I created the bot with @BotFather, installed and ran it on my own Mac, and sent every error from the terminal back to Claude until the bot connected to Telegram.
Test cases TC-01 … TC-39 and TC-N01 … TC-N20 (docs/11-test-plan-and-test-cases.md), the worked example as the first automated test, statuses in docs/08	no PR, commit af5feaa (6 Nov)	Claude drafted the test cases from documents 01–10 at my request.	I asked for the test cases to fill the IDs reserved in doc 08, and I committed the result. Later I marked FR-03 and FR-39 as passed in doc 08 after the admin-panel tests passed.

BOT TOKEN : 9252434414:AAGg4VuXKIPdCjYw9R08bzw8h3_SrROxpmQ

What I did without AI: creating the bot account in Telegram, keeping the token in a local .env file, installing the packages, running the bot on my own computer, reading the errors, and presenting the work. The decisions about what the bot should do were mine.

An AI mistake and how I found it: the first version of the bot did not answer on my Mac. The terminal printed getUpdates failed: URLError every few seconds. I sent the logs to Claude. The cause was that Python on macOS had no trusted SSL certificates, and the bot used a client without them. Claude changed the client to use the certifi certificates and to show the real reason of an error. After that the bot started without warnings.

Row for the "Tools" table at the top of the file (match the table's own columns):

| Claude (claude.ai chat) | Code of the Telegram bot and its tests, draft of the test cases, commands for running and fixing the bot |

### `azizamyrzakhanova24` (24B031912) — Application & Development (Backend)

I used **AI (Claude / ChatGPT)** during the development of the backend API, transaction business logic, and server integration. The table lists my core contributions and where AI was involved.

**Where AI was used**

| Work | Pull request | What the AI did | What I decided, checked or changed |
|---|---|---|---|
| FastAPI endpoints for accounts and transactions (`app/routers/api.py`) | #4 | Wrote basic CRUD templates for account and transaction routes | Modified the endpoints to enforce NFR-03, ensuring users only access data belonging to their own family group |
| Transaction business logic (`app/services/transactions.py`) | #4 | Proposed standard database queries for updating balances | Manually implemented rules BR-03 – BR-10 and BR-12 so that transfers between accounts update both balances atomically and are not counted as expenses |
| CORS configuration and frontend-backend integration (`app/main.py`, `httpApi.ts`) | — | Provided setup snippets for `CORSMiddleware` and `fetch` authorization headers | Configured middleware to connect the live Render backend with the frontend and verified preflight `OPTIONS` requests and headers in Safari Network tools |

**What AI was not used for:** manual testing of the API endpoints via Swagger UI (`/docs`), verifying mathematical accuracy of balance updates in the database, and debugging CORS and network requests in browser developer tools.

**Mistakes the AI made and how I found them**

1. **Treating transfers as expenses.** The AI's initial CRUD logic treated an internal transfer as two disconnected operations (one withdrawal and one deposit), which distorted family expense statistics. I rewrote it as a single transfer operation that updates both account balances without recording an expense (BR-12).
2. **Generic authentication blocks.** The AI suggested blocking unauthorized requests with a rigid dependency that caused server-side errors and CORS failures in the browser. I adapted it to our permission and session flow so the frontend cleanly receives a `401 Unauthorized` response.
