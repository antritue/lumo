# Database Schema

This document outlines the database structure and relationships within Lumo.

## Entity Relationship Diagram

_Edit this diagram in the [Mermaid Live Editor](https://mermaid.live)_

```mermaid
erDiagram
    "auth.users" ||--o{ properties : "owns"
    "auth.users" ||--o{ rooms : "owns"
    "auth.users" ||--o{ property_services : "owns"
    "auth.users" ||--o{ room_service_overrides : "owns"
    "auth.users" ||--o{ rent_payments : "owns"
    "auth.users" ||--o{ rent_payment_charges : "owns"
    "auth.users" ||--o{ tenants : "owns"
    "auth.users" ||--o| user_entitlements : "has"
    "auth.users" ||--o{ orders : "creates"
    orders |o--o{ payment_events : "matched by"
    properties ||--o{ rooms : "contains"
    properties ||--o{ property_services : "has"
    property_services ||--o{ room_service_overrides : "overrides"
    rooms ||--o{ rent_payments : "has"
    rooms ||--o| tenants : "houses"
    tenants o|--o{ rent_payments : "payer"
    rent_payments ||--o{ rent_payment_charges : "has"
    "auth.users" {
        uuid id PK
        text email
    }
    properties {
        uuid id PK
        uuid user_id FK
        text name
    }
    rooms {
        uuid id PK
        uuid property_id FK
        uuid user_id FK
        text name
        numeric monthly_rent
        text notes
    }
    tenants {
        uuid id PK
        uuid user_id FK
        uuid room_id FK
        text full_name
        text phone
        text email
        text notes
        timestamptz created_at
        timestamptz updated_at
    }
    property_services {
        uuid id PK
        uuid property_id FK
        uuid user_id FK
        text service_name
        text pricing_type
        boolean is_metered
        text unit_label
        numeric flat_amount
        numeric unit_price
    }
    room_service_overrides {
        uuid id PK
        uuid room_id FK
        uuid service_id FK
        uuid user_id FK
        boolean is_enabled
    }
    rent_payments {
        uuid id PK
        uuid room_id FK
        uuid user_id FK
        text period
        numeric rent_amount
        text status
        uuid payer_tenant_id FK
        text payer_name
    }
    rent_payment_charges {
        uuid id PK
        uuid rent_payment_id FK
        uuid service_id
        uuid user_id FK
        text service_name
        text pricing_type
        boolean is_metered
        text unit_label
        numeric unit_price
        numeric flat_amount
        numeric previous_reading
        numeric current_reading
        numeric usage
        numeric total
    }
    user_entitlements {
        uuid id PK
        uuid user_id FK
        text tier
        text status
        timestamptz current_period_end
    }
    orders {
        uuid id PK
        uuid user_id FK
        text reference
        text plan
        integer amount_vnd
        text status
        timestamptz paid_at
        text paid_transaction_source
        text paid_transaction_id
        text paid_bank_reference
        timestamptz created_at
    }
    payment_events {
        uuid id PK
        text source
        text source_id
        text bank_reference
        text reference
        integer amount_vnd
        uuid order_id FK
        text outcome
        jsonb raw_payload
        timestamptz created_at
    }
    cron_pings {
        uuid id PK
        text source
        timestamptz created_at
    }
```

Relationship notes:

- `auth.users → orders` is one-to-many; a user has at most one **pending** order (partial unique index), while paid and cancelled orders remain as history.
- `orders → payment_events` is zero-or-one to zero-or-many: each event has an optional `order_id`, so unmatched or wrong-code transfers can be stored without an order; one order can have multiple events (for example a paid event and a later second payment).
- `auth.users → user_entitlements` is one-to-zero-or-one; the row holds the current Plus plan and paid-through date.

## Tables

### `properties`

Stores information about properties managed by landlords.

| Key  | Column    | Type   | Description                                |
| :--- | :-------- | :----- | :----------------------------------------- |
| `PK` | `id`      | `uuid` | Primary Key (Default: `gen_random_uuid()`) |
| `FK` | `user_id` | `uuid` | Foreign Key to `auth.users(id)`.           |
|      | `name`    | `text` | The display name of the property.          |

### `rooms`

Stores information about rooms within properties.

| Key  | Column         | Type      | Description                                          |
| :--- | :------------- | :-------- | :--------------------------------------------------- |
| `PK` | `id`           | `uuid`    | Primary Key (Default: `gen_random_uuid()`)           |
| `FK` | `property_id`  | `uuid`    | Foreign Key to `properties(id)`. Cascades on delete. |
| `FK` | `user_id`      | `uuid`    | Foreign Key to `auth.users(id)`.                     |
|      | `name`         | `text`    | The display name of the room.                        |
|      | `monthly_rent` | `numeric` | Optional monthly rent amount for the room.           |
|      | `notes`        | `text`    | Optional additional notes about the room.            |

Indexed on `(user_id, created_at, id)` so the free-plan payment lock can rank a user's rooms by creation order without scanning the table.

### `tenants`

Stores tenant contact records. A tenant is either active (assigned to a room) or inactive (`room_id` is `NULL`). At most one active tenant can be assigned to a room; the unique index on `room_id` enforces this while allowing any number of inactive tenants.

| Key  | Column       | Type          | Description                                                                    |
| :--- | :----------- | :------------ | :----------------------------------------------------------------------------- |
| `PK` | `id`         | `uuid`        | Primary Key (Default: `gen_random_uuid()`)                                     |
| `FK` | `user_id`    | `uuid`        | Foreign Key to `auth.users(id)`.                                               |
| `FK` | `room_id`    | `uuid`        | Foreign Key to `rooms(id)`. Set to `NULL` on room delete. Unique when set.     |
|      | `full_name`  | `text`        | The tenant's full name.                                                        |
|      | `phone`      | `text`        | Optional contact phone number.                                                 |
|      | `email`      | `text`        | Optional contact email address.                                                |
|      | `notes`      | `text`        | Optional additional notes about the tenant.                                    |
|      | `created_at` | `timestamptz` | When the tenant was recorded (Default: `now()`).                               |
|      | `updated_at` | `timestamptz` | When the tenant was last modified (Default: `now()`, auto-updated by trigger). |

### `property_services`

Stores property-level service configurations (the master catalog). Each row defines a service assigned to a property with its own name, pricing type, and amount. Rooms inherit these services by default; room-level rows in `room_service_overrides` only exist when a room deviates from the property default.

| Key  | Column         | Type      | Description                                                                 |
| :--- | :------------- | :-------- | :-------------------------------------------------------------------------- |
| `PK` | `id`           | `uuid`    | Primary Key (Default: `gen_random_uuid()`)                                  |
| `FK` | `property_id`  | `uuid`    | Foreign Key to `properties(id)`. Cascades on delete.                        |
| `FK` | `user_id`      | `uuid`    | Foreign Key to `auth.users(id)`.                                            |
|      | `service_name` | `text`    | The display name of the service (e.g. "Electricity").                       |
|      | `pricing_type` | `text`    | `'flat'` or `'variable'`.                                                   |
|      | `is_metered`   | `boolean` | Whether variable usage is derived from meter readings. Defaults to `false`. |
|      | `unit_label`   | `text`    | Optional unit label for variable pricing (e.g. "kWh", "m³").                |
|      | `flat_amount`  | `numeric` | Optional flat monthly fee.                                                  |
|      | `unit_price`   | `numeric` | Optional price per unit for variable services.                              |

Unique constraint on `(property_id, service_name)`.

### `room_service_overrides`

Stores room-level service overrides. Each row represents a deviation from the property default — either a custom price or a disabled service. If a room has no row for a given property service, it inherits the property default automatically. `service_id` is a foreign key to `property_services(id)` with `ON DELETE CASCADE`.

| Key  | Column               | Type      | Description                                                      |
| :--- | :------------------- | :-------- | :--------------------------------------------------------------- |
| `PK` | `id`                 | `uuid`    | Primary Key (Default: `gen_random_uuid()`)                       |
| `FK` | `room_id`            | `uuid`    | Foreign Key to `rooms(id)`. Cascades on delete.                  |
| `FK` | `service_id`         | `uuid`    | Foreign Key to `property_services(id)`. Cascades on delete.      |
| `FK` | `user_id`            | `uuid`    | Foreign Key to `auth.users(id)`.                                 |
|      | `is_enabled`         | `boolean` | Whether this service is active for the room. Defaults to `true`. |
|      | `custom_flat_amount` | `numeric` | Optional custom flat amount override for this room.              |
|      | `custom_unit_price`  | `numeric` | Optional custom unit price override for this room.               |

Unique constraint on `(room_id, service_id)`.

### `rent_payments`

Stores rent payment records for rooms.

| Key  | Column            | Type      | Description                                                                                 |
| :--- | :---------------- | :-------- | :------------------------------------------------------------------------------------------ |
| `PK` | `id`              | `uuid`    | Primary Key (Default: `gen_random_uuid()`)                                                  |
| `FK` | `room_id`         | `uuid`    | Foreign Key to `rooms(id)`. Cascades on delete.                                             |
| `FK` | `user_id`         | `uuid`    | Foreign Key to `auth.users(id)`.                                                            |
|      | `period`          | `text`    | Payment period in `YYYY-MM` format.                                                         |
|      | `rent_amount`     | `numeric` | The rent amount for this period.                                                            |
|      | `status`          | `text`    | `'pending'` or `'paid'`.                                                                    |
| `FK` | `payer_tenant_id` | `uuid`    | Optional snapshot of the tenant who paid. Foreign Key to `tenants(id)`, nulls on delete.    |
|      | `payer_name`      | `text`    | Tenant display name captured when the payment was created; preserved if the tenant changes. |

Unique constraint on `(room_id, period)`.

### `rent_payment_charges`

Stores service charge line items associated with a rent payment.

| Key  | Column             | Type      | Description                                                                |
| :--- | :----------------- | :-------- | :------------------------------------------------------------------------- |
| `PK` | `id`               | `uuid`    | Primary Key (Default: `gen_random_uuid()`)                                 |
| `FK` | `rent_payment_id`  | `uuid`    | Foreign Key to `rent_payments(id)`. Cascades on delete.                    |
|      | `service_id`       | `text`    | Text snapshot of the service reference at charge time (not a foreign key). |
| `FK` | `user_id`          | `uuid`    | Foreign Key to `auth.users(id)`.                                           |
|      | `service_name`     | `text`    | The display name of the service.                                           |
|      | `pricing_type`     | `text`    | `'flat'` or `'variable'`.                                                  |
|      | `is_metered`       | `boolean` | Whether this charge is based on meter readings. Defaults to `false`.       |
|      | `previous_reading` | `numeric` | Optional previous meter reading for metered charges.                       |
|      | `current_reading`  | `numeric` | Optional current meter reading for metered charges.                        |
|      | `unit_label`       | `text`    | Optional unit label for variable pricing (e.g. "kWh").                     |
|      | `unit_price`       | `numeric` | Optional price per unit.                                                   |
|      | `flat_amount`      | `numeric` | Optional flat fee.                                                         |
|      | `usage`            | `numeric` | Optional usage amount for variable pricing.                                |
|      | `total`            | `numeric` | Computed total for this charge line.                                       |

For metered variable charges, both readings are required; the server derives
`usage = current_reading - previous_reading` and `total = usage * unit_price`,
and requires `current_reading >= previous_reading`. Non-metered charges keep
`is_metered = false` and both reading columns null.

### `user_entitlements`

Stores the paid Plus period for each user, updated by verified SePay payments via the service-role client. It is the source of truth for room limits — Plus is active while `current_period_end > now()`; otherwise the user is on Free (max 10 rooms).

| Key  | Column               | Type          | Description                                                        |
| :--- | :------------------- | :------------ | :----------------------------------------------------------------- |
| `PK` | `id`                 | `uuid`        | Primary Key (Default: `gen_random_uuid()`)                         |
| `FK` | `user_id`            | `uuid`        | Foreign Key to `auth.users(id)`. Unique.                           |
|      | `tier`               | `text`        | `'quarterly'` or `'yearly'`.                                       |
|      | `status`             | `text`        | `'active'`; activation always writes this value.                   |
|      | `current_period_end` | `timestamptz` | End of the paid Plus period; early renewals extend from this date. |

Unique constraint on `user_id`.

### `orders`

One row per prepaid payment request. A partial unique index allows at most one `pending` order per user.

| Key  | Column                    | Type          | Description                                                                                         |
| :--- | :------------------------ | :------------ | :-------------------------------------------------------------------------------------------------- |
| `PK` | `id`                      | `uuid`        | Primary Key (Default: `gen_random_uuid()`)                                                          |
| `FK` | `user_id`                 | `uuid`        | Foreign Key to `auth.users(id)` (cascade on account deletion).                                      |
|      | `reference`               | `text`        | Unique `LUMO` + six alphanumeric payment code.                                                      |
|      | `plan`                    | `text`        | `'quarterly'` or `'yearly'`.                                                                        |
|      | `amount_vnd`              | `integer`     | Exact amount in VND.                                                                                |
|      | `status`                  | `text`        | `'pending'`, `'paid'`, or `'cancelled'`.                                                            |
|      | `paid_at`                 | `timestamptz` | When the winning payment activated Plus.                                                            |
|      | `paid_transaction_source` | `text`        | `'webhook'` or `'api'` for the winning payment (`api` reserved for the planned reconcile endpoint). |
|      | `paid_transaction_id`     | `text`        | Webhook integer id or API UUID of the winning payment.                                              |
|      | `paid_bank_reference`     | `text`        | Bank reference code used to compare a later delivery.                                               |
|      | `created_at`              | `timestamptz` | Order creation time.                                                                                |

### `payment_events`

Provider evidence, restricted to service-role access. Each `(source, source_id)` is unique so a webhook replay never changes the first verdict.

| Key  | Column           | Type          | Description                                                                           |
| :--- | ---------------- | ------------- | ------------------------------------------------------------------------------------- |
| `PK` | `id`             | `uuid`        | Primary Key (Default: `gen_random_uuid()`)                                            |
|      | `source`         | `text`        | `'webhook'` or `'api'` (`api` reserved for the planned reconcile endpoint).           |
|      | `source_id`      | `text`        | SePay webhook integer id or API transaction UUID.                                     |
|      | `bank_reference` | `text`        | Bank reference code for support and statement matching.                               |
|      | `reference`      | `text`        | Extracted SePay payment code, when present.                                           |
|      | `amount_vnd`     | `integer`     | Transfer amount.                                                                      |
| `FK` | `order_id`       | `uuid`        | Matched order, or null when unmatched (set null if the order is deleted).             |
|      | `outcome`        | `text`        | `'paid'`, `'second_payment'`, `'wrong_amount'`, `'unmatched'` or `'cancelled_order'`. |
|      | `raw_payload`    | `jsonb`       | Raw provider payload for audit; never written to application logs.                    |
|      | `created_at`     | `timestamptz` | Event receipt time.                                                                   |

### `cron_pings`

Append-only log of cron keep-alive pings. Each `GET /api/cron/health-check` invocation (Vercel cron, daily at 03:00 UTC — Vercel only ever sends GET to cron paths) inserts a row via the service-role client, so the ping is a real database write — Supabase pauses free projects based on user activity — and every run leaves a durable record (Vercel keeps no cron run history on Hobby).

| Key  | Column       | Type          | Description                                    |
| :--- | :----------- | :------------ | :--------------------------------------------- |
| `PK` | `id`         | `uuid`        | Primary Key (Default: `gen_random_uuid()`)     |
|      | `source`     | `text`        | Ping origin. Defaults to `'vercel-cron'`.      |
|      | `created_at` | `timestamptz` | When the ping was recorded (Default: `now()`). |

Index on `created_at DESC`. RLS is enabled with no policies — only the service-role client writes or reads it; it is never exposed to users.

### Account Deletion

When a user deletes their account, data is cleaned up in FK-safe order:

```
rent_payment_charges → rent_payments → room_service_overrides
→ tenants → rooms → property_services → properties
→ user_entitlements
```

Then the `auth.users` record is removed via the Supabase admin client (`service_role` key). Apart from `orders.user_id` (which cascades), there is no `ON DELETE CASCADE` on `user_id` foreign keys — the application handles deletion explicitly. Removing the auth user deletes that user's `orders` through the cascade; `payment_events` rows stay as provider evidence with `order_id` set to null.

## Row Level Security (RLS)

All tables strictly enforce RLS policies to ensure user data isolation. Access is typically scoped to `auth.uid() = user_id`.

For more details on security, see the [Authentication Guide](./auth.md).
