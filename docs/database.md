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
        text polar_customer_id
        text tier
        text status
        timestamptz current_period_end
    }
    cron_pings {
        uuid id PK
        text source
        timestamptz created_at
    }
```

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

Stores the paid plan entitlement for each user, written by Polar webhooks via the service-role client. It is the source of truth for room limits — the app reads this table to decide whether a user is on the free plan (max 10 rooms) or paid (unlimited rooms).

| Key  | Column               | Type          | Description                                                                                                 |
| :--- | :------------------- | :------------ | :---------------------------------------------------------------------------------------------------------- |
| `PK` | `id`                 | `uuid`        | Primary Key (Default: `gen_random_uuid()`)                                                                  |
| `FK` | `user_id`            | `uuid`        | Foreign Key to `auth.users(id)`. Unique.                                                                    |
|      | `polar_customer_id`  | `text`        | The Polar customer ID linked to the user.                                                                   |
|      | `tier`               | `text`        | `'monthly'`, `'yearly'`, or `'lifetime'`.                                                                   |
|      | `status`             | `text`        | `'active'` (paid), `'canceled'` (keeps access until `current_period_end`), or `'revoked'` (immediate loss). |
|      | `current_period_end` | `timestamptz` | End of the current billing period; null for lifetime.                                                       |

Unique constraint on `user_id`.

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

Then the `auth.users` record is removed via the Supabase admin client (`service_role` key). There is no `ON DELETE CASCADE` on `user_id` foreign keys — the application handles deletion explicitly.

## Row Level Security (RLS)

All tables strictly enforce RLS policies to ensure user data isolation. Access is typically scoped to `auth.uid() = user_id`.

For more details on security, see the [Authentication Guide](./auth.md).
