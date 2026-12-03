# Nuradin — 5-minute demo checklist

This runbook follows the requested demonstration: Child access, System Administrator actions, and the separation between family finances and platform administration.

## Before the demo

1. Start the frontend:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
2. Open `http://localhost:5173`.
3. Use the demo accounts from `frontend/README.md`. The demo password is `demo1234`.
4. Keep the demo data unchanged until the admin part is finished. If needed, use **Reset demo** to restore the original data.

> Important: the frontend currently uses its in-browser demo API and localStorage. This demonstration verifies the frontend demo behavior, not a live connection to the FastAPI backend.

## Demo sequence

### 0:00–1:00 — Child Aidar

1. Sign in as `aidar@mail.kz`.
2. Show the Accounts page: Aidar should see only the pocket-money account shared with him.
3. Point out that the family total is not displayed.
4. Point out that the Budgets page and family-wide transaction journal are not available in the navigation; opening `/transactions` directly should redirect away. BR-10 still allows the backend API to return only transactions connected to accounts shared with the Child.
5. Explain: the child sees only accounts shared with them. Family totals and budgets remain restricted to Owner and Adult roles.

### 1:00–3:30 — System Administrator

1. Sign out and sign in as `admin@mail.kz`.
2. Open `/admin`.
3. Search for `daulet@mail.kz`.
4. Choose **Block**, enter a clear demo reason such as `Temporary demo block`, and confirm.
5. Verify that the status changes to Blocked.
6. Sign out and attempt to sign in as `daulet@mail.kz`. The demo should refuse the blocked account.
7. Sign in again as `admin@mail.kz`, return to `/admin`, search Daulet and choose **Unblock**.
8. Create a password-reset link for Daulet. Open the generated `/reset/...` link in a new tab to show the reset page. Do not complete the reset unless the teacher asks.

### 3:30–5:00 — Explain the security boundaries

Explain these two points:

- **Child privacy:** Aidar sees only his shared pocket-money account. He does not see the family's total balance, budgets or family-wide transaction journal screen. BR-10 keeps any backend transaction access limited to shared accounts.
- **Administrator privacy:** the System Administrator manages platform accounts (search, block/unblock, reset links). The admin screen has no family account balances, budgets or transaction history. The admin is not a member of the family and does not get access to family money.

## If something goes wrong

- If the blocked Daulet login attempt logs you out of the admin session, log in again as `admin@mail.kz` and continue with Unblock.
- If demo data was changed earlier, use **Reset demo** before starting.
- If the reset link is not clickable, copy the displayed path and paste it into the browser address bar on the same local site.
- Do not claim that the frontend demo proves backend security. The backend permissions and services are separately covered by automated tests.

## Short speaking script

“Our application has separate permissions for family members and the system administrator. Aidar is a Child, so he sees only the account shared with him, not the family's total balance, budgets or family-wide transaction journal screen. BR-10 still permits scoped reads for transactions on his shared account. The System Administrator can manage user accounts, for example block Daulet with a reason, unblock him and generate a one-time password-reset link. However, the administrator is not a family member and cannot see family balances or transactions. These restrictions are checked in the application logic, not only by hiding buttons.”
