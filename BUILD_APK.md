# SweldoPulse v2.12.0 — Report a problem, GCash/Maya support, launch kit

## Building & Publishing via GitHub Actions (Recommended)
Repo: `https://github.com/Kakashimoto14/SuweldoPulse`

1. Extract `SweldoPulse_v2_12_0_Source_and_Build_Kit.zip` into your local `SuweldoPulse` repo. Your private `signing/sweldopulse.jks` is not in the zip, so it stays as it is.
2. Run the unit tests locally, then push and tag `v2.12.0`:
   ```sh
   node scripts/test_engine.js
   git add -A
   git commit -m "v2.12.0: report a problem, GCash/Maya support, launch kit"
   git push origin main
   git tag v2.12.0
   git push origin v2.12.0
   ```
3. GitHub Actions runs the **Engine Unit Tests** (35 tests) first. It then builds and signs `SweldoPulse-v2.12.0.apk` for **Android 16 (API 36)** with `aapt2`, `d8`, `zipalign` and `apksigner` (no Gradle), and attaches the APK to the `v2.12.0` GitHub Release.
4. Pull requests to `main` now run the tests automatically. APKs are built only for tags.

## Play Protect "Scan app" prompt
See [`docs/PLAY_PROTECT.md`](docs/PLAY_PROTECT.md) for why it appears on every sideloaded update and what reduces it.

## Holiday list updates (no new APK needed)
The app downloads `holidays.json` from the `main` branch at most once a day. When Malacañang publishes a proclamation, edit `holidays.json`, change `"updated"`, and push to `main`. Every installed copy picks up the change.

## Going public
See [`docs/GOING_PUBLIC.md`](docs/GOING_PUBLIC.md): links to fill in, how to count users, and ways to earn.

## Launch kit
Facebook post, Play Store listing text and the money setup: [`docs/LAUNCH_KIT.md`](docs/LAUNCH_KIT.md).
