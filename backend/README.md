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

Open http://127.0.0.1:4000 and select Firestore to see the five sample facilities and three bilingual notices. Running the seed again keeps any edited or existing documents. For data that survives a server restart, use `npm run start:saved` instead of `npm start` and stop it with Ctrl+C to export data. Use `npm test` when the development server is stopped.

## How the four members connect

| Phase 1 owner | Cloud contract | On the device |
| --- | --- | --- |
| Maya, facilities and announcements | Subscribe to facilities and date-ordered bilingual notices. Authorized maintainers publish catalog content. Enabled new notices trigger the FCM announcement sender. | Handle empty, loading, error and cached results. Connect the announcements screen to the subscriptions. |
| Mohanad, schedule | Read the signed-in student's lectures. Use the callable to add, edit or delete. The backend validates time, location, reminder values and same-day overlaps. | Queue offline edits with stable lecture IDs. Apply local reminders on accepted changes and handle Google Calendar consent in the app. |
| Youssef, Personal Hub | Use Firebase Auth, store profile fields on the UID document, and upload private avatar files. The dashboard can subscribe to schedule and announcement data. | Keep favorites and preferences scoped to the signed-in student. Prompt for camera and local notification preferences. |
| Hana, campus navigation | Reuse locationId values from the campus catalog. No network round trip is required for campus search or schematic routing. | Keep the map, recent searches, GPS consent and Google Maps integration in the campus module. Use the Firebase UID for recent-search scope after Auth is integrated. |

## Connect the Expo app

The app already does this. `src/services/firebase.ts` creates one Firebase app with persistent sign-in and connects the auth, Firestore, Functions and Storage emulators when `EXPO_PUBLIC_SEEK_EMULATOR_HOST` is set. `src/features/auth` handles log in and sign-up. The timetable uses `cloudScheduleStore`, which calls `updateLecture`. `client/seek.mjs` is still used by the backend tests.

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

For client-side catalog writes, authorize designated maintainers with the Firebase Auth custom claim `maintainer: true` from a trusted admin environment. Refresh their ID token after changing the claim. Only maintainers can create or edit catalog documents through the client SDK. Facilities must exist before their announcements. Create a new notice with `notify: true` to send a push notification. Drafts or historical imports use `notify: false`. Editing an existing notice updates its content without sending another alert.

`notifyFacilityDevices` sends new notices through the Expo push service to every device that turned on alerts on the Announcements screen. Devices save their Expo push token in `pushTokens/{token}`; no client can read or list these documents. Each notice gets a delivery log in `notificationDeliveries/{id}` with one record per device, so a retried trigger does not resend to devices that were already accepted. Rate-limited sends are retried; tokens Expo reports as unregistered are removed. The payload contains only the notice title, a shortened body and its IDs.

Local emulators skip network delivery. Real delivery needs an EAS project, Android FCM credentials and iOS APNs credentials uploaded to Expo (`eas credentials`), and a development build. Set `EXPO_ACCESS_TOKEN` as a Functions secret only if you turn on enhanced push security in Expo. Arrival time on a real phone has not been measured, so the one-minute target in Phase 1 is not established.

## Move to a shared Firebase project

The ZIP targets the local demo project. When the team chooses its own staging Firebase project, enable Email/Password Auth, Firestore and Storage, configure Functions, and confirm the project's billing settings before deploying. From backend, use the Firebase CLI with that explicit project ID to deploy Firestore rules/indexes, Storage rules and the seek Functions codebase. Use authorized staging data for the shared project; the seed script targets the local emulator only.

The team's remaining integration work includes replacing sample arrays in providers, handling mobile offline caching and retries, connecting local reminders and calendar export, and testing profile images, map tiles and notifications on real devices. Record actual contributions, prompts, code and test outcomes in the student-written coursework log.
