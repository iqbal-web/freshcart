-- FC-18: set_cart_qty stores the requested quantity, caps it at the stock left (US-11),
-- removes the line at 0, refuses bad input and guests, and only ever writes the caller's cart.
begin;
create extension if not exists pgtap with schema extensions;

select plan(14);

-- Fixtures (as postgres)
insert into auth.users (instance_id, id, aud, role, email) values
  ('00000000-0000-0000-0000-000000000000', 'aaaaaaaa-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'a@pgtap.test'),
  ('00000000-0000-0000-0000-000000000000', 'bbbbbbbb-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'b@pgtap.test');
update carts set id = 'c0c0c0c0-0000-4000-8000-00000000000a' where user_id = 'aaaaaaaa-0000-4000-8000-000000000001';
update carts set id = 'c0c0c0c0-0000-4000-8000-00000000000b' where user_id = 'bbbbbbbb-0000-4000-8000-000000000002';

insert into categories (id, name, slug) values ('cccccccc-0000-4000-8000-000000000001', 'pgTAP', 'pgtap-cat');
insert into products (id, category_id, name, slug, unit, price_cents, is_active) values
  ('dddddddd-0000-4000-8000-000000000001', 'cccccccc-0000-4000-8000-000000000001', 'pgTAP milk', 'pgtap-milk', '1 l', 500, true),
  ('dddddddd-0000-4000-8000-000000000002', 'cccccccc-0000-4000-8000-000000000001', 'pgTAP avocado', 'pgtap-avocado', '1 pc', 150, true),
  ('dddddddd-0000-4000-8000-000000000003', 'cccccccc-0000-4000-8000-000000000001', 'pgTAP retired', 'pgtap-retired', '1 pc', 100, false),
  ('dddddddd-0000-4000-8000-000000000004', 'cccccccc-0000-4000-8000-000000000001', 'pgTAP unstocked', 'pgtap-unstocked', '1 pc', 100, true);
insert into inventory (product_id, stock_qty, reserved_qty) values
  ('dddddddd-0000-4000-8000-000000000001', 20, 0),
  ('dddddddd-0000-4000-8000-000000000002', 5, 2),
  ('dddddddd-0000-4000-8000-000000000003', 10, 0);
-- dddd…0004 has no inventory row on purpose

-- Guests cannot write a cart
set local role anon;
select throws_ok(
  $$ select set_cart_qty('dddddddd-0000-4000-8000-000000000001', 1) $$,
  '42501', null, 'anon cannot call set_cart_qty'
);
reset role;

set local role authenticated;
set local request.jwt.claims to '{"sub":"aaaaaaaa-0000-4000-8000-000000000001","role":"authenticated"}';

select is(set_cart_qty('dddddddd-0000-4000-8000-000000000001', 3), 3, 'stores the requested quantity');
select is(
  (select qty from cart_items where cart_id = 'c0c0c0c0-0000-4000-8000-00000000000a' and product_id = 'dddddddd-0000-4000-8000-000000000001'),
  3, 'the line is in the caller''s cart'
);
select is(set_cart_qty('dddddddd-0000-4000-8000-000000000001', 5), 5, 'updates an existing line');
select is((select count(*)::int from cart_items where product_id = 'dddddddd-0000-4000-8000-000000000001'), 1, 'one line per product');

-- 5 in stock, 2 reserved: 3 can be bought (US-11)
select is(set_cart_qty('dddddddd-0000-4000-8000-000000000002', 4), 3, 'caps at stock minus reserved');
select is(
  (select qty from cart_items where cart_id = 'c0c0c0c0-0000-4000-8000-00000000000a' and product_id = 'dddddddd-0000-4000-8000-000000000002'),
  3, 'stores the capped quantity'
);

select is(set_cart_qty('dddddddd-0000-4000-8000-000000000003', 2), 0, 'an inactive product counts as no stock');
select is(set_cart_qty('dddddddd-0000-4000-8000-000000000004', 2), 0, 'no inventory row counts as no stock');
select is((select count(*)::int from cart_items where product_id in ('dddddddd-0000-4000-8000-000000000003', 'dddddddd-0000-4000-8000-000000000004')), 0, 'nothing stored without stock');

select is(set_cart_qty('dddddddd-0000-4000-8000-000000000001', 0), 0, '0 removes the line');
select is((select count(*)::int from cart_items where product_id = 'dddddddd-0000-4000-8000-000000000001'), 0, 'the line is gone');

select throws_ok(
  $$ select set_cart_qty('dddddddd-0000-4000-8000-000000000001', 100) $$,
  'invalid_qty', 'refuses more than 99'
);

-- User B's write lands in B's cart, never A's
set local request.jwt.claims to '{"sub":"bbbbbbbb-0000-4000-8000-000000000002","role":"authenticated"}';
select set_cart_qty('dddddddd-0000-4000-8000-000000000001', 2);
reset role;
select is(
  (select array_agg(cart_id::text order by cart_id) from cart_items where product_id = 'dddddddd-0000-4000-8000-000000000001'),
  array['c0c0c0c0-0000-4000-8000-00000000000b'], 'B writes only B''s cart'
);

select * from finish();
rollback;
