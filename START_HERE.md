# Seek • Maya’s Phase 2

Maya Mohamed Abouzied · 239793 · Facilities, Facility Details and Announcements

## Run on your Mac

1. Unzip the download. In VS Code, choose **File → Open Folder** and open **Seek_Maya_Phase2**. You should see `start.sh`, `seek` and `backend` together.
2. If Hana’s app is running, press **Control+C** in its terminal so this copy can use the same ports. Choose **Terminal → New Terminal** in the Maya project.
3. Run the following in that terminal. The first line uses the environment you already created for Seek.

   ```sh
   conda activate seek-hana
   bash start.sh
   ```

4. Keep the terminal open. When Expo is ready, visit **http://localhost:8081/facilities**. The directory should show **Live local demo · Firestore** and six sample facilities. Home is at **http://localhost:8081**. The emulator UI is at **http://127.0.0.1:4000**.
5. Stop the app with **Control+C** and let the emulators finish saving their local data. Run the same commands next time.

The first launch downloads packages and Firebase emulator components. The launcher accepts Node 22.18+ in the 22.x series or 24.3+ in the 24.x series, plus Java 21 or newer. If setup stops, run `node -v`, `which node` and `java -version` in that terminal. If a port is busy, close the other Seek launcher. Open the URL printed by the launcher in a browser.

## Five new things to try

| Feature | Try it |
| --- | --- |
| Open now | On Facilities, tap **Open now**. Status uses Cairo time. In the last 30 minutes before closing it shows the time left. The Engineering Labs entry has scheduled sessions and stays out of the open-only results. |
| Before my next lecture | Open **Copy Center → Can I fit this in?**. Choose a starting gate or building, a service and a visit duration. **Try Sunday at 10:35** uses the existing sample timetable to make the demo reproducible after hours. Compare 5 minutes with 30 minutes. **Now** uses the current campus time. |
| How busy is it? | Open a facility and tap **Quiet**, **Moderate** or **Busy**. Change the vote and check that the count stays at one. Open the same facility in a private browser window for a second anonymous session. Each account contributes one current vote per facility. Reports stop counting after 30 minutes. |
| Find a study spot | Tap **Find a study spot → Wi-Fi → Group tables**. The sample SLC Study Lounge matches both. Choose **Quiet** and **Wi-Fi** instead to find the University Library. Study, opening, category and text filters can be combined. |
| Open alternatives | Open the Copy Center after its sample closing time. **Open alternatives** links to the SLC Study Lounge for **Printing**. A timed whole-facility closure also shows open matches on its announcement. |

All six seed facilities use illustrative information. The lounge’s round-the-clock hours, amenities and services are demo data. Walking estimates cover the campus paths between entrances.

To test a closure during opening hours, use the local emulator’s Firestore tab. Add a document to **announcements** with **facilityId** set to `copy-center`, **type** to `Closure`, **notify** to false, and **date** as a timestamp. Add English and Arabic **en** and **ar** maps, each containing a title and body string. Set the **closureStart** timestamp before now and **closureEnd** after now. The Copy Center disappears from open-only results and its announcement offers the alternative. Remove just this test notice to restore the normal schedule. A notice about one seating area closing can omit this window.

## Try Maya’s other screens

| From | Try this | What to look for |
| --- | --- | --- |
| Facilities | Select **Services** and search for **binding 9**. | **Copy Center**, which offers binding in Building 9. |
| Copy Center | Tap **Save to favourites**, then open **Home → Favorites**. Reload, then remove the saved facility. | The item survives reopening and can be removed in one tap. Facility bookmarks use the current student profile on this device. |
| University Library | Check **Opening hours** and **Services**. Choose **Get directions** and then **Current location → Find my position**. | The app requests location access. You can choose a campus gate if you decline. Back returns to Facility Details. |
| University Library | Open **Facility announcements**. Read the library notice, select **Unread**, then reset filters and choose **العربية**. | The read notice leaves the unread list. Arabic notices use right-to-left layout. The chosen language survives reopening. |
| Facility Details | Open **Report a problem**. Try a short message, then send a description of at least ten characters. | A validation message appears for the short input. An accepted report appears under **reports** in the emulator UI. |
| Home | In the emulator UI, edit the title of the most recent notice under **announcements**. | The announcements list and the Home dashboard show the updated title in the selected language. |

The emulator seeds six illustrative facilities and three bilingual notices. Changes stay on this computer. Preserve the emulator hostname and browser origin between launches to reuse the same cache and favourites. The bundled schedule and other teammates’ screens retain their existing data sources.

## Course evidence

Open **evidence/requirements.md** for the requirement-by-requirement status, **evidence/test-results.txt** for the observed results, and **evidence/ai-inputs.txt** with **evidence/maya-phase2.patch** for the initial integration. The latest changes and checks are in **evidence/facilities-upgrade.patch** and **evidence/facilities-upgrade-tests.txt**. The team should write its own amended report and complete its personal AI analysis, demo and submission steps.

## Test on a phone with the team’s staging accounts

The local web demo works without a cloud account. A phone uses its own Firebase client configuration and an installed Expo development build. The following steps apply to a staging project the team owns.

1. Create a Firestore database and enable **Anonymous** sign-in. Use the team's web app configuration for the six `EXPO_PUBLIC_FIREBASE_*` values. From `seek`, copy `.env.example` to `.env.local`, set `EXPO_PUBLIC_DATA_MODE=firebase`, and leave `EXPO_PUBLIC_SEEK_EMULATOR_HOST` unset. Register the app identifiers in `app.config.ts` for the chosen variant.
2. Use the project owner’s normal Firebase deployment workflow for the rules and Functions in `backend/`. The Expo sender is `notifyFacilityDevices`. Deploy the `facilityCrowd` callable to us-central1 along with the updated Firestore rules to enable crowd reports on staging. The local starter and seed script always target the emulator. For the staging demo, create facilities and bilingual notices using the field names in `backend/seed/campus-samples.json`, store notice dates as Firestore **Timestamp**, and set historical records to `notify: false`. Review regional settings and any billing requirement before deployment.
3. For live Google map tiles, enable the **Maps SDK for Android** or **Maps SDK for iOS** for the staging project, restrict the key to the installed app, and provide the corresponding `GOOGLE_MAPS_ANDROID_KEY` or `GOOGLE_MAPS_IOS_KEY` at build time. For web, enable the **Maps Embed API**, use a browser-referrer-restricted key in `EXPO_PUBLIC_GOOGLE_MAPS_EMBED_KEY`, and restart Expo. On Facility Details, open **View campus on Google Maps**. Confirm a tile and campus marker load for the chosen target.
4. For push notifications, link the project to the team’s EAS project, supply `EXPO_PUBLIC_EAS_PROJECT_ID`, and configure the platform’s push credentials through EAS. On Android, supply your matching `google-services.json` file through `GOOGLE_SERVICES_JSON` at build time; on iOS configure APNs for this app. Provide environment values to the selected EAS build environment as well as to the local development server. Keep service-account and signing credentials outside the archive.
5. From `seek` build and install a development client on a physical phone (`npx eas-cli build --profile development --platform android` or `ios`). Start the dev server with `npx expo start --dev-client`. Connect the phone and Mac to the same network, then open the development build. A local laptop URL using 127.0.0.1 points to the phone itself when opened on the phone.
6. On the installed phone, enable announcement alerts. Create a **new** bilingual announcement referencing an existing facility, set its date to the current time and `notify: true`. Record the publish time, actual arrival time, permission state and device. Tap the alert to open the notice. Test opt-out and record the observed one-minute result. A server acceptance ticket alone does not demonstrate arrival. Also test location with permissions both allowed and denied.

Reference setup guides: [Expo push setup](https://docs.expo.dev/push-notifications/push-notifications-setup/) · [Google Maps Embed](https://developers.google.com/maps/documentation/embed/embedding-map).
