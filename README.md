# Salli — Personal Finance

An offline-first personal finance app for Sri Lanka, designed for iPhone and
other modern browsers. Track accounts, income, expenses, savings, budgets, and
recurring items in Sri Lankan rupees (LKR).

> **Your ledger stays on your device.** Salli has no account, cloud sync, bank
> connection, analytics, or third-party runtime libraries. A static host serves
> the app files; it does not store your financial records.

## What you can do

- Track cash, bank, savings, credit-card, and loan balances.
- Record income, expenses, refunds, and transfers.
- Plan monthly budgets, savings targets, and goals.
- Review spending insights, reports, and recurring items.
- Install Salli as a Progressive Web App (PWA) and use it offline after the
  app has loaded and cached its files.
- Export and restore full JSON backups; encrypted backups are also supported.

## Try it

Salli is a static web app: there is no build step or server-side component.

1. Deploy this folder to a trusted static HTTPS host, such as
   [Netlify Drop](https://app.netlify.com/drop). Keep `index.html` at the site
   root.
2. Open the HTTPS site in Safari on your iPhone.
3. Choose **Share → Add to Home Screen**, then open Salli from its Home Screen
   icon.
4. After the app loads online, close it, enable airplane mode, and reopen it to
   check offline access.
5. Test backup and restore before entering real financial data.

The Safari preview and installed Home Screen app may use separate browser
storage. Use the installed app consistently.

## First launch

1. Enter current account balances. Opening balances are not income; do not
   record them again as income.
2. Choose the day your financial cycle starts (day 1–28).
3. Optionally set a monthly spending limit. You can change plans later in
   **More → Monthly planner**.

You can skip setup to start with zero balances and no spending limit. Existing
installations open their current ledger instead of repeating setup.

## Backups and your data

- Salli stores the active ledger in browser storage on this device. Browser data
  can be evicted or cleared, so keep a verified external backup.
- A JSON backup contains the ledger and settings. Encrypted JSON backups use
  AES-GCM-256 with PBKDF2-SHA256; keep the passphrase safe because it cannot be
  recovered.
- CSV is for export and is not a complete backup.
- Restoring a full backup replaces the ledger on this device. Verify the backup
  file exists before relying on it.
- The app does not encrypt live records or provide a native Face ID lock. Use
  your device passcode and protect exported backups.

## Upgrade an existing installation

### From Salli 2.0–3.5

1. Export and verify a full JSON backup in **Settings**.
2. Close every Salli tab and installed app window.
3. Deploy the new files to the **same HTTPS origin and app path**.
4. Reopen Salli while online, then close and reopen it again.
5. Confirm **Salli 3.6** in Settings, compare balances, and test offline access.

Do not clear browser site data during an upgrade.

### From Salli 1

Export and verify a full JSON or encrypted JSON backup from the old installation
before upgrading. Deploy to the same site and path, close all old Salli windows,
then reopen the new version online. Check account balances, transactions,
income, expenses, goals, and recurring items against your backup. If the records
are missing or incorrect, stop using the app and restore the backup. Automatic
migration between different site URLs is not possible; install at the new URL
and restore manually.

## How calculations work

- Amounts are stored as integer LKR cents. Enter amounts with a decimal point
  and up to two decimal places. Percentage fields do not take a `%` sign.
- Reports use recorded transaction dates. Refunds reduce expenses in the period
  they are recorded. Transfers, loan principal repayments, and opening balances
  are not income or expenses; record loan interest and fees separately.
- Expected income is a planning estimate, not available money. Safe-to-spend is
  an estimate based on recorded balances, savings targets, scheduled outflows,
  and any spending budget; it is not a bank balance or a guarantee.
- Financial dates use the Colombo calendar. Transactions cannot be dated in
  the future.

## Development and tests

No dependency installation or build is required to run the core tests:

```sh
node --test
```

Optional browser UI test (requires Python Playwright and Chromium):

```sh
python ui-test.py
```

See [TEST-REPORT.txt](TEST-REPORT.txt) for test results and known validation
limits. The automated tests do not replace testing service-worker updates,
offline reloads, persistent IndexedDB storage, or Home Screen installation on
an actual iPhone.

## Project files

- `index.html` — app entry point
- `app-v2.js`, `engine-v2.js`, `storage-v2.js` — interface, finance logic, and
  storage
- `style-v2.css` — styles
- `manifest.webmanifest`, `sw.js`, `icon-192.png`, `icon-512.png` — PWA
  installation and offline support
- `*.test.cjs`, `ui-test.py` — automated tests
- `_headers` — static-host security headers
