-- FreshCart 0002: row-level security, table privileges and the profile role guard.
-- Source of truth: docs/03-data-schema.md. Deviations are explained in ADR-019.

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

-- Table privileges (ADR-019). RLS decides which rows; grants decide which operations at all.
-- Start from nothing so a broad default grant can never widen what the policies intend.
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;

grant select on categories, products, inventory, delivery_slots to anon, authenticated;
grant insert, update, delete on categories, products, inventory, delivery_slots to authenticated;

-- Profiles are created by the signup trigger and removed with the auth user.
grant select, update on profiles to authenticated;
grant select, insert, update, delete on addresses, carts, cart_items, favorites to authenticated;

grant select, update on orders to authenticated;
grant select on order_items, payments to authenticated;
grant select, insert on order_events to authenticated;
-- coupons: no grants. Only security-definer functions read them.

-- Role guard (ADR-019): "own profile" lets a user update their own row, which would include
-- `role`. Only an admin, or a backend connection with no user (SQL editor, service role), may
-- change roles.
create or replace function guard_profile_role() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.role is distinct from old.role
     and auth.uid() is not null and not is_admin(auth.uid()) then
    raise exception 'role_change_forbidden' using errcode = '42501';
  end if;
  return new;
end $$;

create trigger profiles_guard_role before update of role on profiles
  for each row execute function guard_profile_role();

revoke execute on function guard_profile_role() from public, anon, authenticated;
