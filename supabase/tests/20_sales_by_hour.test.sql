-- FC-38: sales_by_hour counts paid, uncancelled orders by the store-clock hour they were placed,
-- today and yesterday, for admins only (US-62, ADR-052).
begin;
create extension if not exists pgtap with schema extensions;

select plan(8);

-- Only this test's orders (the seed has some of its own; the transaction rolls back).
delete from orders;

-- Fixtures (as postgres). A is a shopper, B becomes an admin.
insert into auth.users (instance_id, id, aud, role, email) values
  ('00000000-0000-0000-0000-000000000000', 'aaaaaaaa-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'a@pgtap.test'),
  ('00000000-0000-0000-0000-000000000000', 'bbbbbbbb-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'b@pgtap.test');
update profiles set role = 'admin' where id = 'bbbbbbbb-0000-4000-8000-000000000002';
insert into addresses (id, user_id, label, line1, city) values
  ('ffffffff-0000-4000-8000-00000000000a', 'aaaaaaaa-0000-4000-8000-000000000001', 'Home', '1 A St', 'Dhaka');
insert into delivery_slots (id, starts_at, ends_at, capacity, booked) values
  ('eeeeeeee-0000-4000-8000-000000000001', now() + interval '1 day', now() + interval '1 day 2 hours', 9, 0);

-- A time on the store clock, today (0) or some days back.
create function pg_temp.at(p_days_back int, p_time time) returns timestamptz language sql as $$
  select (((now() at time zone 'Asia/Dhaka')::date - p_days_back) + p_time) at time zone 'Asia/Dhaka'
$$;

insert into orders (number, user_id, address_id, slot_id, pay_method, status, subtotal_cents, total_cents, created_at) values
  ('S-1', 'aaaaaaaa-0000-4000-8000-000000000001', 'ffffffff-0000-4000-8000-00000000000a', 'eeeeeeee-0000-4000-8000-000000000001', 'cash', 'paid',            1000, 1000, pg_temp.at(0, '00:15')),
  ('S-2', 'aaaaaaaa-0000-4000-8000-000000000001', 'ffffffff-0000-4000-8000-00000000000a', 'eeeeeeee-0000-4000-8000-000000000001', 'card', 'delivered',        500,  500, pg_temp.at(0, '00:40')),
  ('S-3', 'aaaaaaaa-0000-4000-8000-000000000001', 'ffffffff-0000-4000-8000-00000000000a', 'eeeeeeee-0000-4000-8000-000000000001', 'cash', 'cancelled',        999,  999, pg_temp.at(0, '00:50')),
  ('S-4', 'aaaaaaaa-0000-4000-8000-000000000001', 'ffffffff-0000-4000-8000-00000000000a', 'eeeeeeee-0000-4000-8000-000000000001', 'card', 'pending_payment',  888,  888, pg_temp.at(0, '00:55')),
  ('S-5', 'aaaaaaaa-0000-4000-8000-000000000001', 'ffffffff-0000-4000-8000-00000000000a', 'eeeeeeee-0000-4000-8000-000000000001', 'cash', 'picking',          700,  700, pg_temp.at(1, '00:30')),
  ('S-6', 'aaaaaaaa-0000-4000-8000-000000000001', 'ffffffff-0000-4000-8000-00000000000a', 'eeeeeeee-0000-4000-8000-000000000001', 'cash', 'delivered',        300,  300, pg_temp.at(1, '23:59')),
  ('S-7', 'aaaaaaaa-0000-4000-8000-000000000001', 'ffffffff-0000-4000-8000-00000000000a', 'eeeeeeee-0000-4000-8000-000000000001', 'cash', 'delivered',        400,  400, pg_temp.at(2, '00:30'));

set local role anon;
select throws_ok($$ select sales_by_hour() $$, '42501', null, 'anon cannot read sales');
reset role;

set local role authenticated;
set local request.jwt.claims to '{"sub":"aaaaaaaa-0000-4000-8000-000000000001","role":"authenticated"}';
select throws_ok($$ select sales_by_hour() $$, '42501', 'not_admin', 'a shopper cannot read sales');

set local request.jwt.claims to '{"sub":"bbbbbbbb-0000-4000-8000-000000000002","role":"authenticated"}';
select is(
  sales_by_hour()->>'day',
  to_char((now() at time zone 'Asia/Dhaka')::date, 'YYYY-MM-DD'),
  'the day is today on the store clock');
select is(
  (sales_by_hour()->>'currentHour')::int,
  extract(hour from now() at time zone 'Asia/Dhaka')::int,
  'with the hour it is now there');
select is(
  (select array_agg((h->>'hour')::int) from jsonb_array_elements(sales_by_hour()->'hours') h),
  (select array_agg(n) from generate_series(0, 23) n),
  'every hour of the day, in order, quiet ones included');
select is(
  sales_by_hour()->'hours'->0,
  '{"hour": 0, "orders": 2, "revenueCents": 1500, "ordersYesterday": 1, "revenueCentsYesterday": 700}'::jsonb,
  'paid and delivered count; cancelled and unpaid do not; yesterday is beside today');
select is(
  sales_by_hour()->'hours'->23,
  '{"hour": 23, "orders": 0, "revenueCents": 0, "ordersYesterday": 1, "revenueCentsYesterday": 300}'::jsonb,
  'an order counts in the store-clock hour it was placed');
select is(
  (select sum((h->>'revenueCents')::int + (h->>'revenueCentsYesterday')::int)::int
     from jsonb_array_elements(sales_by_hour()->'hours') h),
  2500,
  'orders from before yesterday are left out');
reset role;

select * from finish();
rollback;
