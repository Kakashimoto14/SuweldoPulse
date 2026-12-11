# SweldoPulse v2.9.1 — Unified Settings Hub, Upgraded Payslip, Smart 13th-Month YTD, Biometric Exact-Minute Logging & 10 Bug Fixes

## Building & Publishing via GitHub Actions (Recommended)
Repo: `https://github.com/Kakashimoto14/SuweldoPulse`

1. Extract `SweldoPulse_v2_9_1_Source_and_Build_Kit.zip` into your local `SuweldoPulse` repo (your private `signing/sweldopulse.jks` stays untouched).
2. Run unit tests locally and push + tag `v2.9.1`:
   ```cmd
   node scripts/test_engine.js
   git add -A
   git commit -m "v2.9.1: unified Settings hub, upgraded Payslip, smart 13th-month YTD, exact-minute & late/undertime logging, and 10 bug fixes"
   git push origin main
   git tag v2.9.1
   git push origin v2.9.1
   ```
3. GitHub Actions runs **Engine Unit Tests** (22 assertions) first, then builds and signs `SweldoPulse-v2.9.1.apk` targeting **Android 16 (API 36)** using `aapt2`, `d8`, `zipalign`, and `apksigner` (zero Gradle), and attaches it to the `v2.9.1` GitHub Release.
