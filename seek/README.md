# Seek

A campus navigation and personal dashboard app for BUE.

## Run the app

```bash
npm ci
npx expo start
```

Scan the QR code with Expo Go, or press `w` to open the web version.

## Screens

The app opens on the dashboard. The bottom tabs are Home, Map, Schedule, Facilities and Profile.

- **Home:** today's sample lectures, saved-place count and shortcuts.
- **Map and Search:** filter the illustrated campus map, search the catalog, and reopen recent selections.
- **Building Details and Directions:** browse a building’s places and follow an estimated campus path from a gate or building. Current location opens an outdoor walking route in Google Maps.
- **Schedule:** browse sample lectures and open their details or form screens.
- **Facilities:** browse services, facility details and sample announcements.
- **Favorites:** open from Home to pin places and get directions.
- **Profile:** edit student details, choose a photo and save preferences locally.

The campus catalog and schematic are bundled for offline use. Recent searches, profile details, reminder preferences and favorites save on the device. The timetable and announcements still use sample data. The campus overview uses the native Google Maps SDK on Android. Directions can request foreground location on demand on supported platforms.

## Sprint 01 — Architecture decisions

- **Navigation:** bottom tabs connect the main areas. Stack screens open Favorites, details and forms, with a back action. Home is the opening screen.
- **Route parameters:** building, directions, facility and lecture screens use an `id`. Typed links and parameter definitions live in `src/navigation/types.ts`.
- **Feature structure:** each feature owns its screens, components, data and types. Stateful features also own their context, provider and hook. Personal Hub keeps device storage in its services folder. Features expose shared exports through their own `index.ts`.
- **Folders:** `src/features/` groups campus, schedule, facilities and personal-hub code. Shared controls live in `src/components/ui/`. Route files stay in `src/app/`.
- **Shared state:** React Context providers share campus, schedule and Personal Hub data. PersonalHubProvider loads profile details, favorites and preferences once, saves changes locally and updates every consumer. Unfinished profile edits remain inside the form until Save is pressed.
- **Imports:** `@/` points to `src/`.
- **Design:** `src/theme/tokens.ts` provides shared colours, fonts, spacing and radii. The palette uses navy, BUE red and light backgrounds.
- **Environments:** `app.config.ts`, `eas.json` and `.env.example` provide development, staging and production examples. Real environment files are ignored by Git.

## Project brief

See [docs/product-brief.md](docs/product-brief.md) for the scope and screen map.

## Checks

```bash
npx tsc --noEmit
npm test
```

## Campus navigation setup

Use Node 24 for the included TypeScript unit tests. Open Map from the home screen. Choose a building, then Details or Directions. On Search, open a matching place and return to the empty search field to see Recent. History is scoped to the local profile’s student ID. An authenticated team account can supply its UID when the team integrates sign-in.

For the Google campus overview, open Map in Android Expo Go and tap View campus on Google Maps. For a custom Android build, enable Maps SDK for Android for the team’s Google project, restrict its key to that SDK, the build’s Android package and signing certificate, place GOOGLE_MAPS_ANDROID_KEY in an ignored .env file, and rebuild the Android app. Physical location access is requested only under Directions → Current location → Find my position. Opening the resulting Google Maps directions shares the chosen GPS origin and campus destination. Indoor room details remain in Seek. Landmark matching and campus path distances should be checked on site.
