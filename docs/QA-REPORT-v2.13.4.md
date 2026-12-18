# SweldoPulse v2.13.4: production QA report

Date: 2026-12-13 · Build: web (Vercel) + Android APK (GitHub Actions)
Roles covered: QA, application engineer, UI/UX designer.
Result: **ready for production.** Every check below passes.

---

## 1. Pay math (independent audit)

A separate calculator was written from the DOLE, SSS, PhilHealth, Pag-IBIG and BIR rules, then compared with the app.

| Check | Cases | Result |
|---|---|---|
| Shift pay: 7 day types × 8 shift shapes × 3 rates × 2 night-diff rates | 336 | All match |
| Late, undertime, fixed break, 24h duty, OT off, rest-day/holiday OT, 2nd shift, midnight holiday split | 11 | All match |
| SSS (MSC ₱5,000–₱35,000, edges ₱5,249.99 / ₱5,250 / ₱34,750), PhilHealth 2.5% (₱10k–₱100k), Pag-IBIG 1%/2% (max ₱200), BIR tax table, minimum-wage earner | 17 amounts × 4 | All match |
| Monthly, semi-monthly (split and crew 1st/2nd cutoff) and weekly schedules | 3 | All match |
| Home = Payslip = Money = Insights, line items add up, 70/20/10 budget, 13th month = basic ÷ 12 | 12 | All match |

Rules used:
- Overtime 125% on a regular day, 130% of the day rate on rest days and holidays.
- Night diff 10% (or your setting) of the rate for that hour, 10 PM–6 AM, OT included.
- A holiday shift that runs past midnight is paid at each day's rate.

## 2. Accessibility (WCAG 2.2 AA)

Tool: axe-core 4 (tags wcag2a, wcag2aa, wcag21aa, wcag22aa) on every screen and sheet, light and dark, 390px and 1366px, plus 8 accent colors, the privacy page and the support page.

Fixed in this release:
- **Contrast 1.4.3:**
  - light gray, green, amber and red text darkened to at least 4.5:1;
  - button text picks white or dark per accent color, so every theme passes;
  - paid bills are no longer faded;
  - privacy and support pages fixed too.
- **Name, role, value 4.1.2:**
  - 15 settings switches now have names;
  - the wallet and Settings tabs are real tabs;
  - two cards no longer use labels that differ from their visible text.
- **Nested controls:** shift rows and wallet cards used to wrap their delete and eye buttons inside another button. Each now has one hidden full-size button underneath, so taps work the same and screen readers read each control once.
- **Target size 2.5.8:** text links and the pay-goal line are at least 24px tall.

## 3. Screens and layout

- Widths: 320, 360, 390, 768, 1024 and 1366px; light and dark; 12 screens and sheets.
- Nothing scrolls sideways; no text is cut off or overlaps a ring or donut.
- Log shift sheet: pay and **Save stay pinned at the bottom** on every size (49 checks).
- Promo images regenerated from the final build (light and dark).

## 4. Lighthouse (local server, no compression)

| | Performance | Accessibility | Best practices | SEO |
|---|---|---|---|---|
| Mobile | 77 | **100** (was 91) | 96 (was 93) | 100 |
| Desktop | 97 | **100** (was 96) | **100** (was 96) | 100 |

Mobile best practices is 96 only because of Lighthouse's "font size" hint. About half the text is 11px labels, which is the minimum label size in Material and Apple's guidelines, and pinch-zoom is allowed. Making every label bigger would crowd the rings and strips on 320px phones, so this stays as it is.

Vercel adds Brotli compression in production (about 414 KB less to download), which raises the performance score.
The console is clean on load: the optional GCash QR is now checked only when Settings opens.

## 5. App, offline and security

- **Offline:** the service worker caches all 15 core files, and the cache name changes every version so updates arrive.
- **Manifest:** valid, with separate "any" and "maskable" icons, 2 screenshots, and `lang` set.
- **Security headers (vercel.json):**
  - Content-Security-Policy (no outside scripts, `frame-ancestors 'none'`);
  - X-Frame-Options DENY, nosniff, Referrer-Policy no-referrer, Permissions-Policy.
- **Cache:** fonts cached for 1 year (immutable), images for 1 week, and `sw.js`, `version.json` and `holidays.json` never cached.
- **Links:** every link and image in index, privacy and support pages resolves. `support-qr.png` is optional: add your QR and the Support button appears.
- **Android:** all 45 classes compile against the Android 16 SDK. CI runs the engine tests before building and signing the APK.

## 6. Test suites

| Suite | Result |
|---|---|
| Engine unit tests (CI) | 40/40 |
| Main QA (all screens, flows, backup, lock) | 93/93 |
| Install and sharing | 33/33 |
| Quick tour | 10/10 |
| Support / QR | 11/11 |
| Log shift sheet | 49/49 |
| Pay audit | 21/21 |
| Accessibility scan | 0 violations |

## 7. Known limits (by design)

- Amounts are estimates. The employer's payslip is final. This is shown in the app and on the last promo image.
- Small chart month bars are 19–21px wide on 320–360px phones. They are spaced so they still pass WCAG 2.5.8 at 360px and wider.
- Android shows a Play Protect notice on sideloaded updates until the app is on the Play Store (see `PLAY_PROTECT.md`).
