# LibbyApp MVP Release Checklist

Audit date: 2026-12-15

This checklist is based on source, automated tests, and configuration review.
It is not evidence of a production deployment or a live provider transaction.
Do not treat unchecked items as shipped.

## Feature readiness

| Area | Status | Evidence / remaining work |
| --- | --- | --- |
| Registration and login | Implemented | Registration, verified-email login, refresh rotation, and logout are implemented in the backend. Run browser and native acceptance tests against the release environment. |
| Email verification and resend | Implemented; deployment check required | Resend-backed outbox delivery, expiring single-use tokens, resend, and verification are implemented. Verify the production sender domain, credentials, delivery, and retry monitoring. |
| Password reset | Implemented; deployment check required | Generic recovery responses, expiring single-use reset tokens, password change, and session revocation are implemented. Verify the complete flow with production email delivery. |
| Author promotion and revocation | Implemented | Admin user listing and role transitions, user-management UI, guards, permissions, and audit events are present. Verify with separate admin, author, and reader accounts. |
| Creator Studio | Implemented | Web and mobile clients call creator APIs for books, chapters, media, ordering, and publication status. Verify Cloudinary configuration and creator ownership in staging. |
| Book/chapter publishing | Implemented | Draft, published, and hidden states are enforced by backend publication queries. Verify that only published books and chapters appear to readers. |
| Chapter reading | Implemented | Web and mobile use the shared API-backed publication/chapter services; paid-chapter access is checked by the backend. Verify the same book and chapter on both clients. |
| Reading progress and bookmarks | Implemented | API-backed progress and chapter bookmarks are present on web and mobile. Verify cross-client synchronization and continue-reading behavior. |
| Checkout and M-Pesa | **BLOCKER** | Checkout is explicitly a frontend simulation. The backend accepts a generic signed webhook but has no checkout initiation or M-Pesa provider integration. Do not sell paid access until a real provider flow is implemented and tested. |
| Purchase history/access | **BLOCKER / incomplete** | The webhook can create purchases and entitlements, but there is no reader-facing purchase/history API. Add a verified provider lifecycle and purchase history before representing purchases as a complete workflow. |
| Refund processing | Code fix implemented; provider acceptance pending | Existing-payment refunds now update purchase/payment state atomically and remove the matching entitlement. Regression tests pass; verify against a real provider sandbox before enabling sales. See [SECURITY_AUDIT.md](./SECURITY_AUDIT.md). |
| Reporting and moderation | **BLOCKER / incomplete** | The backend can list reports and has some administrative actions, but report submission and report disposition are not implemented. Web non-user admin/moderation views are sample data. |
| Production environment | Not verified | Configure secrets and providers, deploy migrations, verify HTTPS/CORS, and complete staging acceptance before release. |

## Release gates

- [x] Fix refund entitlement revocation and add regression coverage.
- [ ] Verify refund handling against the selected provider sandbox before enabling paid purchases.
- [ ] Integrate and verify the actual checkout provider, including M-Pesa if it is in launch scope.
- [ ] Decide whether reporting and moderation are launch-critical; implement missing submission and resolution flows or explicitly defer them from the MVP.
- [ ] Add or defer a reader-facing purchase/history workflow.
- [ ] Deploy all migrations to a production-like staging database and verify the migration history.
- [ ] Verify Resend delivery, Cloudinary uploads, and production HTTPS origins in staging.
- [ ] Complete the manual acceptance tests in [TEST_PLAN.md](./TEST_PLAN.md) on web and mobile.
- [ ] Capture operational ownership for backups, health monitoring, email failures, and provider incidents.

## Automated verification run

- Backend unit suite: passed after the refund fix (15 suites, 60 tests).
- Backend build: passed (`npm run build`).
- Backend health e2e: passed (1 suite, 2 tests; database is mocked).
- Prisma schema validation: passed (`npm run prisma:validate`).
- Web production build: passed (`npm run build`).
- Web tests: passed (2 files, 7 tests).
- Web lint: passed (`npm run lint`).
- Mobile typecheck: passed (`npm run typecheck`).
- ESLint on the changed payment service and test files: passed.
- Backend lint: failed on an existing unused `Type` import in
  `libbyapp-backend/src/publications/dto/publication-query.dto.ts`; this audit
  did not modify that file.
- `git diff --check` reports a pre-existing trailing blank line in
  `libbyapp-mobile/src/global.css`; this audit did not modify that file.
- Existing backend e2e coverage is a health/readiness integration test with a mocked database; it does not exercise production auth, email, payments, or cross-client workflows.

