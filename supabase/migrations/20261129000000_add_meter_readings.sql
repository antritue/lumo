-- Add meter-reading support for variable service charges

alter table property_services
  add column if not exists is_metered boolean not null default false;

alter table rent_payment_charges
  add column if not exists is_metered boolean not null default false,
  add column if not exists previous_reading numeric,
  add column if not exists current_reading numeric;
