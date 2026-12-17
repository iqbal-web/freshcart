-- FC-12: shoppers see and change only their own rows; anon sees only the catalog; admins see
-- everything and are the only ones who move orders. docs/07 "Database (pgTAP)".
begin;
create extension if not exists pgtap with schema extensions;

select plan(32);

-- Fixtures (as postgres). Inserting auth users runs the signup trigger: profile + cart.
insert into auth.users (instance_id, id, aud, role, email) values
  ('00000000-0000-0000-0000-000000000000', 'aaaaaaaa-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'a@pgtap.test'),
  ('00000000-0000-0000-0000-000000000000', 'bbbbbbbb-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'b@pgtap.test'),
  ('00000000-0000-0000-0000-000000000000', 'adadadad-0000-4000-8000-000000000003', 'authenticated', 'authenticated', 'admin@pgtap.test');
update profiles set role = 'admin' where id = 'adadadad-0000-4000-8000-000000000003';

insert into categories (id, name, slug) values
  ('cccccccc-0000-4000-8000-000000000001', 'pgTAP', 'pgtap-cat');
insert into products (id, category_id, name, slug, unit, price_cents, is_active) values
  ('dddddddd-0000-4000-8000-000000000001', 'cccccccc-0000-4000-8000-000000000001', 'pgTAP milk', 'pgtap-milk', '1 l', 500, true),
  ('dddddddd-0000-4000-8000-000000000002', 'cccccccc-0000-4000-8000-000000000001', 'pgTAP hidden', 'pgtap-hidden', '1 l', 500, false);
insert into inventory (product_id, stock_qty) values
  ('dddddddd-0000-4000-8000-000000000001', 10), ('dddddddd-0000-4000-8000-000000000002', 10);
insert into delivery_slots (id, starts_at, ends_at, capacity) values
  ('eeeeeeee-0000-4000-8000-000000000001', now() + interval '1 day', now() + interval '25 hours', 5);
insert into addresses (id, user_id, label, line1, city) values
  ('ffffffff-0000-4000-8000-00000000000a', 'aaaaaaaa-0000-4000-8000-000000000001', 'Home', '1 A St', 'Dhaka'),
  ('ffffffff-0000-4000-8000-00000000000b', 'bbbbbbbb-0000-4000-8000-000000000002', 'Home', '1 B St', 'Dhaka');
-- Fixed cart ids, so a test can name a cart the shopper cannot see.
update carts set id = 'c0c0c0c0-0000-4000-8000-00000000000a' where user_id = 'aaaaaaaa-0000-4000-8000-000000000001';
update carts set id = 'c0c0c0c0-0000-4000-8000-00000000000b' where user_id = 'bbbbbbbb-0000-4000-8000-000000000002';
insert into cart_items (cart_id, product_id, qty)
  select id, 'dddddddd-0000-4000-8000-000000000001', 1 from carts
  where user_id in ('aaaaaaaa-0000-4000-8000-000000000001', 'bbbbbbbb-0000-4000-8000-000000000002');
insert into favorites (user_id, product_id, saved_price_cents) values
  ('aaaaaaaa-0000-4000-8000-000000000001', 'dddddddd-0000-4000-8000-000000000001', 500),
  ('bbbbbbbb-0000-4000-8000-000000000002', 'dddddddd-0000-4000-8000-000000000001', 500);
insert into orders (id, number, user_id, address_id, slot_id, pay_method, status, subtotal_cents, total_cents) values
  ('99999999-0000-4000-8000-00000000000a', 'PGTAP-A', 'aaaaaaaa-0000-4000-8000-000000000001', 'ffffffff-0000-4000-8000-00000000000a', 'eeeeeeee-0000-4000-8000-000000000001', 'card', 'pending_payment', 500, 500),
  ('99999999-0000-4000-8000-00000000000b', 'PGTAP-B', 'bbbbbbbb-0000-4000-8000-000000000002', 'ffffffff-0000-4000-8000-00000000000b', 'eeeeeeee-0000-4000-8000-000000000001', 'card', 'paid', 500, 500);
insert into order_items (order_id, product_id, name_snapshot, unit_snapshot, unit_price_cents, qty) values
  ('99999999-0000-4000-8000-00000000000a', 'dddddddd-0000-4000-8000-000000000001', 'pgTAP milk', '1 l', 500, 1),
  ('99999999-0000-4000-8000-00000000000b', 'dddddddd-0000-4000-8000-000000000001', 'pgTAP milk', '1 l', 500, 1);
insert into order_events (order_id, status) values
  ('99999999-0000-4000-8000-00000000000a', 'pending_payment'),
  ('99999999-0000-4000-8000-00000000000b', 'paid');
insert into payments (order_id, amount_cents) values
  ('99999999-0000-4000-8000-00000000000a', 500), ('99999999-0000-4000-8000-00000000000b', 500);

-- ── Shopper A ──────────────────────────────────────────────────────────────
set local role authenticated;
set local request.jwt.claims to '{"sub":"aaaaaaaa-0000-4000-8000-000000000001","role":"authenticated"}';

select results_eq($$ select id from profiles $$,
  $$ values ('aaaaaaaa-0000-4000-8000-000000000001'::uuid) $$, 'shopper sees only their own profile');
select results_eq($$ select id from addresses $$,
  $$ values ('ffffffff-0000-4000-8000-00000000000a'::uuid) $$, 'shopper sees only their own addresses');
select results_eq($$ select user_id from carts $$,
  $$ values ('aaaaaaaa-0000-4000-8000-000000000001'::uuid) $$, 'shopper sees only their own cart');
select is((select count(*)::int from cart_items), 1, 'shopper sees only their own cart items');
select results_eq($$ select user_id from favorites $$,
  $$ values ('aaaaaaaa-0000-4000-8000-000000000001'::uuid) $$, 'shopper sees only their own favorites');
select results_eq($$ select id from orders $$,
  $$ values ('99999999-0000-4000-8000-00000000000a'::uuid) $$, 'shopper sees only their own orders');
select results_eq($$ select order_id from order_items $$,
  $$ values ('99999999-0000-4000-8000-00000000000a'::uuid) $$, 'shopper sees only their own order items');
select results_eq($$ select order_id from order_events $$,
  $$ values ('99999999-0000-4000-8000-00000000000a'::uuid) $$, 'shopper sees only their own order events');
select results_eq($$ select order_id from payments $$,
  $$ values ('99999999-0000-4000-8000-00000000000a'::uuid) $$, 'shopper sees only their own payments');

select throws_ok($$ select * from coupons $$, '42501', null, 'shopper cannot read coupons');
select throws_ok(
  $$ insert into addresses (user_id, label, line1, city)
     values ('bbbbbbbb-0000-4000-8000-000000000002', 'X', 'x', 'x') $$,
  '42501', null, 'shopper cannot add an address for someone else');
select throws_ok(
  $$ insert into cart_items (cart_id, product_id, qty)
     values ('c0c0c0c0-0000-4000-8000-00000000000b', 'dddddddd-0000-4000-8000-000000000002', 1) $$,
  '42501', null, 'shopper cannot add to someone else''s cart');
select throws_ok(
  $$ insert into orders (number, user_id, address_id, slot_id, pay_method, subtotal_cents, total_cents)
     values ('PGTAP-X', 'aaaaaaaa-0000-4000-8000-000000000001', 'ffffffff-0000-4000-8000-00000000000a',
             'eeeeeeee-0000-4000-8000-000000000001', 'cash', 0, 0) $$,
  '42501', null, 'shopper cannot insert orders directly');
select throws_ok(
  $$ insert into order_events (order_id, status) values ('99999999-0000-4000-8000-00000000000a', 'paid') $$,
  '42501', null, 'shopper cannot insert order events');
select throws_ok(
  $$ insert into products (category_id, name, slug, unit, price_cents)
     values ('cccccccc-0000-4000-8000-000000000001', 'x', 'pgtap-x', 'x', 1) $$,
  '42501', null, 'shopper cannot add products');

-- These match no row the shopper can see, so they change nothing (checked below as postgres).
select lives_ok($$ update addresses set label = 'Hacked' where id = 'ffffffff-0000-4000-8000-00000000000b' $$,
  'updating someone else''s address runs');
select lives_ok($$ delete from favorites where user_id = 'bbbbbbbb-0000-4000-8000-000000000002' $$,
  'deleting someone else''s favorite runs');
select lives_ok($$ update orders set status = 'paid' where id = '99999999-0000-4000-8000-00000000000a' $$,
  'updating own order status runs');
select lives_ok($$ update products set price_cents = 1 where id = 'dddddddd-0000-4000-8000-000000000001' $$,
  'updating a product price runs');

select results_eq($$ select id from products where category_id = 'cccccccc-0000-4000-8000-000000000001' $$,
  $$ values ('dddddddd-0000-4000-8000-000000000001'::uuid) $$, 'shopper does not see inactive products');

-- ── Anon ───────────────────────────────────────────────────────────────────
reset role;
set local role anon;
set local request.jwt.claims to '';

select results_eq($$ select id from products where category_id = 'cccccccc-0000-4000-8000-000000000001' $$,
  $$ values ('dddddddd-0000-4000-8000-000000000001'::uuid) $$, 'anon can browse active products');
select throws_ok($$ select * from orders $$, '42501', null, 'anon cannot read orders');
select throws_ok($$ select * from profiles $$, '42501', null, 'anon cannot read profiles');

-- ── Admin ──────────────────────────────────────────────────────────────────
reset role;
set local role authenticated;
set local request.jwt.claims to '{"sub":"adadadad-0000-4000-8000-000000000003","role":"authenticated"}';

select is((select count(*)::int from orders where number like 'PGTAP-%'), 2, 'admin sees every order');
select is((select count(*)::int from products where category_id = 'cccccccc-0000-4000-8000-000000000001'), 2,
  'admin sees inactive products');
select lives_ok($$ update orders set status = 'picking' where id = '99999999-0000-4000-8000-00000000000b' $$,
  'admin moves an order');
select lives_ok($$ insert into order_events (order_id, status) values ('99999999-0000-4000-8000-00000000000b', 'picking') $$,
  'admin adds an order event');

-- ── Check what the shopper's writes did ────────────────────────────────────
reset role;
set local request.jwt.claims to '';

select is((select label from addresses where id = 'ffffffff-0000-4000-8000-00000000000b'), 'Home',
  'someone else''s address is unchanged');
select is((select count(*)::int from favorites where user_id = 'bbbbbbbb-0000-4000-8000-000000000002'), 1,
  'someone else''s favorite still exists');
select is((select status from orders where id = '99999999-0000-4000-8000-00000000000a'), 'pending_payment'::order_status,
  'shopper cannot change their order status');
select is((select price_cents from products where id = 'dddddddd-0000-4000-8000-000000000001'), 500,
  'shopper cannot change prices');
select is((select status from orders where id = '99999999-0000-4000-8000-00000000000b'), 'picking'::order_status,
  'admin status change was saved');

select * from finish();
rollback;
