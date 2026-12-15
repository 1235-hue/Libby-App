# Development progress

## Phase 1 foundation status

Implemented in the isolated `libbyapp-backend/` package:

- NestJS application bootstrap, `/api/v1` prefix, Swagger, exact-origin CORS,
  Helmet, environment validation, DTO validation/transformation and a
  consistent exception response.
- Prisma/PostgreSQL schema and checked-in initial SQL migration covering users,
  profiles/preferences/sessions, authors/creator profiles, multilingual
  publications/chapters/categories/tags/media, playlists, library/progress,
  bookmarks/highlights, follows, reviews/comments/reactions, reading activity,
  organizations/clubs, notifications, drafts, purchases/payment references,
  moderation/copyright reports and audit events.
- Argon2id password hashing; opaque refresh tokens are hashed at rest, rotated
  with a conditional update and expire; no card information is stored.
- Initial working controllers/Prisma queries for health, authentication,
  users/follows, authors, publications, categories, playlists, library and
  reading progress.
- Repeatable seed upserts for demo readers, authors, original publication
  metadata, languages, categories/tags, public playlists, follows, library
  membership and reading progress. A unique local `DEMO_SEED_PASSWORD` is
  required and only its Argon2id hash is stored.
- Unit tests and an HTTP health integration test are included.

## Verification in this environment

The React frontend exists at `../libbyapp-frontend`. No backend or
SomaConnect-generated starter was present. The backend is separate, and no
frontend files or dependencies were changed.

Node.js/npm and Docker/PostgreSQL executables were not available on the shell
PATH when inspected. Therefore dependency installation, Prisma schema
validation/generation, TypeScript build/lint, Jest execution, database
migration, seed execution, and a live NestJS/Swagger/health smoke test have not
been run. In particular, the migration has **not** been applied to any database.

After installing Node.js 20.19+ and Docker Compose, follow `README.md`. Before
`npx prisma migrate deploy` or `npm run prisma:seed`, verify `DATABASE_URL`
targets only the local `libbyapp_dev` database. Do not run these commands
against an unverified or production target.

## Remaining work before production

- Run the documented build, lint, unit/e2e tests, Prisma validate/generate and
  migrations against a confirmed local PostgreSQL instance; fix any issues
  those checks reveal.
- Add integration coverage against real PostgreSQL and end-to-end auth/CRUD
  tests.
- Implement the workflows listed as gaps in `API_INTEGRATION.md`; configure
  rate limiting, email verification/recovery, authorization policies,
  observability, backups and production deployment/secrets management.
- Review legal/data-retention rules, publication chapter content delivery,
  privacy controls, moderation operations and payment-provider compliance
  before using real users or payments.

## P0 security baseline

- Browser refresh tokens are now cookie-only (`HttpOnly`) for configured
  origins; browser refresh/logout use the cookie. Native clients continue to
  receive refresh tokens in JSON for secure device storage. Browser-origin
  requests outside the configured allowlist are rejected.
- Payment webhooks now fail closed if the signing secret is missing and reject
  missing or invalid HMAC-SHA256 signatures before database access. Production
  configuration requires a 32-character minimum secret.
- Media confirmation now looks up the Cloudinary asset and verifies its
  owner-specific folder, public ID, HTTPS URL, account, format, and size.
  Publication attachment additionally checks active creator status and
  publication authorship, with an admin override.
- Focused tests cover refresh-token transport, payment signature enforcement,
  and media ownership/asset verification.
- Clean-database migration verification succeeded: all four checked-in
  migrations applied to a disposable PostgreSQL 16 database, and Prisma
  reported the database schema up to date.
- Verification succeeded for the NestJS build, Prisma schema validation,
  backend unit tests (8 suites, 18 tests), health e2e tests (2 tests), full
  backend TypeScript checking, mobile typechecking, web TypeScript checking,
  and linting the modified backend security files.
- The production web bundle was attempted but did not complete in this
  environment; frontend TypeScript checking passed. Re-run the web production
  build before release.
- The existing `package.json#prisma` configuration emits a Prisma 7
  deprecation warning; it does not block the migration run.
