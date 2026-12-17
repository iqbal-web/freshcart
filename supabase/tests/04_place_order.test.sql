-- FC-12: place_order raises each documented error, leaves no partial rows when it fails, and
-- writes the order, items, reservation, slot booking, coupon use and first event when it works.
-- docs/03 place_order, docs/07 "Database (pgTAP)". The two-session race for the last unit
-- needs two connections, which pgTAP cannot open; see ADR-022.
begin;
create extension if not exists pgtap with schema extensions;

select plan(32);

-- Fixtures (as postgres)
insert into auth.users (instance_id, id, aud, role, email) values
  ('00000000-0000-0000-0000-000000000000', 'aaaaaaaa-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'a@pgtap.test'),
  ('00000000-0000-0000-0000-000000000000', 'bbbbbbbb-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'b@pgtap.test');
update carts set id = 'c0c0c0c0-0000-4000-8000-00000000000a' where user_id = 'aaaaaaaa-0000-4000-8000-000000000001';

insert into addresses (id, user_id, label, line1, city) values
  ('ffffffff-0000-4000-8000-00000000000a', 'aaaaaaaa-0000-4000-8000-000000000001', 'Home', '1 A St', 'Dhaka'),
  ('ffffffff-0000-4000-8000-00000000000b', 'bbbbbbbb-0000-4000-8000-000000000002', 'Home', '1 B St', 'Dhaka');

insert into categories (id, name, slug) values ('cccccccc-0000-4000-8000-000000000001', 'pgTAP', 'pgtap-cat');
insert into products (id, category_id, name, slug, unit, price_cents, is_active) values
  ('dddddddd-0000-4000-8000-000000000001', 'cccccccc-0000-4000-8000-000000000001', 'pgTAP milk', 'pgtap-milk', '1 l', 500, true),
  ('dddddddd-0000-4000-8000-000000000002', 'cccccccc-0000-4000-8000-000000000001', 'pgTAP bread', 'pgtap-bread', '1 loaf', 300, true),
  ('dddddddd-0000-4000-8000-000000000003', 'cccccccc-0000-4000-8000-000000000001', 'pgTAP retired', 'pgtap-retired', '1 pc', 100, false),
  ('dddddddd-0000-4000-8000-000000000004', 'cccccccc-0000-4000-8000-000000000001', 'pgTAP unstocked', 'pgtap-unstocked', '1 pc', 100, true);
insert into inventory (product_id, stock_qty) values
  ('dddddddd-0000-4000-8000-000000000001', 20),
  ('dddddddd-0000-4000-8000-000000000002', 1),
  ('dddddddd-0000-4000-8000-000000000003', 10);
-- dddd…0004 has no inventory row on purpose

insert into delivery_slots (id, starts_at, ends_at, capacity, booked) values
  ('eeeeeeee-0000-4000-8000-000000000001', now() + interval '1 day', now() + interval '25 hours', 5, 0),
  ('eeeeeeee-0000-4000-8000-000000000002', now() + interval '1 day 1 minute', now() + interval '25 hours', 1, 1),
  ('eeeeeeee-0000-4000-8000-000000000003', now() - interval '2 hours', now() - interval '1 hour', 5, 0);

insert into coupons (code, type, value, min_order_cents, max_uses, used_count, expires_at) values
  ('PGTAP10',   'percent', 10, 0,      null, 0, null),
  ('PGTAPOLD',  'percent', 10, 0,      null, 0, now() - interval '1 day'),
  ('PGTAPUSED', 'fixed',   100, 0,     1,    1, null),
  ('PGTAPMIN',  'fixed',   100, 100000, null, 0, null);

-- ── Errors, as shopper A ───────────────────────────────────────────────────
set local role authenticated;
set local request.jwt.claims to '';

select throws_ok(
  $$ select * from place_order('ffffffff-0000-4000-8000-00000000000a', 'eeeeeeee-0000-4000-8000-000000000001', null, 'card') $$,
  'P0001', 'not_authenticated', 'no user: not_authenticated');

set local request.jwt.claims to '{"sub":"aaaaaaaa-0000-4000-8000-000000000001","role":"authenticated"}';

select throws_ok(
  $$ select * from place_order('ffffffff-0000-4000-8000-00000000000a', 'eeeeeeee-0000-4000-8000-000000000001', null, 'card') $$,
  'P0001', 'cart_empty', 'empty cart: cart_empty');

select lives_ok(
  $$ insert into cart_items (cart_id, product_id, qty) values ('c0c0c0c0-0000-4000-8000-00000000000a', 'dddddddd-0000-4000-8000-000000000001', 2) $$,
  'shopper adds to their own cart');

select throws_ok(
  $$ select * from place_order('ffffffff-0000-4000-8000-00000000000b', 'eeeeeeee-0000-4000-8000-000000000001', null, 'card') $$,
  'P0001', 'address_invalid', 'someone else''s address: address_invalid');
select throws_ok(
  $$ select * from place_order(gen_random_uuid(), 'eeeeeeee-0000-4000-8000-000000000001', null, 'card') $$,
  'P0001', 'address_invalid', 'unknown address: address_invalid');

insert into cart_items (cart_id, product_id, qty) values ('c0c0c0c0-0000-4000-8000-00000000000a', 'dddddddd-0000-4000-8000-000000000002', 2);
select throws_ok(
  $$ select * from place_order('ffffffff-0000-4000-8000-00000000000a', 'eeeeeeee-0000-4000-8000-000000000001', null, 'card') $$,
  'P0001', 'out_of_stock: pgTAP bread', 'more than in stock: out_of_stock names the product');
delete from cart_items where product_id = 'dddddddd-0000-4000-8000-000000000002';

insert into cart_items (cart_id, product_id, qty) values ('c0c0c0c0-0000-4000-8000-00000000000a', 'dddddddd-0000-4000-8000-000000000004', 1);
select throws_ok(
  $$ select * from place_order('ffffffff-0000-4000-8000-00000000000a', 'eeeeeeee-0000-4000-8000-000000000001', null, 'card') $$,
  'P0001', 'out_of_stock: pgTAP unstocked', 'no inventory row: out_of_stock');
delete from cart_items where product_id = 'dddddddd-0000-4000-8000-000000000004';

-- The shopper cannot see an inactive product, so it goes into the cart as postgres.
reset role;
insert into cart_items (cart_id, product_id, qty) values ('c0c0c0c0-0000-4000-8000-00000000000a', 'dddddddd-0000-4000-8000-000000000003', 1);
set local role authenticated;
select throws_ok(
  $$ select * from place_order('ffffffff-0000-4000-8000-00000000000a', 'eeeeeeee-0000-4000-8000-000000000001', null, 'card') $$,
  'P0001', 'out_of_stock: pgTAP retired', 'inactive product: out_of_stock');
delete from cart_items where product_id = 'dddddddd-0000-4000-8000-000000000003';

select throws_ok(
  $$ select * from place_order('ffffffff-0000-4000-8000-00000000000a', 'eeeeeeee-0000-4000-8000-000000000002', null, 'card') $$,
  'P0001', 'slot_unavailable', 'full slot: slot_unavailable');
select throws_ok(
  $$ select * from place_order('ffffffff-0000-4000-8000-00000000000a', 'eeeeeeee-0000-4000-8000-000000000003', null, 'card') $$,
  'P0001', 'slot_unavailable', 'past slot: slot_unavailable');
select throws_ok(
  $$ select * from place_order('ffffffff-0000-4000-8000-00000000000a', gen_random_uuid(), null, 'card') $$,
  'P0001', 'slot_unavailable', 'unknown slot: slot_unavailable');

select throws_ok(
  $$ select * from place_order('ffffffff-0000-4000-8000-00000000000a', 'eeeeeeee-0000-4000-8000-000000000001', 'NOPE', 'card') $$,
  'P0001', 'coupon_invalid', 'unknown coupon: coupon_invalid');
select throws_ok(
  $$ select * from place_order('ffffffff-0000-4000-8000-00000000000a', 'eeeeeeee-0000-4000-8000-000000000001', 'PGTAPOLD', 'card') $$,
  'P0001', 'coupon_invalid', 'expired coupon: coupon_invalid');
select throws_ok(
  $$ select * from place_order('ffffffff-0000-4000-8000-00000000000a', 'eeeeeeee-0000-4000-8000-000000000001', 'PGTAPUSED', 'card') $$,
  'P0001', 'coupon_invalid', 'used-up coupon: coupon_invalid');
select throws_ok(
  $$ select * from place_order('ffffffff-0000-4000-8000-00000000000a', 'eeeeeeee-0000-4000-8000-000000000001', 'PGTAPMIN', 'card') $$,
  'P0001', 'coupon_invalid', 'order below coupon minimum: coupon_invalid');

-- ── Failures left nothing behind ───────────────────────────────────────────
reset role;
set local request.jwt.claims to '';

select is((select count(*)::int from orders where user_id = 'aaaaaaaa-0000-4000-8000-000000000001'), 0,
  'failed checkouts created no order');
select is((select booked from delivery_slots where id = 'eeeeeeee-0000-4000-8000-000000000001'), 0,
  'failed checkouts booked no slot (coupon errors come after booking)');
select is((select reserved_qty from inventory where product_id = 'dddddddd-0000-4000-8000-000000000001'), 0,
  'failed checkouts reserved no stock');
select is((select sum(used_count)::int from coupons where code like 'PGTAP%'), 1,
  'failed checkouts used no coupon');
select results_eq(
  $$ select product_id, qty from cart_items where cart_id = 'c0c0c0c0-0000-4000-8000-00000000000a' $$,
  $$ values ('dddddddd-0000-4000-8000-000000000001'::uuid, 2) $$,
  'failed checkouts left the cart as it was');

-- ── Card order with a coupon ───────────────────────────────────────────────
set local role authenticated;
set local request.jwt.claims to '{"sub":"aaaaaaaa-0000-4000-8000-000000000001","role":"authenticated"}';

-- 2 × 500 = 1000, 10% off = 100, under 3500 so delivery is 299. Lower-case code is accepted.
select is(
  (select total_cents from place_order('ffffffff-0000-4000-8000-00000000000a', 'eeeeeeee-0000-4000-8000-000000000001', 'pgtap10', 'card')),
  1199, 'card order returns the total');

reset role;
set local request.jwt.claims to '';

select results_eq(
  $$ select status::text, coupon_code, subtotal_cents, discount_cents, delivery_fee_cents, total_cents
     from orders where user_id = 'aaaaaaaa-0000-4000-8000-000000000001' and pay_method = 'card' $$,
  $$ values ('pending_payment', 'PGTAP10', 1000, 100, 299, 1199) $$,
  'card order is saved with its money breakdown');
select ok(
  (select number ~ '^FC-[0-9]+$' from orders where user_id = 'aaaaaaaa-0000-4000-8000-000000000001' and pay_method = 'card'),
  'order number looks like FC-1234');
select results_eq(
  $$ select oi.name_snapshot, oi.unit_snapshot, oi.unit_price_cents, oi.qty
     from order_items oi join orders o on o.id = oi.order_id
     where o.user_id = 'aaaaaaaa-0000-4000-8000-000000000001' and o.pay_method = 'card' $$,
  $$ values ('pgTAP milk', '1 l', 500, 2) $$,
  'order items snapshot name, unit and price');
select is((select reserved_qty from inventory where product_id = 'dddddddd-0000-4000-8000-000000000001'), 2,
  'stock is reserved');
select is((select stock_qty from inventory where product_id = 'dddddddd-0000-4000-8000-000000000001'), 20,
  'stock on the shelf is unchanged until delivery');
select is((select booked from delivery_slots where id = 'eeeeeeee-0000-4000-8000-000000000001'), 1,
  'slot is booked');
select is((select used_count from coupons where code = 'PGTAP10'), 1, 'coupon use is counted');
select is((select count(*)::int from cart_items where cart_id = 'c0c0c0c0-0000-4000-8000-00000000000a'), 0,
  'cart is emptied');
select results_eq(
  $$ select e.status::text from order_events e join orders o on o.id = e.order_id
     where o.user_id = 'aaaaaaaa-0000-4000-8000-000000000001' and o.pay_method = 'card' $$,
  $$ values ('pending_payment') $$,
  'card order starts with one pending_payment event');

-- ── Cash order with free delivery ──────────────────────────────────────────
insert into cart_items (cart_id, product_id, qty) values ('c0c0c0c0-0000-4000-8000-00000000000a', 'dddddddd-0000-4000-8000-000000000001', 7);
set local role authenticated;
set local request.jwt.claims to '{"sub":"aaaaaaaa-0000-4000-8000-000000000001","role":"authenticated"}';

-- 7 × 500 = 3500, which reaches the free-delivery threshold.
select is(
  (select total_cents from place_order('ffffffff-0000-4000-8000-00000000000a', 'eeeeeeee-0000-4000-8000-000000000001', null, 'cash')),
  3500, 'order of 3500 or more has free delivery');

reset role;
set local request.jwt.claims to '';

select results_eq(
  $$ select o.status::text, e.status::text from orders o join order_events e on e.order_id = o.id
     where o.user_id = 'aaaaaaaa-0000-4000-8000-000000000001' and o.pay_method = 'cash' $$,
  $$ values ('paid', 'paid') $$,
  'cash order starts as paid, with a paid event');

select * from finish();
rollback;
