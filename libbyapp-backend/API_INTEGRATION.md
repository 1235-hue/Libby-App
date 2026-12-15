# API integration

Base URL: `http://localhost:3000/api/v1`

The documented `GET /publications` request is supported as a JSON array in the
frontend `Publication` shape (`id`, `title`, `author`, `authorId`, `kind`,
`category`, `language`, `minutes`, `price`, `description`, `cover`), with
pagination metadata in response headers.

## Initial endpoints

| Method | Path | Auth | Behavior |
| --- | --- | --- | --- |
| `GET` | `/health` | No | API/database readiness |
| `POST` | `/auth/register` | No | Register and queue email verification; no authenticated session until verified |
| `POST` | `/auth/login` | No | Sign in; refresh token is cookie-only for browsers and returned to native clients |
| `POST` | `/auth/refresh` | No | Rotate the refresh token from browser cookie or native request body |
| `POST` | `/auth/logout` | No | Revoke the browser-cookie or native-body refresh session |
| `POST` | `/auth/verify` | No | Verify an email using its single-use token |
| `POST` | `/auth/resend-verification` | No | Queue a new verification email with a generic response |
| `POST` | `/auth/forgot-password` | No | Queue a reset email with a generic response |
| `POST` | `/auth/reset-password` | No | Consume a reset token, update password, and revoke prior sessions |
| `GET` | `/users/me` | Bearer | Current user, profile and preferences |
| `PATCH` | `/users/me/profile` | Bearer | Update profile fields |
| `POST` / `DELETE` | `/users/:id/follow` | Bearer | Follow or unfollow a reader |
| `GET` | `/authors` | No | Search authors |
| `GET` | `/authors/:slug` | No | Author and published works |
| `GET` | `/publications` | No | Published works; `search`, `type`, `language`, `category`, `page`, `limit` |
| `GET` | `/publications/:identifier` | No | Published work by slug or UUID |
| `GET` | `/categories` | No | Search publication categories |
| `GET` | `/playlists` | No | Public playlists |
| `GET` | `/playlists/:id` | No | Public playlist |
| `GET` | `/playlists/mine/:id` | Bearer | Own playlist, including private playlists |
| `POST` | `/playlists` | Bearer | Create playlist |
| `POST` / `DELETE` | `/playlists/:id/items/:publicationId` | Bearer | Add/remove a published work you own the playlist for |
| `GET` | `/library` | Bearer | Current user's saved works |
| `POST` | `/library` | Bearer | Save a published work (`publicationId`) |
| `DELETE` | `/library/:publicationId` | Bearer | Remove a saved work |
| `GET` | `/reading-progress` | Bearer | Current user's reading progress |
| `PUT` | `/reading-progress/:publicationId` | Bearer | Create/update page, chapter and percentage | 

Bearer tokens use `Authorization: Bearer <accessToken>`. Access tokens are
short-lived; refresh tokens are opaque and rotated on refresh. Browser refresh
tokens are cookie-only; native clients receive them in auth responses and must
store them using a secure platform credential store. Never expose tokens in
URLs or logs.

### Browser and native refresh sessions

Browser authentication requests must include credentials and come from an
exact origin in `FRONTEND_ORIGIN`. For local Vite development, allow both
`http://localhost:5173` and `http://127.0.0.1:5173` if using either host. The
API sets the rotating refresh token in an HttpOnly cookie and omits it from
browser JSON responses. Browser refresh and logout requests use that cookie and
must not send a refresh token in the body. The browser stores only the
short-lived access token.

Native clients send requests without an `Origin` header. They receive the
refresh token in the authentication response and must store it using the
platform's secure credential store. Native refresh/logout requests send the
refresh token in the JSON body.

### Email verification and password recovery

Configure production email delivery with `EMAIL_PROVIDER=resend`,
`EMAIL_API_KEY`, `EMAIL_FROM`, `FRONTEND_URL`, and a 32-byte hexadecimal
`EMAIL_ENCRYPTION_KEY` (generate with `openssl rand -hex 32`). Register, resend,
and password-recovery requests write encrypted messages to the durable
`email_outbox`; the worker retries delivery failures and never logs tokens or
provider credentials. Keep the sender domain verified with Resend.

Verification links expire after 24 hours; password-reset links expire after one
hour. Tokens are random, stored as SHA-256 digests, consumed atomically once,
and superseded links are invalidated. Registration does not create a session,
and unverified accounts cannot log in or access authenticated endpoints.
Password reset revokes refresh sessions and increments the access-token
version, invalidating existing access tokens immediately. Recovery and resend
responses do not reveal whether the email address has an account. These
endpoints have stricter per-IP rate limits than the global API limit.
Existing accounts without a verification timestamp from before this rollout
must request a verification email and verify before signing in. Outstanding
verification/reset links created by the older token-hashing scheme must be
requested again.

In development with no email provider configured, the API returns a
development-only token to support local testing. Never enable this behavior in
production.
 
## Validation and response behavior

Unknown body fields are rejected. DTOs validate and transform input. Paginated
JSON responses use:

```json
{
  "data": [],
  "meta": { "page": 1, "limit": 20, "total": 0, "totalPages": 0 }
}
```

`GET /publications` intentionally returns the legacy-compatible publication
array; it supplies the same metadata as `X-Total-Count`, `X-Page`,
`X-Page-Size`, and `X-Total-Pages` headers. Defaults are page 1 and 20zz results;
page size is capped at 100. Search matches are case-insensitive.

Errors have `statusCode`, string `message`, `timestamp`, and `path` fields.
Validation errors also include an `errors` array; structured error details are
available in `details`. The health route checks PostgreSQL too and returns 503
if the database is not ready.

### Payment webhook signature

`PAYMENT_WEBHOOK_SECRET` is mandatory in production and must contain at least
32 characters. If it is not configured, the webhook fails closed with HTTP
503. Every webhook request must include a 64-character hexadecimal
`signature`, which is the HMAC-SHA256 of the UTF-8 JSON array, in this order:
`[provider, providerPaymentRef, status, amountMinor, currency, userId,
publicationId-or-null]`. Invalid or missing signatures are rejected before
database access.

This is the API's current canonical signing contract; configure the trusted
payment integration to sign this exact representation. Do not treat
client-submitted payment data as provider-verified or expose the endpoint
without an authenticated provider signing secret.

Callbacks for an existing reference must match its provider, user, publication,
amount, and currency. Repeated statuses are idempotent. A completed payment
may transition to refunded; the purchase, payment record, and matching
purchase entitlement are updated atomically. Refunded payments cannot be
re-completed, and refunds for unknown references are rejected. This status
handling does not add checkout initiation or a provider-specific integration.

### Media confirmation

Media confirmation retrieves the asset from the configured Cloudinary account
and checks its public ID, HTTPS URL, account name, owner-specific
`libbyapp/<purpose>/<userId>` folder, allowed format, and 10 MiB size ceiling
before persisting it. Attaching media to a publication additionally requires
an active creator account and a publication authored by that account; admins
retain the administrative override.

### Author eligibility and administration

All new accounts start with the `READER` role. Admin-only user management uses
the current database role for authorization:

| Method | Path | Behavior |
| --- | --- | --- |
| `GET` | `/admin/users?page=1&limit=20&search=` | Paginated user list; optional case-insensitive username/email search |
| `PATCH` | `/admin/users/:id/promote-author` | Change a `READER` to `AUTHOR` |
| `PATCH` | `/admin/users/:id/revoke-author` | Change an `AUTHOR` to `READER` |

Role changes and their actor/target/old/new roles are written atomically to
`audit_events`. Invalid transitions return a conflict and do not write an
audit event. `ORGANIZATION` and `ADMIN` roles are not changed through these
endpoints. Creator API role checks run after authentication and consult the
current database role, so revocation takes effect on the next request.

### Creator book publishing

All `/creator/books` routes require a verified active account with the
`AUTHOR`, `ORGANIZATION`, or `ADMIN` role. Book ownership is checked against
the current author association for every read and write.

| Method | Path | Behavior |
| --- | --- | --- |
| `GET` | `/creator/books` | List the current creator's books and chapters |
| `POST` | `/creator/books` | Create a `BOOK` in `DRAFT` state |
| `GET` | `/creator/books/:bookId` | Read book metadata, cover, and chapters |
| `PATCH` | `/creator/books/:bookId` | Update title, subtitle, description, language, ISBN, access, price, or page count |
| `DELETE` | `/creator/books/:bookId` | Delete an owned book with no purchase history |
| `POST` | `/creator/books/:bookId/publish` | Publish after at least one non-empty chapter is published |
| `POST` | `/creator/books/:bookId/hide` | Hide the book from all public publication queries |
| `POST` | `/creator/books/:bookId/draft` | Return the book to draft state |
| `POST` | `/creator/books/:bookId/chapters` | Create a draft chapter |
| `PATCH` | `/creator/books/:bookId/chapters/:chapterId` | Edit chapter content and free-sample setting |
| `DELETE` | `/creator/books/:bookId/chapters/:chapterId` | Delete an owned chapter and normalize chapter order |
| `PATCH` | `/creator/books/:bookId/chapters/reorder` | Replace chapter order using `{ "chapterIds": ["..."] }` |
| `POST` | `/creator/books/:bookId/chapters/:chapterId/publish` | Publish a non-empty chapter |
| `POST` | `/creator/books/:bookId/chapters/:chapterId/hide` | Hide a chapter from readers |
| `POST` | `/creator/books/:bookId/chapters/:chapterId/draft` | Return a chapter to draft state |

Chapter ordering is zero-based and duplicate-safe. Public book and chapter
queries only return `PUBLISHED` records. A book with purchase history cannot
be deleted; hide it instead to preserve purchase records.

Cover uploads use the existing signed media flow: request
`POST /media/signature` with `{ "purpose": "COVER" }`, upload the file to the
returned Cloudinary signature, then call `POST /media/confirm` with the upload
response and the owned `publicationId`. Only authenticated creators can attach
the cover to their own book.

#### Migration strategy

Back up the database and deploy migrations in order with
`npx prisma migrate deploy`. The first migration adds `HIDDEN` to the
publication enum; the next adds chapter lifecycle fields and backfills chapters
of already-published books as `PUBLISHED`. Existing `CreatorDraft` records are
preserved and their legacy draft endpoints remain available; the migration
does not reinterpret article drafts as books. Deploy the application after the
migrations, then verify an existing published book and a newly created draft
in staging before production rollout.

## Additional implemented endpoints

| Method | Path | Auth | Behavior |
| --- | --- | --- | --- |
| `GET` | `/bookmarks` | Bearer | List the current user's chapter bookmarks |
| `POST` | `/bookmarks` | Bearer | Bookmark an accessible chapter |
| `DELETE` | `/bookmarks/:id` | Bearer | Remove the current user's bookmark |
| `GET` | `/admin/reports` | Admin | List reports for administrative review |
| `POST` | `/payments/webhook` | Signed provider callback | Accept the documented generic HMAC-signed callback |

## Not yet implemented or incomplete

- Checkout initiation, M-Pesa integration, and provider-specific payment
  reconciliation. The generic signed webhook is not a checkout workflow.
- Purchase/history endpoints for readers. A completed webhook can create
  purchase and entitlement records, but those records do not constitute a
  reader-facing purchase workflow.
- Report submission and report disposition (for example, assignment,
  resolution, or dismissal). Admin report listing alone is not a complete
  moderation workflow.
- Reviews, comments, reactions, highlights, private notes, playlist follows
  and reordering, organization/book-club endpoints, and notifications.
- Redis-backed behavior.

The web checkout and non-user admin/moderation views remain demo-only. The
mobile README and frontend integration notes describe client-specific
limitations; do not infer a production workflow from schema models or
configuration placeholders.