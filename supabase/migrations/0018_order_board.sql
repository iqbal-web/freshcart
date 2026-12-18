-- FreshCart 0018: the admin orders board (FC-35, US-60, ADR-049).
--   order_board()  the orders a manager works on, one row per card: paid, picking and out for
--                  delivery, plus orders delivered in the last 24 hours.
--   move_order()   moves one order a step forward and writes its order_events row in the same
--                  transaction, so the shopper's timeline and push (0013) never miss a move.
-- Both are admin only and security invoker: RLS ("read orders", "admin update orders",
-- "admin insert events") still decides what the caller can read and write.

create or replace function order_board() returns jsonb
language plpgsql stable security invoker set search_path = public as $$
begin
  if not (select private.is_admin(auth.uid())) then
    raise exception 'not_admin' using errcode = '42501';
  end if;

  return coalesce((
    select jsonb_agg(card order by slot_start, created_at)
    from (
      select jsonb_build_object(
        'id', o.id,
        'number', o.number,
        'status', o.status,
        'customerName', p.full_name,
        'itemCount', (select coalesce(sum(oi.qty), 0) from order_items oi where oi.order_id = o.id),
        'totalCents', o.total_cents,
        'payMethod', o.pay_method,
        'slotStartsAt', s.starts_at,
        'slotEndsAt', s.ends_at,
        'createdAt', o.created_at,
        'movedAt', e.moved_at
      ) as card,
      s.starts_at as slot_start,
      o.created_at
      from orders o
      join delivery_slots s on s.id = o.slot_id
      left join profiles p on p.id = o.user_id
      left join lateral (
        select max(created_at) as moved_at from order_events where order_id = o.id
      ) e on true
      where o.status in ('paid', 'picking', 'out_for_delivery')
         or (o.status = 'delivered' and e.moved_at > now() - interval '24 hours')
    ) cards
  ), '[]'::jsonb);
end $$;

-- p_from is the status the manager saw. If the order has moved since (another manager, the
-- rider), nothing changes and 'stale_status' says to refresh, rather than skipping a step.
create or replace function move_order(p_order uuid, p_from order_status, p_to order_status)
returns void
language plpgsql security invoker set search_path = public as $$
begin
  if not (select private.is_admin(auth.uid())) then
    raise exception 'not_admin' using errcode = '42501';
  end if;

  if not (
    (p_from = 'paid'             and p_to = 'picking') or
    (p_from = 'picking'          and p_to = 'out_for_delivery') or
    (p_from = 'out_for_delivery' and p_to = 'delivered')
  ) then
    raise exception 'invalid_transition' using errcode = '22023';
  end if;

  update orders set status = p_to where id = p_order and status = p_from;
  if not found then
    if exists (select 1 from orders where id = p_order) then
      raise exception 'stale_status' using errcode = '40001';
    end if;
    raise exception 'order_not_found' using errcode = 'P0002';
  end if;

  insert into order_events (order_id, status) values (p_order, p_to);
end $$;

revoke execute on function order_board() from public, anon;
grant execute on function order_board() to authenticated;
revoke execute on function move_order(uuid, order_status, order_status) from public, anon;
grant execute on function move_order(uuid, order_status, order_status) to authenticated;
