SALLI 3.6 — PERSONAL FINANCE
Private, iPhone-first progressive web app · Sri Lankan rupees (LKR)
UPGRADE FROM 2.0 THROUGH 3.5
Export and verify a full JSON backup in Settings. Close every Salli window.
Deploy the extracted app at the same HTTPS origin and path. Reopen online,
close and reopen again. Confirm Salli 3.6 in Settings, compare balances
and check offline access. Avoid clearing site data. Old backups are supported.


VERSION 3.6
Money and percentage fields request decimal keyboards. Invalid edits are
rejected. Use the sign button for negative opening balances.

VERSION 3.5
Tap Expense or the plus button. Enter an amount, pick a suggested category
or choose from All categories, then tap Save expense. No category is
preselected. Pay from defaults to the last eligible expense account in
entry order, even for a backdated expense. Change it before saving if needed.
The four suggestions rank the last 60 added expenses by frequency, using
the most recent use to break ties. Starter categories fill any unused slots.
Open Date, note & type for other options. Editing an existing transaction,
confirming recurring items and repeating a template keep the full editor.
Undo and deletion automatically update the defaults. No separate tracking
or new storage format is used.

VERSION 3.4
- Swipe a transaction left to reveal Edit and Delete. Swipe it right to
  close. Tap a transaction to open the editor directly. Keyboard users can
  press Left Arrow on a focused entry, then Tab to Delete. Escape closes
  the actions. Deletion requires confirmation. Undo is offered briefly.
- Today and Yesterday use the Sri Lankan date. Custom opens the device date
  field. Earlier periods still require confirmation before recording.
- The skeleton covers initial loading. No delay is added. A checkmark and
  Undo appear after successful ledger edits. Reduced motion disables effects.
- Large transaction amounts use a separate line. Use browser zoom or your
  preferred default text size for larger text.

VERSION 3.3
- Open a different period to see Back to current month. Activity > Clear
  all filters resets search, account, type and all dates but keeps your month.
- Closing a changed editor asks before discarding. Browsers may suppress
  the page-exit prompt, especially when a mobile app is force-closed.
  Unsaved drafts are not stored on disk.
- Salli checks the date, type, amount, account and category, source or
  transfer destination/goal. A matching entry can be confirmed even if the
  note differs. Posting in an earlier financial cycle needs confirmation.
- Choose Last day of the month under Recurring items. Existing rules keep
  their dates. Older versions cannot read a new last-day rule.
- Home offers a backup when no export has started in 30 days. You can
  postpone it for seven days. Verify downloads before relying on them.
- Home checks offline files and worker control. Test airplane mode after
  installation. A new release can display an update button while waiting.
  Save changes first. An upgrade from 3.2 may require closing all windows
  and reopening online once. The standalone demo cannot install updates.

INPUT AND RECOVERY
Enter LKR as 1250.50 or 1,250.50. Use a decimal point and up to two
decimal places. The on-screen keypad groups digits. Other amount fields
show cents after editing. Enter percentage values without a percent sign.
Use a minus sign for opening debt. Dates follow the Colombo calendar.
A failed save leaves the dialog open. For a conflict, record any unsaved
changes separately before reloading. Check the latest ledger before retrying.
Verify downloaded backups in Files. A download starting does not prove that
the file was saved. A full restore replaces the ledger on this device.

FIRST LAUNCH
1. Enter current bank, cash and savings balances in LKR. Avoid entering
   them a second time as income. Leave unused amounts blank.
2. Start the financial month on day 1 or choose another day from 1 to 28.
3. Optionally choose a monthly spending limit. The limit is the default for
   cycles without their own plan, including this one. Check the daily estimate
   and tap Open Salli. Change the plan later in More > Monthly planner.
Back retains entries while setup is open. Closing or reloading before
finishing discards draft amounts. Skip starts at zero with day 1 and no limit.
Existing installations bypass setup. Reset returns to step one. Restore
backup on step one imports a complete ledger instead of creating a new one.

KEEP FOR NEXT MONTH
Home asks during the final three days of each financial cycle when you have
transactions or a positive spending balance. This is an in-app question.
Open Settings > Keep for next month anytime to change the current choice.
Save zero to dismiss for this cycle. Closing without saving leaves it open.
The target is reserved after savings and commitments, before the budget cap.
It never moves money. Your full actual closing balance carries forward.
A new cycle releases the reserve. Targets are keyed to cycle start dates.
Changing the cycle day changes which target applies. Review it in Settings.
JSON backups now include an optional reserves map.

RESET & START OVER
Use Settings > Reset & start over. Save a backup and verify the file first.
Type RESET and tap Reset everything. This clears this installation's ledger,
settings and previous snapshot. Exported files are unaffected. No undo.
Afterwards tap Set opening balances or record your first transaction.
Home shows three recent entries. Tap the daily estimate for the planner.
Open Spending insights for charts, category details and monthly reports.
Repeat a transaction expands your shortcuts. Backup reminders appear on Home and in Settings.
The daily estimate divides safe-to-spend by remaining days including today.
Spending pace compares cumulative expenses less refunds for equal numbers
of days from each cycle start. The comparison stops at the shorter cycle.
Missing entries can distort comparisons. No prior line appears without
prior expenses or refunds in that window. Category bars are relative to
the largest positive total. Expand a category to review or edit entries.


PACKAGE CONTENTS
index.html, style-v2.css, engine-v2.js, storage-v2.js, app-v2.js,
manifest.webmanifest, sw.js, two app icons, _headers (Netlify security headers),
this guide, financial/storage tests, isolated browser UI test and test report.
No build step, third-party runtime library, analytics, server or sample ledger.

INSTALL (NEW USER)
1. Extract the ZIP. Upload the folder containing index.html at its root to
   https://app.netlify.com/drop or any trusted static HTTPS hosting service.
   Claim the site in your account and retain the URL. The app code is hosted;
   your financial records remain on your device.
2. Open the generated HTTPS URL in Safari on your iPhone.
3. Share > Add to Home Screen > Open as Web App (if offered) > Add.
4. Open Salli from its Home Screen icon while online. After loading, close it,
   turn on airplane mode and reopen. Verify the dashboard and a test transaction
   work offline, then remove the test transaction. If they do not, reopen online.
5. Use the installed app for actual records; the Safari preview may have a
   separate storage area. Do not enter real data until backup/restore is tested.

UPGRADE FROM V1 — IMPORTANT
1. In the v1 Home Screen app, go to More > Settings and export a full JSON or
   encrypted JSON backup to Files. CSV is not a complete backup. Verify that
   the backup exists and keep its password if encrypted. Do not uninstall v1
   or clear Safari website data before migration.
2. Close all Salli tabs and installed app windows before deploying v2. Replace
   the static files on the SAME existing HTTPS site (same origin and app path).
   For Netlify, deploy to the existing site's Deploys page, not a new site.
3. Open online. Close and reopen all Salli windows to allow the new service
   worker to activate. In Settings confirm the footer says Salli 3.6. Do not
   use the old version after migration. If old assets persist, wait for the
   update to install and close/reopen online; do not clear site data.
4. On first v2 startup, existing v1 localStorage data is validated and committed
   to IndexedDB. Only after a successful commit is the old localStorage key
   removed. If migration fails, the original data is retained. V1 JSON/encrypted
   backups use the same schema and can be restored directly in v2.
5. Compare account balances, monthly income/expenses, savings targets, goals,
   recurring items and transaction counts to your v1 backup. If the database
   does not contain the expected records, stop entering data and restore your
   exported v1 backup. If using a different URL, install the new PWA and restore
   the backup manually; automatic origin-to-origin migration is not possible.
6. Export a fresh backup after checking the new version. Repeat the offline test.

FIRST TIME SETUP
- More > Accounts: enter real opening balances and dates. Default cash, bank and
  savings accounts start at zero. Enter card and loan debts as negative amounts.
  Opening balances are existing money, not income; they are start-of-day balances.
- More > Income sources: add unlimited customizable salary, freelance and other
  sources. Expected monthly amounts and savings percentages are optional.
- Savings: set your monthly savings target (fixed or percent), create goals and
  record actual transfers. Open More > Monthly planner to configure budgets.
- Home: quick Expense, Income, Transfer, Save buttons. Use the amount keypad or
  device keyboard; recent categories/sources and accounts are suggested. Date
  and note are under optional details. Recent transactions appear in Repeat a
  transaction. To pin a template, open its original transaction from Activity,
  tap Pin original as template. Up to eight references; editing the original
  changes the template. Repeating opens a new transaction for review, not auto-post.
- More > Recurring items: set up salary, bills, transfers and loan reminders.
  Only confirm/post real transactions. Reminders are visible in the app, not
  background push notifications. More > Reports: income, expenses, savings trends
  and period comparisons. More > Settings: light/dark/system, financial cycle,
  backup and restore. The eye icon hides many displayed amounts visually only.

CALCULATION RULES
- All recorded amounts are integer LKR cents; validation enforces exact amounts
  and supported bounds. Monetary rates use integer arithmetic (nearest cent,
  half away from zero). Progress ratios truncate at two decimals. No future
  actual transactions. Sri Lanka time zone; cycle start day 1–28.
- Income and expense reports use recorded dates; refunds reduce expenses in the
  period recorded. Transfers (including ATM withdrawals, card and loan principal
  repayments, and transfers to savings) are not income or expenses. Record loan
  interest and fees separately. Opening balances are not income.
- Net savings is movement in savings accounts, excluding opening balances; it
  may include funds from earlier periods or borrowing. Savings goals earmark
  real savings account balances, not additional assets. Goal withdrawals release
  allocated amounts. Savings-to-savings transfers net to zero. Opening savings
  funds remain unallocated unless transferred via a spending account.
- Percent savings targets use received income. Expected income is a planning
  estimate, not available money. Rule changes update historical suggestions but
  do not alter posted transactions. Actual savings transfers require confirmation.
- Safe-to-spend: recorded spending-account balance minus the larger of remaining
  positive savings target and unposted scheduled savings transfers, minus other
  unposted scheduled outflows from spending accounts. If a spending budget is set,
  the estimate is capped by remaining budget minus scheduled unposted expenses.
  Display is floored at zero; a reserve shortfall is shown separately. Unrecorded
  commitments, unlisted debts, transfers from non-spending accounts and future
  salary are not assumed. This is an estimate, not a bank balance or a guarantee.
- Goal forecast: net goal contributions over the last three completed financial
  periods (including any zero/negative periods); months remaining is rounded up
  using exact integer math. No forecast if pace is nonpositive. Displayed average
  is rounded down to cents. Goal progress is based on actual recorded allocations.
- Period review compares the selected period against its preceding period. Current
  incomplete period is compared to a full prior period and is explicitly labeled.
- Changing the financial cycle regroups dates; plan keys stay attached to their
  original start months. Recurring dates are days 1–28 or the last calendar day.

STORAGE AND SECURITY
- IndexedDB stores the entire ledger snapshot in one atomic transaction and keeps
  one earlier committed snapshot. A revision check rejects stale saves from
  another open v2 window. If IndexedDB is unavailable on a non-migrated device,
  localStorage fallback may be used; do not use multiple windows in fallback.
- Settings > Recover previous snapshot replaces current records with the last
  committed snapshot, which may be a settings change rather than a transaction.
  Erase clears the previous snapshot in the same IndexedDB transaction. This is
  not an external backup or secure forensic deletion.
- JSON backups include every finance record and can be imported from v1. Encrypted
  backups use AES-GCM 256 with a PBKDF2-SHA256 key (600,000 iterations, random salt
  and IV); protect the passphrase. No passphrase recovery. CSV is export only.
  The backup reminder records when an export starts, not whether you saved it.
- Live records are NOT app-encrypted or protected by a native Face ID lock.
  Use an iPhone passcode. Browser storage may be evicted or cleared; always keep
  a verified external backup. Data stays on the device unless you export it.
- No third-party libraries, ads, tracking, sync or bank API. A static host serves
  code only; use a trusted hosting account and protect its credentials.

DEVELOPMENT & TESTING
- Node 18+: `node --test *.cjs`
- Optional Python Playwright with Chromium: `python ui-test.py` runs the isolated
  mobile UI test with simulated localStorage and sample records. It writes sample
  screenshots to a separate preview directory (not the running app ledger).
- Read TEST-REPORT.txt for actual test results and remaining checks. The storage
  test double verifies migration, revisions and recovery logic, not the actual
  iPhone IndexedDB implementation or quota behavior. Local HTTPS/server navigation
  was blocked by the test environment; actual service worker, offline reload,
  persistent IndexedDB and Safari Home Screen installation must be device-tested.
- Cache version is salli-app-v3.6.0. For future upgrades change both cache version
  and versioned asset filenames; deploy all files together. New service worker
  waits until existing clients close before activation.
- Performance improvements: cached period summaries, safe-to-spend calculations,
  stable O(n log n) sorting, paginated activity (50 per page), partial activity
  search rendering, unchanged markup avoidance, and preserved navigation scroll.
  Database still writes whole ledger snapshots and changed screens may re-render.
  60 FPS/launch latency targets are not measured on a real iPhone.
- Not included: native Face ID, native widgets, bank integration, automatic cloud
  sync, receipt OCR, background push notifications, automated loan amortization.
