#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

VER=$(python3 -c "import json;print(json.load(open('version.json'))['version'])")
CODE=$(python3 -c "a,b,c=map(int,'$VER'.split('.'));print(a*10000+b*100+c)")
echo "Building SweldoPulse iOS v$VER (build $CODE)..."

WEB_DIR="ios/SweldoPulse/WebAssets"
rm -rf "$WEB_DIR" && mkdir -p "$WEB_DIR/fonts"
cp index.html app.css app.js manifest.json version.json holidays.json icon.svg icon-maskable.svg icon-192.png icon-512.png "$WEB_DIR/"
cp fonts/*.woff2 "$WEB_DIR/fonts/"
if [ -f support-qr.png ]; then cp support-qr.png "$WEB_DIR/"; fi

ICON_DIR="ios/SweldoPulse/Assets.xcassets/AppIcon.appiconset"
mkdir -p "$ICON_DIR"
printf '{"info":{"author":"xcode","version":1}}\n' > "ios/SweldoPulse/Assets.xcassets/Contents.json"
for sz in 120 152 167 180 1024; do
  sips -z "$sz" "$sz" icon-512.png --out "$ICON_DIR/icon-$sz.png" >/dev/null
done
cat > "$ICON_DIR/Contents.json" <<'EOF'
{
  "images":[
    {"filename":"icon-120.png","idiom":"iphone","scale":"2x","size":"60x60"},
    {"filename":"icon-180.png","idiom":"iphone","scale":"3x","size":"60x60"},
    {"filename":"icon-152.png","idiom":"ipad","scale":"2x","size":"76x76"},
    {"filename":"icon-167.png","idiom":"ipad","scale":"2x","size":"83.5x83.5"},
    {"filename":"icon-1024.png","idiom":"ios-marketing","scale":"1x","size":"1024x1024"}
  ],
  "info":{"author":"xcode","version":1}
}
EOF

python3 - "$VER" "$CODE" <<'PYEOF'
import sys, re
p = "ios/project.yml"
txt = open(p, encoding="utf-8").read()
txt = re.sub(r'MARKETING_VERSION:\s*"[^"]+"', f'MARKETING_VERSION: "{sys.argv[1]}"', txt)
txt = re.sub(r'CURRENT_PROJECT_VERSION:\s*"[^"]+"', f'CURRENT_PROJECT_VERSION: "{sys.argv[2]}"', txt)
open(p, "w", encoding="utf-8", newline="\n").write(txt)
PYEOF

( cd ios && xcodegen generate )

DERIVED="build/ios-derived"
rm -rf "$DERIVED" build/Payload
xcodebuild -project ios/SweldoPulse.xcodeproj -scheme SweldoPulse -configuration Release \
  -sdk iphoneos -destination 'generic/platform=iOS' -derivedDataPath "$DERIVED" \
  CODE_SIGNING_ALLOWED=NO CODE_SIGNING_REQUIRED=NO CODE_SIGN_IDENTITY="" AD_HOC_CODE_SIGNING_ALLOWED=NO build

mkdir -p build/Payload
cp -R "$DERIVED/Build/Products/Release-iphoneos/SweldoPulse.app" build/Payload/
( cd build && zip -qr "../SweldoPulse-v$VER.ipa" Payload )
cp "SweldoPulse-v$VER.ipa" SweldoPulse.ipa
ls -lh "SweldoPulse-v$VER.ipa" SweldoPulse.ipa
