#!/bin/bash
# Builds the Sanzari Staff APK and a signed OTA bundle (hosted at sanzaritourism.com/staff-bundle/).
# The staff bundle = staff screens (staff-app/bundle) + the customer app's screens (android-app/bundle),
# so the customer screens are always the same code in both apps. AdminScreen (app + website admin)
# lives only here in staff-app/bundle; the customer app has no admin.
#   KS, KS_PASS        APK signing keystore + password (same Sanzari release key)
#   BUNDLE_KEY         RSA private key (PEM) that signs OTA bundles
#   BUNDLE_VERSION     staff bundle version (raise for every OTA release)
#   VERSION_CODE/NAME  APK version (raise only when the shell or resources change)
set -euo pipefail
cd "$(dirname "$0")"
APP=../android-app
BT=/usr/lib/android-sdk/build-tools/debian
AJ=/usr/lib/android-sdk/platforms/android-23/android.jar
BV=${BUNDLE_VERSION:?set BUNDLE_VERSION}
rm -rf build && mkdir -p build/res build/gen build/shell build/bundle build/dex build/ota assets/bundle
$BT/aapt2 compile --dir $APP/res -o build/res/app.zip
$BT/aapt2 compile --dir res-staff -o build/res/staff.zip
link() {
  # R stays com.sanzaritourism.app so the shared customer screens compile unchanged
  $BT/aapt2 link -I $AJ --manifest AndroidManifest.xml --min-sdk-version 24 --target-sdk-version 34 \
    --version-code ${VERSION_CODE:-1} --version-name ${VERSION_NAME:-1.0} --custom-package com.sanzaritourism.app \
    -A assets --java build/gen -o build/unsigned.apk build/res/app.zip -R build/res/staff.zip --auto-add-overlay
}
link
javac -nowarn -Xlint:none -source 8 -target 8 -bootclasspath $AJ -classpath $AJ -d build/shell \
  $(find shell build/gen -name '*.java') 2>&1 | grep -v "^warning" || true
test -f build/shell/com/sanzaritourism/shell/HostActivity.class
javac -nowarn -Xlint:none -source 8 -target 8 -encoding UTF-8 -bootclasspath $AJ -classpath $AJ:build/shell -d build/bundle \
  $(find bundle $APP/bundle -name '*.java') 2>&1 | grep -v "^warning" || true
test -f build/bundle/com/sanzaritourism/app/StaffMain.class
$BT/dx --dex --min-sdk-version=24 --output=build/ota/bundle-$BV.jar build/bundle
mkdir -p build/bres/busdata && cp ../public/bus/kutch.json build/bres/busdata/ && cp -r $APP/bundle-res/* build/bres/
cp -r bundle-res/* build/bres/
(cd build/bres && zip -q -r ../ota/bundle-$BV.jar .)
cp build/ota/bundle-$BV.jar assets/bundle/bundle.jar
echo $BV > assets/bundle/version.txt
SHA=$(sha256sum build/ota/bundle-$BV.jar | cut -d' ' -f1)
SIG=$(openssl dgst -sha256 -sign "$BUNDLE_KEY" build/ota/bundle-$BV.jar | base64 -w0)
cat > build/ota/latest.json <<J
{"version": $BV, "minShell": 1, "url": "/staff-bundle/bundle-$BV.jar", "sha256": "$SHA", "sig": "$SIG"}
J
link
$BT/dx --dex --min-sdk-version=24 --output=build/dex/classes.dex build/shell
(cd build/dex && zip -q ../unsigned.apk classes.dex)
zipalign -f -p 4 build/unsigned.apk build/aligned.apk
apksigner sign --ks ${KS:-../sanzari-release.jks} --ks-pass env:KS_PASS --key-pass env:KS_PASS --out build/sanzari-staff.apk build/aligned.apk
echo "APK: build/sanzari-staff.apk   OTA: build/ota/"
