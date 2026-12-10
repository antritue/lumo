# ADR-0013: 10-room free tier + payment lock after downgrade

- **Status:** Accepted (supersedes the cap in ADR-0010)
- **Date:** 2026-12-10
- **Commits/PRs:** pending

## Context

ADR-0010 set the free cap at 5 rooms. The product targets landlords with
8–25 rooms (`docs/product.md`), so 5 rooms stopped short of the audience that
feels the pain. Rooms are also never deleted on downgrade or cancellation,
which leaves free accounts that already hold more rooms than the cap. The cap
needed to move to 10, and over-cap rooms needed an explicit rule that does not
erase anyone's history.

## Decision

`FREE_ROOM_LIMIT` is 10. `POST /api/rooms` still rejects the 11th room with
403 `ROOM_LIMIT_REACHED`.

Free accounts that keep more than 10 rooms (after a downgrade) get a payment
lock instead of data loss. The first 10 rooms, oldest by `created_at` with an
`id` tie-break, keep full payment access. Rooms past that keep their history
and existing records can still be edited, marked paid, or deleted, but
`POST /api/rent-payments` and a period change on `PATCH /api/rent-payments/:id`
return 403 `PAYMENT_RECORD_LOCKED`.

`GET /api/rooms/:id` returns `paymentLocked` so the room page can disable the
add-payment button and open the existing upgrade dialog. `lib/entitlement.ts`
owns the rule in `isRoomPaymentLocked()`; paid users are never locked.
Local/offline (unauthenticated) use is unaffected, like the room cap.

## Alternatives considered

- Keep the 5-room cap — rejected: product asked for 10 and 5 underserves the
  target segment.
- Allow the 11th room but lock its payments — rejected: two soft walls confuse
  the upgrade moment; the room cap stays the single limit.
- Lock only in the UI — rejected: bypassable, and the room page does not load
  the whole room list needed to compute the rank.

## Consequences

- Good: the free tier now overlaps the start of the target segment while the
  paid upgrade still removes a real limit.
- Bad / accepted trade-offs: two related limits to document (rooms, payment
  records); the lock depends on room creation order, so deleting an older
  room can unlock a later one.
- Follow-ups: if the cap changes again, supersede this ADR and update pricing
  copy, `docs/product.md`, `docs/polar-payments.md`, and `docs/openapi.yaml`.

---

**Rule:** never rewrite history. To reverse a decision, write a new ADR
with `Status: Accepted (supersedes ADR-XXXX)` and flip the old one to
`Status: Superseded by ADR-YYYY`.
