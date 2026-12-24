-- FreshCart 0010: place_order v2 (FC-25, ADR-037).
-- 1. Idempotent. The app sends a request id with each checkout attempt and reuses it when it
--    retries, so a timeout after the order was written cannot place a second one: the same id
--    returns the order it already placed. The shopper's cart row is locked first, so two
--    attempts at once (double tap, two devices) take turns instead of racing.
-- 2. Machine-readable errors. The message is the error code alone; out_of_stock lists the
--    products as a JSON array in DETAIL, since a product name may contain a comma.
-- Otherwise unchanged from 0003 (ADR-019): same checks, order, totals and first event.

alter table orders add column request_id uuid;
create unique index orders_user_request_key on orders(user_id, request_id);

drop function place_order(uuid, uuid, text, pay_method);

-- The coupon comes last with a default, so the generated client types let callers omit it.
create or replace function place_order(
  p_address_id uuid,
  p_slot_id uuid,
  p_pay pay_method,
  p_request_id uuid,
  p_coupon text default null
) returns table(order_id uuid, order_number text, total_cents int)
language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid();
  v_cart uuid;
  v_sub int;
  v_disc int := 0;
  v_fee int;
  v_order uuid;
  v_num text;
  v_short jsonb;
  v_code text := nullif(upper(btrim(coalesce(p_coupon, ''))), '');
  c coupons%rowtype;
begin
  if v_user is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if p_request_id is null or p_pay is null then
    raise exception 'invalid_request' using errcode = '22023';
  end if;

  -- One checkout per shopper at a time; a retry waits here for the attempt it repeats.
  select id into v_cart from carts where user_id = v_user for update;

  -- Seen this request before: return the order it placed.
  return query
    select o.id, o.number, o.total_cents from orders o
    where o.user_id = v_user and o.request_id = p_request_id;
  if found then return; end if;

  if not exists(select 1 from cart_items where cart_id = v_cart) then
    raise exception 'cart_empty';
  end if;

  if not exists(select 1 from addresses where id = p_address_id and user_id = v_user) then
    raise exception 'address_invalid';
  end if;

  -- Lock stock rows (only those: `of i`) in a stable order to avoid deadlocks
  perform 1 from inventory i join cart_items ci on ci.product_id = i.product_id
    where ci.cart_id = v_cart order by i.product_id for update of i;

  -- A product with no inventory row, or an inactive one, counts as out of stock
  select jsonb_agg(p.name order by p.name) into v_short
  from cart_items ci
  join products p on p.id = ci.product_id
  left join inventory i on i.product_id = ci.product_id
  where ci.cart_id = v_cart
    and (i.product_id is null or not p.is_active or (i.stock_qty - i.reserved_qty) < ci.qty);
  if v_short is not null then
    raise exception 'out_of_stock' using detail = v_short::text;
  end if;

  -- Book slot
  update delivery_slots set booked = booked + 1
    where id = p_slot_id and booked < capacity and starts_at > now();
  if not found then raise exception 'slot_unavailable'; end if;

  select sum(p.price_cents * ci.qty) into v_sub
  from cart_items ci join products p on p.id = ci.product_id where ci.cart_id = v_cart;

  if v_code is not null then
    select * into c from coupons where code = v_code for update;
    if not found or (c.expires_at is not null and c.expires_at < now())
       or (c.max_uses is not null and c.used_count >= c.max_uses)
       or v_sub < c.min_order_cents then
      raise exception 'coupon_invalid';
    end if;
    v_disc := case c.type when 'percent' then (v_sub * c.value) / 100 else least(c.value, v_sub) end;
    update coupons set used_count = used_count + 1 where code = c.code;
  end if;

  v_fee := case when v_sub >= 3500 then 0 else 299 end;
  v_num := 'FC-' || nextval('order_number_seq');

  insert into orders(number,user_id,address_id,slot_id,coupon_code,pay_method,
                     status,subtotal_cents,discount_cents,delivery_fee_cents,total_cents,request_id)
  values (v_num,v_user,p_address_id,p_slot_id,v_code,p_pay,
          case when p_pay = 'cash' then 'paid'::order_status else 'pending_payment' end,
          v_sub,v_disc,v_fee,v_sub - v_disc + v_fee,p_request_id)
  returning id into v_order;

  insert into order_items(order_id,product_id,name_snapshot,unit_snapshot,unit_price_cents,qty)
  select v_order, p.id, p.name, p.unit, p.price_cents, ci.qty
  from cart_items ci join products p on p.id = ci.product_id where ci.cart_id = v_cart;

  update inventory i set reserved_qty = reserved_qty + ci.qty, updated_at = now()
  from cart_items ci where ci.cart_id = v_cart and ci.product_id = i.product_id;

  -- The first event matches the order's real starting status (cash orders start as paid)
  insert into order_events(order_id,status)
  values (v_order, case when p_pay = 'cash' then 'paid'::order_status else 'pending_payment' end);
  delete from cart_items where cart_id = v_cart;

  return query select v_order, v_num, v_sub - v_disc + v_fee;
end $$;

revoke execute on function place_order(uuid, uuid, pay_method, uuid, text) from public, anon;
grant execute on function place_order(uuid, uuid, pay_method, uuid, text) to authenticated;
