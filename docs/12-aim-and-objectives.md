# 12 — Aim and Objectives

| | |
|---|---|
| **Project** | Family Budget Tracker (FBT) |
| **Course** | Basics of Information Systems |
| **Document owner** | Nuray Mukhambet — Systems Analysis & Requirements |
| **Version** | 1.0 |
| **Date** | 2026-12-03 |

This document states the aim of the project and the objectives that make it measurable. It summarises the problem, vision and goals in [01 — Vision and Scope](01-vision-and-scope.md) §1, §2 and §4; when the two disagree, doc 01 wins.

## 1. Aim

To build a web information system in which a family records every movement of its money (income, expenses and transfers between its own accounts) and, from those records, sees how much money it has and where, keeps to monthly budgets, saves toward shared goals and understands its spending, with each member seeing and doing only what their role allows.

## 2. Objectives

Each objective is specific and checkable. "Evidence" says where it is checked.

| ID | Objective | Measure of success | Goal (doc 01 §4) | Requirements | Evidence |
|---|---|---|---|---|---|
| O-1 | Record income, expenses and transfers as three distinct transaction types | Every transaction has exactly one type; a transfer never appears in income, expense, category or budget totals | G-1, G-6 | FR-16 – FR-19, BR-01, BR-12, BR-15 | `tests/test_worked_example.py` (worked example from doc 06), `tests/test_transactions.py` |
| O-2 | Show correct balances for every account and the family | Each balance equals opening balance + incoming − outgoing, excluding deleted rows | G-1 | FR-10, FR-11, BR-07, BR-08 | Balance test cases in doc 11, `tests/test_accounts_api.py` |
| O-3 | Make recording fast | A user records a transaction in ≤ 3 screens and ≤ 30 seconds | G-2 | FR-16 – FR-18, NFR-13 | Doc 11 TC-N13: usability test with 3 people and a stopwatch |
| O-4 | Help the family keep to its limits | Monthly budget per expense category; one alert at 80 % and one at 100 % | G-3 | FR-24 – FR-27, BR-14 – BR-16 | Budget test cases in doc 11, `frontend/src/api/demoApi.test.ts` |
| O-5 | Give shared but controlled access | Owner, Adult and Child can do exactly what the permission matrix (doc 02 §3) allows; no user reads another family's data | G-4 | NFR-02, NFR-03, BR-10, BR-13 | `tests/test_permissions.py`, `tests/test_child_access.py` |
| O-6 | Make saving visible and motivating | Progress of each savings goal shown as a percentage; badges, levels, kids' challenges and a monthly family challenge | G-5 | FR-28, FR-29, FR-43 – FR-49 | `frontend/src/lib/achievements.test.ts`, `frontend/src/lib/saveTogether.test.ts` |
| O-7 | Explain spending | Monthly summary of income vs expenses, spending by category and by member, CSV export | G-6 | FR-30 – FR-34 | Report test cases in doc 11 |
| O-8 | Protect personal and financial data | Passwords hashed, sessions expire, every change to financial data is in the audit log, no secrets in the repository | G-4 | NFR-01, NFR-05, NFR-06, FR-37, FR-38, BR-11, BR-27 | `tests/test_auth.py`; audit log screen in the web app |
| O-9 | Serve the whole family in its own language | Interface in Kazakh, Russian and English; money shown as `125 000,00 ₸` | — | NFR-16, NFR-20 | `frontend/src/i18n/i18n.test.ts`, `frontend/src/lib/money.test.ts` |

## 3. Out of scope

What the project does **not** aim to do in version 1 (bank import, several currencies, investments, receipt scanning, native mobile apps, email) is listed in doc 01 §5.2.
