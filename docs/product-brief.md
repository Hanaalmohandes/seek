# Seek — product brief

BUE students and visitors can browse campus buildings, search the bundled location catalog, preview schematic paths, scan campus signs and save journeys. Students can maintain a local timetable, profile and favorites, and read facility information and announcements.

## Functional requirements

- FR1: Search campus places and listed timetable room codes; reopen recent selections. Measure the one-second response target on the demo phone.
- FR2: Select a gate/building or scan its QR sign; preview a connected path to a building entrance. Unverified building assignments and unsurveyed geometry are explicitly labelled. Indoor room routing is not implemented.
- FR3: Browse facilities and bilingual notices by category, search term and facility. Use live backend subscriptions with an offline catalog fallback.
- FR4: Add, edit and delete locally saved lectures. Reject invalid fields, unknown rooms, invalid times and overlapping classes.
- FR5: Edit profile details, choose a photo and save preferences and favorites locally.
- FR6: Save, reopen, rename and remove named routes; retain them after restarting the app.
- FR7: Default new reminders to 30 minutes before class, or the user's saved default. Allow per-lecture changes and disabling. Schedule weekly phone notifications after explicit permission.
- FR8: Sync the timetable to Google Calendar after Google setup and user consent. Update or remove only Seek-created events.

## Architecture and screens

Four feature folders own Campus, Schedule, Facilities and Personal Hub code. Providers share catalog, timetable and profile state. Services handle storage, validation and integrations.

## Screen map

```text
Root stack (opens on Home)
├─ Main tabs
│  ├─ Home /                 Dashboard, shortcuts, next lecture
│  ├─ Map /map               Illustrated campus → Building, Directions, Search
│  ├─ Schedule /schedule     Timetable → Lecture details or form
│  ├─ Facilities /facilities Facility list → Facility details, Announcements
│  └─ Profile /profile       Student details, photo, reminder default
├─ Search /search            From Home or Map; Back returns there
├─ Favorites /favorites      From Home; pin or unpin featured places
├─ Saved routes /saved-routes
├─ Building /building/[id]   Places inside, hours, directions
├─ Directions /directions/[id]?from=gate|gps
├─ Facility /facility/[id]
├─ Announcements /announcements
├─ Lecture /lecture/[id]
├─ Lecture form /lecture/edit?id=
└─ Calendar callback /calendar-connect
```

Local profile IDs separate saved schedules and journeys; they are not authenticated users. Google Calendar credentials and map keys must be configured before those integrations can be verified. Public building names do not establish real-world entrance pins or walkable paths.
