# Web API integration

The web client uses the NestJS API at `VITE_API_URL` (default
`http://localhost:3000/api/v1`). Set `VITE_DATA_PROVIDER=http` to use the
publication API during development. Production builds select the HTTP
publication provider; otherwise the local development provider reads seed
data from `src/data.ts`.

## Connected workflows

- `GET /publications` for the HTTP publication provider.
- Authentication, email verification, password recovery, and current-user
  sessions through the typed auth client.
- Creator book/chapter CRUD, publishing states, ordering, and Cloudinary cover
  upload through the creator/media clients.
- Reader chapter content, access checks, progress, and chapter bookmarks
  through the reader client.
- Admin user search and reader/author role transitions.

## Demo or incomplete workflows

- Checkout is simulated and does not process a payment or grant access.
- Non-user admin overview and moderation views contain sample data.
- Purchase history and report submission/resolution are not complete workflows.
- Library, social, and other local demo state may not synchronize with the API.

Production permissions and paid-content entitlements must remain
backend-authoritative. Never embed Cloudinary secrets, payment credentials, or
private content URLs in frontend assets.
