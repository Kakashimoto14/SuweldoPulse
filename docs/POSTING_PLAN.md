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

All images are in English. All captions below are in Taglish.

| File | Use it for |
|---|---|
| `promo/post-founder.jpg` | **Day 1 story post.** "Made by a working student." Portrait 4:5, fills the Facebook feed. |
| `promo/post-square.jpg` | Group posts, Instagram feed |
| `promo/post-story.jpg` | FB/IG Story, TikTok cover, Reels cover |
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
| 1 | **Post A: your story** | `post-founder.jpg` or your photo | Your Page, your own profile, 3 groups |
| 2 | Reply to every comment. Fix any reported bug. | — | — |
| 3 | Post B: question hook | `post-square.jpg` | 4 more groups |
| 4 | Post C: 15-second video | `post-story.jpg` as cover | TikTok, FB Reels, IG Reels |
| 5 | Post D: payslip proof | your blurred payslip + app | 4 more groups, your Page |
| 6 | Post E: "inayos ko na" update | screenshot of the fix | Your Page + groups where people commented |
| 7 | Check your numbers. Repost the best post in new groups. | — | — |

Then: one post every 2–3 days, always near payday.
Don't paste the same text in many groups the same hour. Facebook marks it as spam. Change the first line, wait 30+ minutes between groups.

---

## Ready-to-paste posts (Taglish)

### Post A: your story (Day 1, the most important post)

> Working student ako at part-time crew sa McDonald's 🍟📚
>
> Every cutoff, iisa lang ang tanong ko: *"Magkano kaya talaga ang matatanggap ko?"* 🤔
> May closing shift, may holiday, may OT… tapos may kaltas pa na SSS, PhilHealth at Pag-IBIG. Ang hirap i-compute sa notes app lang 😅
>
> Kaya sa gitna ng shifts at klase, gumawa ako ng sarili kong app: **SweldoPulse** 💚
>
> I-log mo lang ang shift mo, makikita mo agad:
> ✅ Take-home pay mo after SSS, PhilHealth, Pag-IBIG at tax
> ✅ Night diff, OT, holiday pay (2× / 1.3×) at rest day
> ✅ Payslip view: i-compare sa totoong sweldo mo
> ✅ Budget, bills at utang tracker
>
> 🔒 Walang sign-up. Walang ads. Nasa phone mo lang ang data mo.
> 💸 Libre, para sa ating mga part-timer, crew, BPO agents at working students.
>
> 📱 Buksan + tap **Install**: https://suweldopulse.vercel.app
>
> First app ko 'to, kaya kung may mali sa computation, comment lang, aayusin ko agad 🙏
> May kakilala kang working student o crew? I-tag mo na! 👇
>
> *Personal project ko po ito, hindi official app ng McDonald's.*

Image: `promo/post-founder.jpg` or your own photo with the app.

### Post B: question hook (groups)

> Crew, BPO, working students, tanong lang 👀
> Alam niyo ba **exactly** kung magkano ang take-home niyo bago pa dumating ang payslip?
>
> Ako dati, hindi 😅 Working student ako at crew sa McDo, kaya gumawa ako ng libreng app para dito: **SweldoPulse**.
> I-log ang shift ➜ makikita agad ang sweldo after kaltas. Kasama na ang night diff at holiday pay.
>
> Libre, walang sign-up 👉 https://suweldopulse.vercel.app
> Comment kayo kung tugma sa payslip niyo! 👇

Image: `promo/post-square.jpg`

### Post C: video (TikTok / Reels)

**On-screen text is in English (like the images). Script, 15 seconds:**
1. (0–3s) You in your break room or at home, no logos. Text: *"Working student. Part-time crew."*
2. (3–6s) Text: *"I never knew my exact pay."* Show a blurred payslip.
3. (6–12s) Open the app → tap **+** → pick 10 PM–7 AM → take-home goes up. Text: *"So I built an app."*
4. (12–15s) Payslip tab. Text: *"Free · suweldopulse.vercel.app"*

**Caption:**
> POV: working student ka na hindi alam kung magkano ang sweldo mo 😭 kaya gumawa ako ng sarili kong app 💚
> Libre, walang sign-up. Link sa bio!
> #workingstudent #crewlife #sweldo #payday #bpo #ipon #budgeting #fyp

Put `suweldopulse.vercel.app` in your TikTok and IG bio. Cover image: `promo/post-story.jpg`.

### Post D: proof

> Tinry ko i-compare ang SweldoPulse sa actual payslip ko this cutoff 👇
> **Tugma!** Kasama na ang night diff at deductions 🙌
>
> Kung part-timer ka rin, try mo, libre: https://suweldopulse.vercel.app

Image: your payslip beside the app, names and IDs blurred.

### Post E: update

> Salamat sa lahat ng nag-try ng SweldoPulse! 🥹🙏 Inayos ko na ang mga ni-report ninyo:
> • [fix 1]
> • [fix 2]
> I-refresh lang ang site (or i-update ang app). Tuloy lang ang feedback, binabasa ko lahat!
> https://suweldopulse.vercel.app

### Story caption (FB/IG Story)

> Gawa ko 'to para sa ating mga part-timer 💚 Tap the link 👉 suweldopulse.vercel.app

Image: `promo/post-story.jpg`

### Reddit (r/phcareers, r/studentsph)

> **Gumawa ako ng libreng sweldo tracker para sa part-timers, pa-check naman ng math 🙏**
>
> Working student ako at part-time crew sa McDonald's. Lagi kong hindi alam kung magkano talaga ang take-home ko, kaya gumawa ako ng app: i-log ang shift, tapos automatic ang SSS, PhilHealth, Pag-IBIG at withholding tax, pati night diff, OT at holiday pay.
>
> Walang account, walang ads, nasa phone lang ang data, gumagana offline.
> https://suweldopulse.vercel.app
>
> Lalo na sa mga HR o payroll people dito, pa-check naman kung tama ang computation. Salamat!

---

## Replying to comments (copy-paste)

| They say | You reply |
|---|---|
| "Paano i-install?" | "Buksan lang po ang link sa Chrome, tap **Install** 😊 Sa iPhone: Safari → Share → *Add to Home Screen*." |
| "Ayaw mag-install sa FB" | "Tap po ang ⋮ sa taas → *Open in browser*. Hindi kaya ng FB browser mag-install." |
| "Safe ba?" | "Opo! Walang sign-up, walang ads. Nasa phone niyo lang ang data niyo. Open source pa, kita ang code sa GitHub." |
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
