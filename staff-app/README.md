# Sanzari Staff & Office app

Separate Android app only for the Sanzari team (package `com.sanzaritourism.staff`, icon "STAFF").

- **Home / Tours / Money / Leads**: Sanzari Accounts data (Firebase project `gen-lang-client-0782309990`, the same data as the
  Sanzari-Account app). Adds/updates only, never deletes. The writes (`StaffWrite.java`) copy `src/services/db.ts` of the
  Accounts repo: tour payment (booking + wallet + confirmed_bookings + auditLogs), lead follow-up, missed call status.
- **Admin**: the customer app + website admin (`android-app/bundle/.../AdminScreen.java`, shared code).
- Login: staff name + website admin password.

Build: `BUNDLE_VERSION=<n> KS=... KS_PASS=... BUNDLE_KEY=... ./build.sh` (same keys as the customer app, see android-app/README).
OTA: copy `build/ota/*` to `public/staff-bundle/` and merge; the app picks it up on next start (no reinstall).
Raise `VERSION_CODE` only when the shell, manifest or resources change.
