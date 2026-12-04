# API integration guide

The frontend is configured for a future NestJS API at `VITE_API_BASE_URL` (default `http://localhost:3000/api/v1`). Select `VITE_DATA_PROVIDER=http` to select the typed Axios publication provider; `mock` is the default. The page components are not yet wired to this provider and continue to render local seed data.

## Current contract

- `GET /publications` → `Publication[]`
- Client timeout: 10 seconds
- HTTP errors are normalized into `{ message, status?, code? }` and rethrown
- Mock provider reads typed seed data from `src/data.ts`

## Endpoints still needed

- Authentication, refresh, registration, recovery, and user preferences
- Search, discovery ranking, pagination, and publication details
- Reading progress, bookmarks, highlights, and notes
- Library saves and playlist CRUD, membership, ordering, and sharing
- Author/user/organization follow state and activity feeds
- Book clubs, comments, reactions, notifications, and privacy settings
- Creator drafts, media upload authorization, publishing, and analytics
- Checkout sessions, payment-provider callbacks, and purchase entitlements
- Admin moderation, reports, verification, and audit events

Production implementation must use backend-authoritative permissions and entitlements. Cloudinary upload signatures, payment credentials, and private content URLs must never be embedded in the frontend.
