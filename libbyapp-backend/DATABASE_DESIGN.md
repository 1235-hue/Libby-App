# Database design

PostgreSQL schema lives in `prisma/schema.prisma`; the initial migration is
`prisma/migrations/20261027210000_init/migration.sql`.

## Identity and creator relationships

- `User` owns credentials and account state; `UserProfile` and `UserPreference`
  are one-to-one dependents. Credentials are Argon2id hashes, never plaintext.
- `Author` is the canonical public identity attached to publications.
  `Author.userId` is optional and unique: when an author is also a platform
  account, the author record links to that account rather than duplicating it.
- `CreatorProfile` grants a user creator-facing metadata and can reference an
  existing `Author`. It does not create an author automatically, allowing
  creators who have not published under a public author identity yet.
- `PublicationAuthor` models multiple contributors and their distinct roles.

## Content and reader data

- Publications reference a normalized `Language`; categories use a
  self-referencing parent tree, and tags are separate many-to-many labels.
- Chapter positions are unique within each publication. Cover and other media
  metadata live in `MediaAsset`; provider references are unique when present.
  `estimatedMinutes` provides a reader-facing duration without guessing from
  page counts.
- Playlist items are unique per playlist/publication and have a unique
  position within the playlist. User follows and playlist follows use composite
  primary keys to prevent duplicate edges.
- A user has at most one library entry, review and progress row per
  publication. Bookmarks and highlights can point at a chapter; highlight text
  and notes are private reader data, not public activity.
- User and author follow edges, reviews, comments, reactions, activities,
  notifications, organizations, clubs and their memberships use foreign keys
  and query-oriented compound indexes.

## Business, moderation and retention

- `CreatorDraft` stores unpublished author content and has an optional unique
  relation to its published `Publication`.
- Purchases and payment records keep integer minor-unit amounts, ISO-style
  currency codes and provider references/status. They have no card numbers,
  CVVs, payment secrets, API keys or webhook secrets.
- Moderation and copyright reports are separate so copyright claimant
  information has an explicit lifecycle. `AuditEvent` captures actor,
  entity/action and JSON metadata; avoid putting credentials or payment secrets
  in event metadata.
- Most private dependent records cascade with their owning account/content.
  Financial records restrict deletion; public identity references and
  historical events are nullable/set-null where appropriate. Apply product
  retention, legal-hold, erasure and financial-retention policies before
  production use.

All generated IDs are UUIDs. Unique constraints enforce canonical email,
username, slug, ISBN, user-content edges, memberships and ordered positions.
Indexes cover common status/date, owner/date, reader/date, author/publication
and report-status queries. DTO validation and services enforce numeric reading
progress bounds and publication visibility; add DB checks for invariants that
must remain guaranteed across all writers before production.
