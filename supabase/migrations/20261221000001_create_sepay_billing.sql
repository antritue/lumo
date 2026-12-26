-- SePay prepaid Plus: orders, provider evidence, and atomic activation.
-- Entitlements stay in user_entitlements: active Plus is current_period_end > now().

create table orders (
  id uuid default gen_random_uuid() primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  reference text not null unique,
  plan text not null check (plan in ('quarterly', 'yearly')),
  amount_vnd integer not null check (amount_vnd > 0),
  status text not null default 'pending' check (status in ('pending', 'paid', 'cancelled')),
  paid_at timestamptz,
  paid_transaction_source text check (paid_transaction_source in ('webhook', 'api')),
  paid_transaction_id text,
  paid_bank_reference text,
  created_at timestamptz not null default now(),
  constraint orders_paid_fields check (
    (status = 'paid' and paid_at is not null)
    or (status <> 'paid' and paid_at is null)
  )
);

create unique index orders_one_pending_per_user
  on orders (user_id) where status = 'pending';

create index orders_user_created_at_idx
  on orders (user_id, created_at desc);

alter table orders enable row level security;

create policy "Users can select own orders"
  on orders for select using (auth.uid() = user_id);

-- Provider evidence, restricted to service-role access.
create table payment_events (
  id uuid default gen_random_uuid() primary key,
  source text not null check (source in ('webhook', 'api')),
  source_id text not null,
  bank_reference text,
  reference text,
  amount_vnd integer,
  order_id uuid references orders(id) on delete set null,
  outcome text not null check (outcome in ('paid', 'second_payment', 'wrong_amount', 'unmatched', 'cancelled_order')),
  raw_payload jsonb not null,
  created_at timestamptz not null default now(),
  unique (source, source_id)
);

create index payment_events_order_id_idx
  on payment_events (order_id);

alter table payment_events enable row level security;

-- Pays the order and extends Plus in one transition; the pending guard makes
-- replays and concurrent payments no-ops. The caller passes the duration from
-- lib/constants.ts (PREPAID_PLANS) so plans are defined in one place.
create function public.activate_paid_order(
  p_order_id uuid,
  p_transaction_source text,
  p_transaction_id text,
  p_bank_reference text,
  p_months integer
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order orders%rowtype;
  v_current_period_end timestamptz;
  v_start timestamptz;
  v_expiry timestamptz;
begin
  if p_months is null or p_months <= 0 then
    raise exception 'Invalid plan duration';
  end if;

  update orders
  set status = 'paid',
      paid_at = now(),
      paid_transaction_source = p_transaction_source,
      paid_transaction_id = p_transaction_id,
      paid_bank_reference = p_bank_reference
  where id = p_order_id and status = 'pending'
  returning * into v_order;

  if not found then
    return jsonb_build_object('activated', false);
  end if;

  select current_period_end into v_current_period_end
  from user_entitlements
  where user_id = v_order.user_id
  for update;

  if v_current_period_end is not null and v_current_period_end > now() then
    v_start := v_current_period_end;
  else
    v_start := now();
  end if;

  v_expiry := v_start + make_interval(months => p_months);

  insert into user_entitlements (user_id, tier, status, current_period_end)
  values (v_order.user_id, v_order.plan, 'active', v_expiry)
  on conflict (user_id) do update
    set tier = excluded.tier,
        status = 'active',
        current_period_end = excluded.current_period_end,
        updated_at = now();

  return jsonb_build_object('activated', true, 'current_period_end', v_expiry);
end;
$$;

-- activate_paid_order is security definer (runs as postgres, bypasses RLS).
-- PostgreSQL grants execute to PUBLIC by default and Supabase also grants it
-- explicitly to anon and authenticated; revoke those, leaving service_role.
revoke all on function public.activate_paid_order(uuid, text, text, text, integer) from public, anon, authenticated;
grant execute on function public.activate_paid_order(uuid, text, text, text, integer) to service_role;

-- No paying Polar customers exist; remove the old provider-specific column.
alter table user_entitlements drop column if exists polar_customer_id;

-- Publish order updates so the signed-in customer's Settings page can refresh
-- when the SePay webhook marks an order paid. Realtime applies the existing
-- "Users can select own orders" RLS policy.
alter publication supabase_realtime add table orders;
