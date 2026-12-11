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

## Kutch bus timetable

The Bus screen (Home > "Kutch bus timetable") reads `public/bus/kutch.json`. A copy is packed inside every OTA bundle so it works offline; the app downloads newer copies from the website.

To refresh the timings:
1. `node tools/bus/scrape.js tools/bus/pairs.json $BUS_WORK/pw/oprs.json DD-MM-YYYY` searches GSRTC's own online booking site (gsrtc.in) for each town pair (needs Playwright and access to gsrtc.in).
2. Save the GSRTC timetable pages for Bhuj from gsrtc.shivrajsinh.in (`bhuj-st-bus-tracker`, `bhuj-mandvi-bus`, `bhuj-gandhidham-bus`, `ahmedabad-bhuj-bus`) into `$BUS_WORK`, as `merge.py` expects. Those pages also list local buses that cannot be booked online.
3. `python3 tools/bus/merge.py ../public/bus/kutch.json`, then merge to main. Phones pick it up on the next open of the Bus screen, without an OTA.

## App analytics (Google Analytics)

`bundle/.../Ga.java` sends app usage to the website's GA4 property (`G-4S7HPSK26T`, set in public/app-analytics.json) with the GA4 Measurement Protocol.
Measurement ID and API secret come from `public/app-analytics.json` (change them there, no app update needed;
`"enabled": false` stops it). Until a secret is set, events wait on the phone (max 300) and are sent later.

- In GA, pick the app with **Hostname = app.sanzaritourism.com** (or event parameter `app_platform = android_app`).
- Screens are `page_view` with page titles "App: Home", "App: My Trip", "App: Package: ...", "App: Cab search" etc.
- Events: `app_open`, `app_first_launch`, `mytrip_search` (result found / not_found / error), `mytrip_found`, `mytrip_not_found`,
  `ticket_download` (ticket_type, ticket_source auto/manual), `itinerary_download`, `generate_lead` + `enquiry_<type>` (booking forms),
  `whatsapp_click` / `call_click` (screen_name, to office/other), `view_item` (package), `cab_search`, `cab_book_request`,
  `cab_driver_register`, `cab_trip_post`, `bus_search`, `bus_detail_view`, `language_change`.
- No names or phone numbers are sent.
