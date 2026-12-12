# Going public with SweldoPulse

## 1. Before you post (10 minutes)

1. `APP_LINKS.site` is already set to `https://suweldopulse.vercel.app`. For tips, add your GCash/Maya QR as `support-qr.png` (see `docs/LAUNCH_KIT.md`). You can also set `support` to a Ko-fi link and `feedback` to your Messenger link.
   - `site` is the link that **Share app** sends.
   - `support` turns on the **Support ☕** button in Settings, plus a one-time thank-you message after a user has logged 20 shifts. Hidden while it is empty and there is no QR.
2. In Vercel, open **Project → Analytics** and turn on **Web Analytics**. This counts web visitors with no cookies.
3. Put your keystore's SHA-256 fingerprint in `.well-known/assetlinks.json`. The CI build prints it.
4. Push and tag a release (see `BUILD_APK.md`).
5. When you post, link to both:
   - the **web app** (`https://suweldopulse.vercel.app`), which opens instantly with nothing to install
   - the **APK** (`https://github.com/Kakashimoto14/SuweldoPulse/releases/latest`)
   - Also link `https://suweldopulse.vercel.app/privacy.html`. People trust an app more when they can read its privacy promise.

## 2. Counting your users

| What | How | Where you see it |
|---|---|---|
| Web visitors | Vercel Web Analytics (already in the app; just turn it on) | Vercel dashboard → Analytics |
| APK installs and updates | GitHub counts every APK download | Run `node scripts/user_stats.js` in Termux |

- Each update is downloaded again by everyone who updates. So the download count of the **newest release** is a good estimate of active Android users.
- The Android app sends nothing on its own. If you later want exact daily users from the app, that needs a small server, and it must be listed in `privacy.html` first.

## 3. Making money, without scaring users away

What makes people try a payroll app is that it's **free, needs no sign-up, and is private**. Keep those three, and earn on top of them:

1. **Tips (start now).** Make a free Ko-fi or Buy Me a Coffee page, or a simple page showing your GCash/Maya QR, and put it in `APP_LINKS.support`. Filipino users are used to "pa-kape" support. Ask only once, after the app has proven useful (that's already how the app does it).
2. **Pro one-time unlock (later, on Google Play).** Keep payroll math, payslips and deductions free forever. Charge once (about ₱99–₱149) for extras such as:
   - more jobs
   - custom themes
   - printable yearly summary / BIR-ready reports
   - cloud backup

   Sell it through Google Play Billing. Play also removes the Play Protect "scan app" prompt.
3. **Employers and agencies (bigger, later).** Small businesses and manpower agencies need a simple way to compute crew pay. A paid "team" version is where real money usually is.

**Avoid ads on payroll screens.** Ads in a money app look untrustworthy, need extra permissions, and make Play Protect warnings worse.

## 4. What makes people feel it's worth it

- **Instant value.** The first screen asks 3 questions (work, pay, cutoff). Then they tap **+** and see real take-home pay.
- **Proof of accuracy.** Post a side-by-side screenshot of the app vs a real payslip. Blur the names.
- **Privacy promise.** "No sign-up. Your data stays on your phone." It's shown during setup and in Settings → Privacy.
- **Fast answers.** Reply to comments and fix reported issues quickly. Release notes in the app show that you do.
