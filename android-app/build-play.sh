#!/bin/bash
# Google Play build: every screen compiled into the app (no code downloads, no APK self-update),
# targets the current Play API level, and is packed as a signed Android App Bundle (.aab).
#   KS, KS_PASS             upload keystore + password (alias sanzari)
#   VERSION_CODE/NAME       Play version (keep above every earlier Play upload)
# Output: build-play/sanzari-tourism.aab (upload to Play) and build-play/sanzari-tourism-play.apk (same code, for a test install)
set -euo pipefail
cd "$(dirname "$0")"
BT=/usr/lib/android-sdk/build-tools/debian
AJ=/usr/lib/android-sdk/platforms/android-23/android.jar
TARGET=${TARGET_SDK:-36}
MIN=${MIN_SDK:-24}   # Play automatic protection needs 24+
VC=${VERSION_CODE:-111}
VN=${VERSION_NAME:-5.9}
O=build-play
rm -rf $O && mkdir -p $O/res $O/gen $O/classes $O/dex $O/assets $O/root/busdata $O/aab/base/manifest $O/aab/base/dex $O/aab/base/root
# manifest without the self-update permission and installer provider
grep -v 'REQUEST_INSTALL_PACKAGES' AndroidManifest.xml | python3 -c '
import re,sys; s=sys.stdin.read()
s=re.sub(r"\s*<provider android:name=\"com.sanzaritourism.shell.ApkProvider\"[^>]*/>","",s,flags=re.S)
sys.stdout.write(s)' > $O/AndroidManifest.xml
grep -q ApkProvider $O/AndroidManifest.xml && { echo "provider still in manifest"; exit 1; }
# assets, without any OTA bundle
cp -r assets/. $O/assets/ && rm -rf $O/assets/bundle
$BT/aapt2 compile --dir res -o $O/res/res.zip
link() { # $1 = extra flags, $2 = output
  $BT/aapt2 link $1 -I $AJ --manifest $O/AndroidManifest.xml --min-sdk-version $MIN --target-sdk-version $TARGET \
    --version-code $VC --version-name $VN --replace-version -A $O/assets --java $O/gen -o $2 $O/res/res.zip
}
link "--proto-format" $O/proto.apk
link "" $O/unsigned.apk
# Google Play In-App Updates library (the "new version" popup asks Play itself). Official Google jars from
# Google Maven, checked by sha256, cached in play-libs/ (not in git). Only these classes go in, no other code downloads.
LIBS=play-libs; mkdir -p $LIBS
GM=https://dl.google.com/dl/android/maven2
lib() { # $1 maven path without extension, $2 sha256 of the .aar
  local n=$(basename $1)
  if [ ! -f $LIBS/$n.jar ]; then
    curl -sfL -o $LIBS/$n.aar $GM/$1.aar
    echo "$2  $LIBS/$n.aar" | sha256sum -c --quiet
    unzip -p $LIBS/$n.aar classes.jar > $LIBS/$n.jar && rm $LIBS/$n.aar
  fi
  echo $LIBS/$n.jar
}
JARS="$(lib com/google/android/play/app-update/2.1.0/app-update-2.1.0 1565e9ef014f7cb7193f0462e4d817480aff4b333fc7f7e0052bb932cc28820d)"
JARS="$JARS $(lib com/google/android/play/core-common/2.0.3/core-common-2.0.3 4303255f152c59b954919bb471d14ee5fed2df783565dea8528b08083ba7342b)"
JARS="$JARS $(lib com/google/android/gms/play-services-tasks/18.0.2/play-services-tasks-18.0.2 03465cf53680da23d3d4a3995c0329b7f73b211d38791ecb36e591febb896664)"
JARS="$JARS $(lib com/google/android/gms/play-services-basement/18.1.0/play-services-basement-18.1.0 03ba15f386cf260bde72fc4010fb89a820c47d51ce63bc09297eabe6cce09bdd)"
CP=$AJ:$(echo $JARS | tr ' ' ':')
# all code in one dex: Play shell (play/) + shared shell + every screen + the Play update library
SRC=$(find shell -name '*.java' ! -name Boot.java ! -name Flavor.java ! -name ApkProvider.java; find play bundle $O/gen -name '*.java')
javac -nowarn -Xlint:none -source 8 -target 8 -bootclasspath $AJ -classpath $CP -d $O/classes $SRC 2>&1 | grep -v "^warning\|^Note:" || true
test -f $O/classes/com/sanzaritourism/shell/PlayUpdate.class
for j in $JARS; do (cd $O/classes && unzip -qo ../../$j -x 'META-INF/*'); done
test -f $O/classes/com/sanzaritourism/app/MainScreen.class
test ! -e $O/classes/com/sanzaritourism/shell/ApkProvider.class
test ! -e $O/classes/com/sanzaritourism/app/AdminScreen.class   # no admin in the customer app (staff app only)
$BT/dx --dex --min-sdk-version=$MIN --output=$O/dex/classes.dex $O/classes
# java resources the screens read with getResourceAsStream
cp ../public/bus/kutch.json $O/root/busdata/ && cp -r bundle-res/* $O/root/
# --- App Bundle ---
(cd $O && mkdir -p px && cd px && unzip -q ../proto.apk)
mv $O/px/AndroidManifest.xml $O/aab/base/manifest/
mv $O/px/resources.pb $O/aab/base/
[ -d $O/px/res ] && mv $O/px/res $O/aab/base/
[ -d $O/px/assets ] && mv $O/px/assets $O/aab/base/
cp $O/dex/classes.dex $O/aab/base/dex/
cp -r $O/root/. $O/aab/base/root/
# BundleConfig.pb = BundleConfig{bundletool{version:"1.17.2"}}, plus: keep assets/res uncompressed defaults
python3 -c 'import sys; v=b"1.17.2"; inner=b"\x12"+bytes([len(v)])+v; sys.stdout.buffer.write(b"\x0a"+bytes([len(inner)])+inner)' > $O/aab/BundleConfig.pb
# Pack like bundletool: files only (no directory entries), no unix attributes, BundleConfig.pb first.
# Play rejects zip-made bundles with "invalid signature".
python3 - "$O/aab" "$O/sanzari-tourism-unsigned.aab" <<'PY'
import os, sys, zipfile
src, out = sys.argv[1], sys.argv[2]
files = sorted((os.path.relpath(os.path.join(r, f), src) for r, _, fs in os.walk(src) for f in fs),
               key=lambda x: (x != "BundleConfig.pb", x))
with zipfile.ZipFile(out, "w") as z:
    for f in files:
        zi = zipfile.ZipInfo(f, date_time=(2026, 1, 1, 0, 0, 0))
        zi.compress_type, zi.create_system, zi.external_attr = zipfile.ZIP_DEFLATED, 0, 0
        z.writestr(zi, open(os.path.join(src, f), "rb").read())
PY
cp $O/sanzari-tourism-unsigned.aab $O/sanzari-tourism.aab
jarsigner -keystore ${KS:-../sanzari-release.jks} -storepass:env KS_PASS -keypass:env KS_PASS \
  -sigalg SHA256withRSA -digestalg SHA-256 $O/sanzari-tourism.aab sanzari >/dev/null
# --- same build as a plain APK, for a test install ---
(cd $O/dex && zip -q ../unsigned.apk classes.dex)
(cd $O/root && zip -q -r ../unsigned.apk .)
zipalign -f -p 4 $O/unsigned.apk $O/aligned.apk
apksigner sign --ks ${KS:-../sanzari-release.jks} --ks-pass env:KS_PASS --key-pass env:KS_PASS --out $O/sanzari-tourism-play.apk $O/aligned.apk
echo "AAB: $O/sanzari-tourism.aab   test APK: $O/sanzari-tourism-play.apk"
