# API integration

Base URL: `http://localhost:3000/api/v1`

The frontend package is not modified by the backend. Its documented
`GET /publications` request is supported as a JSON array in the existing
frontend `Publication` shape (`id`, `title`, `author`, `authorId`, `kind`,
`category`, `language`, `minutes`, `price`, `description`, `cover`), with
pagination metadata in response headers.

## Initial endpoints

| Method | Path | Auth | Behavior |
| --- | --- | --- | --- |
| `GET` | `/health` | No | API/database readiness |
| `POST` | `/auth/register` | No | Register with email, username, password and display name |
| `POST` | `/auth/login` | No | Start a session; returns acce ss and refresh tokens |
| `POST` | `/auth/refresh` | No | Rotate a refresh token |
| `POST` | `/auth/logout` | No | Revoke the supplied refresh session |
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
short-lived; refresh tokens are opaque, returned only at authentication, and
rotated on refresh. Store them only in a secure client-side session strategy;
never expose secrets in URLs or logs.
 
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

## Not yet implemented

Reviews/comments/reactions; bookmarks, highlights and private notes; author
follows; playlist follows and reordering; chapters and publishing workflow;
creator/organization/book-club endpoints; notifications; purchases and
provider webhooks; moderation and copyright report endpoints; Redis,
Cloudinary signing, account recovery, email verification, and rate limiting.
These tables or configuration placeholders do not imply that these workflows
are live.