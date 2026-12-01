# Sanzari Tourism Android app

A small native Android app (WebView shell) that opens https://sanzaritourism.com/app
with a splash screen, app icon, offline screen with retry, back-button navigation,
file upload support, and WhatsApp / call / maps / Instagram links opening in their own apps.

No Gradle needed. Build on Ubuntu:

```bash
sudo apt-get install -y android-sdk-platform-23 aapt dalvik-exchange apksigner zipalign openjdk-17-jdk
KS=/path/to/sanzari-release-key.jks KS_PASS=... VERSION_CODE=2 VERSION_NAME=1.1 ./build.sh
# output: build/sanzari-tourism.apk
```

The signing key is NOT in this repo. Keep it safe: every future update must be signed
with the same key. To change the start page, edit `HOME_URL` in `MainActivity.java`.
