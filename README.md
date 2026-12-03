# Family Budget Tracker

| | |
|---|---|
| **Course** | Basics of Information Systems |
| **Lecture time** | Friday 9:00 – 12:00 |
| **Team** | 2 — Family Budget Tracker (no group number) |
| **Project** | Family Budget Tracker (FBT) |

## Team

| Student ID | GitHub | Contribution |
|---|---|---|
| 24B031895 | [@mnurai](https://github.com/mnurai) | **Systems analysis and requirements:** all analysis documents in `docs/` (vision and scope, stakeholders and permission matrix, requirements, use cases, user stories, business rules with the worked example, data dictionary, traceability matrix, glossary, aim and objectives, competitors and SWOT) and the diagrams (use case, context, DFD, activity, state, ER). **Frontend:** the whole web app in `frontend/` — all screens, the demo API, gamification (badges, levels, kids' challenges, shared goals, leaderboard, family challenge), Kazakh / Russian / English interface. **Admin panel:** block / unblock users and password-reset links, web app and API. **Team work:** posted 12 reviews on 8 teammates' pull requests (#2, #7, #9, #10, #11, #13, #15, #16), fixed review points on #4, #11 and #15, restored the deleted backend tests and removed a committed bot token (#17, #20). See [AI_USAGE.md](AI_USAGE.md) |
| 24B030309 | [@NuradinAlinurKBTU](https://github.com/NuradinAlinurKBTU) | Architecture and security: stack, permission matrix as code, registration, login, lock-out and sessions, child account access and spending limit (`app/`, doc 10) |
| 23B030338 | [@gulyakrutaya](https://github.com/gulyakrutaya) | Data and database: PostgreSQL schema, migrations and seed data (`db/migrations/`) |
| 24B031729 | [@kairat092006-cmd](https://github.com/kairat092006-cmd) | Testing, analytics and integration: test plan and test cases (doc 11), Telegram bot with alerts (`bot/`) |
| 24B031912 | [@azizamyrzakhanova24](https://github.com/azizamyrzakhanova24) | Application and development: FastAPI endpoints for accounts and transactions, recording income, expenses and transfers (`app/`) |

## What the system does

A web information system that helps a family manage household money together: record every money movement, see where the money is, keep to monthly budgets, save toward goals and understand spending through reports.

- **Family accounts with roles**: Owner, Adult and Child members, each with their own permissions
- **Accounts**: cash, bank cards, savings and credit cards, each with a live balance
- **Transactions of three types**:
  - **Income**: money comes into the family (salary, scholarship, gift, refund)
  - **Expense**: money leaves the family (food, rent, transport)
  - **Transfer**: money moves between the family's own accounts (e.g. card → cash, card → savings). Transfers change balances but are **never counted as spending**.
- **Monthly budgets** per expense category, with alerts at 80 % and 100 %
- **Savings goals** linked to savings accounts, with progress tracking
- **Reports**: monthly summary, spending by category and by member, CSV export
- **Recurring transactions**: salary, rent and regular savings recorded automatically
- **Gamification**: badges, levels, kids' savings challenges, family leaderboard and monthly family challenge
- **In-app notifications** and an **audit log** of all changes
- **Three interface languages**: Kazakh, Russian and English

Aim, objectives, competitors and SWOT: [docs/12](docs/12-aim-and-objectives.md), [docs/13](docs/13-competitor-analysis-and-swot.md).

## Demo components

| Component | Status | Where to see it |
|---|---|---|
| 5+ functions | ✅ Works in the web app: register and log in, accounts and balances, record income / expense / transfer, budgets with alerts, savings goals, reports with CSV export, notifications, audit log, members and invitations, gamification. The web app runs on an in-browser demo API; the FastAPI backend has auth, accounts, transactions, child limits, admin actions and invitation endpoints, but is not yet connected to the web app | `frontend/`, `app/` |
| Multi-language | ✅ Works: Kazakh, Russian and English, switch in the top bar | `frontend/src/i18n/` |
| Search | ✅ Works in the web app: transaction list searched by description and filtered by period, type, account, category and member (FR-21). The backend `/transactions` endpoint has no search yet | Transactions screen |
| Admin panel | ✅ Works in the web app and the API ([PR #21](https://github.com/mnurai/family_money/pull/21)): the system administrator searches users by email, blocks them with a reason, unblocks them and creates one-time password-reset links (FR-03, FR-39). Demo login: `admin@mail.kz` | `/admin` screen, `app/routes_admin.py` |

## How to run

You need Python 3.10+ and Node.js 20.19+ or 22.12+. PostgreSQL 14+ is needed only for the backend API.

```bash
git clone https://github.com/mnurai/family_money.git
cd family_money
```

### Web app (demo data, no database needed)

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173
```

Log in as `aigerim@mail.kz` (Owner), `daulet@mail.kz` (Adult), `aidar@mail.kz` (Child) or `admin@mail.kz` (system administrator), password `demo1234`. "Reset demo" in the user menu restores the starting data. Details: [frontend/README.md](frontend/README.md).

### Backend API

```bash
pip install -r requirements.txt
createdb fbt
for f in db/migrations/V*.sql; do psql -d fbt -v ON_ERROR_STOP=1 -f "$f"; done   # schema and seed data
DATABASE_URL=postgresql+psycopg://USER:PASSWORD@localhost:5432/fbt \
SESSION_SECRET=any-random-string-of-32-or-more-characters \
COOKIE_SECURE=0 \
uvicorn app.main:app --reload   # http://localhost:8000, API docs are disabled by default; set ENABLE_DOCS=1 to enable /docs
```

The variables are listed in [`.env.example`](.env.example). Seed data: [`seed/`](seed/README.md).

### Tests

```bash
python -m pytest                   # backend and bot tests (from the repository root)
cd frontend && npm test            # web app tests
```

### Telegram bot (optional)

See [bot/README.md](bot/README.md).

## Repository structure

| Folder | Contents |
|---|---|
| `app/` | Backend source: FastAPI app, routes, services (business rules), models |
| `frontend/` | Web app source: React + TypeScript + Vite |
| `bot/` | Telegram bot source |
| `db/migrations/` | PostgreSQL schema migrations `V1` – `V5`; `V1` also inserts the seed data |
| `seed/` | Where the demo data is and how to load it |
| `docs/` | Analysis and requirements, diagrams, aim and objectives, competitors and SWOT |
| `tests/` | Backend and bot tests (pytest) |
| `scripts/` | Helper scripts (traceability) |

The source code is in `app/`, `frontend/src/` and `bot/` rather than one `src/` folder, because the backend, the web app and the bot are separate programs with their own tooling.

## Documentation

All analysis and requirements documents are in [`docs/`](docs/README.md):

| Document | Description |
|---|---|
| [Vision and Scope](docs/01-vision-and-scope.md) | Problem, goals, scope, key decisions |
| [Stakeholders and Users](docs/02-stakeholders-and-users.md) | User roles and permission matrix |
| [Requirements](docs/03-requirements.md) | Functional and non-functional requirements (MoSCoW) |
| [Use Cases](docs/04-use-cases.md) | Main and alternative flows |
| [User Stories](docs/05-user-stories.md) | Stories with acceptance criteria |
| [Business Rules](docs/06-business-rules.md) | Validation and calculation rules, worked example |
| [Data Dictionary](docs/07-data-dictionary.md) | Entities, attributes, constraints |
| [Traceability Matrix](docs/08-traceability-matrix.md) | Requirements → use cases → owners → tests |
| [Glossary](docs/09-glossary.md) | Domain terms |
| [Architecture and Security](docs/10-architecture-and-security.md) | Stack, access control, sessions |
| [Test Plan](docs/11-test-plan-and-test-cases.md) | Test cases and analytics verification |
| [Aim and Objectives](docs/12-aim-and-objectives.md) | Aim, measurable objectives |
| [Competitor Analysis and SWOT](docs/13-competitor-analysis-and-swot.md) | Alternatives, feature comparison, SWOT |
| [Diagrams](docs/diagrams/) | [Use case](docs/diagrams/use-case-diagram.md), context, DFD, activity, state and [ER](docs/diagrams/erd.md) diagrams |

How we used AI tools: [AI_USAGE.md](AI_USAGE.md).

Nuradin's individual contribution report: [docs/nuradin-personal-report.md](docs/nuradin-personal-report.md). Demo runbook: [docs/nuradin-demo-checklist.md](docs/nuradin-demo-checklist.md).

## Technology stack

| Layer | Technology |
|---|---|
| Database | PostgreSQL |
| Backend | Python, FastAPI |
| Database access | SQLAlchemy 2, psycopg |
| Frontend | React, TypeScript, Vite (`frontend/`) |
| Testing | pytest, Vitest |

## Contributing

1. Create a branch from `main`: `feature/US-08-record-expense`, `fix/...` or `docs/...`
2. Commit with a clear message that references requirement IDs, e.g. `feat: record transfers between accounts (FR-18, US-10)`
3. Open a pull request, link the related issue and ask a teammate for review
4. Merge after approval

Never commit `.env` files, passwords or tokens. Guidance for AI coding assistants is in [`CLAUDE.md`](CLAUDE.md).
