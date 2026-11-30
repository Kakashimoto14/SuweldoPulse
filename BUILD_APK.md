# SweldoPulse v2.9.0 — Android 16 (API 36), Real-Payslip Calibration, Job Filtering, IndexedDB & After Effects Motion

## Building & Publishing via GitHub Actions (Recommended)
Repo: `https://github.com/Kakashimoto14/SuweldoPulse`

1. Extract `SweldoPulse_v2_9_0_Source_and_Build_Kit.zip` into your local `SuweldoPulse` repo (your private `signing/sweldopulse.jks` stays untouched).
2. Run unit tests locally (optional) and push + tag `v2.9.0`:
   ```cmd
   node scripts/test_engine.js
   git add -A
   git commit -m "v2.9.0: exact PH crew statutory true-up, Android 16 API 36, BiometricPrompt, IndexedDB, job tagging & After Effects/Lottie motion"
   git push origin main
   git tag v2.9.0
   git push origin v2.9.0
   ```
3. GitHub Actions runs **Engine Unit Tests** first, then builds and signs `SweldoPulse-v2.9.0.apk` targeting **Android 16 (API 36)** using `aapt2`, `d8`, `zipalign`, and `apksigner` (zero Gradle), and attaches it to the `v2.9.0` GitHub Release.
