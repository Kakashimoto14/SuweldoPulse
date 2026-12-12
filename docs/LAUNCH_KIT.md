# SweldoPulse launch kit

Copy, paste, post. Replace `[...]` parts first.

---

## 1. Facebook post (Taglish, for groups)

> **Magkano talaga ang matatanggap mo ngayong cutoff? 💸**
>
> I made a free app for working students, crew, BPO and hourly workers:
> **SweldoPulse**. Log your shift, see your real **take-home pay** after SSS, PhilHealth, Pag-IBIG and tax.
>
> ✅ Night diff, OT, holidays (2× / 1.3×), rest days
> ✅ Payslip view: compare with your actual sweldo
> ✅ Budget, bills, utang tracker
> ✅ **Walang sign-up. Data stays on your phone.**
>
> 📱 Open + tap **Install** (Android & iPhone): https://suweldopulse.vercel.app
> 🤖 Android app file (direct download): https://suweldopulse.vercel.app/android
>
> Tested against real payslips. If may mali, comment lang. Aayusin ko agad 🙏
>
> [Photo: promo/post-square.jpg, or the app beside your real payslip with names and IDs blurred]

**Tips**
- Post the payslip-vs-app photo. Proof beats features.
- Good groups: working students, fast-food/retail crew, BPO, Pinoy freelancers, your school/company groups. Read each group's rules first.
- Reply to every comment the first 24 hours. Fix reported bugs fast and post "Fixed in v2.x" updates.
- If someone asks about the "Play Protect" warning, explain: "Normal ito sa apps na hindi galing Play Store. Tap *Scan app*, it will pass."

## 2. Short post (English, for TikTok/Reels caption or X)

> Log a shift → see your real take-home pay (SSS, PhilHealth, Pag-IBIG, tax).
> Free · no sign-up · data stays on your phone.
> suweldopulse.vercel.app

**15-second video idea:** open app → tap + → pick 4 PM–10 PM → take-home updates → cut to the payslip with the same amount.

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
