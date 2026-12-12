# SweldoPulse v2.9.1 — Full QA / UI-UX / HR Review

Reviewed: 2026-12-11 · Scope: `app.js`, `index.html`, `app.css`, `sw.js`, Android wrapper, CI, tests.
Method: code read + engine tests (22/22 pass) + the app run headless in Chromium (390px, 320px, 1366px, light/dark) with seeded data + targeted reproduction scripts.

Severity: 🔴 High · 🟠 Medium · 🟡 Low. "Reproduced" means I triggered it in a running browser.

---

## 1. Bugs (verified)

### 🔴 B1 — Night differential silently resets to 0% (Reproduced)
- `index.html:697-700` option values are `"0.10"`, `"0.15"`, `"0.20"`, `"0"`.
- `app.js:2947` sets `value = String(+settings.ndRate)` → `"0.1"` → **no option matches → dropdown shows blank** (visible in Settings → Payroll).
- `app.js:2992` (`onWorkRulesChange`) reads the blank select → `parseFloat('') || 0` → **`ndRate = 0`**.
- Trigger: toggle *any* work rule (Pre-holiday, Midnight split, Holiday-excl-basic, OT threshold). Every graveyard shift saved/recalculated afterwards loses its ND (an 8h 10PM–6AM shift: ₱649 → ₱590). It also propagates into the job profile via `captureJobFields`. The 20% option has the same bug.
- Fix: set `value = (+settings.ndRate).toFixed(2)` (and make `"0"` → `"0.00"` or normalise), and never overwrite `ndRate` when the select is blank.

### 🔴 B2 — Corrupted settings = app can't start (Reproduced)
- `app.js:97` runs `JSON.parse(raw)` **outside** the `try` that guards line 93. If the settings key is ever truncated (quota, crash mid-write, bad import), `loadState()` throws, boot aborts, and the user sees a ₱0 shell with no way to reach Backup/Restore.
- Fix: wrap in try/catch; on failure, move the bad blob to `sp_corrupt_<ts>`, fall back to IndexedDB copy, and show a recovery banner.

### 🔴 B3 — Auto-backup is plaintext in public storage + PIN bypass
- `MainActivity.java:792-887` writes the **full unencrypted** backup (rates, every shift, net pay, debts, notes) to `Documents/SweldoPulse/SweldoPulse-auto-backup.json`. It survives uninstall and is readable from any file manager, by USB, and by apps with storage access.
- **PIN bypass:** Lock screen → "Forgot PIN" (`app.js:4103`) erases data → Settings → "Restore auto-backup" (`app.js:3491`) → all data is back. The lock config isn't in the backup, so the app is now unlocked.
- Fix: encrypt auto-backups (AES-GCM key in the Android Keystore, or derive from the PIN when set); keep the internal copy by default; make the public `Documents` copy opt-in and encrypted; block "Restore auto-backup" from re-importing without the PIN when a PIN existed.

### 🔴 B4 — Multi-job: overtime is accumulated across *different employers* (Reproduced)
- `recalcDay` (`app.js:505-515`) sums `prior` hours over **all** shifts on a date, ignoring `jobId`. Example: 5h at Job A + 5h at Job B → Job B gets **2h OT** that no employer owes.
- `calcPay` also uses the *active* job's ND rate / OT threshold for every job's shifts on recalc.
- Statutory deductions (`estimateStatutory`, called with `ignoreJobFilter=true`) are computed on the **combined** gross of all jobs, and `periodOf` uses the active job's cutoff schedule for every shift. Under PH rules each employer deducts SSS/PhilHealth/Pag-IBIG on its own payroll.
- Fix: group by `jobId` in `recalcDay`; pass the job's own rules into `calcPay`; one payslip per job, plus an "All jobs" *summary* (not a merged payslip).

### 🔴 B5 — Weekly cutoffs starting on the 10th or 25th are mislabeled (Reproduced)
- Weekly keys are `YYYY-MM-DD` (the Monday). `periodFromKey` (`app.js:322-325`) tests the semi-monthly `-10`/`-25` regexes first, so weeks starting **May 25 2026, Aug 10 2026, Jan 25 2027…** resolve to "May 11–25", "Jul 26–Aug 10", etc. That breaks the period picker labels, and `estimateStatutory` (`ym`, line 543) uses the wrong month.
- Fix: namespace keys by schedule (`w:2026-05-25`, `s:2026-05-1`), or pass the schedule into `periodFromKey`. Add a migration for existing `cutoffData` keys.

### 🔴 B6 — Restoring a backup un-pays your bills
- `sanitizeRestoredSettings` gives bills and vaults new IDs (`app.js:3700-3701`), but restored expenses keep the old `billId`. Bills you already paid this cutoff show **unpaid** again, which invites double-paying or double-logging.
- Fix: preserve the original IDs (validated) or remap `billId` during restore.

### 🟠 B7 — "Net pay" mixes money earned with money not yet earned
- `shiftStatusOf` (`app.js:168`) treats any future-dated shift as `scheduled`, and `isShiftActive` counts it. The Home hero net, deductions, 13th-month figure, and Budget **"Remaining cash / Available cash"** all include unworked shifts. In the test data, ₱567.88 of planned pay sat inside "Available cash".
- Fix: show **Earned so far** (bold) and **Projected** (lighter/striped). Budget should use earned/received money only, or say "projected".

### 🟠 B8 — Importer silently drops 24h compact times (Reproduced)
- `Dec 20 | 1430-2230` and `Dec 20 | 0600H-1400H` → 0 rows, with no warning (`14:30-22:30` works). This format is common in PH rosters and biometric printouts.
- Fix: support `HHMM` / `HHMMH`, and show "N lines not understood" with the raw text.

### 🟠 B9 — Custom Lottie JSON lives inside `settings`
- Up to 256 KB is stored in `settings.customLottie` (`app.js:4906`). It is re-serialized on **every** `persistSettings` (including debounced typing), written to both localStorage and IndexedDB, and bloats every backup. On low-end phones this costs jank and storage quota.
- Fix: store it in its own IndexedDB key and keep only a reference in settings.

### 🟠 B10 — Holiday table ends in 2029
- `HOL_YEAR` (`app.js:377-382`) hard-codes 2026–2029. After that, Holy Week, Eid, and Chinese New Year silently return `null`. Eid dates are estimates until proclaimed, and holidays get moved or added by proclamation every year.
- Fix: serve a dated `holidays.json` (like `version.json`), add a user editor for local holidays (city charter days etc.), and show a "holiday list not confirmed for YYYY" notice.

### 🟡 Smaller bugs
- **B11** A 24h shift can't be logged: `calcPay` returns `null` when start === end (`app.js:466`).
- **B12** The unpaid break is always placed at the exact middle of the shift (`app.js:472`), which skews ND and midnight-split math for graveyard shifts. Offer a break start time.
- **B13** Late minutes are always cut from the **start**. Undertime (leaving early) should cut from the end, and the difference matters for ND hours.
- **B14** Lite-mode "auto" turns on when `hardwareConcurrency ≤ 4` **or** `deviceMemory ≤ 4` (`app.js:229`, duplicated in `index.html`). That catches many normal mid-range phones. Use `isLowRamDevice()` / `deviceMemory ≤ 2`.
- **B15** `sw.js` caches error responses (404/500) because it never checks `res.ok`.
- **B16** The notification polyfill (`index.html` pre-paint) reports `"granted"` when the bridge throws.
- **B17** The 13th-month card says "full year reached" on Dec 12 while the Dec 16–31 cutoff is still ahead, so "Projected year-end" equals "earned".
- **B18** Every tap vibrates (`app.js` bottom `click` listener) and there's no setting to turn it off.

---

## 2. Security & privacy

What's already good: user text is escaped consistently (`esc()`); restore is sanitized (`__proto__` stripped, update repo can't be hijacked); CSV-injection guard; AES-GCM + PBKDF2 encrypted export; APK updater checks host allowlist, package name, newer versionCode, and signing cert; WebView has file/content access off; `allowBackup=false`; no cleartext.

Gaps:
1. **B3 above**: plaintext public auto-backup and the PIN bypass.
2. **The PIN is a privacy screen, not encryption.** All data is plaintext in localStorage/IndexedDB and the page renders behind the lock. A 4-digit PIN is only 10k combinations. Say this honestly in the UI, or encrypt data at rest with a Keystore-wrapped key.
3. **The public repo contains real payslip data.** `scripts/test_engine.js:217+` has real first names ("Aaron", "Lorraine") with exact net pay and deductions, and `kakashimoto14/suweldopulse` is **public**. Anonymize them (RA 10173 Data Privacy Act); git history keeps the old data, so consider a rewrite if needed.
4. **No security headers on Vercel** (CSP, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`). 227 inline `onclick` handlers make a strict CSP impossible today.

---

## 3. HR / Philippine payroll compliance review

Correct ✔: SSS 2025 schedule (5% EE, MSC ₱5k–₱35k, ₱500 brackets); PhilHealth 5% split (₱10k floor / ₱100k ceiling); Pag-IBIG 1%/2% with ₱200 cap; TRAIN 2023+ withholding brackets; MWE exemption; ND 10% computed on the holiday/OT rate; OT +25% regular / +30% premium days; special 130%, regular 200%, special-on-rest-day 150%, holiday-on-rest-day 260%; last-Monday-of-August Heroes Day.

Issues:
1. **The "Pre-holiday 1.30×" rule is presented as law, and it is ON by default (Crew).** Nothing in the Labor Code or the DOLE Handbook requires 130% on the day *before* a regular holiday. It's an employer policy. Workers may wrongly conclude they're underpaid. Default it OFF and label it "Company policy, only if your employer pays it".
2. **"Min cutoff pay ₱2,000 before SSS/PH" and "1st-cutoff only" deduction** are company payroll practices, not law. Label them that way.
3. **Missing day types:** ordinary *rest day* (130%), *double regular holiday* (300%; 390% on a rest day). Today the only way to get 1.3× on a rest day is to choose "Special non-working", which mislabels the payslip and drops the shift from "basic".
4. **Unworked regular holiday pay (100%) is missing.** Covered employees, part-timers included (pro-rata), are paid for regular holidays they don't work if present or on paid leave the workday before. That is a real gap for crew workers.
5. **"Basic excludes holiday hours" removes the whole holiday shift from basic.** PD 851 rules exclude *premiums*, not the 100% base. This likely **understates the 13th-month pay** and the Pag-IBIG/PhilHealth base. Count the 1.0× portion as basic, or say clearly that it's employer-specific.
6. **Rates are hard-coded.** Put SSS/PhilHealth/Pag-IBIG/tax/wage tables in a versioned, dated config. Show "Rates as of …" with source links (SSS circular, PhilHealth advisory, Wage Order no.), and update it remotely without an APK release.
7. **Wage presets:** show the wage-order number, effective date, and establishment class next to each preset, and check every value against NWPC before each release. I couldn't verify the "NCR 2026/2027" figures from here.
8. **Tax:** the annualization ignores the ₱90k 13th-month/other-benefits exemption and the year-end adjustment. It's OK as an estimate, but label it as one.
9. **Payslip layout:** "Overtime & holiday premium" is one line while the header shows "0h overtime". Real PH payslips list Regular · OT · ND · Holiday · Rest day separately; mirror that so users can compare line by line.

---

## 4. UI / UX review (modern fintech lens)

What works: a clean banking-style hero, good dark and AMOLED themes, a strong desktop sidebar layout, a fast shift sheet with presets, a thoughtful confirm/undo pattern, and an excellent importer for free text.

Problems and recommendations:
1. **Information architecture.** Budget and Insights aren't in the bottom nav, so they're reachable only via Home tiles, and while you're on them the "Home" tab stays highlighted. "Log shift" exists 3 times (tile, centre FAB, sidebar). Suggested nav: **Home · Shifts · (+) · Money (Budget+Dues) · Payslip**, with Settings/Insights behind a header avatar or a "More" tab.
2. **Conflicting numbers.** Home shows "+27.2% vs prev" (net) and "+43% vs prev" (gross trend) on the same screen. Label the basis ("Net vs last cutoff") or use one metric.
3. **Cryptic labels:** "3 DAYS" ring (to payday? left in cutoff?), "57h · 9sh", "Eff. ₱78.80/hr", "MSC", "MWE", "true-up", "1st-cutoff stat". Use plain words and add ⓘ explainers (Taglish would help your audience).
4. **Earned vs projected** (B7): a split progress bar (solid earned, hatched planned) would make the hero honest.
5. **Cutoff trend** shows ₱0 bars for periods before the user started, which reads as "failed". Trim leading empty periods.
6. **Settings is one very dense accordion.** The category chips help, but each group still holds 15+ controls. Use progressive disclosure: "Basic" (rate, cutoff, profile) vs "Advanced payroll rules". "Open release page" and "Releases page" are duplicate buttons.
7. **Typography and contrast.** ~110 text styles are 10–11.5px, plus 7px and 8.5px. `--t3 #7C889B` on white is **≈3.6:1** (fails WCAG AA 4.5:1). Use a 12px minimum and `--t3 ≈ #64748B` (≈4.8:1).
8. **320px:** the hero header truncates ("MAIN PAYROLL · 1ST C…"). Wrap it or shorten it to "Payroll · 1st".
9. **Accessibility.** 22 `<div onclick>` in `index.html` have no `role`/`tabindex`; `app.css:550` removes the focus outline on inputs, so make sure a visible ring replaces it. Respect a "reduce haptics" setting.
10. **Importer feedback:** show skipped lines (B8) and a preview diff against existing shifts before import.
11. **Payslip actions** (Copy / Image / PDF) sit under the fold on mobile. A sticky "Share payslip" button would make them findable.

---

## 5. Engineering / maintainability
- `app.js` is a single 5,196-line, 328 KB file and `index.html` is 126 KB of global functions and inline handlers. Split it into modules (engine / storage / views / native bridge) and add an esbuild step with minification and hashed filenames. That gives a smaller payload on low-end phones, enables CSP, and makes the engine testable without DOM mocks.
- CI runs tests only on pushes to `main` and on tags. Add `pull_request`. Add regression tests for B1, B4, B5, B6, and B8.
- Every persist re-stringifies whole arrays into **both** localStorage and IndexedDB. That's fine now, but make IndexedDB the source of truth before data grows (years of shifts).
- Pin GitHub Actions to commit SHAs (`softprops/action-gh-release@v2` etc.) for supply-chain safety.

---

## 6. Best features to add (prioritised for PH hourly/crew workers)
1. **"Am I paid right?" discrepancy report.** Compare an entered or **scanned payslip (photo OCR)** line by line with the computed one, then export a polite, itemized PDF for HR ("Nov 30 holiday paid at 100%, expected 200% → short ₱295").
2. **Contribution remittance checker.** Monthly reminder to compare deducted SSS/PhilHealth/Pag-IBIG with what's posted in My.SSS / MemberGov / Virtual Pag-IBIG, with a checklist and a log of gaps. Non-remittance is a very common crew complaint.
3. **Leave & holiday entitlements.** SIL (5 days/yr after 1 year), VL/SL balances, unworked regular holiday pay, and a 13th-month "due by Dec 24" alert.
4. **Final-pay / resignation calculator.** Pro-rated 13th month, cash conversion of unused SIL, last salary, and the 30-day release rule (DOLE Labor Advisory 06-2020).
5. **Encrypted cloud sync / multi-device** (e.g., Google Drive appDataFolder). Single-device localStorage is the biggest data-loss risk.
6. **Remote rules & holiday packs** with an in-app "rates updated" notice and a local holiday editor.
7. **BIR 2316 / annual summary** for non-MWE users (taxable vs non-taxable, the ₱90k ceiling).
8. **Filipino/Taglish UI option.**
9. **Payday allocation.** On payday, auto-suggest moving the savings split into vaults and pay due bills/PayLater in one tap. Optionally import GCash/Maya CSV statements.
10. **Attendance proof.** Optional clock-in photo/time stamp kept with each shift, as evidence in pay disputes.

---

## 7. Fix order I'd suggest
1. B1 (ND reset), B2 (boot crash), B3 (backup privacy and PIN bypass), test-fixture PII. These are small fixes with high impact.
2. B4 (multi-job OT/deductions), B5 (weekly keys + migration), B6 (bill IDs on restore).
3. HR labeling: pre-holiday default OFF, "company policy" labels, rest day and double holiday types, unworked holiday pay.
4. Earned vs projected (B7), importer (B8), contrast and font-size pass.
5. Features 1–3 from section 6.

---

## Resolution in v2.10.0

- **Fixed:** all bugs B1–B18, the security and privacy holes (the Documents backup is now encrypted, Forgot PIN erases every copy, and the web build has security headers), the HR and payroll items, and the UI/UX items listed above.
- **Correction to this review:** the item that said "excluding holiday hours from basic understates the 13th month" was wrong. DOLE's 13th-month guidelines leave premium, night differential and holiday pay out of basic salary, so the existing calculation stays. v2.10.0 only makes the label clearer and separates earned pay from planned shifts.
- **Not changed:** if your jobs use different cutoff schedules, shifts are still grouped by the active job's schedule.
- **Verification:**
  - 33 engine tests run in CI.
  - A 74-step browser walkthrough was run before release: first shift, navigation, settings, local holidays, holiday pay, importer, rest day, corrupt-data boot, PIN, and every view at 320, 390 and 1366 px in light and dark.
- **Play Protect:** see `docs/PLAY_PROTECT.md`.
