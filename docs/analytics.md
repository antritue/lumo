# Analytics

Lumo uses [Umami Cloud](https://umami.is) for product analytics. It is cookieless and privacy-friendly, so no consent banner is needed. Pageviews are collected automatically by the Umami script; custom events cover the key activation and billing steps.

## Configuration

```bash
NEXT_PUBLIC_UMAMI_WEBSITE_ID=   # public Umami website ID; leave empty to disable analytics
```

The website ID is public (it appears in the page source); it is not a secret. Analytics is enabled whenever `NEXT_PUBLIC_UMAMI_WEBSITE_ID` is set. Use a separate Umami website for test traffic so local and preview events never mix with production data:

| Environment     | Umami website   | Where to set the variable                       |
| --------------- | --------------- | ----------------------------------------------- |
| Production      | Production site | Vercel → Environment Variables → **Production** |
| Preview         | Test site       | Vercel → Environment Variables → **Preview**    |
| Local           | Test site       | `.env.local`                                    |
| Automated tests | —               | Leave unset; helpers no-op without a website ID |

- On Vercel Production, the tracker is restricted to the hostname from `NEXT_PUBLIC_BASE_URL` (default `www.lumo.homes`).
- Local and Preview run without a hostname restriction so localhost and deployment URLs work against the test website.
- `NEXT_PUBLIC_*` variables are baked in at build time; redeploy after changing them.

## Implementation

| File                      | Purpose                                                                                                                                                                                                                                                                                                             |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `app/layout.tsx`          | Loads the Umami tracker from `/stats/script.js` via `next/script`, with `data-host-url="/stats"` and `data-exclude-search="true"` so query strings never reach Umami. Renders nothing when the website ID is unset.                                                                                                 |
| `lib/analytics.ts`        | `track(event, data)` for client-side events. Calls `window.umami.track()` and automatically adds the current `locale` from `<html lang>`. No-ops when the website ID or `window.umami` is missing.                                                                                                                  |
| `lib/analytics-server.ts` | `trackServerEvent({ event, url, data })` for server-owned events. Posts to `https://gateway.umami.is/api/send` with a 3-second timeout and swallows failures so analytics never breaks app behavior.                                                                                                                |
| `next.config.ts`          | Proxies `/stats/script.js` → `https://cloud.umami.is/script.js` and `/stats/api/send` → `https://gateway.umami.is/api/send` on the first-party domain. Umami Cloud hosts are blocked by common ad blockers/tracking-protection lists (EasyPrivacy, Disconnect); the proxy keeps visits from being silently dropped. |

## Events

Client events sent through `track()` include `locale` (`en` or `vi`) automatically. Links use `TrackedLink` (`components/shared/tracked-link.tsx`), which calls `track()` on click so CTA clicks get the same properties and automatic locale.

| Event                | Source                                                 | Fired when                                                                                                                   | Properties                                                                               |
| -------------------- | ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `cta_clicked`        | Client (`components/shared/tracked-link.tsx`)          | Visitor clicks a marketing CTA: hero button, bottom CTA section, or a pricing button                                         | `location`: `hero`, `cta_section`, `pricing_free`, `pricing_quarterly`, `pricing_yearly` |
| `signin_started`     | Client (`components/dashboard/auth/use-auth.ts`)       | User clicks a Google sign-in button, before redirecting to Google                                                            | `locale`                                                                                 |
| `signup_completed`   | Server (`app/api/auth/callback/route.ts`)              | OAuth callback succeeds and the Supabase user is less than 60 seconds old                                                    | `locale` (from `NEXT_LOCALE` cookie when present)                                        |
| `signin_completed`   | Server (`app/api/auth/callback/route.ts`)              | OAuth callback succeeds for an existing account                                                                              | `locale` (from `NEXT_LOCALE` cookie when present)                                        |
| `property_created`   | Client (`components/dashboard/properties/store.ts`)    | A property is created                                                                                                        | `mode`: `user` or `guest`                                                                |
| `room_created`       | Client (`components/dashboard/rooms/store.ts`)         | One room or a bulk batch is created                                                                                          | `mode`: `user` or `guest`; `count`: rooms created (1 for single, batch size for bulk)    |
| `payment_recorded`   | Client (`components/dashboard/rent-payments/store.ts`) | A rent payment record is created                                                                                             | `mode`: `user` or `guest`; `status`: `pending` or `paid`                                 |
| `checkout_started`   | Client (`components/dashboard/billing/store.ts`)       | `POST /api/billing/checkout` succeeds. Fires when the checkout dialog starts an order and again when the user switches plan. | `plan`: `quarterly` or `yearly`                                                          |
| `checkout_cancelled` | Client (`components/dashboard/billing/store.ts`)       | `DELETE /api/billing/checkout` succeeds                                                                                      | `plan`: pending order plan, or `unknown`                                                 |
| `checkout_completed` | Server (`lib/sepay/payments.ts`)                       | SePay payment activates a pending order for the first time. Duplicate webhook replays do not re-fire.                        | `plan`, `amount_vnd`                                                                     |
| `account_deleted`    | Client (`components/dashboard/settings/store.ts`)      | Account deletion request succeeds                                                                                            | `locale`                                                                                 |

### Notes on semantics

- **Guest mode**: Lumo's dashboard works signed out with local demo data. Creation events include `mode: "guest"` so demo activity can be filtered out of real-user funnels.
- **Billing**: `checkout_started` and `checkout_cancelled` are user UI actions tracked on the client. `checkout_completed` is tracked on the server when the SePay webhook actually activates the order, so it is not lost if the user closes the browser after paying.
- **Sign-up**: `signin_started` counts clicks, not completed sign-ins. `signup_completed` and `signin_completed` are authoritative and tracked in the OAuth callback, where the user's `created_at` is available.
- **Server event URLs**: Umami requires a page URL on every event. Server events use a fixed destination path (`/dashboard` for auth, `/dashboard/settings` for billing) rather than tracing the originating page. The originating page is already captured by `signin_started` and pageviews.

### Typical funnel

`pageview` → `cta_clicked` → `signin_started` → `signup_completed` → `property_created` / `room_created` / `payment_recorded` → `checkout_started` → `checkout_completed`

Drop-off views: `checkout_started` vs `checkout_cancelled` vs `checkout_completed`; churn: `account_deleted`.

## What not to track

- **PII**: never send tenant names, phone numbers, emails, room names, notes, or free-text form values. Only structural properties (plans, counts, statuses, modes, locales) are sent. `checkout_completed` includes the published plan price as `amount_vnd`, not customer data.
- **CRUD noise**: updates and deletes (renames, notes, corrections) are not tracked. They are high-volume and rarely change a decision. Add an event only when you can name the question it answers.
- **Pageviews manually**: the Umami script already tracks initial loads and client-side route changes in the App Router. Do not add manual pageview calls.

## Testing analytics

Analytics runs in any environment where `NEXT_PUBLIC_UMAMI_WEBSITE_ID` is set, using the test website for local and preview.

### Local

1. In Umami Cloud, create a website named `Lumo Test` and copy its website ID.
2. Add `NEXT_PUBLIC_UMAMI_WEBSITE_ID=<test-website-id>` to `.env.local` (keep `NEXT_PUBLIC_BASE_URL=http://localhost:3000`).
3. Restart `npm run dev` and open the `Lumo Test` site's Realtime view in Umami.
4. Trigger events: click a marketing CTA, sign in, create a property/room/payment, start or cancel checkout, or delete a test account.
5. `checkout_completed` requires the SePay webhook; forward Test mode deliveries with the SePay CLI as described in [the payments guide](./sepay-payments.md#test-mode-with-the-sepay-cli).

If no events arrive, check DevTools → Network for `/stats/script.js` and `/stats/api/send`. A response containing `{"beep":"boop"}` means Umami treated the browser as a bot (common with headless/automation browsers); real browsers return `cache`/`sessionId`. Also check `localStorage.getItem("umami.disabled")` is not set and that `data-domains` matches the exact hostname.

### Preview

1. Set `NEXT_PUBLIC_UMAMI_WEBSITE_ID=<test-website-id>` for Vercel **Preview** (keep the production website ID scoped to **Production** only).
2. Redeploy or push a commit so the variable is baked into the build.
3. Use your test Supabase project for Preview before testing sign-up or account deletion, so you never touch production accounts.

## Adding a new event

1. Name it in `snake_case` and define the question it answers.
2. Client interactions: call `track("event_name", { ... })` from the store or component. For links, use `<TrackedLink event="event_name" eventData={{ ... }}>` so clicks go through the same helper and get `locale` automatically.
3. Server-owned outcomes (webhooks, OAuth callbacks, destructive server actions): call `await trackServerEvent({ event, url, data })`. It never throws, so it cannot break the request path.
4. Keep properties small and non-personal. Never pass raw form input.
5. Add or update tests where the event matters (see `lib/analytics.test.ts`, `lib/analytics-server.test.ts`, and `lib/sepay/payments.test.ts`).
6. Update the events table in this document.
