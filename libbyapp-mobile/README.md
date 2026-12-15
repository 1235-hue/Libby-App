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
- Saved publications, followed authors/playlists, and reader
  theme/font preferences persist locally with Zustand and AsyncStorage. When
  configured, reading progress and chapter bookmarks use the shared API.
- Login/register, email verification and resend, password reset, current-user
  lookup, token refresh, and logout use the typed API client. Verified-user
  sessions are stored in Expo SecureStore. Publications, authors,
  playlists, library, and reading-progress API methods are also available.
- Author accounts can manage book metadata and Cloudinary covers,
  create/edit/delete and reorder chapters, and publish, hide, or return books
  and chapters to draft through the API.

## Remaining backend integration

- The reader loads published chapter content and saves progress/bookmarks
  through the shared API when configured. Verify these flows on both platforms
  against the same staging account.
- Reader profile, library, playlist, author-follow, and some home/discovery
  state still use local/demo data rather than full server-backed state.
- Playlist and author demo collections are bundled locally. Live playlist
  responses and backend author-profile response shapes still need to be
  mapped into the native view models.
- Checkout, purchase history, report workflows, device notifications, and
  offline publication downloads are not implemented. Paid access remains
  backend-checked, but there is no complete payment purchase flow.

The mobile app is a separate client and consumes the shared versioned API.
