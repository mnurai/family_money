# Seed (demo) data

The project has three sets of demo data. Both use invented people; there is no real personal data.

| Data | Where it is | Loaded by | Used for |
|---|---|---|---|
| Database seed | [`db/migrations/V1__init_schema.sql`](../db/migrations/V1__init_schema.sql), section `SEED ДАННЫЕ` | Applying the migrations (README, "Backend API") | The backend API on PostgreSQL: one family, three accounts, a Food budget and five transactions (income, expenses and transfers) |
| Web app demo family | [`frontend/src/api/demoStore.ts`](../frontend/src/api/demoStore.ts) | Automatically on first start of the web app; "Reset demo" in the user menu reloads it | The demo: the Seitkali family from doc 02 §4 (Aigerim — Owner, Daulet — Adult, Aidar — Child, Saule — pending invitation), two months of transactions, budgets, a savings goal, challenges and notifications |
| Telegram bot demo family | [`bot/demo.py`](../bot/demo.py) | `python -m bot.demo` | The bot's database, matching the web app's demo family |

## Logging in

- **Web app:** `aigerim@mail.kz`, `daulet@mail.kz`, `aidar@mail.kz` or `saule@mail.kz`, password `demo1234` (a demo-only password, documented on purpose).
- **Database seed:** the seeded user has a placeholder password hash, so it cannot log in. Register a new user through the API instead.

## Loading the database seed

```bash
createdb fbt
for f in db/migrations/V*.sql; do psql -d fbt -v ON_ERROR_STOP=1 -f "$f"; done
```

The migrations are kept in `db/migrations/` so that schema and seed are applied in the right order (`V2` fixes the id counters after the seed).
