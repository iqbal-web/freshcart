-- FreshCart 0001: types and tables. Source of truth: docs/03-data-schema.md.
-- Money is integer cents everywhere. Orders copy product name and price at purchase.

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
  created_at timestamptz not null default now()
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
