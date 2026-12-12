# How to post SweldoPulse and get users (no budget)

Goal for the first 30 days: **1,000 people open the site, 300 install it.**
Every post sends people to **one link**: https://suweldopulse.vercel.app
They tap **Install** there. No GitHub, no Play Store.

---

## Your links (use these only)

| Who | Link | What happens |
|---|---|---|
| Everyone (main link) | `https://suweldopulse.vercel.app` | Opens the app. A banner says **Install**. One tap on Android Chrome. iPhone shows 3 short steps. |
| Android, wants the app file | `https://suweldopulse.vercel.app/android` | Downloads the APK right away, no GitHub page. |
| Facebook/Messenger viewers | the main link | Facebook's own browser can't install apps. The app tells them to tap **⋮ → Open in browser** first. |

Your link shows a **preview picture** when pasted in Facebook or Messenger (`og-image.png`).
If an old preview shows, paste the link in Facebook's Sharing Debugger and tap **Scrape Again**.

## Your images (in the `promo/` folder)

| File | Use it for |
|---|---|
| `promo/post-square.jpg` | Facebook group posts, Instagram feed |
| `promo/post-story.jpg` | FB/IG Story, TikTok cover, Reels cover |
| `og-image.png` | Shows by itself when you paste the link |

Best of all: your **own payslip beside the app**, same take-home amount, names and IDs blurred. Proof beats features.

---

## Before day 1 (30 minutes)

1. Push v2.13.0 and wait for Vercel to finish deploying.
2. Open the site on your phone in Chrome. Check the **Install** banner shows and works.
3. Open `https://suweldopulse.vercel.app/android`. It should download `SweldoPulse.apk`.
   (Works after the v2.13.0 GitHub release is done.)
4. Vercel → your project → **Analytics** → **Enable**. This is your user count.
5. Make a Facebook **Page** called *SweldoPulse*. Post the square image there first.
   Groups trust a Page more than a new profile, and you can reply as the Page.
6. Optional: add your GCash QR as `support-qr.png` (see `GOING_PUBLIC.md`).

---

## Where to post

Search Facebook for these and join 10–15 active groups (posts in the last day, 10k+ members):

- **Workers:** "BPO Philippines", "call center agents", "Jollibee crew", "fast food crew", "retail crew", "SM employees", "warehouse jobs Philippines"
- **Students:** "working students Philippines", your school's freedom wall or student groups
- **Money:** "Pinoy budgeting", "ipon challenge", "personal finance Philippines", "sahod tips"
- **Jobs and HR:** "job hiring Philippines", "HR Philippines" (ask HR people to check your payroll math; they share tools they trust)
- **Freelancers:** "Filipino freelancers", "virtual assistants Philippines"
- **Reddit:** r/phcareers, r/PHJobs, r/phinvest (read the rules; some ban self-promotion, so post it as "I built this, please check my math")

**Read each group's rules.** If self-promo isn't allowed, message an admin first:
> "Hi po! I made a free payroll calculator for workers (no ads, no sign-up). Okay lang po ba i-share sa group?"

---

## 7-day schedule

Best times (Philippines): **12–1 PM** (lunch) and **8–10 PM** (after shift). Payday weeks (the 13th–15th and the 28th–30th) work best: people are checking their pay.

| Day | Post | Where |
|---|---|---|
| 1 | Main Taglish post (Post A) + square image | Your Page, your own profile, 3 groups |
| 2 | Reply to every comment. Fix any reported bug. | — |
| 3 | Post A | 4 more groups |
| 4 | 15-second video (Post C) | TikTok, FB Reels, IG Reels |
| 5 | Payslip-vs-app proof photo (Post B) | 4 more groups, your Page |
| 6 | "Fixed what you reported" update (Post D) | Your Page + groups where people commented |
| 7 | Check your numbers. Repost the best post in new groups. | — |

Then: one post every 2–3 days, always near payday.
Don't paste the same text in many groups the same hour. Facebook marks it as spam. Change the first line, wait 30+ minutes between groups.

---

## Ready-to-paste posts

### Post A: main (Taglish)

> **Magkano talaga ang matatanggap mo ngayong cutoff? 💸**
>
> Gumawa ako ng libreng app para sa crew, BPO, working students at hourly workers: **SweldoPulse**.
> I-log mo lang ang shift, makikita mo agad ang **take-home pay** mo after SSS, PhilHealth, Pag-IBIG at tax.
>
> ✅ Night diff, OT, holiday pay (2× / 1.3×), rest day
> ✅ Payslip view: i-compare sa totoong sweldo mo
> ✅ Budget, bills at utang tracker
> ✅ **Walang sign-up. Sa phone mo lang ang data mo.**
>
> 📱 Buksan + tap **Install**: https://suweldopulse.vercel.app
>
> Libre ito. Kung may mali sa computation, comment lang, aayusin ko agad 🙏

Image: `promo/post-square.jpg`

### Post B: proof (short)

> Tinry ko i-compare ang SweldoPulse sa actual payslip ko this cutoff 👇
> Same take-home, kasama na night diff at deductions.
>
> Libre, walang sign-up: https://suweldopulse.vercel.app

Image: your payslip beside the app, blurred.

### Post C: video (TikTok / Reels)

**Script (15 seconds):**
1. (0–3s) Text on screen: *"Tama ba ang sweldo mo?"* Show a payslip, blurred.
2. (3–10s) Open the app → tap **+** → pick 10 PM–7 AM → take-home goes up, with night diff.
3. (10–15s) Show the Payslip tab. Text: *"Libre. suweldopulse.vercel.app"*

**Caption:**
> Alamin ang totoong sweldo mo bago pa dumating ang payslip 💸 Libre, walang sign-up. Link sa bio.
> #sweldo #payday #bpo #workingstudent #ipon #budgeting #fyp

Put `suweldopulse.vercel.app` in your TikTok/IG bio. Cover image: `promo/post-story.jpg`.

### Post D: update

> Salamat sa mga nag-try ng SweldoPulse! 🙏 Inayos ko na ang mga ni-report ninyo:
> • [fix 1]
> • [fix 2]
> Update lang ang app (or i-refresh ang site). Keep the feedback coming!
> https://suweldopulse.vercel.app

### English version (Reddit, X, international groups)

> I built a free shift and payroll tracker for Filipino hourly workers. Log a shift and it shows your take-home pay after SSS, PhilHealth, Pag-IBIG and withholding tax, including night diff, OT and holiday pay. No account, no ads, data stays on your phone, works offline.
> https://suweldopulse.vercel.app
> I'd love for HR or payroll folks to check my math.

---

## Replying to comments (copy-paste)

| They say | You reply |
|---|---|
| "Paano i-install?" | "Buksan lang po ang link sa Chrome, tap **Install**. Sa iPhone: Safari → Share → *Add to Home Screen* 😊" |
| "Ayaw mag-install sa FB" | "Tap po ang ⋮ sa taas → *Open in browser*. Hindi kaya ng FB browser mag-install." |
| "Safe ba?" | "Opo! Walang sign-up, walang ads. Ang data ninyo nasa phone lang ninyo. Open source pa: kita ang code sa GitHub." |
| "Play Protect warning" | "Normal po ito sa apps na hindi galing Play Store. Tap *More details → Install anyway*. Or gamitin ang website + Install, walang warning." |
| "Mali ang computation" | "Salamat po! Pwede po pa-send ng screenshot (blur ang pangalan)? Aayusin ko agad." Then tap **Report a problem** yourself so you keep track. |
| "May iPhone version?" | "Opo, buksan sa Safari → Share → *Add to Home Screen*. Parang app na rin." |

Reply to **every** comment in the first 24 hours. Each reply pushes your post back up in the group.

---

## Track your numbers (weekly)

| Number | Where |
|---|---|
| Website visitors | Vercel → Analytics → Visitors |
| Installs from the site | Vercel → Analytics → Pages (people opening from the home screen come back often; watch returning visits) |
| APK downloads | Run `node scripts/user_stats.js` |
| What people want | Comments + GitHub issues from **Report a problem** |

Write the numbers down every Sunday. Keep posting where they went up. Stop posting where nothing happened.

When you reach about 300 regular users, use the tips to pay the US$25 Google Play fee (see `LAUNCH_KIT.md`, section 3).
