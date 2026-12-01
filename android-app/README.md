# Sanzari Tourism Android app

Native Android app for customers (v4.0, plain Android framework in Java, no WebView), with over-the-air updates:

- Home: photo slideshow, Kashmir Group Tour countdown, departure dates, route, packages, guest feedback videos
- Tours: Kashmir Group Tour page plus live packages from the website's Firestore `packages` list
- My Trip: customer saves their booking on the phone and gets a countdown, journey plan, packing checklist, contacts
- Contact: office, call / WhatsApp, enquiry form (saved to the same `crm` list as the website forms, then opened in WhatsApp)

Kashmir tour content defaults live in `bundle/com/sanzaritourism/app/Data.java` (mirrors the /kashmirgrouptour page).

No Gradle needed. Build on Ubuntu:

```bash
sudo apt-get install -y android-sdk-platform-23 aapt dalvik-exchange apksigner zipalign openjdk-17-jdk
KS=/path/to/sanzari-release-key.jks KS_PASS=... BUNDLE_KEY=/path/to/ota-bundle-signing-key.pem BUNDLE_VERSION=2 ./build.sh
# output: build/sanzari-tourism.apk and build/ota/ (bundle-N.jar + latest.json)
```

Neither signing key is in this repo. Keep both safe.

## How updates work (three levels)

| What changes | Where | Customer has to |
| --- | --- | --- |
| Dates, prices, texts, photos, route, FAQ, offer banner | `public/app-content.json` | nothing, shows on next open |
| Screens, design, features (any Java code in `bundle/`) | build with a higher `BUNDLE_VERSION`, copy `build/ota/*` to `public/app-bundle/` | nothing, downloads in background, app offers "abhi dekho" or uses it next launch |
| Shell (`shell/`, manifest, `res/`, permissions) | raise `VERSION_CODE` + `Boot.SHELL_VERSION`, put APK in `public/downloads/`, bump `public/app-update.json` | tap "Update karo" once |

- The app is split into a small **shell** (`shell/`: HostActivity, Screen, Boot, ApkProvider) that is installed once,
  and a **bundle** (`bundle/`: every screen) that is loaded with DexClassLoader.
- Bundles are checked against SHA-256 and an RSA signature (public key in `Boot.java`); unsigned or tampered bundles are ignored.
- A downloaded bundle that fails to start twice is marked bad and the app falls back to the bundle built into the APK.
- Bundles may only use resources that exist in the installed shell (`res/`); new images should come from the web or `asset:` paths.
- Customer download link: https://sanzaritourism.com/downloads/sanzari-tourism.apk
