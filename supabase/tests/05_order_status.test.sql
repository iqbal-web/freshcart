-- FC-12: the orders_apply_status trigger (ADR-019, docs/03 "Status transitions").
-- Only the transitions in the diagram pass; cancelling releases stock and the slot;
-- delivering takes the reserved stock off the shelf.
begin;
create extension if not exists pgtap with schema extensions;

select plan(15);

insert into auth.users (instance_id, id, aud, role, email) values
  ('00000000-0000-0000-0000-000000000000', 'aaaaaaaa-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'a@pgtap.test');
insert into addresses (id, user_id, label, line1, city) values
  ('ffffffff-0000-4000-8000-00000000000a', 'aaaaaaaa-0000-4000-8000-000000000001', 'Home', '1 A St', 'Dhaka');
insert into categories (id, name, slug) values ('cccccccc-0000-4000-8000-000000000001', 'pgTAP', 'pgtap-cat');
insert into products (id, category_id, name, slug, unit, price_cents) values
  ('dddddddd-0000-4000-8000-000000000001', 'cccccccc-0000-4000-8000-000000000001', 'pgTAP milk', 'pgtap-milk', '1 l', 500);
-- Two orders hold 2 + 3 = 5 reserved units and two slot bookings.
insert into inventory (product_id, stock_qty, reserved_qty) values ('dddddddd-0000-4000-8000-000000000001', 10, 5);
insert into delivery_slots (id, starts_at, ends_at, capacity, booked) values
  ('eeeeeeee-0000-4000-8000-000000000001', now() + interval '1 day', now() + interval '25 hours', 5, 2);
insert into orders (id, number, user_id, address_id, slot_id, pay_method, status, subtotal_cents, total_cents) values
  ('99999999-0000-4000-8000-000000000001', 'PGTAP-1', 'aaaaaaaa-0000-4000-8000-000000000001', 'ffffffff-0000-4000-8000-00000000000a', 'eeeeeeee-0000-4000-8000-000000000001', 'card', 'pending_payment', 1000, 1000),
  ('99999999-0000-4000-8000-000000000002', 'PGTAP-2', 'aaaaaaaa-0000-4000-8000-000000000001', 'ffffffff-0000-4000-8000-00000000000a', 'eeeeeeee-0000-4000-8000-000000000001', 'cash', 'paid', 1500, 1500);
insert into order_items (order_id, product_id, name_snapshot, unit_snapshot, unit_price_cents, qty) values
  ('99999999-0000-4000-8000-000000000001', 'dddddddd-0000-4000-8000-000000000001', 'pgTAP milk', '1 l', 500, 2),
  ('99999999-0000-4000-8000-000000000002', 'dddddddd-0000-4000-8000-000000000001', 'pgTAP milk', '1 l', 500, 3);

-- Happy path for order 1
select throws_ok(
  $$ update orders set status = 'picking' where id = '99999999-0000-4000-8000-000000000001' $$,
  '22023', 'invalid_transition: pending_payment -> picking', 'cannot pick an unpaid order');
select lives_ok(
  $$ update orders set status = 'pending_payment' where id = '99999999-0000-4000-8000-000000000001' $$,
  'setting the same status is a no-op');
select lives_ok($$ update orders set status = 'paid' where id = '99999999-0000-4000-8000-000000000001' $$,
  'pending_payment -> paid');
select throws_ok(
  $$ update orders set status = 'delivered' where id = '99999999-0000-4000-8000-000000000001' $$,
  '22023', 'invalid_transition: paid -> delivered', 'cannot skip from paid to delivered');
select lives_ok($$ update orders set status = 'picking' where id = '99999999-0000-4000-8000-000000000001' $$,
  'paid -> picking');
select throws_ok(
  $$ update orders set status = 'cancelled' where id = '99999999-0000-4000-8000-000000000001' $$,
  '22023', 'invalid_transition: picking -> cancelled', 'cannot cancel once picking has started');
select lives_ok($$ update orders set status = 'out_for_delivery' where id = '99999999-0000-4000-8000-000000000001' $$,
  'picking -> out_for_delivery');
select lives_ok($$ update orders set status = 'delivered' where id = '99999999-0000-4000-8000-000000000001' $$,
  'out_for_delivery -> delivered');
select results_eq(
  $$ select stock_qty, reserved_qty from inventory where product_id = 'dddddddd-0000-4000-8000-000000000001' $$,
  $$ values (8, 3) $$, 'delivering takes the reserved units off the shelf');
select throws_ok(
  $$ update orders set status = 'cancelled' where id = '99999999-0000-4000-8000-000000000001' $$,
  '22023', 'invalid_transition: delivered -> cancelled', 'delivered is final');

-- Cancel order 2
select lives_ok($$ update orders set status = 'cancelled' where id = '99999999-0000-4000-8000-000000000002' $$,
  'paid -> cancelled');
select results_eq(
  $$ select stock_qty, reserved_qty from inventory where product_id = 'dddddddd-0000-4000-8000-000000000001' $$,
  $$ values (8, 0) $$, 'cancelling releases the reservation');
select is((select booked from delivery_slots where id = 'eeeeeeee-0000-4000-8000-000000000001'), 1,
  'cancelling frees the slot booking');
select throws_ok(
  $$ update orders set status = 'paid' where id = '99999999-0000-4000-8000-000000000002' $$,
  '22023', 'invalid_transition: cancelled -> paid', 'cancelled is final');

-- pending_payment -> cancelled (e.g. card payment failed)
insert into orders (id, number, user_id, address_id, slot_id, pay_method, status, subtotal_cents, total_cents) values
  ('99999999-0000-4000-8000-000000000003', 'PGTAP-3', 'aaaaaaaa-0000-4000-8000-000000000001', 'ffffffff-0000-4000-8000-00000000000a', 'eeeeeeee-0000-4000-8000-000000000001', 'card', 'pending_payment', 0, 0);
select lives_ok($$ update orders set status = 'cancelled' where id = '99999999-0000-4000-8000-000000000003' $$,
  'pending_payment -> cancelled');

select * from finish();
rollback;
