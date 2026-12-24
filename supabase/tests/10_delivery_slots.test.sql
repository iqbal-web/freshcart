-- FC-24: ensure_delivery_slots fills the coming week on Dhaka's clock and can run again without
-- duplicates; only the owner (and its cron job) may run it; slots_for_day returns one local
-- day's slots that have not started, full ones included, to anyone.
begin;
create extension if not exists pgtap with schema extensions;

select plan(15);

-- Start from an empty week: drop the generated slots no order refers to.
delete from delivery_slots s
where s.starts_at >= (now() at time zone 'Asia/Dhaka')::date::timestamp at time zone 'Asia/Dhaka'
  and not exists (select 1 from orders o where o.slot_id = s.id);

create temp table week as
select d::date as day
from generate_series((now() at time zone 'Asia/Dhaka')::date::timestamp,
                     (now() at time zone 'Asia/Dhaka')::date::timestamp + interval '6 days',
                     interval '1 day') as d;
grant select on week to anon, authenticated;

-- The slots of the coming week that are on the store's grid, by local day and hour.
create temp view grid as
select (s.starts_at at time zone 'Asia/Dhaka')::date as day,
       extract(hour from s.starts_at at time zone 'Asia/Dhaka')::int as hour,
       s.ends_at - s.starts_at as length, s.capacity, s.booked
from delivery_slots s
where (s.starts_at at time zone 'Asia/Dhaka')::date in (select day from week)
  and not exists (select 1 from orders o where o.slot_id = s.id);

select is(store_time_zone(), 'Asia/Dhaka', 'the store keeps Dhaka time');

select cmp_ok(ensure_delivery_slots(), '>=', 1, 'the generator adds the missing slots');
select is((select count(*)::int from grid), 42, 'seven days of six slots');
select results_eq(
  $$ select distinct hour from grid order by hour $$,
  $$ values (8), (10), (12), (14), (16), (18) $$,
  'two-hour slots from 08:00 to 20:00 local time'
);
select is((select count(distinct day)::int from grid), 7, 'today and the next six days');
select ok((select bool_and(length = interval '2 hours') from grid), 'every slot lasts two hours');
select ok((select bool_and(capacity between 4 and 10 and booked = 0) from grid),
  'capacity 4 to 10, nothing booked');

select is(ensure_delivery_slots(), 0, 'running it again adds nothing');
select throws_ok(
  $$ select ensure_delivery_slots(0) $$,
  '22023', 'invalid_days', 'the number of days is checked'
);
select throws_ok(
  $$ insert into delivery_slots (starts_at, ends_at, capacity)
     select starts_at, ends_at, 5 from delivery_slots where starts_at > now() limit 1 $$,
  '23505', null, 'a zone cannot have two slots starting together'
);

select isnt_empty(
  $$ select 1 from cron.job where jobname = 'ensure-delivery-slots' and schedule = '5 18 * * *' $$,
  'a daily job keeps the slots coming'
);

-- Test slots 40 days out: one at 23:00 UTC belongs to the next day in Dhaka (05:00), one full.
insert into delivery_slots (id, starts_at, ends_at, capacity, booked) values
  ('eeeeeeee-0000-4000-8000-0000000000d1',
   ((now() at time zone 'UTC')::date + interval '40 days 23 hours') at time zone 'UTC',
   ((now() at time zone 'UTC')::date + interval '41 days 1 hour') at time zone 'UTC', 5, 0),
  ('eeeeeeee-0000-4000-8000-0000000000d2',
   ((now() at time zone 'UTC')::date + interval '41 days 3 hours') at time zone 'UTC',
   ((now() at time zone 'UTC')::date + interval '41 days 5 hours') at time zone 'UTC', 4, 4);

set local role anon;
select throws_ok(
  $$ select ensure_delivery_slots() $$,
  '42501', null, 'anon cannot run the generator'
);
select results_eq(
  $$ select id, capacity - booked from slots_for_day((now() at time zone 'UTC')::date + 41) $$,
  $$ values ('eeeeeeee-0000-4000-8000-0000000000d1'::uuid, 5),
            ('eeeeeeee-0000-4000-8000-0000000000d2'::uuid, 0) $$,
  'a day is the local day, earliest first, full slots included'
);
reset role;

set local role authenticated;
set local request.jwt.claims to '{"sub":"aaaaaaaa-0000-4000-8000-000000000001","role":"authenticated"}';
select throws_ok(
  $$ select ensure_delivery_slots() $$,
  '42501', null, 'a shopper cannot run the generator'
);
select is(
  (select count(*)::int from slots_for_day((select min(day) from week))),
  (select count(*)::int from delivery_slots s
   where (s.starts_at at time zone 'Asia/Dhaka')::date = (select min(day) from week)
     and s.starts_at > now()),
  'today lists only the slots that have not started'
);
reset role;

select * from finish();
rollback;
