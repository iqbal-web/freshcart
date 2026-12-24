-- FC-37: create_product makes a product and its stock row for admins only, with a unique slug
-- made from the name; product-images is a public bucket only admins write to (ADR-051).
begin;
create extension if not exists pgtap with schema extensions;

select plan(14);

-- Fixtures (as postgres). A is a shopper, B becomes an admin.
insert into auth.users (instance_id, id, aud, role, email) values
  ('00000000-0000-0000-0000-000000000000', 'aaaaaaaa-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'a@pgtap.test'),
  ('00000000-0000-0000-0000-000000000000', 'bbbbbbbb-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'b@pgtap.test');
update profiles set role = 'admin' where id = 'bbbbbbbb-0000-4000-8000-000000000002';
insert into categories (id, name, slug) values ('cccccccc-0000-4000-8000-000000000001', 'pgTAP', 'pgtap-cat');
create temp table made (n int, id uuid) on commit drop;
grant all on made to authenticated;

-- The bucket
select is(
  (select row(public, file_size_limit, allowed_mime_types)::text from storage.buckets where id = 'product-images'),
  row(true, 2097152::bigint, array['image/jpeg', 'image/png', 'image/webp'])::text,
  'product-images is public, 2 MB at most, JPEG, PNG or WebP');

-- Callers
set local role anon;
select throws_ok(
  $$ select create_product('cccccccc-0000-4000-8000-000000000001', 'Pears', '1 kg', 300) $$,
  '42501', null, 'anon cannot create products');
reset role;

set local role authenticated;
set local request.jwt.claims to '{"sub":"aaaaaaaa-0000-4000-8000-000000000001","role":"authenticated"}';
select throws_ok(
  $$ select create_product('cccccccc-0000-4000-8000-000000000001', 'Pears', '1 kg', 300) $$,
  '42501', 'not_admin', 'a shopper cannot create products');
select throws_ok(
  $$ insert into storage.objects (bucket_id, name) values ('product-images', 'x/shopper.jpg') $$,
  '42501', null, 'a shopper cannot upload product images');

-- As the admin
set local request.jwt.claims to '{"sub":"bbbbbbbb-0000-4000-8000-000000000002","role":"authenticated"}';
insert into made select 1, create_product(
  'cccccccc-0000-4000-8000-000000000001', '  pgTAP Crunchy Pears! ', ' 1 kg ', 300, 350, '  ', false);
select is(
  (select row(name, slug, unit, price_cents, compare_at_cents, description, is_active)::text
     from products where id = (select id from made where n = 1)),
  row('pgTAP Crunchy Pears', 'pgtap-crunchy-pears', '1 kg', 300, 350, null::text, false)::text,
  'the product is saved trimmed, with a slug from its name and no empty description');
select is(
  (select row(stock_qty, reserved_qty)::text from inventory where product_id = (select id from made where n = 1)),
  row(0, 0)::text,
  'and it starts with a stock row at 0');
insert into made select 2, create_product('cccccccc-0000-4000-8000-000000000001', 'pgTAP crunchy pears', '500 g', 200);
insert into made select 3, create_product('cccccccc-0000-4000-8000-000000000001', 'pgTAP Crunchy-Pears', '2 kg', 500);
select is(
  (select array_agg(p.slug order by m.n) from made m join products p on p.id = m.id),
  array['pgtap-crunchy-pears', 'pgtap-crunchy-pears-2', 'pgtap-crunchy-pears-3'],
  'a taken slug gets a number');
select is(
  (select is_active from products where id = (select id from made where n = 2)), true,
  'products are shown by default');
select throws_ok(
  $$ select create_product('cccccccc-0000-4000-8000-0000000000ff', 'Pears', '1 kg', 300) $$,
  'P0002', 'category_not_found', 'an unknown category');
select throws_ok(
  $$ select create_product('cccccccc-0000-4000-8000-000000000001', '   ', '1 kg', 300) $$,
  '22023', 'invalid_product', 'a blank name');
select throws_ok(
  $$ select create_product('cccccccc-0000-4000-8000-000000000001', 'Pears', '1 kg', 300, 300) $$,
  '23514', null, 'a compare-at price must be above the price');
select throws_ok(
  $$ select create_product('cccccccc-0000-4000-8000-000000000001', 'Pears', '1 kg', -1) $$,
  '23514', null, 'a negative price');
select lives_ok(
  $$ insert into storage.objects (bucket_id, name) values ('product-images', 'x/admin.jpg') $$,
  'an admin can upload product images');
select lives_ok(
  $$ update products set name = 'pgTAP Pears' where id = (select id from made where n = 3) $$,
  'an admin edits a product with a plain update');
reset role;

select * from finish();
rollback;
