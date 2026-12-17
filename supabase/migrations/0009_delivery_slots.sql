-- FreshCart 0009: delivery slots that stay current (FC-24, ADR-036).
-- The seed wrote one week of slots on the day it ran, so a hosted project ran out of them a week
-- later. ensure_delivery_slots() tops up the coming week and a daily pg_cron job runs it, so
-- the slot picker always has seven days to offer.
-- Slots follow the store's clock, not UTC: the demo delivers in Dhaka, six two-hour slots a day
-- from 08:00 to 20:00 local time. slots_for_day() returns one local day's slots that have not
-- started yet, the same rule place_order books by (0003).

-- The store's time zone, in one place for the generator and the reader.
create or replace function store_time_zone() returns text
language sql immutable parallel safe set search_path = public as $$ select 'Asia/Dhaka' $$;
revoke execute on function store_time_zone() from public;
grant execute on function store_time_zone() to anon, authenticated;

-- A slot is one start time per zone, so the generator can run any number of times.
create unique index delivery_slots_zone_start_key on delivery_slots(zone, starts_at);

-- Adds whatever is missing of the next p_days local days (today first) and returns how many
-- slots it added. Capacity varies from 4 to 10 by date and hour, like the seed did.
-- Security definer because shoppers may not write delivery_slots; only the owner and the cron
-- job may call it.
create or replace function ensure_delivery_slots(p_days int default 7) returns int
language plpgsql security definer set search_path = public as $$
declare
  v_today date := (now() at time zone store_time_zone())::date;
  v_added int;
begin
  if p_days is null or p_days not between 1 and 31 then
    raise exception 'invalid_days' using errcode = '22023';
  end if;
  insert into delivery_slots (starts_at, ends_at, capacity)
  select (d + make_interval(hours => 8 + 2 * s)) at time zone store_time_zone(),
         (d + make_interval(hours => 10 + 2 * s)) at time zone store_time_zone(),
         4 + ((extract(doy from d)::int * 7 + s * 3) % 7)
  from generate_series(v_today::timestamp, (v_today + p_days - 1)::timestamp, interval '1 day') as d,
       generate_series(0, 5) as s
  on conflict (zone, starts_at) do nothing;
  get diagnostics v_added = row_count;
  return v_added;
end $$;

revoke execute on function ensure_delivery_slots(int) from public, anon, authenticated;

-- One local day's slots that can still be booked, earliest first. Full slots are included, so
-- the app can show them as Full (US-31). Security invoker: the "read slots" policy applies.
create or replace function slots_for_day(p_day date) returns setof delivery_slots
language sql stable security invoker set search_path = public as $$
  select * from delivery_slots
  where starts_at >= p_day::timestamp at time zone store_time_zone()
    and starts_at < (p_day + 1)::timestamp at time zone store_time_zone()
    and starts_at > now()
  order by starts_at, zone
$$;

revoke execute on function slots_for_day(date) from public;
grant execute on function slots_for_day(date) to anon, authenticated;

-- Seeded slots still ahead were laid out in UTC (02:00 to 02:00 next day in Dhaka). Drop the
-- unbooked ones off the local grid; a booked slot, or one an order refers to, stays.
delete from delivery_slots s
where s.starts_at > now()
  and s.booked = 0
  and not exists (select 1 from orders o where o.slot_id = s.id)
  and (extract(hour from s.starts_at at time zone store_time_zone()) not in (8, 10, 12, 14, 16, 18)
       or date_trunc('hour', s.starts_at) <> s.starts_at);

select ensure_delivery_slots();

-- Daily at 00:05 in Dhaka (18:05 UTC). Scheduling under the same name replaces the job.
create extension if not exists pg_cron with schema pg_catalog;
select cron.schedule('ensure-delivery-slots', '5 18 * * *', 'select public.ensure_delivery_slots()');
