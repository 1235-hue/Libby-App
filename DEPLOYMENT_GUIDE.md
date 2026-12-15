# LibbyApp Deployment Guide

This guide covers the NestJS API, React web client, and Expo mobile client.
Deploy to a staging environment first. Production rollout is blocked for
paid sales until real checkout/provider integration exists and the refund
finding in [SECURITY_AUDIT.md](./SECURITY_AUDIT.md) is fixed.

## Runtime requirements

- Node.js 20.19 or newer for the backend.
- PostgreSQL 16 (the included Compose file is for local development only).
- HTTPS origins for production web, API, and email links.
- Resend for production verification and password-recovery email.
- Cloudinary credentials for production cover/media upload.

There is no production deployment manifest or CI release workflow in this
repository. Configure these services and release steps in the chosen hosting
platform; do not assume the development Compose file is production-ready.

## Backend configuration

Set environment variables through the hosting platform's secret manager. Do
not commit `.env` files or put server secrets in web/mobile build variables.

Required in all environments:

- `NODE_ENV`
- `PORT`
- `FRONTEND_ORIGIN` — exact browser origin allowed by the API.
- `DATABASE_URL` — PostgreSQL connection string.
- `JWT_ACCESS_SECRET` — at least 32 characters of high-entropy secret.

Required in production:

- `EMAIL_PROVIDER=resend`
- `EMAIL_API_KEY`
- `EMAIL_FROM` — verified sender address.
- `EMAIL_ENCRYPTION_KEY` — 32-byte hexadecimal key; generate with
  `openssl rand -hex 32`.
- `FRONTEND_URL` — HTTPS URL used in verification and reset links.
- `PAYMENT_WEBHOOK_SECRET` — at least 32 characters. This only configures the
  generic webhook secret; it does **not** provide checkout or M-Pesa support.

Optional/configurable:

- `JWT_ACCESS_TTL` (default `15m`) and `REFRESH_TOKEN_TTL_DAYS` (default 30).
- `MOBILE_APP_URL` for native-client links.
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and
  `CLOUDINARY_API_SECRET` for uploads.
- `PAYMENT_PROVIDER`, `PAYMENT_API_KEY`, and `REDIS_URL` are accepted
  configuration placeholders; they do not represent implemented provider or
  Redis workflows.

The application validates production email and payment webhook configuration
at startup. Configure the Resend sender domain before enabling registration
and recovery email.

## Database rollout

1. Provision PostgreSQL and take a verified backup before the first release.
2. From `libbyapp-backend`, install locked dependencies and validate the schema:

   ```powershell
   npm ci
   npm run prisma:validate
   ```

3. Review the migration list and SQL against the target database. There are
   seven checked-in migrations at audit time; verify the database's
   `_prisma_migrations` history rather than assuming it is current.
4. Apply migrations before deploying the matching application:

   ```powershell
   npm run prisma:deploy
   ```

5. Build and launch the API:

   ```powershell
   npm run build
   npm run start:prod
   ```

Do not run `prisma:seed` against production. Prefer forward corrective
migrations over attempting to reverse applied schema changes. Test backup
restoration and migration behavior in staging.

## Web deployment

Build `libbyapp-frontend` with:

- `VITE_API_URL=https://<api-host>/api/v1`
- `VITE_DATA_PROVIDER=http` for local/preview builds. Production builds use
  the HTTP publication provider.

Deploy the resulting static `dist` directory and configure SPA route fallback.
Configure the API CORS origin to exactly match the deployed web origin. Keep
all provider secrets out of `VITE_*` variables.

The checkout page and non-user admin/moderation views are demo-only. Do not
present them as live payment or moderation operations.

## Mobile deployment

Set `EXPO_PUBLIC_API_URL=https://<api-host>/api/v1` before the Expo build.
This value is public and is embedded in the application; it must contain no
secrets. Use HTTPS in release builds. The app uses Expo SecureStore for
session credentials. Verify iOS and Android builds against the staging API,
including account verification, token refresh/logout, chapter access,
progress, and bookmarks.

## Health checks and post-deploy verification

- Configure the platform health check to call `GET /api/v1/health`; it checks
  database readiness and returns 503 when PostgreSQL is unavailable.
- Confirm API startup, database connectivity, and successful migration status.
- Verify registration → email verification → login → logout and password
  recovery with a non-production account.
- Verify creator role changes, book/chapter publishing, cover upload, and
  ownership boundaries.
- Verify a reader can open a published free chapter and is denied an
  inaccessible paid chapter.
- Verify reading progress and bookmarks on both web and mobile.
- Do not use real payments for release testing until checkout, provider
  callbacks, refunds, and entitlement revocation are implemented and reviewed.

## Operational readiness

Before production, assign owners for encrypted database backups and restore
tests, API/database health alerts, email-outbox delivery failures, secret
rotation, and incident response. This repository does not establish a
production monitoring or deployment pipeline.

