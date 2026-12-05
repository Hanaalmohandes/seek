# Seek shared Firebase backend

Start here after unzipping. This folder runs independently of the Expo app. It uses the Group 8 Phase 1 data plan and the field names in the team repository at commit b581e3d. Students can connect one screen at a time.

## Run it on a Mac

Use Node 22, npm and a Java 21 JDK. In VS Code, open the extracted backend folder and use its terminal.

```sh
npm ci
npm test
```

The test command starts fresh Firebase Auth, Firestore and Storage emulators. It runs the exported HTTPS callable on localhost with its Firebase authentication checks, creates two temporary accounts, runs the integration tests and stops the services. It works without a Firebase account or Google Maps key. Allow the first run time to download the emulator programs.

For development, use two terminals in the same backend folder. In the first terminal:

```sh
npm start
```

In the second terminal:

```sh
npm run seed
```

Open http://127.0.0.1:4000 and select Firestore to see the six sample facilities and three bilingual notices. Running the seed again keeps any edited or existing documents. For data that survives a server restart, use `npm run start:saved` instead of `npm start` and stop it with Ctrl+C to export data. Use `npm test` when the development server is stopped.

## How the four members connect

| Phase 1 owner | Cloud contract | On the device |
| --- | --- | --- |
| Maya, facilities and announcements | Subscribe to facilities and date-ordered bilingual notices. Authorized maintainers publish catalog content. Enabled new notices trigger the FCM announcement sender. | Handle empty, loading, error and cached results. Connect the announcements screen to the subscriptions. |
| Mohanad, schedule | Read the signed-in student's lectures. Use the callable to add, edit or delete. The backend validates time, location, reminder values and same-day overlaps. | Queue offline edits with stable lecture IDs. Apply local reminders on accepted changes and handle Google Calendar consent in the app. |
| Youssef, Personal Hub | Use Firebase Auth, store profile fields on the UID document, and upload private avatar files. The dashboard can subscribe to schedule and announcement data. | Keep favorites and preferences scoped to the signed-in student. Prompt for camera and local notification preferences. |
| Hana, campus navigation | Reuse locationId values from the campus catalog. No network round trip is required for campus search or schematic routing. | Keep the map, recent searches, GPS consent and Google Maps integration in the campus module. Use the Firebase UID for recent-search scope after Auth is integrated. |

## Connect the Expo app

Install the compatible Firebase JS SDK in the app (this backend's adapter is tested with Firebase 12). Copy `client/seek.mjs` into the app's services folder. Create one adapter per Firebase app before other code starts using the SDK. Initialize auth with the React Native persistence adapter if sign-in must survive restarting the app.

```js
import { initializeApp } from 'firebase/app';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { createSeekClient } from './seek.mjs';

const app = initializeApp({
  projectId: 'demo-seek',
  apiKey: 'local-demo-only',
  storageBucket: 'demo-seek.appspot.com',
  appId: '1:123:web:demo',
});
const seek = createSeekClient(app, { emulatorHost: '127.0.0.1' });
// Create a test account in Emulator UI → Authentication first.
await signInWithEmailAndPassword(seek.auth, emailFromForm, passwordFromForm);
const stop = seek.watchFacilities(setFacilities, showLoadError);
// On unmount or account change, unsubscribe with stop().
```

Use 127.0.0.1 for the Mac web app or iOS simulator and 10.0.2.2 for a standard Android Studio emulator. For an Android phone connected over USB, use adb reverse for TCP ports 9099, 8080, 9199 and 5001 and then use 127.0.0.1 on the device. Keep local emulator data for development. Live builds use the team project's Firebase configuration and omit emulatorHost.

## Data contract

| Resource | Fields and behavior |
| --- | --- |
| facilities/{id} | name, category, building, locationId, description, hours, services[]. IDs match the existing facilities screens. |
| announcements/{id} | facilityId, type (Maintenance, Closure or Hours), date (Firestore timestamp), en and ar (title and body), notify (boolean). The adapter returns a YYYY-MM-DD date string to the current screens. |
| users/{uid} | name, studentId (6–12 digits), faculty, email (matches authenticated email), optional photoPath. Private to the signed-in owner. Use saveProfile and loadProfile. |
| users/{uid}/lectures/{id} | courseCode, courseName, type, locationId, room, day, start, end, lecturer, reminderMinutes. The document ID becomes id in the client. Weekdays follow the app's Sunday–Thursday calendar. |
| profilePhotos/{uid}/avatar | Profile image, up to 5 MiB. JPEG, PNG and WebP uploads are allowed for the owner. uploadAvatar returns the private storage path; save it in photoPath and load with an authenticated Storage read. |

`watchFacilities`, `watchNotices` and `watchLectures` return unsubscribe functions. Pass an error callback. Wait for Auth to resolve before starting subscriptions; rebuild them when the account changes. For schedule saves, generate an ID once using `newLectureId()`, keep it across retries and call `saveLecture({ id, ...fields })`. Editing reuses the same ID. Deletion uses `deleteLecture(id)`. Back-to-back classes are valid; overlapping classes return `functions/already-exists`. Invalid times, IDs or campus locations return `functions/invalid-argument`.

## Publish an announcement

For client-side catalog writes, authorize designated maintainers with the Firebase Auth custom claim `maintainer: true` from a trusted admin environment. Refresh their ID token after changing the claim. Only maintainers can create or edit catalog documents through the client SDK. Facilities must exist before their announcements. Create a new notice with `notify: true` to request an FCM topic notification. Drafts or historical imports use `notify: false`. Editing an existing notice updates its content without sending another alert.

The live sender uses the FCM topic `seek-campus-announcements` for campus-wide notices. The mobile team must configure FCM on its Android/iOS builds and subscribe/unsubscribe a device through its native FCM client as the user changes announcement preferences. On iOS this also requires APNs configuration. The topic payload should contain only campus-wide information. Local emulators deliberately skip network push delivery. Actual arrival time and phone opt-in/out require a staging device test; the one-minute target in Phase 1 is not established by local tests.

## Move to a shared Firebase project

The ZIP targets the local demo project. When the team chooses its own staging Firebase project, enable Email/Password Auth, Firestore and Storage, configure Functions and FCM, and confirm the project's billing settings before deploying. From backend, use the Firebase CLI with that explicit project ID to deploy Firestore rules/indexes, Storage rules and the seek Functions codebase. Use authorized staging data for the shared project; the seed script targets the local emulator only.

Maya's Facilities module signs in anonymously and reads facilities and notices from these collections. It caches successful reads per backend on the device. Her phone build uses the separate notifyFacilityDevices function and per-device Expo push tokens. Other clients can still use the FCM topic above. The report form creates a private reports document. See ../START_HERE.md for the integrated launcher, phone setup and checks.

## Facility planning and crowd reporting

The emulator seeds the SLC Study Lounge as an illustrative facility linked to the existing SLC map location. A seeded library record that predates amenities receives default amenities only when the field is absent. Existing user-edited fields are preserved. Facility records can declare Quiet, Power sockets, Wi-Fi or Group tables. The directory searches records offering the Study spaces service when the study filter is on.

The facility's hours text drives both the screen label and the planner. Supported schedules include “Sun–Thu · 8:30 AM–5:00 PM”, individual weekdays, “Daily · 09:00–18:00” and “Daily · 24 hours”. Unrecognized schedules show a confirmation prompt. A notice of type Closure can supply closureStart and closureEnd as ordered Firestore timestamps for a whole-facility outage. Notices without that pair keep their informational role.

The authenticated us-central1 facilityCrowd callable accepts facilityId and an optional level of Quiet, Moderate or Busy. It stores one private report per Firebase UID and facility with a server timestamp. The response contains counts, the caller’s own level and freshness. Reports older than 30 minutes are excluded from the query. Clients cannot read individual ballots. The time limit controls the tally and does not delete historical documents. The web launcher serves the same callable on the local emulator port. Shares between students require a common backend.
