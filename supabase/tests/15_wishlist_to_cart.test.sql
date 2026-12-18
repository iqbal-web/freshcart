-- FC-31: wishlist_to_cart puts each saved product the cart lacks in with a quantity of 1, leaves
-- lines the cart holds alone, names saved products with no stock, skips products no longer sold
-- and only reads the caller's own wishlist (US-21, ADR-044).
begin;
create extension if not exists pgtap with schema extensions;

select plan(8);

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
  ('dddddddd-0000-4000-8000-000000000004', 'cccccccc-0000-4000-8000-000000000001', 'pgTAP sold out', 'pgtap-sold-out', '1 pc', 100, true);
insert into inventory (product_id, stock_qty, reserved_qty) values
  ('dddddddd-0000-4000-8000-000000000001', 20, 0),
  ('dddddddd-0000-4000-8000-000000000002', 5, 2),
  ('dddddddd-0000-4000-8000-000000000003', 10, 0),
  ('dddddddd-0000-4000-8000-000000000004', 3, 3);

-- A saved all four (milk first, so avocado is newest); B saved only milk.
insert into favorites (user_id, product_id, saved_price_cents, created_at) values
  ('aaaaaaaa-0000-4000-8000-000000000001', 'dddddddd-0000-4000-8000-000000000001', 500, now() - interval '3 days'),
  ('aaaaaaaa-0000-4000-8000-000000000001', 'dddddddd-0000-4000-8000-000000000004', 100, now() - interval '2 days'),
  ('aaaaaaaa-0000-4000-8000-000000000001', 'dddddddd-0000-4000-8000-000000000003', 100, now() - interval '1 day'),
  ('aaaaaaaa-0000-4000-8000-000000000001', 'dddddddd-0000-4000-8000-000000000002', 150, now()),
  ('bbbbbbbb-0000-4000-8000-000000000002', 'dddddddd-0000-4000-8000-000000000001', 500, now());

-- Guests cannot call it
set local role anon;
select throws_ok($$ select wishlist_to_cart() $$, '42501', null, 'anon cannot call wishlist_to_cart');
reset role;

set local role authenticated;
set local request.jwt.claims to '{"sub":"aaaaaaaa-0000-4000-8000-000000000001","role":"authenticated"}';
-- A already has 4 milk in the cart.
select set_cart_qty('dddddddd-0000-4000-8000-000000000001', 4);

select is(
  wishlist_to_cart(),
  '{"added": [{"productId": "dddddddd-0000-4000-8000-000000000002", "qty": 1}],
    "unavailable": [{"productId": "dddddddd-0000-4000-8000-000000000004", "name": "pgTAP sold out"}]}'::jsonb,
  'adds the saved product the cart lacks, names the sold-out one and skips the retired one'
);
select is(
  (select qty from cart_items where cart_id = 'c0c0c0c0-0000-4000-8000-00000000000a' and product_id = 'dddddddd-0000-4000-8000-000000000001'),
  4, 'leaves a line the cart already holds as it is'
);
select is(
  (select qty from cart_items where cart_id = 'c0c0c0c0-0000-4000-8000-00000000000a' and product_id = 'dddddddd-0000-4000-8000-000000000002'),
  1, 'adds a missing product with a quantity of 1'
);
select is(
  (select count(*)::int from cart_items where product_id in ('dddddddd-0000-4000-8000-000000000003', 'dddddddd-0000-4000-8000-000000000004')),
  0, 'nothing stored without stock or no longer sold'
);
select is(
  (select wishlist_to_cart()->'added'), '[]'::jsonb, 'a second tap adds nothing'
);
select is(
  (select count(*)::int from favorites where user_id = 'aaaaaaaa-0000-4000-8000-000000000001'),
  4, 'keeps the wishlist'
);

-- B's call reads only B's wishlist and writes only B's cart
set local request.jwt.claims to '{"sub":"bbbbbbbb-0000-4000-8000-000000000002","role":"authenticated"}';
select is(
  wishlist_to_cart(),
  '{"added": [{"productId": "dddddddd-0000-4000-8000-000000000001", "qty": 1}], "unavailable": []}'::jsonb,
  'B adds only from B''s own wishlist'
);
reset role;

select * from finish();
rollback;
