-- FC-32: update_address changes an unused address in place and saves a used one as a new row,
-- archiving the old so its order keeps the text; delete_address removes an unused address,
-- archives a used one, and moves the default to the oldest left; archived addresses cannot be
-- ordered to; other users' addresses are refused (ADR-046).
begin;
create extension if not exists pgtap with schema extensions;

select plan(16);

-- Fixtures (as postgres)
insert into auth.users (instance_id, id, aud, role, email) values
  ('00000000-0000-0000-0000-000000000000', 'aaaaaaaa-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'a@pgtap.test'),
  ('00000000-0000-0000-0000-000000000000', 'bbbbbbbb-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'b@pgtap.test');
-- A: Home (default, used by an order), then Work and Flat (unused).
insert into addresses (id, user_id, label, line1, city, is_default, created_at) values
  ('eeeeeeee-0000-4000-8000-0000000000a1', 'aaaaaaaa-0000-4000-8000-000000000001', 'Home', '1 Old Road', 'Dhaka', true, now() - interval '3 days'),
  ('eeeeeeee-0000-4000-8000-0000000000a2', 'aaaaaaaa-0000-4000-8000-000000000001', 'Work', '2 Office Road', 'Dhaka', false, now() - interval '2 days'),
  ('eeeeeeee-0000-4000-8000-0000000000a3', 'aaaaaaaa-0000-4000-8000-000000000001', 'Flat', '3 Lake Road', 'Dhaka', false, now() - interval '1 day');
insert into delivery_slots (id, starts_at, ends_at, capacity, booked) values
  ('dddddddd-0000-4000-8000-000000000001', now() - interval '2 days', now() - interval '47 hours', 5, 2);
insert into orders (id, number, user_id, address_id, slot_id, pay_method, status, subtotal_cents, total_cents) values
  ('99999999-0000-4000-8000-000000000001', 'PGTAP-1', 'aaaaaaaa-0000-4000-8000-000000000001', 'eeeeeeee-0000-4000-8000-0000000000a1', 'dddddddd-0000-4000-8000-000000000001', 'cash', 'delivered', 500, 500);

set local role anon;
select throws_ok(
  $$ select update_address('eeeeeeee-0000-4000-8000-0000000000a2', 'Work', '2 Road', 'Dhaka') $$,
  '42501', null, 'anon cannot call update_address'
);
select throws_ok(
  $$ select delete_address('eeeeeeee-0000-4000-8000-0000000000a2') $$,
  '42501', null, 'anon cannot call delete_address'
);
reset role;

set local role authenticated;
set local request.jwt.claims to '{"sub":"aaaaaaaa-0000-4000-8000-000000000001","role":"authenticated"}';

-- Unused: changed in place.
select is(
  (select (update_address('eeeeeeee-0000-4000-8000-0000000000a2', ' Office ', '2 New Office Road', 'Dhaka')).id),
  'eeeeeeee-0000-4000-8000-0000000000a2'::uuid,
  'an unused address keeps its id'
);
select is(
  (select label from addresses where id = 'eeeeeeee-0000-4000-8000-0000000000a2'),
  'Office', 'and takes the trimmed new values'
);

-- Used by an order: saved as a new default row, the old one archived.
select isnt(
  (select (update_address('eeeeeeee-0000-4000-8000-0000000000a1', 'Home', '9 New Road', 'Dhaka', p_lat => 23.8, p_lng => 90.4)).id),
  'eeeeeeee-0000-4000-8000-0000000000a1'::uuid,
  'a used address is saved as a new row'
);
select is(
  (select line1 || ' ' || is_default::text from addresses where user_id = 'aaaaaaaa-0000-4000-8000-000000000001' and label = 'Home' and archived_at is null),
  '9 New Road true', 'the new row has the edit and the default'
);
select is(
  (select a.line1 || ' ' || (a.archived_at is not null)::text || ' ' || a.is_default::text
     from orders o join addresses a on a.id = o.address_id
     where o.id = '99999999-0000-4000-8000-000000000001'),
  '1 Old Road true false', 'the order keeps the address it went to, archived and not default'
);
select throws_ok(
  $$ select update_address('eeeeeeee-0000-4000-8000-0000000000a1', 'Home', '1 Road', 'Dhaka') $$,
  'address_invalid', 'an archived address cannot be edited'
);
select throws_ok(
  $$ select update_address('eeeeeeee-0000-4000-8000-0000000000a2', 'Office', '', 'Dhaka') $$,
  'invalid_address', 'refuses an empty street'
);

-- Delete the default (unused): gone, and the oldest left becomes the default.
select delete_address(
  (select id from addresses where user_id = 'aaaaaaaa-0000-4000-8000-000000000001' and label = 'Home' and archived_at is null)
);
select is(
  (select array_agg(label order by created_at) from addresses where user_id = 'aaaaaaaa-0000-4000-8000-000000000001' and archived_at is null),
  array['Office', 'Flat'], 'an unused address is removed'
);
select is(
  (select label from addresses where user_id = 'aaaaaaaa-0000-4000-8000-000000000001' and is_default),
  'Office', 'the oldest address left becomes the default'
);

-- B cannot touch A's addresses.
set local request.jwt.claims to '{"sub":"bbbbbbbb-0000-4000-8000-000000000002","role":"authenticated"}';
select throws_ok(
  $$ select delete_address('eeeeeeee-0000-4000-8000-0000000000a3') $$,
  'address_invalid', 'refuses someone else''s address'
);
select throws_ok(
  $$ select update_address('eeeeeeee-0000-4000-8000-0000000000a3', 'Mine', '1 Road', 'Dhaka') $$,
  'address_invalid', 'cannot edit someone else''s address'
);
reset role;

-- A used address deleted: archived, not removed.
insert into orders (id, number, user_id, address_id, slot_id, pay_method, status, subtotal_cents, total_cents) values
  ('99999999-0000-4000-8000-000000000002', 'PGTAP-2', 'aaaaaaaa-0000-4000-8000-000000000001', 'eeeeeeee-0000-4000-8000-0000000000a3', 'dddddddd-0000-4000-8000-000000000001', 'cash', 'delivered', 500, 500);
set local role authenticated;
set local request.jwt.claims to '{"sub":"aaaaaaaa-0000-4000-8000-000000000001","role":"authenticated"}';
select delete_address('eeeeeeee-0000-4000-8000-0000000000a3');
select is(
  (select (archived_at is not null)::text from addresses where id = 'eeeeeeee-0000-4000-8000-0000000000a3'),
  'true', 'a used address is archived, so its order still shows it'
);
select is(
  (select count(*)::int from addresses where user_id = 'aaaaaaaa-0000-4000-8000-000000000001' and archived_at is null),
  1, 'and leaves the list'
);
reset role;

-- No new order to an archived address.
select throws_ok(
  $$ insert into orders (number, user_id, address_id, slot_id, pay_method, subtotal_cents, total_cents)
     values ('PGTAP-3', 'aaaaaaaa-0000-4000-8000-000000000001', 'eeeeeeee-0000-4000-8000-0000000000a3', 'dddddddd-0000-4000-8000-000000000001', 'cash', 500, 500) $$,
  'address_invalid', 'an archived address cannot be ordered to'
);

select * from finish();
rollback;
