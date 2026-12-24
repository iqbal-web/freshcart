-- FC-30: reorder adds a past order's lines to the cart on top of what is there, capped at the
-- stock left and at 99, reports lines with no stock or no longer sold by their bought name, and
-- only ever reads the caller's own orders and writes the caller's own cart (US-44, ADR-043).
begin;
create extension if not exists pgtap with schema extensions;

select plan(11);

-- Fixtures (as postgres)
insert into auth.users (instance_id, id, aud, role, email) values
  ('00000000-0000-0000-0000-000000000000', 'aaaaaaaa-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'a@pgtap.test'),
  ('00000000-0000-0000-0000-000000000000', 'bbbbbbbb-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'b@pgtap.test');
update carts set id = 'c0c0c0c0-0000-4000-8000-00000000000a' where user_id = 'aaaaaaaa-0000-4000-8000-000000000001';
update carts set id = 'c0c0c0c0-0000-4000-8000-00000000000b' where user_id = 'bbbbbbbb-0000-4000-8000-000000000002';
insert into addresses (id, user_id, label, line1, city) values
  ('ffffffff-0000-4000-8000-00000000000a', 'aaaaaaaa-0000-4000-8000-000000000001', 'Home', '1 A St', 'Dhaka');

insert into categories (id, name, slug) values ('cccccccc-0000-4000-8000-000000000001', 'pgTAP', 'pgtap-cat');
insert into products (id, category_id, name, slug, unit, price_cents, is_active) values
  ('dddddddd-0000-4000-8000-000000000001', 'cccccccc-0000-4000-8000-000000000001', 'pgTAP milk', 'pgtap-milk', '1 l', 500, true),
  ('dddddddd-0000-4000-8000-000000000002', 'cccccccc-0000-4000-8000-000000000001', 'pgTAP avocado', 'pgtap-avocado', '1 pc', 150, true),
  ('dddddddd-0000-4000-8000-000000000003', 'cccccccc-0000-4000-8000-000000000001', 'pgTAP retired', 'pgtap-retired', '1 pc', 100, false),
  ('dddddddd-0000-4000-8000-000000000004', 'cccccccc-0000-4000-8000-000000000001', 'pgTAP sold out', 'pgtap-sold-out', '1 pc', 100, true);
insert into inventory (product_id, stock_qty, reserved_qty) values
  ('dddddddd-0000-4000-8000-000000000001', 20, 0),
  ('dddddddd-0000-4000-8000-000000000002', 5, 2),
  ('dddddddd-0000-4000-8000-000000000003', 10, 0),
  ('dddddddd-0000-4000-8000-000000000004', 3, 3);

insert into delivery_slots (id, starts_at, ends_at, capacity, booked) values
  ('eeeeeeee-0000-4000-8000-000000000001', now() - interval '2 days', now() - interval '47 hours', 5, 1);
-- A's past order: milk 2, avocado 4 (only 3 left), a retired product and a sold-out one.
insert into orders (id, number, user_id, address_id, slot_id, pay_method, status, subtotal_cents, total_cents) values
  ('99999999-0000-4000-8000-000000000001', 'PGTAP-1', 'aaaaaaaa-0000-4000-8000-000000000001', 'ffffffff-0000-4000-8000-00000000000a', 'eeeeeeee-0000-4000-8000-000000000001', 'cash', 'paid', 1800, 1800);
insert into order_items (order_id, product_id, name_snapshot, unit_snapshot, unit_price_cents, qty) values
  ('99999999-0000-4000-8000-000000000001', 'dddddddd-0000-4000-8000-000000000001', 'pgTAP milk', '1 l', 450, 2),
  ('99999999-0000-4000-8000-000000000001', 'dddddddd-0000-4000-8000-000000000002', 'pgTAP avocado', '1 pc', 150, 4),
  ('99999999-0000-4000-8000-000000000001', 'dddddddd-0000-4000-8000-000000000003', 'Old retired name', '1 pc', 100, 1),
  ('99999999-0000-4000-8000-000000000001', 'dddddddd-0000-4000-8000-000000000004', 'pgTAP sold out', '1 pc', 100, 1);

-- Guests cannot reorder
set local role anon;
select throws_ok(
  $$ select reorder('99999999-0000-4000-8000-000000000001') $$,
  '42501', null, 'anon cannot call reorder'
);
reset role;

set local role authenticated;
set local request.jwt.claims to '{"sub":"aaaaaaaa-0000-4000-8000-000000000001","role":"authenticated"}';
-- A already has 1 milk in the cart.
select set_cart_qty('dddddddd-0000-4000-8000-000000000001', 1);

select is(
  reorder('99999999-0000-4000-8000-000000000001'),
  '{"added": [{"productId": "dddddddd-0000-4000-8000-000000000002", "qty": 3}, {"productId": "dddddddd-0000-4000-8000-000000000001", "qty": 2}],
    "unavailable": [{"productId": "dddddddd-0000-4000-8000-000000000003", "name": "Old retired name"}, {"productId": "dddddddd-0000-4000-8000-000000000004", "name": "pgTAP sold out"}]}'::jsonb,
  'adds what is in stock (avocado capped at the 3 left, milk in full) and lists the rest by the name they were bought under'
);
select is(
  (select qty from cart_items where cart_id = 'c0c0c0c0-0000-4000-8000-00000000000a' and product_id = 'dddddddd-0000-4000-8000-000000000001'),
  3, 'adds on top of what the cart held'
);
select is(
  (select qty from cart_items where cart_id = 'c0c0c0c0-0000-4000-8000-00000000000a' and product_id = 'dddddddd-0000-4000-8000-000000000002'),
  3, 'stores the capped quantity'
);
select is(
  (select count(*)::int from cart_items where product_id in ('dddddddd-0000-4000-8000-000000000003', 'dddddddd-0000-4000-8000-000000000004')),
  0, 'nothing stored without stock'
);

-- Again: the avocados left are all in the cart, so only milk is added.
select is(
  (select reorder('99999999-0000-4000-8000-000000000001')->'added'),
  '[{"productId": "dddddddd-0000-4000-8000-000000000001", "qty": 2}]'::jsonb,
  'adds nothing for a line the cart already holds in full'
);

-- Never past 99
select set_cart_qty('dddddddd-0000-4000-8000-000000000001', 0);
reset role;
update inventory set stock_qty = 500 where product_id = 'dddddddd-0000-4000-8000-000000000001';
set local role authenticated;
select set_cart_qty('dddddddd-0000-4000-8000-000000000001', 98);
select reorder('99999999-0000-4000-8000-000000000001');
select is(
  (select qty from cart_items where cart_id = 'c0c0c0c0-0000-4000-8000-00000000000a' and product_id = 'dddddddd-0000-4000-8000-000000000001'),
  99, 'caps at 99'
);

select throws_ok(
  $$ select reorder('99999999-0000-4000-8000-0000000000ff') $$,
  'order_not_found', 'refuses an order that does not exist'
);

-- B cannot reorder A's order, and B's cart stays empty
set local request.jwt.claims to '{"sub":"bbbbbbbb-0000-4000-8000-000000000002","role":"authenticated"}';
select throws_ok(
  $$ select reorder('99999999-0000-4000-8000-000000000001') $$,
  'order_not_found', 'refuses someone else''s order'
);
reset role;
select is(
  (select count(*)::int from cart_items where cart_id = 'c0c0c0c0-0000-4000-8000-00000000000b'),
  0, 'B''s cart is untouched'
);

-- An admin can read every order but still cannot reorder someone else's
-- As a backend connection with no user, which the role guard allows (ADR-019).
set local request.jwt.claims to '{}';
update profiles set role = 'admin' where id = 'bbbbbbbb-0000-4000-8000-000000000002';
set local request.jwt.claims to '{"sub":"bbbbbbbb-0000-4000-8000-000000000002","role":"authenticated"}';
set local role authenticated;
select throws_ok(
  $$ select reorder('99999999-0000-4000-8000-000000000001') $$,
  'order_not_found', 'an admin cannot reorder another user''s order'
);
reset role;

select * from finish();
rollback;
