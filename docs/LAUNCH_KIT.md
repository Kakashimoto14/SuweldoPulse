# SweldoPulse launch kit

Copy, paste, post. Replace `[...]` parts first.

---

## 1. Facebook posts (Taglish)

All posts, your founder story, the 7-day schedule and comment replies are in [`POSTING_PLAN.md`](POSTING_PLAN.md).
Start with **Post A: your story**. Images (English) are in `promo/`.

## 2. Short caption (TikTok / Reels / Story)

> POV: working student ka na laging nagugulat sa sahod 😭 kaya gumawa ako ng sariling app 💚
> Libre, walang sign-up 👉 suweldopulse.vercel.app
> *Estimate lang, payslip pa rin ang final.*

---

## 3. Google Play listing (ready text)

| Field | Text |
|---|---|
| App name (30) | `SweldoPulse: Sweldo & Shifts` |
| Short description (80) | `See your real take-home pay. SSS, PhilHealth, Pag-IBIG & tax for PH workers.` |
| Category | Finance |
| Tags | Budgeting, Personal finance |
| Contact email | [your support email] |
| Privacy policy URL | `https://suweldopulse.vercel.app/privacy.html` |

**Full description**
```
SweldoPulse shows how much you will actually take home this cutoff.

Log a shift in seconds. SweldoPulse computes your pay the Philippine way:
• Night differential, overtime, rest days
• Regular holidays (2×) and special days (1.3×), including unworked holiday pay
• SSS, PhilHealth, Pag-IBIG and withholding tax
• Minimum wage presets by region
• Semi-monthly, 11–25/26–10, or weekly cutoffs

Also included:
• Payslip view to compare with your employer's payslip
• 13th-month pay estimate
• Budget (needs/wants/savings), bills, PayLater and utang tracker
• Paste your schedule from Messenger and it fills your shifts
• PIN and fingerprint lock, encrypted backups

Private by design:
• No account, no sign-up
• Your pay data stays on your phone
• No ads

Made for working students, crew, BPO agents, retail and hourly workers.
Pay and deductions are estimates. Your employer's payslip is final.
```

**Screenshots (phone, 6 to 8):** Home with take-home, Log shift sheet, Payslip, Money/budget, Holidays, Setup screen. Add a short caption on each, like "Your real take-home", "Log in 3 taps", "Payslip check".

**Data safety form answers**
- Does your app collect or share user data? **No.**
- The app's update/holiday checks contact GitHub with no personal data.
- Data is encrypted in transit: Yes (HTTPS). Users can delete data: Yes (uninstall / Forgot PIN).

### ⚠️ Before uploading to Play (QA blockers)
1. **Self-updater must be removed in the Play version.** Play does not allow apps to download and install their own updates (and restricts `REQUEST_INSTALL_PACKAGES`). The Play build needs the in-app updater and that permission switched off. Play handles updates itself.
2. **Play needs an `.aab` file (App Bundle), not an `.apk`,** for new apps. The current CI makes APKs only.
3. **New personal developer accounts must run a closed test** with a group of testers for 14 days before going public. Check the current tester count in Play Console. Your beta users can be these testers.

Ask Claude for "the Play build" to get items 1 and 2 done.

---

## 4. Money: what to set up (10 minutes)

1. **GCash:** GCash app → *Profile* → *My QR* → save the image. (Maya: *Receive money* → save QR.)
2. Rename it to `support-qr.png` and put it in the repo root (next to `index.html`).
3. Commit, push, tag a new version. The **Support ☕** button appears in Settings by itself. It shows a one-time thank-you after 20 logged shifts, and `https://suweldopulse.vercel.app/support.html` shows the QR for your posts.
4. Optional: put a Ko-fi or Buy Me a Coffee link in `APP_LINKS.support` in `app.js` (international cards and PayPal).
5. Optional: put your Facebook page's Messenger link (`https://m.me/YourPage`) in `APP_LINKS.feedback` so "Report a problem" goes to Messenger instead of GitHub. Most users don't have a GitHub account.

Your QR shows your GCash name. Use a QR you're comfortable sharing publicly.
