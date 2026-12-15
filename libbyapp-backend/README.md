# LibbyApp backend

NestJS REST API and PostgreSQL/Prisma backend, kept separate from the React app in
`../libbyapp-frontend`.

## Requirements

- Node.js 20.19 or newer and npm
- Docker Compose (or a local PostgreSQL 16 instance)

## Local setup

3. Start only the local database: `docker compose up -d postgres`. Check its
   status with `docker compose ps`.
4. Install backend dependencies from this directory: `npm install`.
5. Generate the Prisma client: `npx prisma generate`.
6. Apply the checked-in initial migration: `npx prisma migrate deploy`.
7. Load repeatable, original demo metadata: `npm run prisma:seed`.
8. Start the API: `npm run start:dev`.

The seed requires `DEMO_SEED_PASSWORD`; it stores only an Argon2id password
hash. Seed users use `@example.test` addresses. The migration and seed are
intended for a confirmed local development database only.

## Useful commands

| Command | Purpose |
| --- | --- |
| `npm run build` | Compile the NestJS application |
| `npm run lint` | Lint TypeScript source and tests |
| `npm test -- --runInBand` | Run unit tests |
| `npm run test:e2e -- --runInBand` | Run the HTTP health integration test |
| `npm run prisma:validate` | Validate `prisma/schema.prisma` |
| `npm run prisma:generate` | Generate Prisma Client |
| `npm run prisma:deploy` | Apply checked-in migrations to `DATABASE_URL` |
| `npm run prisma:seed` | Upsert original demo users, works, and reading data |

## API

All REST routes are under `/api/v1`. Swagger UI is at
`http://localhost:3000/api/v1/docs`; readiness is `GET /api/v1/health`. Health
checks the database and returns HTTP 503 when it is unavailable.

The CORS allowlist is configured by `FRONTEND_ORIGIN` (comma-separated for
multiple exact origins). Include the exact browser origin in use; local Vite
origins commonly include both `http://localhost:5173` and
`http://127.0.0.1:5173`.

Publication listing remains compatible with the existing frontend's
`GET /publications` array response. Pagination uses `page` (default 1) and
`limit` (default 20, maximum 100); the response includes `X-Total-Count`,
`X-Page`, `X-Page-Size`, and `X-Total-Pages`. Other paginated endpoints return
`{ "data": [], "meta": { "page", "limit", "total", "totalPages" } }`.
Search is case-insensitive via `search`. Validation errors and application
errors use a consistent JSON envelope.

See [API_INTEGRATION.md](./API_INTEGRATION.md) for routes and payload details,
[DATABASE_DESIGN.md](./DATABASE_DESIGN.md) for relationship decisions, and
[DEVELOPMENT_PROGRESS.md](./DEVELOPMENT_PROGRESS.md) for verified status and
remaining work.
