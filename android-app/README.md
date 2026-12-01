# Sanzari Tourism Android app

Native Android app for customers (v2.0, plain Android framework in Java, no WebView):

- Home: photo slideshow, Kashmir Group Tour countdown, departure dates, route, packages, guest feedback videos
- Tours: Kashmir Group Tour page plus live packages from the website's Firestore `packages` list
- My Trip: customer saves their booking on the phone and gets a countdown, journey plan, packing checklist, contacts
- Contact: office, call / WhatsApp, enquiry form (saved to the same `crm` list as the website forms, then opened in WhatsApp)

Kashmir tour content lives in `src/com/sanzaritourism/app/Data.java` (mirrors the /kashmirgrouptour page).

No Gradle needed. Build on Ubuntu:

```bash
sudo apt-get install -y android-sdk-platform-23 aapt dalvik-exchange apksigner zipalign openjdk-17-jdk
KS=/path/to/sanzari-release-key.jks KS_PASS=... VERSION_CODE=2 VERSION_NAME=1.1 ./build.sh
# output: build/sanzari-tourism.apk
```

The signing key is NOT in this repo. Keep it safe: every future update must be signed
with the same key. Update departure dates and prices in `Data.java`, then bump VERSION_CODE when building.

## Live updates (no reinstall)

- `public/app-content.json`: dates, prices, hero texts and photos, route, FAQ, offer banner (`bannerText`, `bannerLink`).
  Edit it and merge to `main`; the app picks it up on next open (cached for offline use).
- `public/app-update.json` + `public/downloads/sanzari-tourism.apk`: for code changes, build a new APK with a higher
  `VERSION_CODE`, replace the APK, bump `versionCode` in the JSON. Installed apps show "Naya update aaya hai" and update in one tap.
- Customer download link: https://sanzaritourism.com/downloads/sanzari-tourism.apk
