#!/usr/bin/env bash
# Builds SweldoPulse.apk with Android 16 (API 36) SDK CLI tools (no Gradle, no Android Studio).
# Uses aapt2, javac, d8, zipalign, apksigner from $ANDROID_HOME (or falls back to Debian apt tools).
set -euo pipefail
cd "$(dirname "$0")/.."

VER=$(python3 -c "import json;print(json.load(open('version.json'))['version'])")
CODE=$(python3 -c "a,b,c=map(int,'$VER'.split('.'));print(a*10000+b*100+c)")
KS=${KEYSTORE:-signing/sweldopulse.jks}; KPASS=${KEYSTORE_PASS:-sweldopulse}; ALIAS=${KEY_ALIAS:-sweldo}
B=build; rm -rf "$B"; mkdir -p "$B/assets/fonts" "$B/gen" "$B/classes"

cp index.html app.css app.js manifest.json version.json holidays.json icon.svg icon-maskable.svg icon-192.png icon-512.png "$B/assets/"
cp fonts/*.woff2 "$B/assets/fonts/"
if [ -f support-qr.png ]; then cp support-qr.png "$B/assets/"; fi

SDK_ROOT="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
if [ -z "$SDK_ROOT" ] && [ -d "/usr/local/lib/android/sdk" ]; then SDK_ROOT="/usr/local/lib/android/sdk"; fi
if [ -z "$SDK_ROOT" ] && [ -d "$HOME/android-sdk" ]; then SDK_ROOT="$HOME/android-sdk"; fi

TARGET_API=36
AJ=""
for api in 36 35 34; do
  if [ -n "$SDK_ROOT" ] && [ -f "$SDK_ROOT/platforms/android-$api/android.jar" ]; then
    AJ="$SDK_ROOT/platforms/android-$api/android.jar"
    TARGET_API=$api
    break
  fi
done

if [ -z "$AJ" ]; then
  echo "ERROR: Android SDK platform android-36 (or 35/34) not found under ANDROID_HOME='$SDK_ROOT'." >&2
  exit 1
fi

BT_DIR=""
if [ -n "$SDK_ROOT" ] && [ -d "$SDK_ROOT/build-tools" ]; then
  BT_DIR=$(ls -d "$SDK_ROOT/build-tools"/* 2>/dev/null | sort -V | tail -n 1 || true)
fi
if [ -z "$BT_DIR" ] || [ ! -x "$BT_DIR/aapt2" ] || [ ! -x "$BT_DIR/d8" ]; then
  echo "ERROR: Android build-tools (aapt2, d8, zipalign, apksigner) not found under '$SDK_ROOT/build-tools'." >&2
  exit 1
fi

AAPT2="$BT_DIR/aapt2"
D8="$BT_DIR/d8"
ZIPALIGN="$BT_DIR/zipalign"
APKSIGNER="$BT_DIR/apksigner"

echo "Building SweldoPulse v$VER (code $CODE) targeting Android API $TARGET_API using $(basename "$BT_DIR")..."

"$AAPT2" compile --dir android/res -o "$B/res.zip"
"$AAPT2" link -o "$B/unsigned.ap_" -I "$AJ" \
  --manifest android/AndroidManifest.xml \
  -A "$B/assets" \
  --java "$B/gen" \
  --min-sdk-version 23 \
  --target-sdk-version "$TARGET_API" \
  --version-code "$CODE" \
  --version-name "$VER" \
  "$B/res.zip"

javac -nowarn -source 8 -target 8 -bootclasspath "$AJ" -d "$B/classes" $(find "$B/gen" android/java -name '*.java')
"$D8" --release --min-api 23 --lib "$AJ" --output "$B" $(find "$B/classes" -name '*.class')

python3 - "$B/unsigned.ap_" "$B/classes.dex" <<'PYEOF'
import sys, zipfile
with zipfile.ZipFile(sys.argv[1], "a", zipfile.ZIP_DEFLATED) as zf:
    zf.write(sys.argv[2], "classes.dex")
PYEOF

"$ZIPALIGN" -f -p 4 "$B/unsigned.ap_" "$B/aligned.apk"

if [ ! -s "$KS" ] && [ "${CI:-}" = "true" ]; then
  echo "ERROR: signing key missing in CI. A fresh key would NOT install over your existing app." >&2
  exit 1
fi
[ -s "$KS" ] || { mkdir -p "$(dirname "$KS")"; keytool -genkeypair -keystore "$KS" -alias "$ALIAS" -keyalg RSA -keysize 2048 -validity 36500 -storepass "$KPASS" -keypass "$KPASS" -dname "CN=SweldoPulse"; }

"$APKSIGNER" sign --ks "$KS" --ks-pass pass:"$KPASS" --key-pass pass:"$KPASS" --ks-key-alias "$ALIAS" --out "SweldoPulse-v$VER.apk" "$B/aligned.apk"
"$APKSIGNER" verify "SweldoPulse-v$VER.apk" && echo "Built SweldoPulse-v$VER.apk (API $TARGET_API)"
