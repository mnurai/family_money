# AI Usage

How the team used AI tools in this project, for what, and what we checked or changed ourselves.

> **Draft.** Each member fills in their own section. Write only what you actually did; "we did not use AI for X" is a valid answer. Replace every `TODO` before submission.

## Rules we followed

- AI output is a draft. A person reads it, runs it and is responsible for it before it goes into a pull request.
- The requirements in `docs/` are the source of truth. When AI output contradicted them, we changed the output, not the docs. Docs changes go through the Systems Analysis owner with a change-log entry (`docs/README.md`).
- Every pull request gets a review by another team member before merging (NFR-19).
- We never paste passwords, tokens or real personal data into an AI tool. The demo data uses invented people (doc 02 §4).
- `CLAUDE.md` in the repository root holds the project rules for the AI coding assistant: transaction types, money as decimals, access rules, no email, test naming.

## Tools

| Tool | Who used it | Used for |
|---|---|---|
| Claude Code (Anthropic), in the terminal and desktop app | Nuray Mukhambet (`mnurai`) | Frontend code, tests, documentation drafts, repository maintenance (details below) |
| TODO | TODO | TODO |

## By member

### `mnurai` — Systems Analysis & Requirements; Frontend

**Where AI was used**

| Work | Pull request / commit | What the AI did | What I checked or changed |
|---|---|---|---|
| Gamification: badges, levels, kids' savings challenges (FR-43 – FR-46) | PR #12 | Wrote code and tests from the requirements and business rules I wrote first (BR-29 – BR-32) | TODO |
| Frontend ownership in the docs (v1.6) | PR #14 | Updated the role lines in README, CLAUDE.md, docs 08 and 10, the docs index and the frontend README | TODO |
| Removing the committed Telegram bot token, `.env.example` (NFR-01) | PR #17 | Removed the committed `env` file, added `.env.example`, the `.gitignore` rules and a note in `bot/README.md` | TODO (has the token been revoked in @BotFather?) |
| Shared goals, family leaderboard, monthly family challenge (FR-47 – FR-49) | PR #18 | Wrote code and tests from FR-47 – FR-49 and BR-33 – BR-35 | TODO |
| Other PRs (#8 web app, #19 languages, #20 tests and repo tidy-up, docs) | TODO | TODO: say for each whether AI was used | TODO |
| Demo-data fix: seeded notifications had times later than "now" early in the month, so a test failed on the 1st – 4th (FR-35) | branch `fix/demo-seed-future-timestamps` | Found the cause, changed the seed so no time is in the future, added a regression test | Ran the new test against the old code (it failed on the 1st and the 3rd) and the fixed code (passes); all 57 frontend tests pass and the build succeeds |
| Admin panel: block / unblock users, password-reset links (FR-03, FR-39, UC-12, US-20) | PR #21 | Wrote the API endpoints, the admin screen, the reset-password page, the translations and the tests from UC-12, US-20 and the test cases in doc 11 | 263 backend tests and 57 of 58 frontend tests pass (the one failure is the date bug above); tried block, unblock and a reset link by hand in the browser in English and Russian. A bug found that way (switching to a blocked demo user failed silently) was fixed before the PR. Three decisions the docs did not cover were added to docs 04, 05 and 07 (v1.10). TODO: what I reviewed myself |
| End-term documents: aim and objectives (doc 12), competitor analysis and SWOT (doc 13), this file, README header, `.env.example`, `seed/` | branch `docs/endterm-deliverables` | Drafted them from docs 01 – 03 and the code | Checked every FR / NFR / BR ID against doc 03; TODO: re-check competitor features on the official sites |
| Repository maintenance | — | Rewrote commit messages on `main` to remove the automatic "Co-Authored-By: Claude" lines and removed the "Generated with Claude Code" line from PR descriptions #12, #14, #17, #18. File contents were not changed; this file records that AI was used for that work | Compared the code of every rewritten branch with the old one (identical) |

**What AI was not used for:** TODO (for example: the requirements themselves, decisions D-1 – D-4, the business rules)

**A mistake the AI made and how I found it:** TODO (one specific example)

### `NuradinAlinurKBTU` — Architecture & Security

TODO: tools, what for, what you checked or changed.

### `gulyakrutaya` — Data & Database

TODO: tools, what for, what you checked or changed.

### `kairat092006-cmd` — Testing, Analytics & Integration

TODO: tools, what for, what you checked or changed.

### `azizamyrzakhanova24` — Application & Development

TODO: tools, what for, what you checked or changed.
