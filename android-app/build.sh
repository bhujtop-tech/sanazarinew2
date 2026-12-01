#!/bin/bash
set -e
cd "$(dirname "$0")"
BT=/usr/lib/android-sdk/build-tools/debian
AJ=/usr/lib/android-sdk/platforms/android-23/android.jar
rm -rf build && mkdir -p build/res build/gen build/classes build/dex
$BT/aapt2 compile --dir res -o build/res/res.zip
$BT/aapt2 link -I $AJ --manifest AndroidManifest.xml --min-sdk-version 21 --target-sdk-version 34 \
  --version-code ${VERSION_CODE:-2} --version-name ${VERSION_NAME:-2.0} \
  -A assets --java build/gen -o build/unsigned.apk build/res/res.zip
javac -nowarn -source 8 -target 8 -bootclasspath $AJ -classpath $AJ -d build/classes \
  $(find src build/gen -name '*.java') -Xlint:none 2>&1
$BT/dx --dex --min-sdk-version=21 --output=build/dex/classes.dex build/classes
(cd build/dex && zip -q ../unsigned.apk classes.dex)
zipalign -f -p 4 build/unsigned.apk build/aligned.apk
apksigner sign --ks ${KS:-../sanzari-release.jks} --ks-pass env:KS_PASS --key-pass env:KS_PASS --out build/sanzari-tourism.apk build/aligned.apk
apksigner verify --print-certs build/sanzari-tourism.apk | head -3
