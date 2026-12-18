-- FC-32: account_summary counts the caller's own orders, sums coupon savings on orders not
-- cancelled, names the newest order not cancelled, and ignores other users' orders even for an
-- admin (US-50, ADR-045).
begin;
create extension if not exists pgtap with schema extensions;

select plan(5);

-- Fixtures (as postgres)
insert into auth.users (instance_id, id, aud, role, email) values
  ('00000000-0000-0000-0000-000000000000', 'aaaaaaaa-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'a@pgtap.test'),
  ('00000000-0000-0000-0000-000000000000', 'bbbbbbbb-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'b@pgtap.test');
insert into addresses (id, user_id, label, line1, city) values
  ('ffffffff-0000-4000-8000-00000000000a', 'aaaaaaaa-0000-4000-8000-000000000001', 'Home', '1 A St', 'Dhaka');
insert into delivery_slots (id, starts_at, ends_at, capacity, booked) values
  ('eeeeeeee-0000-4000-8000-000000000001', now() - interval '2 days', now() - interval '47 hours', 5, 3);

-- A: a delivered order (saved 150), an older paid one (saved 50) and a newer cancelled one (saved 999).
insert into orders (id, number, user_id, address_id, slot_id, pay_method, status, subtotal_cents, discount_cents, total_cents, created_at) values
  ('99999999-0000-4000-8000-000000000001', 'PGTAP-1', 'aaaaaaaa-0000-4000-8000-000000000001', 'ffffffff-0000-4000-8000-00000000000a', 'eeeeeeee-0000-4000-8000-000000000001', 'cash', 'paid', 1000, 50, 950, now() - interval '3 days'),
  ('99999999-0000-4000-8000-000000000002', 'PGTAP-2', 'aaaaaaaa-0000-4000-8000-000000000001', 'ffffffff-0000-4000-8000-00000000000a', 'eeeeeeee-0000-4000-8000-000000000001', 'cash', 'delivered', 1500, 150, 1350, now() - interval '2 days'),
  ('99999999-0000-4000-8000-000000000003', 'PGTAP-3', 'aaaaaaaa-0000-4000-8000-000000000001', 'ffffffff-0000-4000-8000-00000000000a', 'eeeeeeee-0000-4000-8000-000000000001', 'cash', 'cancelled', 2000, 999, 1001, now() - interval '1 day');

set local role anon;
select throws_ok($$ select account_summary() $$, '42501', null, 'anon cannot call account_summary');
reset role;

set local role authenticated;
set local request.jwt.claims to '{"sub":"aaaaaaaa-0000-4000-8000-000000000001","role":"authenticated"}';
select is(
  account_summary(),
  '{"orderCount": 3, "savedCents": 200, "lastOrderId": "99999999-0000-4000-8000-000000000002"}'::jsonb,
  'counts every order, sums savings and names the newest order not cancelled'
);

-- B has no orders
set local request.jwt.claims to '{"sub":"bbbbbbbb-0000-4000-8000-000000000002","role":"authenticated"}';
select is(
  account_summary(),
  '{"orderCount": 0, "savedCents": 0, "lastOrderId": null}'::jsonb,
  'a new account has nothing yet'
);
reset role;

-- An admin, who can read every order, still sees only their own numbers
set local request.jwt.claims to '{}';
update profiles set role = 'admin' where id = 'bbbbbbbb-0000-4000-8000-000000000002';
set local request.jwt.claims to '{"sub":"bbbbbbbb-0000-4000-8000-000000000002","role":"authenticated"}';
set local role authenticated;
select is(
  (select account_summary()->'orderCount'), '0'::jsonb, 'an admin does not count other users'' orders'
);
select is(
  (select account_summary()->'lastOrderId'), 'null'::jsonb, 'an admin gets no one else''s order for Buy again'
);
reset role;

select * from finish();
rollback;
