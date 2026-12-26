# ADR-0014: SePay prepaid billing replaces Polar

- **Status:** Accepted (supersedes Polar billing in ADR-0010 and the USD
  pricing notes in ADR-0012)
- **Date:** 2026-12-24
- **Deciders:** Product + engineering
- **Commits/PRs:** e2ebbe6 (schema, entitlement, webhook), e95d25f (prepaid
  checkout UI + payment watcher), 711bfce (remove Polar),
  `20261221000001_create_sepay_billing.sql`, `docs/sepay-payments.md`

## Context

Lumo targets Vietnamese landlords only (VND, ADR-0012), and the Polar setup
billed in USD with recurring subscriptions and a customer portal. Two costs
forced the switch: a Merchant of Record takes too large a cut of each payment,
eating too much of the profit, and the audience prefers scanning a QR code
with a banking app to entering card details. The 10-room free cap and payment
lock from ADR-0013 stay as the plan boundary.

## Decision

Free is up to 10 rooms; Plus is prepaid: 300,000 VND for 3 months
(`quarterly`) or 1,000,000 VND for 12 months (`yearly`), with no automatic
renewal and no lifetime plan. Each checkout is a pending `orders` row with a
unique `LUMO` + six-character reference and at most one pending order per
user. The dialog shows a VietQR image URL built on the server from the order
amount and memo, plus the bank details; switching terms re-terms the pending
order in place and keeps the memo. `POST /api/sepay/webhook` verifies the
HMAC-SHA256 signature and timestamp on the raw body, records every delivery
in `payment_events`, matches the payment code and exact amount, and
`activate_paid_order` atomically marks the order paid and extends
`user_entitlements.current_period_end` (early renewals extend from the
current end date). While signed in with a pending order, the dashboard
subscribes to `orders` through Supabase Realtime and silently refreshes
`GET /api/billing/status`; status and checkout read only the database and
never call SePay.

## Alternatives considered

- Keep Polar with VND prices — rejected: the Merchant of Record fee ate too
  much of the profit, and card checkout with subscriptions and a customer
  portal did not fit an audience that pays by scanning a QR code.
- Draw the VietQR image ourselves — rejected: SePay's VietQR image URL and
  memo flow already cover the bank and VA rules.
- Automatic pending-order expiry — deferred: pending orders stay until paid
  or cancelled by the customer.
- On-demand SePay lookup in status or checkout — deferred: confirmation is
  webhook-only; see "Not implemented yet" in `docs/sepay-payments.md`.

## Consequences

- Good: prices and payments are in VND, no subscription or portal state to
  maintain, and no Polar SDK dependency; the webhook is replay-safe with
  stored payment evidence, and the customer sees **Payment confirmed** the
  moment the webhook lands.
- Bad / accepted trade-offs: confirmation depends on the SePay webhook; a
  missed webhook leaves the order pending until it is cancelled or a later
  delivery arrives (no scheduled reconciliation); second, wrong-amount and
  cancelled-order transfers need manual follow-up.
- Follow-ups: on-demand reconcile endpoint and pending-order expiry if they
  are pursued (see "Not implemented yet" in `docs/sepay-payments.md`); verify
  Live mode settings and make one small real transfer before launch.
