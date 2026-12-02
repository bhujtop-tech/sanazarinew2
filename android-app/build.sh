#!/bin/bash
# Builds the shell APK (with the built-in bundle) and a signed OTA bundle.
#   KS, KS_PASS        APK signing keystore + password
#   BUNDLE_KEY         RSA private key (PEM) that signs OTA bundles
#   BUNDLE_VERSION     bundle version number (raise for every OTA release)
#   VERSION_CODE/NAME  APK version (raise only when the shell changes)
set -euo pipefail
cd "$(dirname "$0")"
BT=/usr/lib/android-sdk/build-tools/debian
AJ=/usr/lib/android-sdk/platforms/android-23/android.jar
BV=${BUNDLE_VERSION:?set BUNDLE_VERSION}
rm -rf build && mkdir -p build/res build/gen build/shell build/bundle build/dex build/ota assets/bundle
$BT/aapt2 compile --dir res -o build/res/res.zip
link() {
  $BT/aapt2 link -I $AJ --manifest AndroidManifest.xml --min-sdk-version 21 --target-sdk-version 34 \
    --version-code ${VERSION_CODE:-4} --version-name ${VERSION_NAME:-4.0} \
    -A assets --java build/gen -o build/unsigned.apk build/res/res.zip
}
link
# shell: installed once
javac -nowarn -Xlint:none -source 8 -target 8 -bootclasspath $AJ -classpath $AJ -d build/shell \
  $(find shell build/gen -name '*.java') 2>&1 | grep -v "^warning" || true
test -f build/shell/com/sanzaritourism/shell/HostActivity.class
# bundle: every screen, shipped inside the APK and over the air
javac -nowarn -Xlint:none -source 8 -target 8 -bootclasspath $AJ -classpath $AJ:build/shell -d build/bundle \
  $(find bundle -name '*.java') 2>&1 | grep -v "^warning" || true
test -f build/bundle/com/sanzaritourism/app/MainScreen.class
$BT/dx --dex --min-sdk-version=21 --output=build/ota/bundle-$BV.jar build/bundle
# data that ships inside the bundle (works offline; the app also fetches newer copies from the site)
mkdir -p build/bres/busdata && cp ../public/bus/kutch.json build/bres/busdata/ && cp -r bundle-res/* build/bres/
(cd build/bres && zip -q -r ../ota/bundle-$BV.jar .)
cp build/ota/bundle-$BV.jar assets/bundle/bundle.jar
echo $BV > assets/bundle/version.txt
# sign the OTA bundle
SHA=$(sha256sum build/ota/bundle-$BV.jar | cut -d' ' -f1)
SIG=$(openssl dgst -sha256 -sign "$BUNDLE_KEY" build/ota/bundle-$BV.jar | base64 -w0)
cat > build/ota/latest.json <<J
{"version": $BV, "minShell": 1, "url": "/app-bundle/bundle-$BV.jar", "sha256": "$SHA", "sig": "$SIG"}
J
# APK
link
$BT/dx --dex --min-sdk-version=21 --output=build/dex/classes.dex build/shell
(cd build/dex && zip -q ../unsigned.apk classes.dex)
zipalign -f -p 4 build/unsigned.apk build/aligned.apk
apksigner sign --ks ${KS:-../sanzari-release.jks} --ks-pass env:KS_PASS --key-pass env:KS_PASS --out build/sanzari-tourism.apk build/aligned.apk
echo "APK: build/sanzari-tourism.apk   OTA: build/ota/"
