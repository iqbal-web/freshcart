# 03 · Data schema

The database has 14 Postgres tables. Orders copy each product's name and price at purchase, so order history never changes when the catalog does. Money is always integer cents. Row-level security (RLS) is on for every table.

## ER diagram

```mermaid
erDiagram
  profiles ||--o{ addresses : has
  profiles ||--o| carts : owns
  profiles ||--o{ favorites : saves
  profiles ||--o{ orders : places
  carts ||--o{ cart_items : contains
  categories ||--o{ products : groups
  categories ||--o{ categories : parent
  products ||--|| inventory : stocked
  products ||--o{ cart_items : in
  products ||--o{ favorites : in
  products ||--o{ order_items : sold_as
  delivery_slots ||--o{ orders : booked_by
  addresses ||--o{ orders : ships_to
  coupons ||--o{ orders : applied_to
  orders ||--o{ order_items : has
  orders ||--o{ order_events : logs
  orders ||--o{ payments : paid_by
```

## Migration `0001_init.sql`

```sql
create extension if not exists pgcrypto;

create type user_role as enum ('shopper','admin');
create type order_status as enum
  ('pending_payment','paid','picking','out_for_delivery','delivered','cancelled');
create type pay_method as enum ('card','cash');
create type coupon_type as enum ('percent','fixed');

-- Profiles mirror auth.users
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  role user_role not null default 'shopper',
  locale text not null default 'en',
  notify_orders boolean not null default true,
  push_token text,
  created_at timestamptz not null default now()
);

create table addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  label text not null,                       -- 'Home', 'Work'
  line1 text not null,
  line2 text,
  city text not null,
  lat double precision,
  lng double precision,
  is_default boolean not null default false,
  archived_at timestamptz,                   -- 0017: kept for an order, hidden from the list
  created_at timestamptz not null default now(),
  constraint archived_not_default check (archived_at is null or not is_default)
);
create unique index one_default_address on addresses(user_id) where is_default;

create table categories (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references categories(id),
  name text not null,
  slug text unique not null,
  icon text,
  sort_order int not null default 0
);

create table products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references categories(id),
  name text not null,
  slug text unique not null,
  description text,
  unit text not null,                        -- '1 kg', '500 ml'
  price_cents int not null check (price_cents >= 0),
  compare_at_cents int check (compare_at_cents is null or compare_at_cents > price_cents),
  image_url text,
  is_active boolean not null default true,
  popularity int not null default 0,
  search tsvector generated always as
    (to_tsvector('simple', coalesce(name,'') || ' ' || coalesce(description,''))) stored,
  created_at timestamptz not null default now()
);
create index products_search_idx on products using gin(search);
create index products_category_idx on products(category_id) where is_active;

create table inventory (
  product_id uuid primary key references products(id) on delete cascade,
  stock_qty int not null default 0 check (stock_qty >= 0),
  reserved_qty int not null default 0 check (reserved_qty >= 0),
  updated_at timestamptz not null default now()
);

create table carts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references profiles(id) on delete cascade,
  updated_at timestamptz not null default now()
);

create table cart_items (
  cart_id uuid not null references carts(id) on delete cascade,
  product_id uuid not null references products(id),
  qty int not null check (qty > 0),
  added_at timestamptz not null default now(),
  primary key (cart_id, product_id)
);

create table favorites (
  user_id uuid not null references profiles(id) on delete cascade,
  product_id uuid not null references products(id) on delete cascade,
  saved_price_cents int not null,            -- for "price dropped"
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);

create table delivery_slots (
  id uuid primary key default gen_random_uuid(),
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at),
  zone text not null default 'central',
  capacity int not null check (capacity > 0),
  booked int not null default 0 check (booked >= 0),
  constraint slot_not_overbooked check (booked <= capacity)
);
create index slots_time_idx on delivery_slots(starts_at);

create table coupons (
  code text primary key,
  type coupon_type not null,
  value int not null,                         -- percent (10) or cents (500)
  min_order_cents int not null default 0,
  max_uses int,
  used_count int not null default 0,
  expires_at timestamptz
);

create table orders (
  id uuid primary key default gen_random_uuid(),
  number text unique not null,               -- 'FC-1043'
  user_id uuid not null references profiles(id),
  address_id uuid not null references addresses(id),
  slot_id uuid not null references delivery_slots(id),
  coupon_code text references coupons(code),
  pay_method pay_method not null,
  status order_status not null default 'pending_payment',
  subtotal_cents int not null,
  discount_cents int not null default 0,
  delivery_fee_cents int not null default 0,
  total_cents int not null,
  created_at timestamptz not null default now()
);
create index orders_user_idx on orders(user_id, created_at desc);
create index orders_status_idx on orders(status);

create table order_items (
  order_id uuid not null references orders(id) on delete cascade,
  product_id uuid not null references products(id),
  name_snapshot text not null,
  unit_snapshot text not null,
  unit_price_cents int not null,
  qty int not null check (qty > 0),
  primary key (order_id, product_id)
);

create table order_events (
  id bigint generated always as identity primary key,
  order_id uuid not null references orders(id) on delete cascade,
  status order_status not null,
  note text,
  created_at timestamptz not null default now()
);
create index order_events_order_idx on order_events(order_id, created_at);

create table payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  stripe_intent_id text unique,
  amount_cents int not null,
  status text not null default 'requires_payment',
  created_at timestamptz not null default now()
);
```

## Migration `0002_rls.sql`

```sql
create or replace function is_admin(uid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from profiles where id = uid and role = 'admin');
$$;

alter table profiles       enable row level security;
alter table addresses      enable row level security;
alter table categories     enable row level security;
alter table products       enable row level security;
alter table inventory      enable row level security;
alter table carts          enable row level security;
alter table cart_items     enable row level security;
alter table favorites      enable row level security;
alter table delivery_slots enable row level security;
alter table coupons        enable row level security;
alter table orders         enable row level security;
alter table order_items    enable row level security;
alter table order_events   enable row level security;
alter table payments       enable row level security;

-- Public catalog
create policy "read catalog" on categories     for select using (true);
create policy "read products" on products      for select using (is_active or is_admin(auth.uid()));
create policy "read stock" on inventory        for select using (true);
create policy "read slots" on delivery_slots   for select using (true);

-- Admin writes catalog
create policy "admin products" on products   for all using (is_admin(auth.uid())) with check (is_admin(auth.uid()));
create policy "admin stock" on inventory     for all using (is_admin(auth.uid())) with check (is_admin(auth.uid()));
create policy "admin cats" on categories     for all using (is_admin(auth.uid())) with check (is_admin(auth.uid()));
create policy "admin slots" on delivery_slots for all using (is_admin(auth.uid())) with check (is_admin(auth.uid()));

-- Own rows
create policy "own profile" on profiles for all
  using (id = auth.uid() or is_admin(auth.uid())) with check (id = auth.uid());
create policy "own addresses" on addresses for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own cart" on carts for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own cart items" on cart_items for all
  using (exists(select 1 from carts c where c.id = cart_id and c.user_id = auth.uid()))
  with check (exists(select 1 from carts c where c.id = cart_id and c.user_id = auth.uid()));
create policy "own favorites" on favorites for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Orders: read own (admin all); writes only through place_order / Edge Functions
create policy "read orders" on orders for select
  using (user_id = auth.uid() or is_admin(auth.uid()));
create policy "admin update orders" on orders for update
  using (is_admin(auth.uid()));
create policy "read order items" on order_items for select
  using (exists(select 1 from orders o where o.id = order_id
               and (o.user_id = auth.uid() or is_admin(auth.uid()))));
create policy "read order events" on order_events for select
  using (exists(select 1 from orders o where o.id = order_id
               and (o.user_id = auth.uid() or is_admin(auth.uid()))));
create policy "admin insert events" on order_events for insert
  with check (is_admin(auth.uid()));
create policy "read payments" on payments for select
  using (exists(select 1 from orders o where o.id = order_id
               and (o.user_id = auth.uid() or is_admin(auth.uid()))));
-- coupons: no select policy; validated only inside place_order / validate_coupon
```

## Migration `0003_functions.sql`

```sql
-- New auth user → profile + cart. Migration 0005 (ADR-023) also copies full_name and phone
-- from the sign-up metadata, keeping only plausible values.
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles(id) values (new.id);
  insert into carts(user_id) values (new.id);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

create sequence order_number_seq start 1000;

-- Atomic checkout. Called by the place-order Edge Function with the user's JWT.
create or replace function place_order(
  p_address_id uuid, p_slot_id uuid, p_coupon text, p_pay pay_method
) returns table(order_id uuid, order_number text, total_cents int)
language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid();
  v_cart uuid;
  v_sub int;
  v_disc int := 0;
  v_fee int;
  v_order uuid;
  v_num text;
  v_short text;
  c coupons%rowtype;
begin
  if v_user is null then raise exception 'not_authenticated'; end if;

  select id into v_cart from carts where user_id = v_user;
  if not exists(select 1 from cart_items where cart_id = v_cart) then
    raise exception 'cart_empty';
  end if;

  if not exists(select 1 from addresses where id = p_address_id and user_id = v_user) then
    raise exception 'address_invalid';
  end if;

  -- Lock stock rows in a stable order to avoid deadlocks
  perform 1 from inventory i join cart_items ci on ci.product_id = i.product_id
    where ci.cart_id = v_cart order by i.product_id for update;

  select string_agg(p.name, ', ') into v_short
  from cart_items ci join inventory i using(product_id) join products p on p.id = ci.product_id
  where ci.cart_id = v_cart and (i.stock_qty - i.reserved_qty) < ci.qty;
  if v_short is not null then raise exception 'out_of_stock: %', v_short; end if;

  -- Book slot
  update delivery_slots set booked = booked + 1
    where id = p_slot_id and booked < capacity and starts_at > now();
  if not found then raise exception 'slot_unavailable'; end if;

  select sum(p.price_cents * ci.qty) into v_sub
  from cart_items ci join products p on p.id = ci.product_id where ci.cart_id = v_cart;

  if p_coupon is not null then
    select * into c from coupons where code = upper(p_coupon) for update;
    if not found or (c.expires_at is not null and c.expires_at < now())
       or (c.max_uses is not null and c.used_count >= c.max_uses)
       or v_sub < c.min_order_cents then
      raise exception 'coupon_invalid';
    end if;
    v_disc := case c.type when 'percent' then (v_sub * c.value) / 100 else least(c.value, v_sub) end;
    update coupons set used_count = used_count + 1 where code = c.code;
  end if;

  v_fee := case when v_sub >= 3500 then 0 else 299 end;
  v_num := 'FC-' || nextval('order_number_seq');

  insert into orders(number,user_id,address_id,slot_id,coupon_code,pay_method,
                     status,subtotal_cents,discount_cents,delivery_fee_cents,total_cents)
  values (v_num,v_user,p_address_id,p_slot_id,upper(p_coupon),p_pay,
          case when p_pay = 'cash' then 'paid'::order_status else 'pending_payment' end,
          v_sub,v_disc,v_fee,v_sub - v_disc + v_fee)
  returning id into v_order;

  insert into order_items(order_id,product_id,name_snapshot,unit_snapshot,unit_price_cents,qty)
  select v_order, p.id, p.name, p.unit, p.price_cents, ci.qty
  from cart_items ci join products p on p.id = ci.product_id where ci.cart_id = v_cart;

  update inventory i set reserved_qty = reserved_qty + ci.qty, updated_at = now()
  from cart_items ci where ci.cart_id = v_cart and ci.product_id = i.product_id;

  insert into order_events(order_id,status) values (v_order,'pending_payment');
  delete from cart_items where cart_id = v_cart;

  return query select v_order, v_num, v_sub - v_disc + v_fee;
end $$;

-- Realtime
alter publication supabase_realtime add table order_events;
alter publication supabase_realtime add table orders;
```

## Migration `0006_set_cart_qty.sql`

The only write path for cart quantities (FC-18, ADR-030). It caps the quantity at the stock left and returns what it stored; the app rolls its optimistic value back to that number (US-11).

```sql
-- cart_items has no stock check, so a plain upsert could hold more than can be bought. This
-- function caps the quantity at the stock left (stock - reserved) in the same statement that
-- writes it and returns the quantity it stored, so the app can roll its optimistic value back
-- to that number and say why. 0 removes the line. Stock is not reserved here: place_order
-- locks and checks it again at checkout.
-- Security invoker: RLS on carts and cart_items still decides whose cart is written.

create or replace function set_cart_qty(p_product uuid, p_qty int) returns int
language plpgsql security invoker set search_path = public as $
declare
  v_user uuid := auth.uid();
  v_cart uuid;
  v_available int;
  v_qty int;
begin
  if v_user is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if p_qty is null or p_qty < 0 or p_qty > 99 then
    raise exception 'invalid_qty' using errcode = '22023';
  end if;

  select id into v_cart from carts where user_id = v_user;
  if v_cart is null then
    -- Every account gets a cart at sign-up; this covers accounts made before that trigger.
    insert into carts(user_id) values (v_user)
      on conflict (user_id) do update set updated_at = now()
      returning id into v_cart;
  end if;

  -- Inactive products are hidden by RLS, so they count as no stock.
  select greatest(0, i.stock_qty - i.reserved_qty) into v_available
    from inventory i join products p on p.id = i.product_id
    where i.product_id = p_product and p.is_active;
  v_qty := least(p_qty, coalesce(v_available, 0));

  if v_qty = 0 then
    delete from cart_items where cart_id = v_cart and product_id = p_product;
  else
    insert into cart_items(cart_id, product_id, qty) values (v_cart, p_product, v_qty)
      on conflict (cart_id, product_id) do update set qty = excluded.qty;
  end if;
  update carts set updated_at = now() where id = v_cart;

  return v_qty;
end $;

revoke execute on function set_cart_qty(uuid, int) from public, anon;
grant execute on function set_cart_qty(uuid, int) to authenticated;
```

## Migration `0007_validate_coupon.sql`

Lets the cart check one coupon code before checkout (FC-19, ADR-031). Returns the code's terms, or no row when it is unknown, expired or used up.

```sql
-- coupons has no grants (0002): shoppers never read the table. This security-definer function
-- answers one code at a time with only what the cart needs to show the discount, and null for
-- a code that does not exist, has expired or is used up. The minimum order is returned rather
-- than checked, because the cart total changes after the code is applied; the app shows
-- "Spend $X more", and place_order checks everything again under a lock.

create or replace function validate_coupon(p_code text)
returns table(code text, type coupon_type, value int, min_order_cents int)
language sql stable security definer set search_path = public as $
  select c.code, c.type, c.value, c.min_order_cents
  from coupons c
  where c.code = upper(btrim(p_code))
    and (c.expires_at is null or c.expires_at > now())
    and (c.max_uses is null or c.used_count < c.max_uses);
$;

revoke execute on function validate_coupon(text) from public;
grant execute on function validate_coupon(text) to anon, authenticated;
```

## Migration `0009_delivery_slots.sql`

Keeps a week of delivery slots ahead on the store's clock (FC-24, ADR-036). The full SQL is in the migration.

| Object | What it does | Who may call it |
| --- | --- | --- |
| `store_time_zone()` | `'Asia/Dhaka'`, the one place the store's time zone is named | anon, authenticated |
| unique index `(zone, starts_at)` | one slot per start time per zone, so generating twice adds nothing | — |
| `ensure_delivery_slots(p_days int default 7) returns int` | security definer; adds the missing slots of the next `p_days` local days (six two-hour slots, 08:00 to 20:00, capacity 4–10) and returns how many it added | the owner and its cron job only |
| `slots_for_day(p_day date) returns setof delivery_slots` | security invoker; one local day's slots that have not started (the rule `place_order` books by), earliest first, full ones included for US-31 | anon, authenticated |
| `pg_cron` job `ensure-delivery-slots` | runs the generator daily at 00:05 in Dhaka (`5 18 * * *` UTC) | — |

The migration also removes unbooked future slots that the old seed laid out on UTC hours, then fills the coming week.

## Migration `0010_place_order_v2.sql`

Replaces `place_order` (FC-25, ADR-037). The full SQL is in the migration; the checks, totals and first event are unchanged from 0003.

- **New signature:** `place_order(p_address_id uuid, p_slot_id uuid, p_pay pay_method, p_request_id uuid, p_coupon text default null)`, executable by `authenticated` only.
- **Repeat-safe:** `orders.request_id` with a unique `(user_id, request_id)`. The shopper's `carts` row is locked first, then a request id seen before returns the order it placed, without booking anything again.
- **Errors:** the message is the code alone: `not_authenticated` (SQLSTATE 28000), `invalid_request` (22023), `cart_empty`, `address_invalid`, `out_of_stock`, `slot_unavailable`, `coupon_invalid` (P0001). `out_of_stock` puts the product names in DETAIL as a JSON array.

## Migration `0011_card_payments.sql`

Card payments (FC-26, ADR-038). All three functions are security definer and callable by the service role only (the Edge Functions); the full SQL is in the migration.

| Function | What it does |
| --- | --- |
| `attach_payment(p_order, p_intent, p_amount)` | records a card order's PaymentIntent in `payments` (`requires_payment`); the amount must be the order total; repeating it is harmless |
| `record_payment(p_intent, p_status) returns text` | applies `succeeded`, `failed` or `refunded` to the payment and its order under row locks, and returns `paid`, `failed`, `late` (paid for an order already cancelled: refund it), `refunded`, `already` or `unknown`. A success moves `pending_payment` → `paid` and inserts the `paid` event once; a failure never undoes a success |
| `cancel_unpaid_orders(p_age default '30 minutes') returns int` | cancels orders still `pending_payment` after `p_age`, with a `cancelled` event; the status trigger releases their stock and slot. `pg_cron` job `cancel-unpaid-orders` runs it every 5 minutes |

## Migration `0012_pay_open_orders.sql`

`attach_payment` refuses an order that is already `cancelled` with `order_cancelled` (22023), so a shopper who comes back after the 30-minute cleanup is told the order expired (place-order 409 `order_expired`) instead of being asked to pay for it (FC-26, ADR-038).

## Migration `0013_notify.sql`

Push on status changes (FC-28, ADR-040). The `order_events_notify` trigger runs `private.notify_order_event()` after each insert: it reads `notify_url` and `notify_secret` from Vault and queues `POST {notify_url}` with `{ eventId }` and `X-Notify-Secret` through `pg_net`, so the insert never waits for the network. Without both Vault secrets it does nothing, and any failure only logs a warning: a push is never worth losing a status change.

## Migration `0014_reorder.sql`

Reorder (FC-30, US-44, ADR-043). `reorder(p_order)` adds each line of the caller's own order to the caller's cart, on top of what is there and capped like `set_cart_qty` (stock left, 99). Lines with no stock, or for a product no longer sold, are skipped and returned by the name they were bought under. Returns `{ added: [{ productId, qty }], unavailable: [{ productId, name }] }`; raises `not_authenticated` or `order_not_found` (also for another user's order, even to an admin). Security invoker; `authenticated` only.

## Seed (`supabase/seed.sql`)

- 7 top-level categories: Fruit & veg, Dairy & eggs, Bakery, Meat & fish, Pantry, Drinks, Household.
- About 300 products, 12–60 per category; 10% with `compare_at_cents`; 5% with stock ≤ 6.
- Delivery slots for today and the next 6 days, 6 per day from 08:00 to 20:00 in Dhaka, capacity 4–10: added by `ensure_delivery_slots()` (0009), which a daily job keeps running.
- Coupons: `FRESH10` (10%, min 2000), `WELCOME5` (500 cents fixed, max_uses 1000).
- One admin user (`admin@freshcart.test`) and two shoppers with order history.

## Status transitions

```mermaid
stateDiagram-v2
  [*] --> pending_payment
  pending_payment --> paid: Stripe webhook / cash
  pending_payment --> cancelled: 30 min timeout
  paid --> picking: admin
  picking --> out_for_delivery: admin
  out_for_delivery --> delivered: admin / rider
  paid --> cancelled: admin (refund)
```

Every transition inserts an `order_events` row (the caller inserts it: the admin board through `move_order` (0018), or stripe-webhook). The `orders_apply_status` trigger in 0003 rejects any transition not in the diagram. On `cancelled` it releases `reserved_qty` and decrements `delivery_slots.booked`; on `delivered` it moves `reserved_qty` out of `stock_qty`. See ADR-019 for the other changes made to the SQL above (privileges, role guard, `for update of i`).

## Migration `0015_wishlist_to_cart.sql`

"Add all to cart" (FC-31, US-21, ADR-044). `wishlist_to_cart()` puts each product on the caller's wishlist that the caller's cart does not hold yet into the cart with a quantity of 1, newest saved first. Lines the cart already holds are left as they are, so a second call adds nothing. Saved products with no stock left are returned by name; products no longer sold are hidden by RLS and skipped. The wishlist is kept. Returns the `reorder` shape `{ added: [{ productId, qty }], unavailable: [{ productId, name }] }`; raises `not_authenticated`. Security invoker; `authenticated` only.

## Migration `0016_account_summary.sql`

Account counts (FC-32, US-50, ADR-045). `account_summary()` returns `{ orderCount, savedCents, lastOrderId }` for the caller's own orders: every order placed, the sum of `discount_cents` on orders not cancelled, and the newest order not cancelled (for "Buy again"), or null. Filters on `auth.uid()` as well as RLS, so an admin sees only their own numbers. Security invoker, stable; `authenticated` only.

## Migration `0017_address_edit_delete.sql`

Address edit and delete (FC-32, ADR-046). Adds `addresses.archived_at` and the check `archived_not_default`. Orders point at the address they were delivered to, so an address an order used is never changed or removed:

- `update_address(p_id, p_label, p_line1, p_city, p_line2?, p_lat?, p_lng?)` → `addresses`: same checks as `add_address` (`invalid_address`). An unused address changes in place; a used one is archived and the edit is inserted as a new row that takes its default flag. Raises `address_invalid` for an unknown, archived or other user's address.
- `delete_address(p_id)`: removes an unused address, archives a used one; when it was the default, the oldest address left becomes the default. Raises `address_invalid` like `update_address`.
- Trigger `orders_address_not_archived` (before insert on `orders`) raises `address_invalid` for an archived address, which `place-order` already returns as 409.

## Migration `0018_order_board.sql`

Admin orders board (FC-35, US-60, ADR-049). Both functions raise `not_admin` (42501) for anyone but an admin, run as security invoker under the admin's RLS, and are granted to `authenticated` only.

- `order_board() returns jsonb`: one card per order that is `paid`, `picking` or `out_for_delivery`, plus orders `delivered` in the last 24 hours (by their latest `order_events` row), earliest delivery slot first: `[{ id, number, status, customerName, itemCount, totalCents, payMethod, slotStartsAt, slotEndsAt, createdAt, movedAt }]`. Unpaid and cancelled orders are not on the board.
- `move_order(p_order, p_from, p_to)`: one step forward only (`paid → picking → out_for_delivery → delivered`, else `invalid_transition`, 22023). Updates the order only while it is still at `p_from`, then inserts its `order_events` row in the same transaction, so the shopper's timeline and push (0013) follow every move. An order that has left `p_from` raises `stale_status` (40001); an unknown one `order_not_found` (P0002). The `orders_apply_status` trigger still applies the stock effects of `delivered`.

Both functions lock the caller's profile row like 0008. Security invoker; `authenticated` only. `fetchAddresses` leaves archived rows out; order details and tracking still read them through `orders.address_id`.

## Migration `0019_product_admin.sql`

Products from the admin (FC-37, ADR-051).

- Storage bucket `product-images`: public (photos load by public URL), at most 2 MB, `image/jpeg`, `image/png` or `image/webp`. Policies on `storage.objects` let only admins read the bucket's listing, upload, replace and remove objects in it.
- `create_product(p_category, p_name, p_unit, p_price_cents, p_compare_at_cents?, p_description?, p_is_active? = true) returns uuid`: admin only (`not_admin`, 42501), security invoker. Inserts the product, trimmed, with an empty description as null and a slug from `private.product_slug(name)` ("Organic Bananas!" → `organic-bananas`, then `-2`, `-3` when taken), and its `inventory` row at 0, in one transaction. Raises `category_not_found` (P0002) and `invalid_product` (22023, blank name or unit); price checks are the table's (23514).
- Editing is a plain `update` on `products` under "admin update products" (0004); the slug never changes. Products are hidden (`is_active = false`), not deleted: `order_items` and `cart_items` reference them without cascade, and `place_order` already refuses hidden products.

## Migration `0020_sales_by_hour.sql`

Admin Overview (FC-38, US-62, ADR-052). `sales_by_hour() returns jsonb`: admin only (`not_admin`, 42501), security invoker, `authenticated` only. `{ day: 'YYYY-MM-DD', currentHour, hours: [{ hour, orders, revenueCents, ordersYesterday, revenueCentsYesterday }] }` with all 24 hours of the store's day (`store_time_zone()`), quiet ones as zeros. An order counts in the store-clock hour it was placed (`created_at`) once it is paid and not cancelled: every status but `pending_payment` and `cancelled` (cash orders are paid when placed). Revenue is `total_cents`.

