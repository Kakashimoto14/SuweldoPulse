# Why Google Play Protect asks to "Scan app" on every update

## Short answer

Play Protect shows **"App scan recommended"** for any APK it hasn't seen before
that wasn't installed from Google Play. Each new SweldoPulse version is a new
APK file, so Google hasn't seen it yet and asks again.

App code can't turn this prompt off. Google designed it that way. What the code
*can* do is avoid the things that make Play Protect more suspicious, and that's
done in v2.10.0. The rest is on the publishing side (see the steps below).

## What v2.10.0 changes in the app

| Change | Why it helps |
|---|---|
| `USE_FINGERPRINT` is now requested only on Android 6–8.1 (`maxSdkVersion="27"`) | Newer phones see one fewer permission. Android 9+ uses `USE_BIOMETRIC` instead. Google's guidance is to request only the permissions you need. |
| The auto-backup copy in Documents is now **encrypted** (no plaintext payroll data in shared storage) | Plaintext personal data in shared folders is a privacy red flag. |
| Same package name (`com.kakashimoto14.sweldopulse`) and the same signing key on every build (the CI refuses to build without the `KEYSTORE_B64` secret) | Play Protect builds trust per signing certificate. Changing the key resets that trust, and Android would refuse the update anyway. |

`REQUEST_INSTALL_PACKAGES` is still there because the in-app updater needs it.
If you'd rather never see the warning tied to that permission, remove the
in-app updater and update through GitHub Releases in the browser instead.

## What you can do (in order of effect)

1. **Tap "Scan app" when it appears.** Google scans the APK. If the scan comes
   back clean, that exact file is known from then on and won't be flagged again.
   Each new version is still scanned once.
2. **Never change the signing key.** Back up `KEYSTORE_B64` / `KEYSTORE_PASS`
   somewhere safe. If you lose them, every user has to uninstall and reinstall.
3. **If Play Protect ever *blocks* the app or calls it harmful**, file an appeal
   with the APK's SHA-256 hash. The hash is in the release notes, or run
   `sha256sum SweldoPulse-v2.10.0.apk` in Termux.
   Form: <https://support.google.com/googleplay/android-developer/contact/protectappeals>
   Google says it won't reply. The classification just changes if the appeal
   is accepted.
4. **Long-term fix: get the app registered with Google.** You have two options:
   - Publish through Google Play. The **Internal testing** track is enough, and
     you can add up to 100 testers. Apps installed from Play don't get this prompt.
   - Or sign up for **Android developer verification** with the same package name
     and signing key. Google is requiring this for apps installed outside Play.
     It starts on Sep 30, 2026 in Brazil, Indonesia, Singapore and Thailand,
     and rolls out globally from 2027. Registering early means your APK installs
     as a known, verified app.

## Sources

- Google: Developer guidance for Play Protect warnings – https://developers.google.com/android/play-protect/warning-dev-guidance
- Google: Play Protect appeals form – https://support.google.com/googleplay/android-developer/contact/protectappeals
- Google: Android developer verification – https://support.google.com/android-developer-console/answer/16561738
- 9to5Google: Play Protect "scan app" prompt for sideloaded apps – https://9to5google.com/2023/10/18/google-play-protect-scan/
- Android Authority: sideloading changes timeline – https://www.androidauthority.com/android-sideloading-changes-timeline-3679204/
