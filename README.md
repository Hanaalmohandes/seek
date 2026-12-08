# Seek

A campus app for BUE students: find buildings and routes, keep a lecture timetable, check facilities and announcements, and manage your profile.

## Team

| Member | ID | Feature |
|---|---|---|
| Hana Almohandes | 239489 | Campus navigation: Map, Search, Building, Directions |
| Maya Mohamed | 239793 | Facilities and announcements |
| Mohanad Akram | 239679 | Academic schedule |
| Youssef Mohamed | 239461 | Personal hub: Home, Favorites, Profile |

## How to run

On a Mac, from this folder:

```bash
bash start.sh
```

This installs what it needs, starts the local Firebase backend and opens the app at http://localhost:8081. Keep the terminal open.

To use the app on a phone with Expo Go (same Wi-Fi):

```bash
bash start.sh phone
```

Without the backend you can still run the app with `npm ci` and then `npm start`.

## Settings

Copy `.env.example` to `.env` and fill in your own values. `.env` is never committed.

- Firebase and Google client IDs are public app settings.
- Never put a client secret, service-account file or signing key in this project.

## What is in the app

- **Accounts:** log in, sign up, or continue without an account.
- **Campus:** campus map (OpenStreetMap / Apple Maps), search, building details, directions on a campus diagram, saved routes, QR starting points and a GPS check against the campus wall.
- **Schedule:** add and edit lectures with validation, reminders, Google Calendar public holidays and export, and sync to the phone's calendar.
- **Facilities:** facility list, opening hours, issue reports, and announcements in English and Arabic.
- **Personal hub:** dashboard, favourites and profile with photo.

Directions use a schematic campus diagram. Building positions, entrances and walking times have not been measured, so the app does not show distances or times.

## Tests

```bash
npm test
cd backend && npm test
```

Backend tests run against local Firebase emulators and need Java 21+. Nothing is deployed.
