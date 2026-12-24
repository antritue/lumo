# ADR-0012: VND-only currency display

- **Status:** Accepted (supersedes currency portion of ADR-0005; USD pricing
  removed in ADR-0014)
- **Date:** 2026-11-18
- **Deciders:** Product + engineering
- **Commits/PRs:** d7c4477, 3b493d7

## Context

Lumo now targets Vietnamese landlords only. The EN/VI UI remains useful, but
locale-based currency (VND for VI, USD for EN) exposed USD amounts to English
users and made demo data inconsistent. Rental amounts are entered manually,
not converted, so the displayed currency must match the target market.

## Decision

All monetary values render in VND via a single
`CURRENCY_CODE = "VND"` constant and `formatCurrency(amount)`; USD is not
used anywhere in the product. Currency does not depend on locale. Guest demo
data is localized but always uses VND amounts. Marketing plan prices and Plus
checkout are in VND too (they were USD under Polar until ADR-0014).

## Alternatives considered

- Remove the English locale entirely — broader routing, SEO, and message
  changes; deferred because bilingual UI is still useful.
- Keep locale-based currency — rejected: English users saw USD while entering
  VND-scale data.
- Convert plan prices to VND — rejected at the time because Polar plan prices
  and checkout currency needed separate product/payment decisions; completed
  with SePay in ADR-0014.

## Consequences

- Good: one currency everywhere; no locale-dependent money formatting; no USD
  in the app, marketing copy or billing.
- Bad / accepted trade-offs: numeric values are not converted — existing data
  is reinterpreted as VND. The USD Polar plans were retired in ADR-0014.
- Follow-ups: keep all amounts, prices and copy in VND; any plan or price
  change updates the pricing copy in `messages/`.
