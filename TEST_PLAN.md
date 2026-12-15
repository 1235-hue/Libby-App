# LibbyApp MVP Test Plan

Audit date: 2026-12-15

## Current automated verification

Run from the relevant project directory:

| Project | Command | Coverage |
| --- | --- | --- |
| Backend | `npm test -- --runInBand` | Passed after the refund fix: 15 suites, 60 tests; payment suite has 10 tests. |
| Backend | `npm run test:e2e -- --runInBand` | Passed: 1 suite, 2 health/readiness tests with a mocked database. |
| Backend | `npm run build` | TypeScript/Nest production build; passed during this audit. |
| Backend | `npm run lint` | Fails on an existing unused `Type` import in `src/publications/dto/publication-query.dto.ts`; that file was not changed in this audit. |
| Backend | `npx eslint src/payments/payments.service.ts src/payments/payments.service.spec.ts` | Passed for the changed webhook code and tests. |
| Backend | `npm run prisma:validate` | Prisma schema validation; passed during this audit. |
| Web | `npm run build` | TypeScript and production bundle; passed during this audit. |
| Web | `npm test` | Vitest; passed during this audit (2 files, 7 tests). |
| Web | `npm run lint` | Passed during this audit. |
| Mobile | `npm run typecheck` | TypeScript; passed during this audit. |

Automated tests do not establish production delivery, real provider callbacks,
cross-client behavior, or deployed access control. Use staging accounts and
services for the acceptance tests below.

## Staging acceptance cases

### Authentication and account lifecycle

1. Register a new reader with a valid email. Confirm no authenticated session
   is issued before verification.
2. Verify the address using the email link. Confirm an expired, consumed, or
   superseded token cannot be reused.
3. Resend verification for an unverified account; verify the link and sign in.
   Confirm responses do not disclose whether an arbitrary email is registered.
4. Request a password reset; complete it once. Confirm expiry/replay is
   rejected, the new password works, the old password fails, and prior sessions
   no longer authenticate.
5. Verify browser refresh-token cookies are HttpOnly and refresh/logout work;
   verify native refresh credentials are persisted using the platform secure
   store.

### Admin roles and creator access

1. As an admin, find a reader through `GET /api/v1/admin/users`, promote them,
   and confirm the audit event includes actor, target, and old/new roles.
2. Confirm a reader cannot access Creator Studio or creator APIs before
   promotion. Confirm the author can create and manage only their own books.
3. Revoke the author's role. Confirm creator access is denied on the next
   request and the corresponding audit event is recorded.
4. Confirm attempts to modify `ADMIN` or `ORGANIZATION` roles through the
   author endpoints are rejected.

### Books, chapters, and media

1. Create a draft book, edit its metadata, upload a supported cover through
   Cloudinary, and confirm the cover is associated with the owned book.
2. Create, edit, reorder, and delete draft chapters. Confirm order is
   duplicate-safe and normalized after deletion.
3. Publish a non-empty chapter and then the book. Confirm draft/hidden content
   does not appear in public publication or chapter queries.
4. Hide and restore book/chapter state as permitted. Confirm a book with
   purchase history cannot be deleted.
5. Repeat core creator operations on web and mobile. Confirm unauthorized
   users cannot attach media to another creator's publication.

### Reading and progress

1. Open a published book and load the same real chapter content on web and
   mobile. Confirm sample/demo text is not used when the API is configured.
2. Attempt to load a draft/hidden chapter and a paid chapter without
   entitlement; confirm access is denied. Confirm free samples and entitled
   paid chapters follow the server's access rules.
3. Save progress from one client and confirm continue-reading/history reflects
   it after loading on the other client.
4. Add and remove a chapter bookmark on each client; confirm persisted state
   matches across clients.

### Payments, purchases, and refund authorization

**Not runnable as a production acceptance flow:** checkout initiation and
M-Pesa are not implemented. Do not use a client-supplied payment status to
grant access or claim a sale completed.

Before enabling paid sales, add provider-backed tests for:

1. Valid signed completion creates exactly one purchase and entitlement;
   duplicate delivery is idempotent.
2. Invalid/missing signatures, amount/currency mismatches, unknown references,
   and invalid event ordering are rejected without granting access.
3. A completed payment followed by a valid refund updates purchase/payment
   state and revokes access. The service regression test now covers the
   transition; repeat it against the provider sandbox before launch.
4. Failed, cancelled, and refunded transactions do not grant paid access.
5. A user can view their own purchase history; another user cannot.

### Admin reports and moderation

1. Confirm an admin can list existing reports and perform supported
   administrative actions.
2. Report submission and report resolution/dismissal are not implemented;
   mark this section blocked until API endpoints and user/admin UI are
   delivered.
3. Confirm non-user admin overview and moderation screens are not used as
   operational dashboards; current web views contain demo data.

## Evidence to retain for release

- CI/build/test output and migration status for the exact release commit.
- Redacted staging test records for auth, author role changes, publishing,
  reading access, and cross-client progress.
- Confirmation of backup restore, email delivery, and Cloudinary upload.
- Provider sandbox evidence for payment completion, replay handling, refunds,
  and entitlement removal once payment integration exists.

