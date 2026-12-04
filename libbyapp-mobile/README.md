# LibbyApp mobile

Native iOS and Android reading app built with Expo, React Native, TypeScript,
and Expo Router. It is a separate application from the existing web frontend
and NestJS backend.

## Run locally

```bash
npm install
npm start
```

Open the project in an iOS simulator or Android emulator from Expo. For API
integration, copy `.env.example` to `.env` and set `EXPO_PUBLIC_API_URL` to the
backend URL ending in `/api/v1`. Use `http://10.0.2.2:3000/api/v1` from the
Android emulator, `http://localhost:3000/api/v1` from the iOS simulator, or
the host machine's reachable LAN address on a physical device.

Without an API URL the app uses the local demo catalogue. Set one before
starting Metro; Expo public environment variables are bundled into the app.

Run `npm run typecheck` to validate TypeScript.

## Native experience

- Expo Router stack and native bottom tabs for Home, Search, Discover, and
  Your Library, with routes for playlists, authors, publication details,
  the reader, profile, and settings.
- Editorial publication and author cards, swipeable recommendation shelves,
  category filters, publication search, playlist browsing, and playlist
  creation.
- Saved publications, followed authors/playlists, reading progress, reader
  theme/font preferences, and the compact Continue Reading controller persist
  locally with Zustand and AsyncStorage.
- Access and refresh tokens are stored with Expo SecureStore. The typed API
  client supports login/register, token refresh/logout, publications, authors,
  playlists, library, and reading progress.

## Backend integration still to finish

- Authentication forms and account/session state are not connected to the
  secure-token API functions; the profile currently uses a local demo reader.
- Author follow, saved-library, playlist, and reading-progress controls use
  local state in the demo UI. Connect these interactions to their typed
  backend methods after authentication is enabled.
- The reader uses bundled sample prose; the backend currently exposes
  publication metadata, not publication body content or chapters.
- Playlist and author demo collections are bundled locally. Live playlist
  responses and backend author-profile response shapes still need to be
  mapped into the native view models.
- Device notifications, offline publication downloads, purchases, and
  publication body synchronization are not implemented.

The web frontend and backend were not modified to add this application.
