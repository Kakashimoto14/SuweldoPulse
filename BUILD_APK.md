# SweldoPulse v2.13.2 — Shorter tour, APK download on the website, disclaimer, cleaner screens

## Building & Publishing via GitHub Actions (Recommended)
Repo: `https://github.com/Kakashimoto14/SuweldoPulse`

1. Extract `SweldoPulse_v2_13_2_Source_and_Build_Kit.zip` into your local `SuweldoPulse` repo. Your private `signing/sweldopulse.jks` is not in the zip, so it stays as it is.
2. Run the unit tests locally, then push and tag `v2.13.2`:
   ```sh
   node scripts/test_engine.js
   git add -A
   git commit -m "v2.13.2: shorter tour, APK download on the website, disclaimer"
   git push origin main
   git tag v2.13.2
   git push origin v2.13.2
   ```
3. GitHub Actions runs the **Engine Unit Tests** (38 tests) first. It then builds and signs `SweldoPulse-v2.13.2.apk` for **Android 16 (API 36)** with `aapt2`, `d8`, `zipalign` and `apksigner` (no Gradle), and attaches it to the `v2.13.2` GitHub Release, plus a copy named `SweldoPulse.apk` so `https://suweldopulse.vercel.app/android` always downloads the latest app.
4. Pull requests to `main` now run the tests automatically. APKs are built only for tags.

## Play Protect "Scan app" prompt
See [`docs/PLAY_PROTECT.md`](docs/PLAY_PROTECT.md) for why it appears on every sideloaded update and what reduces it.

## Holiday list updates (no new APK needed)
The app downloads `holidays.json` from the `main` branch at most once a day. When Malacañang publishes a proclamation, edit `holidays.json`, change `"updated"`, and push to `main`. Every installed copy picks up the change.

## Going public
See [`docs/GOING_PUBLIC.md`](docs/GOING_PUBLIC.md): links to fill in, how to count users, and ways to earn.

## Launch kit
Facebook post, Play Store listing text and the money setup: [`docs/LAUNCH_KIT.md`](docs/LAUNCH_KIT.md).

## Posting plan
Where to post, a 7-day schedule, ready posts, comment replies and how to track users: [`docs/POSTING_PLAN.md`](docs/POSTING_PLAN.md). Images are in `promo/`, light and dark (feature albums in `promo/features/light` and `promo/features/dark`).
