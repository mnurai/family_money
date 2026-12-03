# 13 — Competitor Analysis and SWOT

| | |
|---|---|
| **Project** | Family Budget Tracker (FBT) |
| **Course** | Basics of Information Systems |
| **Document owner** | Nuray Mukhambet — Systems Analysis & Requirements |
| **Version** | 1.0 (draft) |
| **Date** | 2026-12-03 |

> **Before submission:** competitor features and prices change often. Each row below describes the product in general terms; re-check the details on the official sites and update the "Checked on" date.

## 1. What families use today

Our target user is a family in Kazakhstan (personas in doc 02 §4): several members, money in cash, on bank cards and in savings, income from more than one person, children with pocket money.

| Alternative | What it is | Strong points | Gaps for our target family |
|---|---|---|---|
| **Notebook or spreadsheet** (Excel, Google Sheets) | Free-form table the family keeps by hand | Free, flexible, Google Sheets can be shared | No roles: anyone who can edit can change anything. No built-in rules, so transfers are easily counted as spending. No alerts. Easy to break formulas |
| **Banking app** (e.g. Kaspi.kz) | Spending analytics inside a bank's mobile app | Automatic, no manual entry, very widely used in Kazakhstan | Sees only that bank's cards: cash and other banks are missing. Built for one person, not a family budget with roles and shared limits |
| **Personal expense trackers** (e.g. Monefy, CoinKeeper) | Mobile apps for recording personal income and expenses | Fast entry, categories and charts, Russian interface | Built around one person; sharing, if offered, is limited and often paid. No child role with restricted access. Usually no Kazakh interface |
| **Shared-wallet apps** (e.g. Spendee) | Expense trackers where several people can use one wallet | Shared wallets, budgets, bank sync in some countries | Shared wallet means shared rights: no Owner / Adult / Child permissions. Child features and Kazakh interface are missing |
| **Budgeting methods apps** (e.g. YNAB) | Subscription apps built on a budgeting method ("give every unit of money a job") | Strong budgeting discipline, can be shared by a household | Paid subscription, English interface, method takes time to learn; not adapted to KZT habits or to children |

Checked on: 2026-12-03 (general features only, see the note above).

## 2. Comparison on the features that matter for us

✅ yes · 🔸 partly or paid · ❌ no

| Feature | Spreadsheet | Banking app | Personal tracker | Shared wallet | Budgeting app | **FBT** |
|---|---|---|---|---|---|---|
| One family, several members | 🔸 | ❌ | 🔸 | ✅ | 🔸 | ✅ (FR-05 – FR-09) |
| Roles with different rights (Owner, Adult, Child) | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ (doc 02 §3) |
| Cash and accounts at several banks in one place | ✅ | ❌ | ✅ | ✅ | ✅ | ✅ (FR-10) |
| Transfers between own accounts never counted as spending | ❌ | 🔸 | 🔸 | 🔸 | ✅ | ✅ (BR-12, BR-15) |
| Monthly budgets with alerts | ❌ | 🔸 | 🔸 | ✅ | ✅ | ✅ (FR-24 – FR-26) |
| Child accounts, pocket money, savings challenges | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ (FR-13, FR-46, FR-50) |
| Kazakh, Russian and English interface | 🔸 | ✅ | 🔸 | 🔸 | ❌ | ✅ (NFR-16) |
| Audit log of every change | 🔸 | ❌ | ❌ | ❌ | ❌ | ✅ (FR-37, FR-38) |
| Automatic import from banks | ❌ | ✅ | 🔸 | 🔸 | 🔸 | ❌ (FR-40, Won't in v1) |
| Free to use | ✅ | ✅ | 🔸 | 🔸 | ❌ | ✅ |

**Conclusion.** No alternative combines a family with roles, a child role with restricted access, a strict "transfer is not an expense" rule and a Kazakh interface. That gap is where FBT is positioned (vision in doc 01 §2). The main thing FBT lacks compared with banking apps is automatic import, which is out of scope for v1.

## 3. SWOT analysis

| | Helpful | Harmful |
|---|---|---|
| **Internal** | **Strengths**<br>S-1 Built for a family: Owner, Adult and Child roles enforced by a permission matrix (doc 02 §3, NFR-02)<br>S-2 Correct money logic: three transaction types, transfers never counted as spending, exact decimals (BR-01, BR-12, NFR-08)<br>S-3 Child features: shared pocket-money account, savings challenges, monthly spending limit (FR-13, FR-46, FR-50)<br>S-4 Kazakh, Russian and English interface; money shown as `125 000,00 ₸` (NFR-16, NFR-20)<br>S-5 Gamification that motivates saving: badges, levels, family leaderboard and challenge (FR-43 – FR-49)<br>S-6 Requirements traced to tests, audit log of every change (doc 08, FR-37) | **Weaknesses**<br>W-1 Manual entry only: no import from banks (FR-40 Won't)<br>W-2 The web app still runs on an in-browser demo API; it is not yet connected to the FastAPI backend<br>W-3 One currency per family (FR-41 Won't); no native mobile app (responsive web only)<br>W-4 Built by a student team of five in one semester: limited time for testing and hosting |
| **External** | **Opportunities**<br>O-1 Few family budgeting tools exist in Kazakh<br>O-2 Growing interest in financial literacy for children and teenagers<br>O-3 Telegram is widely used: the bot in `bot/` can send alerts and let members check balances<br>O-4 Open banking APIs, when available, would remove manual entry (W-1)<br>O-5 Schools and family programmes could use the child features for teaching | **Threats**<br>T-1 Banks keep adding budgeting features to their apps, which already have the users<br>T-2 Established trackers could add family roles or a Kazakh interface<br>T-3 Families may not trust a new system with financial data; personal-data law (NFR-07) must be followed<br>T-4 Manual-entry apps are often abandoned after a few weeks if recording takes too long (NFR-13 targets ≤ 30 s) |

## 4. What this means for the project

| SWOT point | Response | Where |
|---|---|---|
| S-1, S-3 | Show the Owner, Adult and Child views in the demo | Demo script |
| W-1, T-4 | Keep recording fast: ≤ 3 screens and ≤ 30 s; recurring transactions for salary and rent | NFR-13, FR-22, FR-23 |
| W-2 | Connect the web app to the FastAPI endpoints | `frontend/src/api/index.ts` |
| T-3 | Hashed passwords, session timeout, audit log, no secrets in the repository | NFR-01, NFR-05, FR-37 |
| O-3 | Keep the Telegram bot as an extra channel for alerts | `bot/` |
