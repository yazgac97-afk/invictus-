#!/usr/bin/env bash
# Build the signed sideload APK on macOS/Linux. Needs Node 20+, JDK 21 and the Android SDK (ANDROID_HOME).
set -euo pipefail
cd "$(dirname "$0")"
: "${ANDROID_HOME:=${ANDROID_SDK_ROOT:-$HOME/Android/Sdk}}"
[ -d "$ANDROID_HOME" ] || { [ -d "$HOME/Library/Android/sdk" ] && ANDROID_HOME="$HOME/Library/Android/sdk"; }
[ -d "$ANDROID_HOME" ] || { echo "Android SDK not found; set ANDROID_HOME"; exit 1; }
echo "sdk.dir=$ANDROID_HOME" > android/local.properties
npm ci
npm run build
npx cap sync android
(cd android && ./gradlew assembleRelease --no-daemon)
VER=$(node -p "require('./package.json').version")
cp android/app/build/outputs/apk/release/app-release.apk "INVICTUS-$VER.apk"
echo "OK: $(pwd)/INVICTUS-$VER.apk"
