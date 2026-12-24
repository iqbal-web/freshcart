-- FC-35: order_board lists the orders a manager works on, and move_order moves one a step
-- forward with its event, only for admins, and refuses a move from a status the order has left
-- (US-60, ADR-049).
begin;
create extension if not exists pgtap with schema extensions;

select plan(14);

-- Fixtures (as postgres). A is a shopper, B becomes an admin.
insert into auth.users (instance_id, id, aud, role, email) values
  ('00000000-0000-0000-0000-000000000000', 'aaaaaaaa-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'a@pgtap.test'),
  ('00000000-0000-0000-0000-000000000000', 'bbbbbbbb-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'b@pgtap.test');
update profiles set full_name = 'Ayesha Rahman' where id = 'aaaaaaaa-0000-4000-8000-000000000001';
update profiles set role = 'admin' where id = 'bbbbbbbb-0000-4000-8000-000000000002';
insert into addresses (id, user_id, label, line1, city) values
  ('ffffffff-0000-4000-8000-00000000000a', 'aaaaaaaa-0000-4000-8000-000000000001', 'Home', '1 A St', 'Dhaka');
insert into categories (id, name, slug) values ('cccccccc-0000-4000-8000-000000000001', 'pgTAP', 'pgtap-cat');
insert into products (id, category_id, name, slug, unit, price_cents) values
  ('dddddddd-0000-4000-8000-000000000001', 'cccccccc-0000-4000-8000-000000000001', 'pgTAP milk', 'pgtap-milk', '1 l', 500);
insert into inventory (product_id, stock_qty, reserved_qty) values ('dddddddd-0000-4000-8000-000000000001', 20, 9);
insert into delivery_slots (id, starts_at, ends_at, capacity, booked) values
  ('eeeeeeee-0000-4000-8000-000000000001', now() + interval '2 hours', now() + interval '3 hours', 9, 5),
  ('eeeeeeee-0000-4000-8000-000000000002', now() + interval '1 hour', now() + interval '2 hours', 9, 1);

-- 1 paid (later slot), 2 picking (earlier slot), 3 unpaid, 4 delivered just now,
-- 5 delivered two days ago, 6 cancelled.
insert into orders (id, number, user_id, address_id, slot_id, pay_method, status, subtotal_cents, total_cents) values
  ('99999999-0000-4000-8000-000000000001', 'PGTAP-1', 'aaaaaaaa-0000-4000-8000-000000000001', 'ffffffff-0000-4000-8000-00000000000a', 'eeeeeeee-0000-4000-8000-000000000001', 'cash', 'paid', 1500, 1500),
  ('99999999-0000-4000-8000-000000000002', 'PGTAP-2', 'aaaaaaaa-0000-4000-8000-000000000001', 'ffffffff-0000-4000-8000-00000000000a', 'eeeeeeee-0000-4000-8000-000000000002', 'cash', 'picking', 500, 500),
  ('99999999-0000-4000-8000-000000000003', 'PGTAP-3', 'aaaaaaaa-0000-4000-8000-000000000001', 'ffffffff-0000-4000-8000-00000000000a', 'eeeeeeee-0000-4000-8000-000000000001', 'card', 'pending_payment', 500, 500),
  ('99999999-0000-4000-8000-000000000004', 'PGTAP-4', 'aaaaaaaa-0000-4000-8000-000000000001', 'ffffffff-0000-4000-8000-00000000000a', 'eeeeeeee-0000-4000-8000-000000000001', 'cash', 'delivered', 500, 500),
  ('99999999-0000-4000-8000-000000000005', 'PGTAP-5', 'aaaaaaaa-0000-4000-8000-000000000001', 'ffffffff-0000-4000-8000-00000000000a', 'eeeeeeee-0000-4000-8000-000000000001', 'cash', 'delivered', 500, 500),
  ('99999999-0000-4000-8000-000000000006', 'PGTAP-6', 'aaaaaaaa-0000-4000-8000-000000000001', 'ffffffff-0000-4000-8000-00000000000a', 'eeeeeeee-0000-4000-8000-000000000001', 'cash', 'cancelled', 500, 500);
insert into order_items (order_id, product_id, name_snapshot, unit_snapshot, unit_price_cents, qty) values
  ('99999999-0000-4000-8000-000000000001', 'dddddddd-0000-4000-8000-000000000001', 'pgTAP milk', '1 l', 500, 3),
  ('99999999-0000-4000-8000-000000000002', 'dddddddd-0000-4000-8000-000000000001', 'pgTAP milk', '1 l', 500, 1);
insert into order_events (order_id, status, created_at) values
  ('99999999-0000-4000-8000-000000000001', 'paid', now() - interval '1 hour'),
  ('99999999-0000-4000-8000-000000000004', 'delivered', now() - interval '10 minutes'),
  ('99999999-0000-4000-8000-000000000005', 'delivered', now() - interval '2 days');

-- Callers
set local role anon;
select throws_ok($$ select order_board() $$, '42501', null, 'anon cannot call order_board');
select throws_ok(
  $$ select move_order('99999999-0000-4000-8000-000000000001', 'paid', 'picking') $$,
  '42501', null, 'anon cannot call move_order');
reset role;

set local role authenticated;
set local request.jwt.claims to '{"sub":"aaaaaaaa-0000-4000-8000-000000000001","role":"authenticated"}';
select throws_ok($$ select order_board() $$, '42501', 'not_admin', 'a shopper cannot read the board');
select throws_ok(
  $$ select move_order('99999999-0000-4000-8000-000000000001', 'paid', 'picking') $$,
  '42501', 'not_admin', 'a shopper cannot move an order');

-- The board, as the admin
set local request.jwt.claims to '{"sub":"bbbbbbbb-0000-4000-8000-000000000002","role":"authenticated"}';
select is(
  (select array_agg(c->>'number') from jsonb_array_elements(order_board()) c),
  array['PGTAP-2', 'PGTAP-1', 'PGTAP-4'],
  'paid, picking and recently delivered orders, earliest slot first'
);
select is(
  (select c - 'slotStartsAt' - 'slotEndsAt' - 'createdAt' - 'movedAt'
     from jsonb_array_elements(order_board()) c where c->>'number' = 'PGTAP-1'),
  '{"id": "99999999-0000-4000-8000-000000000001", "number": "PGTAP-1", "status": "paid",
    "customerName": "Ayesha Rahman", "itemCount": 3, "totalCents": 1500, "payMethod": "cash"}'::jsonb,
  'a card names the customer, counts the items and carries the total'
);

-- Moves
select lives_ok(
  $$ select move_order('99999999-0000-4000-8000-000000000001', 'paid', 'picking') $$,
  'paid -> picking');
select is(
  (select status::text from orders where id = '99999999-0000-4000-8000-000000000001'), 'picking',
  'the order moved');
select is(
  (select count(*)::int from order_events
     where order_id = '99999999-0000-4000-8000-000000000001' and status = 'picking'), 1,
  'and its event was written');
select throws_ok(
  $$ select move_order('99999999-0000-4000-8000-000000000001', 'paid', 'picking') $$,
  '40001', 'stale_status', 'a move from a status the order has left is refused');
select throws_ok(
  $$ select move_order('99999999-0000-4000-8000-000000000002', 'picking', 'delivered') $$,
  '22023', 'invalid_transition', 'cannot skip a step');
select throws_ok(
  $$ select move_order('99999999-0000-4000-8000-000000000003', 'pending_payment', 'paid') $$,
  '22023', 'invalid_transition', 'cannot mark an order paid from the board');
select throws_ok(
  $$ select move_order('99999999-0000-4000-8000-0000000000ff', 'paid', 'picking') $$,
  'P0002', 'order_not_found', 'an unknown order');
select lives_ok(
  $$ select move_order('99999999-0000-4000-8000-000000000002', 'picking', 'out_for_delivery') $$,
  'picking -> out_for_delivery');
reset role;

select * from finish();
rollback;
