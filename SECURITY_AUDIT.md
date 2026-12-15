# LibbyApp Security Audit

Audit date: 2026-12-15

## Scope and limitations

This is a source-level review of authentication, role checks, creator ownership,
paid chapter access, media confirmation, and payment callbacks. It is not a
penetration test or a review of a running production deployment. No real email,
Cloudinary, or payment provider transaction was performed.

## Findings

| # | Severity | File | Lines | Vulnerability | Confidence |
|---|----------|------|-------|---------------|------------|
| 1 | 🟡 MEDIUM | [payments.service.ts](./libbyapp-backend/src/payments/payments.service.ts) | 45-111 (fixed) | A signed refund event for an existing completed payment was ignored, leaving its completed purchase and entitlement active. | 8/10 |

### 1. Refund callbacks do not revoke access

Before remediation, when `providerPaymentRef` already existed,
`PaymentsService.webhook()` returned the associated purchase immediately. The
later status was not applied to either the payment record or purchase.
Consequently, a `REFUNDED` callback following a completed payment left the
purchase completed and its entitlement in place; paid chapter access could
continue.

**Impact:** A user refunded by the payment provider may retain access to paid
content. This is a release blocker before real payments are enabled.

**Remediation applied:** Existing payment callbacks are checked against the
stored provider, user, publication, amount, and currency. Valid transitions
update the payment and purchase in a transaction; refunds remove the matching
purchase entitlement. Conditional status updates prevent stale callbacks from
overwriting a concurrent transition. Duplicate callbacks remain idempotent,
and refunds for unknown references or callbacks after a refund are rejected.
Regression coverage verifies refund, replay, mismatch, and concurrent-status
cases.

**Status:** Fixed in the current worktree. Existing payment references are
validated against provider, user, publication, amount, and currency. A
completed payment can transition to refunded atomically; its purchase
entitlement is removed. Refunded payments cannot be re-completed, and unknown
payment references cannot be refunded. Regression tests cover refund handling,
idempotent duplicates, identity mismatch, out-of-order callbacks, and
concurrent status changes.

## Positive controls observed

- Payment webhook signatures are HMAC-SHA256 validated with a constant-time
  comparison before database access; the endpoint fails closed without a
  configured secret.
- Paid chapter reads require authentication and a completed purchase or active
  entitlement.
- Admin routes check the current database role; creator book operations check
  ownership.
- Verification and reset tokens are stored as digests, expire, and are
  consumed once. Password reset revokes refresh sessions and invalidates
  existing access tokens.
- Cloudinary uploads are confirmed against the configured account, owner
  folder, supported format, and size limit before being attached to a
  publication.

## Production caveats

The generic webhook is not a complete payment-provider integration. No
checkout initiation or M-Pesa adapter was found. Do not treat the current
signature contract as proof of provider authentication until a trusted
provider is integrated and its signature scheme is independently verified.
Production secrets, email delivery, media uploads, and authorization behavior
must be validated in staging. Provider-backed refund behavior remains
unverified because no real checkout/provider integration exists.

