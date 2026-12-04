# Frontend architecture

## Current structure

- `src/App.tsx` — route definitions, application shell, page-level demo views, reusable UI
- `src/data.ts` and `src/types.ts` — typed mock content and core domain contracts
- `src/store.ts` — persisted client demo state for saves, follows, playlists, reader settings, progress, bookmarks, and drafts
- `src/services/recommendations.ts` — deterministic weighted recommendation prototype with category diversity
- `src/services/api.ts` — mock/HTTP publication provider boundary and normalized HTTP errors
- `src/styles.css` — design tokens, application styles, reader themes, and responsive layouts

## Data flow

UI components read and update Zustand state. The persisted state is local demo state only and must not be trusted for authorization. The recommendation function consumes explicit preference and activity signals and returns a deterministic ranking. A typed API provider seam is selected with `VITE_DATA_PROVIDER=mock|http`; route pages still use their local mock seed data until query integration is implemented.

## Production boundaries

Replace local demo state for user-owned records with authenticated API calls. Keep premium access, upload signatures, payment state, admin permissions, and privacy rules on the server. Add route-level lazy loading and query caching as real API-backed pages are introduced.
