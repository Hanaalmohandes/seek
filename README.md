# Seek

Campus search, QR starting points, saved routes, a personal timetable, facilities and profile settings.

## Team

| Member | ID | Feature |
|---|---|---|
| Hana Almohandes | 239489 | Campus navigation: Map, Search, Building, Directions |
| Maya Mohamed | 239793 | Facilities and announcements |
| Mohanad Akram | 239679 | Academic schedule |
| Youssef Mohamed | 239461 | Personal hub: Home, Favorites, Profile |

## Run

Use Node 24.12+ in the 24.x series.

```bash
npm ci
npm start
```

For the app with the local Firebase backend on a Mac:

```bash
bash start.sh
```

For a phone on the same Wi-Fi, use `bash start.sh phone`. The launcher installs its own Node and Java tools on the first run. Keep the terminal open. Use `bash start.sh login` if Expo requests sign-in.

Schedules, saved routes, recent places, profile details, preferences and favorites save on this device. A new local profile starts with an empty timetable. Add your own lectures. Different local student IDs have separate schedules and route lists; this is not authenticated account security.

Facilities, announcements and building hours subscribe to the local backend when launched with `start.sh`. Without a backend they show the bundled or last cached catalog, clearly marked offline. Sample notices are labelled as examples.

## Google setup

Create a Google Cloud project and enable Calendar API. Configure the OAuth consent screen and add your testing accounts. Copy `.env.example` to an ignored `.env.local`; fill the public client IDs and the restricted Maps keys for the platforms you use.

- Web Calendar: create a Web OAuth client. Add your exact app origin (for example `http://localhost:8081`) and redirect URI `http://localhost:8081/calendar-connect`. Use the matching port if you change it. Set `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`. Consent grants Calendar event access. Sync runs only when you press its button, updates Seek-created weekly lectures and removes those deleted in Seek. Times use Africa/Cairo.
- Android Calendar: register an Android OAuth client for the actual application ID and signing SHA-1. Also supply the Web client ID. Use an installed development build; Expo Go does not include native Google Sign-In.
- iOS Calendar: create an iOS OAuth client for the actual bundle identifier. Set `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` as well as the Web client ID. The config plugin adds its reversed URL scheme. Rebuild after changing these settings.
- Web map: enable Maps Embed API and set `EXPO_PUBLIC_GOOGLE_MAPS_EMBED_KEY`, restricted to your exact web origins.
- Native map: enable Maps SDK for Android/iOS. Set `GOOGLE_MAPS_ANDROID_KEY` or `GOOGLE_MAPS_IOS_KEY`, restricted to the application and signing identity. Rebuild the app. Development builds use `com.seekteam.seek.development`; staging and production have their own identifiers.

OAuth client IDs are public identifiers. Do not put an OAuth client secret in this app. Access tokens stay in memory. No live Google setup or real-account sync has been verified yet.

## Directions accuracy

The BUE public Estates and Facilities directory was checked on 4 December 2026:
https://www.bue.edu.eg/administrative-departments/estates-and-facilities-bue

Building labels were reconciled with that directory. Department assignments not confirmed there are flagged. It does not verify the illustrated positions, gate access, indoor rooms or entrance coordinates.

The illustrated path is a preview, not turn-by-turn GPS navigation. Unmeasured metre/minute estimates are hidden, and the app does not claim that you have arrived. The route engine finds the shortest weighted path in the supplied graph; graph correctness does not establish real-world access.

GPS readings older than two minutes are rejected. Seek checks the reading against the campus wall from OpenStreetMap ([way 94197666](https://www.openstreetmap.org/way/94197666), © OpenStreetMap contributors, ODbL, checked 4 December 2026) and says whether you are inside it or how far outside you are. Readings less accurate than 100 m show a warning, and so does a reading too close to the wall to call.

There are no verified building entrance pins, and Google Maps has no walking paths between BUE buildings. From outside the wall, Seek opens Google walking directions to the university. Inside, it asks you to pick your gate or scan a campus sign and shows the schematic diagram. Gate selections no longer open Google. A building gets a Google route only once a sourced, dated entrance is added to `src/features/campus/data/navigationAccuracy.ts`. Do not mark the scale verified until distances and paths have been measured.

## Announcement alerts

Turn on alerts from the Announcements screen. The phone saves its Expo push token in Firestore, and the `notifyFacilityDevices` function sends each new notice created with `notify: true`. Tapping a notification opens Announcements. Alerts need Firebase, an EAS project ID (`EAS_PROJECT_ID`), push credentials uploaded with `eas credentials`, and a development build; Expo Go and the browser show why alerts are unavailable. Delivery to a real phone has not been tested yet.

## Accounts

On first launch Seek shows Log in, with Create account and Continue without an account. After that choice the app opens on Home.

- Sign-up checks name, a 6–12 digit student ID, faculty, email and an 8+ character password with a letter and a number. It creates the Firebase account and the `users/{uid}` profile.
- Signed in, the profile and photo sync to Firestore and Storage, the email is read-only, and the timetable is saved through the `updateLecture` function. Profile has Log out.
- Without an account, everything stays on the device as before.
- A real Firebase project needs Email/Password and Anonymous sign-in turned on. Anonymous sessions let visitors read the facilities catalog.

## Reminders

New lecture reminders follow the saved Profile default (30 minutes initially). Lecture settings can override the time. Turn Class reminders on in Profile, then press Enable lecture reminders in Schedule on your phone. Weekly reminders follow the phone's local clock. Editing, deleting or disabling reminders reconciles the scheduled notifications. Delivery and OS permissions still need a real-phone test.

## Sprint 01 — Architecture decisions

- Main tabs contain Home, Map, Schedule, Facilities and Profile. Search, detail and form pages use stack routes with typed IDs, so Back returns to the screen that opened them. The app opens on Home.
- Features own their screens, components, types, hooks, providers and services. Shared UI, theme tokens and route helpers stay outside feature folders.
- Context shares profile, schedule and catalog state. Storage services serialize mutations and validate saved data.
- `@/` resolves to `src/`. Shared navy/red tokens keep screens consistent. Building search and filter controls use navy with a thin red border.
- `app.config.ts`, `eas.json` and `.env.example` cover development, staging and production.

## Checks

```bash
npm test
npx tsc --noEmit
cd backend
npm ci
npm test
```

Backend tests need Java 21+. On a Mac the launcher prepares it; to reuse those tools run the backend test from the project root with:
`bash -c 'source scripts/mac-runtime.sh && load_mac_runtime && export FIREBASE_EMULATORS_PATH="$PWD/.expo/firebase-emulators" XDG_CONFIG_HOME="$PWD/.expo/config" && cd backend && npm test'`

Google consent, real map tiles, GPS entrances, printed QR scans and reminder delivery require configuration and physical-device checks. Backend integration tests use local emulators; they do not deploy anything.
