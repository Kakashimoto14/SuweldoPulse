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

## 5. Can the repo be private?

Yes, but **not as a simple switch**: five things would break the day you flip it.

| What | Why it breaks |
|---|---|
| App updates (every installed APK) | The app checks `api.github.com/.../releases/latest` without logging in. A private repo answers "not found", so nobody gets updates. |
| `suweldopulse.vercel.app/android` | The APK lives in GitHub Releases. Private release files need a GitHub login. |
| Holiday list updates | The app reads `holidays.json` from `raw.githubusercontent.com`. Private files need a login. |
| Report a problem | It opens a GitHub issue form. Strangers can't see a private repo. |
| Version check fallback | Reads `version.json` from the repo. Same problem. |

What keeps working: the website on Vercel (the free Hobby plan can deploy private repos from a personal account), and GitHub Actions (2,000 free minutes a month for private repos, plenty for this app).

**If you want it private, the safe way (two repos):**
1. Keep `SuweldoPulse` private (your code).
2. Make a small **public** repo, e.g. `SuweldoPulse-releases`, that only holds releases, `holidays.json` and `version.json`.
3. CI publishes each APK to the public repo (needs a GitHub token saved as a secret).
4. Change `DEFAULT_REPO` in `app.js`, the `/android` link in `vercel.json`, and the feedback link.
5. Ship one APK update **before** going private, so installed copies switch to the new repo first.

**Recommendation for now: stay public.**
- There are no secrets in the repo. Your signing key is in GitHub Secrets, not in the code.
- Copying risk is low: there is no LICENSE file, so by default nobody may legally reuse or republish your code.
- "Anyone can check the code" builds trust with users.
- Going private makes sense later, e.g. if you add paid features. Ask Claude to set up the two-repo version then.
