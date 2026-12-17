-- FreshCart 0004: fixes from the Supabase advisors after the first push (ADR-019).
-- 1. auth.uid() and is_admin() are wrapped in (select ...) so Postgres evaluates them once per
--    query, not once per row.
-- 2. Admin catalog policies cover insert/update/delete only. A "for all" admin policy overlapped
--    the public read policy on SELECT, so both ran on every catalog read.
-- 3. is_admin() moves to a `private` schema that the Data API does not expose, so nobody can
--    call /rpc/is_admin to probe which user ids are admins. Policies still use it.
-- Behaviour is unchanged: the same rows are visible and writable as after 0002.

create schema if not exists private;
grant usage on schema private to anon, authenticated;

create or replace function private.is_admin(uid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.profiles where id = uid and role = 'admin');
$$;
revoke execute on function private.is_admin(uuid) from public;
grant execute on function private.is_admin(uuid) to anon, authenticated;

-- Drop every policy from 0002, then recreate it in the faster form.
drop policy "read catalog" on categories;
drop policy "read products" on products;
drop policy "read stock" on inventory;
drop policy "read slots" on delivery_slots;
drop policy "admin products" on products;
drop policy "admin stock" on inventory;
drop policy "admin cats" on categories;
drop policy "admin slots" on delivery_slots;
drop policy "own profile" on profiles;
drop policy "own addresses" on addresses;
drop policy "own cart" on carts;
drop policy "own cart items" on cart_items;
drop policy "own favorites" on favorites;
drop policy "read orders" on orders;
drop policy "admin update orders" on orders;
drop policy "read order items" on order_items;
drop policy "read order events" on order_events;
drop policy "admin insert events" on order_events;
drop policy "read payments" on payments;

-- Public catalog
create policy "read catalog" on categories for select using (true);
create policy "read products" on products for select
  using (is_active or (select private.is_admin((select auth.uid()))));
create policy "read stock" on inventory for select using (true);
create policy "read slots" on delivery_slots for select using (true);

-- Admin writes catalog: one policy per write action, so reads only run the read policy
create policy "admin insert products" on products for insert
  with check ((select private.is_admin((select auth.uid()))));
create policy "admin update products" on products for update
  using ((select private.is_admin((select auth.uid()))))
  with check ((select private.is_admin((select auth.uid()))));
create policy "admin delete products" on products for delete
  using ((select private.is_admin((select auth.uid()))));

create policy "admin insert stock" on inventory for insert
  with check ((select private.is_admin((select auth.uid()))));
create policy "admin update stock" on inventory for update
  using ((select private.is_admin((select auth.uid()))))
  with check ((select private.is_admin((select auth.uid()))));
create policy "admin delete stock" on inventory for delete
  using ((select private.is_admin((select auth.uid()))));

create policy "admin insert cats" on categories for insert
  with check ((select private.is_admin((select auth.uid()))));
create policy "admin update cats" on categories for update
  using ((select private.is_admin((select auth.uid()))))
  with check ((select private.is_admin((select auth.uid()))));
create policy "admin delete cats" on categories for delete
  using ((select private.is_admin((select auth.uid()))));

create policy "admin insert slots" on delivery_slots for insert
  with check ((select private.is_admin((select auth.uid()))));
create policy "admin update slots" on delivery_slots for update
  using ((select private.is_admin((select auth.uid()))))
  with check ((select private.is_admin((select auth.uid()))));
create policy "admin delete slots" on delivery_slots for delete
  using ((select private.is_admin((select auth.uid()))));

-- Own rows
create policy "own profile" on profiles for all
  using (id = (select auth.uid()) or (select private.is_admin((select auth.uid()))))
  with check (id = (select auth.uid()));
create policy "own addresses" on addresses for all
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own cart" on carts for all
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own cart items" on cart_items for all
  using (exists(select 1 from carts c where c.id = cart_id and c.user_id = (select auth.uid())))
  with check (exists(select 1 from carts c where c.id = cart_id and c.user_id = (select auth.uid())));
create policy "own favorites" on favorites for all
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Orders: read own (admin all); writes only through place_order / Edge Functions
create policy "read orders" on orders for select
  using (user_id = (select auth.uid()) or (select private.is_admin((select auth.uid()))));
create policy "admin update orders" on orders for update
  using ((select private.is_admin((select auth.uid()))));
create policy "read order items" on order_items for select
  using (exists(select 1 from orders o where o.id = order_id
               and (o.user_id = (select auth.uid()) or (select private.is_admin((select auth.uid()))))));
create policy "read order events" on order_events for select
  using (exists(select 1 from orders o where o.id = order_id
               and (o.user_id = (select auth.uid()) or (select private.is_admin((select auth.uid()))))));
create policy "admin insert events" on order_events for insert
  with check ((select private.is_admin((select auth.uid()))));
create policy "read payments" on payments for select
  using (exists(select 1 from orders o where o.id = order_id
               and (o.user_id = (select auth.uid()) or (select private.is_admin((select auth.uid()))))));

-- The role guard used public.is_admin; point it at the private one, then drop the public copy.
create or replace function guard_profile_role() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.role is distinct from old.role
     and auth.uid() is not null and not private.is_admin(auth.uid()) then
    raise exception 'role_change_forbidden' using errcode = '42501';
  end if;
  return new;
end $$;

drop function public.is_admin(uuid);
