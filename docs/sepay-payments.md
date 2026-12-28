# SePay prepaid billing

Lumo sells Plus as a prepaid period paid by Vietnamese bank transfer. SePay reports the incoming transfer to Lumo; it does not act as Merchant of Record.

## Plans

| Plan           |         Price | Period         |
| -------------- | ------------: | -------------- |
| Free           |         0 VND | Up to 10 rooms |
| Plus quarterly |   300,000 VND | 3 months       |
| Plus yearly    | 1,000,000 VND | 12 months      |

There is no monthly or lifetime plan and no automatic renewal. All rooms count toward the 10-room free limit. When Plus expires, the account returns to Free and keeps every room and record, but rooms past the first 10 cannot add new rent records.

## Flow

_Edit this diagram in the [Mermaid Live Editor](https://mermaid.live)_

```mermaid
sequenceDiagram
    participant User
    participant Lumo (Client)
    participant Lumo API (checkout)
    participant Lumo API (status)
    participant Lumo API (webhook)
    participant SePay
    participant Supabase (DB)

    User->>Lumo (Client): Click "Upgrade" / "Renew" / "Resume payment"
    Lumo (Client)->>Lumo API (checkout): startCheckout(plan) → POST /api/billing/checkout
    Lumo API (checkout)->>Supabase (DB): getOrCreatePendingOrder(user.id, plan)
    Supabase (DB)-->>Lumo API (checkout): Pending order (reference, amount_vnd)
    Lumo API (checkout)-->>Lumo (Client): { order } with VietQR qrUrl and memo
    Lumo (Client)->>User: Show VietQR image, exact amount, memo and bank details
    Lumo (Client)->>Lumo (Client): Switching term re-terms the pending order in place and keeps the same memo
    User->>SePay: Scan with banking app and transfer the exact amount with the memo
    SePay->>Lumo API (webhook): POST /api/sepay/webhook (payment_in)
    Lumo API (webhook)->>Lumo API (webhook): Verify HMAC-SHA256 signature and timestamp
    Lumo API (webhook)->>Supabase (DB): processTransfer → activate_paid_order
    Supabase (DB)-->>Lumo API (webhook): Order pending → paid, Plus current_period_end extended
    Lumo API (webhook)->>Supabase (DB): Record payment_events outcome
    Lumo API (webhook)-->>SePay: 200 {"success":true}
    Supabase (DB)->>Lumo (Client): Realtime UPDATE on own order
    Lumo (Client)->>Lumo API (status): refreshStatus() → GET /api/billing/status
    Lumo API (status)->>Supabase (DB): Read entitlement and pending order
    Supabase (DB)-->>Lumo API (status): BillingStatus (isPaid, paidThrough, pendingOrder)
    Lumo API (status)-->>Lumo (Client): BillingStatus
    Lumo (Client)->>User: Close checkout dialog and show "Payment confirmed"
```

### Flow notes

- The pricing page's Choose buttons link to Settings; the checkout dialog opens straight on the VietQR screen, resuming an existing pending order or starting one for the 3-month plan.
- Choosing another term in the plan selector re-terms the pending order in place and keeps the same `LUMO` + six alphanumeric reference, so the memo stays valid. Lumo builds the VietQR image URL on the server from the order amount and reference; it does not draw a QR image.
- The webhook verifies the raw-body HMAC-SHA256 signature and timestamp, then matches the payment code and exact amount. When `SEPAY_VA_ACCOUNT` is set, the QR and displayed account number use the virtual account and the webhook accepts only that `subAccount` (an empty `subAccount`, a direct main-account transfer, is still accepted). When `SEPAY_VA_ACCOUNT` is unset, any transfer that carries a `subAccount` is stored as `unmatched` for manual review. The first valid transfer runs `activate_paid_order` in one database operation: the order moves `pending → paid` and Plus's end date is extended. A renewal before expiry adds 3 or 12 calendar months after the current end date; an expired plan starts from payment time.
- While signed in with a pending order, the dashboard's `PaymentWatcher` listens to Supabase Realtime for updates to that order. When the webhook marks it paid, the checkout dialog closes and the **Payment confirmed** dialog shows the new paid-through date.
- An already paid order is never extended twice. A same-transaction replay returns the stored verdict. A different transfer for the same paid order is stored as `second_payment` for manual review; a wrong amount is `wrong_amount`; a payment for a cancelled order is `cancelled_order` with the order linked for manual follow-up; an unknown code, wrong account or virtual account, or outgoing transfer is `unmatched`.
- The customer can choose **Cancel payment** on the QR screen (`DELETE /api/billing/checkout`) to cancel the pending order.

## Configuration

Copy `.env.example` and fill these server-side variables:

```bash
SEPAY_WEBHOOK_SECRET=                 # webhook HMAC-SHA256 secret
SEPAY_BANK_NAME=                      # bank short name / alias / code / BIN for VietQR
SEPAY_BANK_ACCOUNT=                   # account SePay reports in the webhook (main/parent account)
SEPAY_VA_ACCOUNT=                     # optional: virtual account customers pay (defaults to SEPAY_BANK_ACCOUNT)
SEPAY_ACCOUNT_HOLDER=                 # optional text shown in the payment dialog
```

`SEPAY_BANK_NAME` and `SEPAY_BANK_ACCOUNT` are required to build the QR URL. When the bank link reports incoming transfers under a virtual account (SePay sends the parent account in `accountNumber` and the virtual account in `subAccount`, as with VPBank personal accounts), set `SEPAY_VA_ACCOUNT`: customers pay and see only that VA, while `SEPAY_BANK_ACCOUNT` stays server-side for webhook validation and a transfer to a different VA is stored as `unmatched`. With `SEPAY_VA_ACCOUNT` unset, a transfer carrying any `subAccount` is also stored as `unmatched`, since a direct main-account transfer reports an empty `subAccount`. Leave `SEPAY_VA_ACCOUNT` unset only for main-account-only links. The webhook secret, bank account, virtual account and webhook are separate between Test mode and production; never mix them. No SePay API key or API host setting is needed while confirmation is webhook-only.

## Test mode with the SePay CLI

1. In my.sepay.vn **Test mode → Công ty → Cấu hình chung → Cấu trúc mã thanh toán**, use prefix `LUMO`, minimum and maximum suffix length `6`, and character type Số và chữ (A–Z, 0–9).
2. Create a test webhook that includes `payment_in` and use HMAC-SHA256 auth. Read its id with `sepay webhook list`.
3. Put the test values in `.env.local`, then run the webhook listener with the full handler path:

   ```bash
   sepay webhook listen --webhook <webhook-xid> --forward localhost:3000/api/sepay/webhook
   ```

4. Start Lumo with `npm run dev`, open Settings, and click Upgrade. The dialog opens straight on the VietQR screen with 3 months selected; confirm the QR image and `LUMOA1B2C3` reference appear. Switch to 12 months and back to confirm the QR updates in place while the memo stays `LUMOA1B2C3`.
5. Use **Mô phỏng giao dịch** to simulate an incoming transfer of 300,000 VND with memo `LUMOA1B2C3`; the listener should forward it, Lumo should return `200 {"success":true}`, the order should become paid, and Plus should show the new end date.
6. Test a duplicate delivery, a wrong amount, a second transfer and a different reference before switching to Live mode.

The VietQR image URL comes from `https://vietqr.app/img` and follows the bank's account/VA rules. Check the current bank rules before production; for example some banks need a VA number, and VietinBank personal accounts need `SEVQR` at the start of the memo. See <https://developer.sepay.vn/vi/tien-ich-khac/tao-qr-code>.

## Production go-live

1. Use the production HMAC secret, bank name, bank account and, when the Live bank link uses a virtual account, the virtual account number from Live mode (`SEPAY_VA_ACCOUNT`).
2. Create the Live webhook at `https://www.lumo.homes/api/sepay/webhook` with `payment_in` and HMAC-SHA256. Do not use Test mode credentials.
3. Confirm `LUMO` + six alphanumeric recognition is configured in Live mode as well.
4. Make one small real transfer before opening checkout to customers, then confirm the order and Plus end date.

## Operational notes

- Payment evidence is restricted to the service role in `payment_events`; the client can read only its own `orders`.
- `orders` has at most one pending order per user. A pending order can be updated to the other term, cancelled by the customer, or paid; it does not expire automatically. Cancelled and paid orders remain as history.
- `orders` is in the `supabase_realtime` publication so the signed-in customer receives updates for their own pending order; the existing select policy limits each subscriber to their own rows. The client never writes to `orders`.
- A transfer that arrives for a cancelled order is not activated. It is stored as a `cancelled_order` payment event linked to that order for manual refund or credit.
- Settings loads billing status when it opens and refreshes it when the checkout dialog closes; those reads hit the database only, and payment activation relies on the webhook.
- Application logs do not include bank account numbers, memos, holder names, raw payloads or secrets.
- The webhook returns `200 {"success":true}` only for a payment that paid the order; `200 {"success":false}` for unmatched, wrong-amount or second payments; `401` for a bad or stale signature; and `500` when storage or activation fails so SePay retries.

## Not implemented yet

Confirmation is webhook-only today: `GET /api/billing/status` and checkout read only the database and never call SePay, and there is no polling or scheduled reconciliation. If either of these becomes worth doing:

- **Missed-webhook recovery** — add a dedicated on-demand `POST /api/billing/reconcile` endpoint (or a scheduled job) that looks up the pending order in SePay and reuses the same idempotent `processTransfer` path. That would bring back SePay API config (`SEPAY_API_KEY`, `SEPAY_ENV`) in `.env.example`.
- **Pending-order expiry** — unpaid orders stay pending until paid or cancelled, and checkout reuses or re-terms them regardless of age. `orders.created_at` and `BillingOrder.createdAt` are kept in case a TTL is added later.
