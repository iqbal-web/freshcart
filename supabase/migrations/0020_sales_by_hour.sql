-- FC-38: today's sales by hour for the admin Overview (US-62, ADR-052).
--   sales_by_hour()  for each hour of the store's day (Asia/Dhaka, store_time_zone()), the
--                    orders placed and their revenue, today and yesterday. An order counts once
--                    it is paid (cash orders are paid when placed) and is not cancelled.
-- Admin only and security invoker: the admin's RLS ("read orders") decides what is counted.

create or replace function sales_by_hour() returns jsonb
language plpgsql stable security invoker set search_path = public as $$
declare
  v_tz text := store_time_zone();
  v_now timestamp := now() at time zone v_tz;
  v_today date := v_now::date;
begin
  if not (select private.is_admin(auth.uid())) then
    raise exception 'not_admin' using errcode = '42501';
  end if;

  return jsonb_build_object(
    'day', to_char(v_today, 'YYYY-MM-DD'),
    'currentHour', extract(hour from v_now)::int,
    'hours', (
      select jsonb_agg(per_hour.card order by per_hour.hour)
      from (
        select h.hour, jsonb_build_object(
          'hour', h.hour,
          'orders', count(o.total_cents) filter (where o.day = v_today),
          'revenueCents', coalesce(sum(o.total_cents) filter (where o.day = v_today), 0),
          'ordersYesterday', count(o.total_cents) filter (where o.day = v_today - 1),
          'revenueCentsYesterday', coalesce(sum(o.total_cents) filter (where o.day = v_today - 1), 0)
        ) as card
        from generate_series(0, 23) as h(hour)
        left join (
          select extract(hour from created_at at time zone v_tz)::int as hour,
                 (created_at at time zone v_tz)::date as day,
                 total_cents
          from orders
          where status not in ('pending_payment', 'cancelled')
            and created_at >= (v_today - 1)::timestamp at time zone v_tz
            and created_at < (v_today + 1)::timestamp at time zone v_tz
        ) o on o.hour = h.hour
        group by h.hour
      ) per_hour
    )
  );
end $$;

revoke execute on function sales_by_hour() from public, anon;
grant execute on function sales_by_hour() to authenticated;
