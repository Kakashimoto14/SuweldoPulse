# How to post SweldoPulse and get users (no budget)

Goal for the first 30 days: **1,000 people open the site, 300 install it.**
Every post sends people to **one link**: https://suweldopulse.vercel.app
They tap **Install** there, or **APK** to download the Android app file. No GitHub, no Play Store.

---

## Your links (use these only)

| Who | Link | What happens |
|---|---|---|
| Everyone (main link) | `https://suweldopulse.vercel.app` | Opens the app. Android sees **Install** and **APK** buttons. iPhone gets 3 short steps. |
| Android, wants the app file | `https://suweldopulse.vercel.app/android` | Downloads the APK right away, no GitHub page. |
| Facebook/Messenger viewers | the main link | Facebook's own browser can't install apps. The app tells them to tap **⋮ → Open in browser** first. |

Your link shows a **preview picture** when pasted in Facebook or Messenger (`og-image.png`).
If an old preview shows, paste the link in Facebook's Sharing Debugger and tap **Scrape Again**.

## Your images (in the `promo/` folder)

All images are in English and come in **light** and **dark** versions. All captions below are in Taglish.
Every phone screen is the **full app screen** (sample data, Saturday Dec 12, 2026, 1st cutoff).

**Light or dark?** Use **light** in Facebook groups (most people browse in light mode, and light stands out in the feed). Use **dark** on TikTok, Reels and Stories, where the app around it is dark. Don't mix both in one album.

| File | Use it for |
|---|---|
| `promo/post-founder-light.jpg` / `-dark.jpg` | **Day 1 story post.** "Made by a working student." Portrait 4:5, fills the Facebook feed. |
| `promo/post-square-light.jpg` / `-dark.jpg` | Group posts, Instagram feed |
| `promo/post-story-light.jpg` / `-dark.jpg` | FB/IG Story, TikTok cover, Reels cover |
| `promo/features/light/` or `promo/features/dark/` | **Feature album / carousel** (11 images, 4:5). Post one folder, all 11 together, in order. The last one has the install steps and the disclaimer. |
| `og-image.png` | Shows by itself when you paste the link |

Even better: a photo of **you** (no company logo showing) holding your phone with the app open. Faces get more likes than screenshots.
Best proof: your **own payslip beside the app**, same take-home amount, names and IDs blurred.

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

## Who it's for (your target audience)

| Group | Why they need it | What to tell them |
|---|---|---|
| 🎓 **Working students** (part-time in fast food, retail, cafés) | Small, changing hours. Every peso counts for tuition and baon. | "Alam mo agad kung magkano ang matatanggap mo bago pa ang sahod." |
| 🍔 **Fast-food & retail crew** | Per-hour or per-day pay, rotating shifts, closing shifts, holidays. | "Gawa ng kapwa crew. Tama ang night diff at holiday pay." |
| 🎧 **BPO agents** | Night shift, night diff, OT, holidays. Payslips are confusing. | "I-check kung tama ang ND at holiday pay mo." |
| ⏱️ **Hourly, daily and contractual workers** (warehouse, service crew, staff) | Pay changes every cutoff. | "I-log lang ang shift. Automatic ang SSS, PhilHealth, Pag-IBIG at tax." |
| 💻 **Freelancers with side gigs** | Many income sources. | "Isang app para sa sweldo at raket." |

**Secondary:** HR and payroll people (they check your math and recommend it) and parents of working students (they share it).

**Main pain points:** "Hindi ko alam ang exact sweldo ko." · "Baka kulang ang bayad sa holiday o night diff." · "Ubos agad ang sweldo."
**Your angle:** *Gawa ng working student na crew din.* Lead with your story, not the features.

> ⚠️ Mentioning McDonald's: talk about it as **your own experience**. Don't use the McDonald's logo, uniform logo or store photos in posts, and add the line *"Personal project ko po ito, hindi official app ng McDonald's."* Check your store's social media rules if you're unsure.

---

## Where to post

Search Facebook for these and join 10–15 active groups (posts in the last day, 10k+ members):

- **Crew:** "fast food crew Philippines", "service crew", "McDo crew", "Jollibee crew", "retail crew", "mall employees", "7-Eleven crew"
- **Students:** "working students Philippines", "student scholars PH", your school's freedom wall and student groups
- **BPO:** "BPO Philippines", "call center agents", "night shift workers PH"
- **Money:** "Pinoy budgeting", "ipon challenge", "personal finance Philippines", "sahod tips"
- **Jobs and HR:** "job hiring Philippines", "part time jobs Philippines", "HR Philippines" (ask HR people to check your math)
- **Freelancers:** "Filipino freelancers", "virtual assistants Philippines"
- **Reddit:** r/phcareers, r/PHJobs, r/studentsph, r/phinvest (read the rules; post it as "gawa ko 'to, pa-check naman ng math")

**Read each group's rules.** If self-promo isn't allowed, message an admin first:
> "Hi po! Working student po ako at gumawa ako ng libreng sweldo calculator para sa part-timers (walang ads, walang sign-up). Okay lang po ba i-share sa group? 🙏"

---

## 7-day schedule

Best times (Philippines): **12–1 PM** (lunch) and **8–10 PM** (after shift). Payday weeks (the 13th–15th and the 28th–30th) work best: people are checking their pay.

| Day | Post | Image | Where |
|---|---|---|---|
| 1 | **Post A: your story** | `post-founder-light.jpg` or your photo | Your Page, your own profile, 3 groups |
| 2 | Reply to every comment. Fix any reported bug. | — | — |
| 3 | Post B: feature album (11 images) | `promo/features/light/` | Your Page + 4 more groups |
| 4 | Post D: 15-second video | `post-story-dark.jpg` as cover | TikTok, FB Reels, IG Reels |
| 5 | Post C: question hook, or Post E: payslip proof | `post-square-light.jpg` / your blurred payslip | 4 more groups, your Page |
| 6 | Post F: "inayos ko na" update | screenshot of the fix | Your Page + groups where people commented |
| 7 | Check your numbers. Repost the best post in new groups. | — | — |

Then: one post every 2–3 days, always near payday.
Don't paste the same text in many groups the same hour. Facebook marks it as spam. Change the first line, wait 30+ minutes between groups.

---

## Ready-to-paste posts (Taglish, casual)

Every long post ends with the same two blocks. Copy them as they are.

**Feedback block**
> Open ako sa feedback! 🙏 May bug, mali sa compute, o feature na gusto mo? Tap **Settings → Report a problem** sa app, or i-message mo lang ako dito. Binabasa ko lahat 💬

**Disclaimer block**
> ⚠️ *Disclaimer: Estimate lang po ang computation. Ang official payslip ng employer niyo pa rin ang final. Personal project ko ito, hindi official app ng McDonald's at hindi konektado sa SSS, PhilHealth, Pag-IBIG o BIR.*

Short version for Stories, TikTok and short posts:
> *Estimate lang, payslip pa rin ang final. Personal project, hindi official app ng kahit anong company o agency.*

---

### Post A: your story (Day 1, the most important one)

> Confession: working student ako + part-time crew sa McDonald's 🍟📚 and for the longest time, hula-hula lang ang sweldo ko 😅
>
> Sahod day na, tapos: *"Ha? Bakit ganito lang?"* 🥲
> May closing shift, may holiday, may OT… plus kaltas pa ng SSS, PhilHealth at Pag-IBIG. Ang gulo!
>
> So between shifts at klase, nag-build ako ng sarili kong app: **SweldoPulse** 💚
>
> ⏱️ I-log mo lang ang shift → kita mo agad ang take-home mo
> 🌙 Night diff, OT at holiday pay, automatic na
> 🧾 May payslip view, para ma-check kung tama ang sahod mo
> 💸 Budget, bills, utang at ipon goals, in one app
> 🔒 Walang sign-up, walang ads, sa phone mo lang ang data mo
>
> Libre 'to para sa ating mga part-timer, crew, BPO peeps at working students 🙌
>
> 👉 **suweldopulse.vercel.app**
> 🤖 Android: tap **Install** or **APK** sa site para ma-download agad
> 🍎 iPhone: Safari → Share → *Add to Home Screen*
>
> Open ako sa feedback! 🙏 May bug, mali sa compute, o feature na gusto mo? Tap **Settings → Report a problem** sa app, or i-message mo lang ako dito. Binabasa ko lahat 💬
>
> Tag mo na yung katrabaho o kaklase mong laging nagtatanong ng *"magkano kaya sahod ko?"* 👇
>
> ⚠️ *Disclaimer: Estimate lang po ang computation. Ang official payslip ng employer niyo pa rin ang final. Personal project ko ito, hindi official app ng McDonald's at hindi konektado sa SSS, PhilHealth, Pag-IBIG o BIR.*

Image: `promo/post-founder-light.jpg`, or a photo of you with the app open (no company logo).

### Post B: feature album (Day 3, post all 11 images from `promo/features/light/`)

> Swipe ➡️ para makita lahat ng kaya ng SweldoPulse 👀
>
> 1️⃣ Live take-home pay, update every shift
> 2️⃣ Log ng shift in seconds
> 3️⃣ Payslip bago pa mag-payday
> 4️⃣ Budget: needs, wants, savings
> 5️⃣ PayLater, utang at "sino may utang sa'yo" 😅
> 6️⃣ Ipon goals: tuition, bagong phone, emergency fund
> 7️⃣ Side gigs at raket, kasama sa total
> 8️⃣ Buong taon mo: monthly pay at 13th month
> 9️⃣ Lahat ng shifts mo, searchable
>
> Lahat 'yan **libre**. Walang sign-up, gumagana kahit offline 📴
> 👉 suweldopulse.vercel.app (Android: may **APK** download sa site)
>
> Ano pa gusto niyong idagdag? Comment lang or **Settings → Report a problem** sa app 💬
>
> ⚠️ *Estimate lang, payslip pa rin ang final. Personal project, hindi official app ng kahit anong company o agency.*

### Post C: question hook (groups)

> Crew, BPO, working students, real talk lang 👀
> Alam niyo ba **exactly** magkano ang matatanggap niyo bago pa dumating ang payslip?
>
> Ako dati, hindi talaga 😭 Kaya gumawa ako ng libreng app: **SweldoPulse**.
> Log mo lang ang shift ➜ boom, kita mo na ang sahod after kaltas. Kasama na ang night diff at holiday pay 🔥
>
> Try mo 👉 suweldopulse.vercel.app
> Then comment ka kung tugma sa payslip mo! Kung hindi, sabihan mo ako, aayusin ko 🙏
>
> ⚠️ *Estimate lang, payslip pa rin ang final. Personal project, hindi official app ng kahit anong company o agency.*

Image: `promo/post-square-light.jpg`

### Post D: video (TikTok / Reels)

**On-screen text is in English (like the images). Script, 15 seconds:**
1. (0–3s) You at home or in the break room, no logos. Text: *"Working student. Part-time crew."*
2. (3–6s) Text: *"Payday: why is it only this much?"* Show a blurred payslip, confused face 🥲
3. (6–12s) Open the app → tap **+** → pick 10 PM–7 AM → take-home goes up. Text: *"So I built my own app."*
4. (12–15s) Swipe through Payslip and Money. Text: *"Free · suweldopulse.vercel.app"*

**Caption:**
> POV: working student ka na laging nagugulat sa sahod 😭 kaya gumawa ako ng sariling app 💚
> Libre, walang sign-up. Link sa bio! Feedback welcome, comment lang 🙏
> *Estimate lang, payslip pa rin ang final.*
> #workingstudent #crewlife #sweldo #payday #bpo #ipon #budgeting #fyp

Put `suweldopulse.vercel.app` in your TikTok and IG bio. Cover image: `promo/post-story-dark.jpg`.

### Post E: proof

> Nag-test ako: SweldoPulse vs actual payslip ko this cutoff 👇
> **Tugma!** 🙌 Kasama na ang night diff at deductions.
>
> Kung part-timer ka rin, try mo, libre: suweldopulse.vercel.app
> Pag hindi tugma sa'yo, message mo ako para ma-fix natin 🙏
>
> ⚠️ *Estimate lang, payslip pa rin ang final. Personal project, hindi official app ng kahit anong company o agency.*

Image: your payslip beside the app, names and IDs blurred.

### Post F: update

> Grabe, salamat sa lahat ng nag-try ng SweldoPulse! 🥹🙏 Eto na ang mga inayos ko galing sa feedback niyo:
> • [fix 1]
> • [fix 2]
>
> I-refresh lang ang site (or i-update ang app).
> Keep it coming! **Settings → Report a problem** or message lang 💬
> suweldopulse.vercel.app

### Story caption (FB/IG Story)

> Gawa ko 'to para sa ating mga part-timer 💚 Libre! Tap the link 👉 suweldopulse.vercel.app
> *Estimate lang, payslip pa rin ang final.*

Image: `promo/post-story-dark.jpg`

### Reddit (r/phcareers, r/studentsph)

> **Gumawa ako ng libreng sweldo tracker para sa part-timers, pa-check naman ng math 🙏**
>
> Working student ako at part-time crew sa McDonald's. Lagi akong nagugulat sa sahod, kaya gumawa ako ng app: log mo lang ang shift, tapos automatic ang SSS, PhilHealth, Pag-IBIG at withholding tax, pati night diff, OT at holiday pay.
>
> Walang account, walang ads, sa phone lang ang data, gumagana offline. May Android APK download din sa site.
> https://suweldopulse.vercel.app
>
> Lalo na sa mga HR o payroll people dito, pa-check naman kung tama ang computation. Open ako sa kahit anong feedback, dito sa comments or sa **Report a problem** sa app.
>
> *Disclaimer: estimate lang, payslip pa rin ang final. Personal project ko ito, hindi official app ng McDonald's o ng kahit anong government agency.*

---

## Replying to comments (copy-paste)

| They say | You reply |
|---|---|
| "Paano i-install?" | "Buksan lang po ang link sa Chrome, tap **Install** or **APK** 😊 Sa iPhone: Safari → Share → *Add to Home Screen*." |
| "Ayaw mag-install sa FB" | "Tap po ang ⋮ sa taas → *Open in browser*. Hindi kaya ng FB browser mag-install." |
| "Safe ba?" | "Opo! Walang sign-up, walang ads. Nasa phone niyo lang ang data niyo, hindi ko nakikita 🔒" |
| "Paano mo nagawa 'yan?" | "Self-study lang po, after shift at klase 😅 Matagal, pero sulit kung makakatulong sa iba!" |
| "Pwede ba sa ibang company?" | "Opo! Kahit anong trabaho na per hour o per day ang bayad: crew, BPO, retail, warehouse." |
| "Official app ba ng McDo?" | "Hindi po, personal project ko lang. Gawa ng crew para sa lahat ng part-timers 😊" |
| "Play Protect warning" | "Normal po sa apps na hindi galing Play Store. Tap *More details → Install anyway*. Or gamitin ang website + Install, walang warning." |
| "Mali ang computation" | "Salamat po sa pag-report! 🙏 Pa-send po ng screenshot (blur ang pangalan)? Aayusin ko agad." Then tap **Report a problem** yourself so you keep track. |
| "May iPhone version?" | "Opo! Buksan sa Safari → Share → *Add to Home Screen*. Parang app na rin." |
| "Sana may ganito dati pa" | "Kaya nga po ginawa ko 🥹 Pa-share naman sa mga kapwa working student!" |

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
