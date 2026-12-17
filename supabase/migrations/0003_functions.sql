-- FreshCart 0003: signup trigger, checkout, order-status effects and realtime.
-- Source of truth: docs/03-data-schema.md. Deviations are explained in ADR-019.

-- New auth user → profile + cart
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles(id) values (new.id);
  insert into carts(user_id) values (new.id);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

create sequence order_number_seq start 1000;

-- Atomic checkout. Called by the place-order Edge Function with the user's JWT.
create or replace function place_order(
  p_address_id uuid, p_slot_id uuid, p_coupon text, p_pay pay_method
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
  v_short text;
  c coupons%rowtype;
begin
  if v_user is null then raise exception 'not_authenticated'; end if;

  select id into v_cart from carts where user_id = v_user;
  if not exists(select 1 from cart_items where cart_id = v_cart) then
    raise exception 'cart_empty';
  end if;

  if not exists(select 1 from addresses where id = p_address_id and user_id = v_user) then
    raise exception 'address_invalid';
  end if;

  -- Lock stock rows (only those: `of i`) in a stable order to avoid deadlocks
  perform 1 from inventory i join cart_items ci on ci.product_id = i.product_id
    where ci.cart_id = v_cart order by i.product_id for update of i;

  -- A product with no inventory row counts as out of stock
  select string_agg(p.name, ', ' order by p.name) into v_short
  from cart_items ci
  join products p on p.id = ci.product_id
  left join inventory i on i.product_id = ci.product_id
  where ci.cart_id = v_cart
    and (i.product_id is null or not p.is_active or (i.stock_qty - i.reserved_qty) < ci.qty);
  if v_short is not null then raise exception 'out_of_stock: %', v_short; end if;

  -- Book slot
  update delivery_slots set booked = booked + 1
    where id = p_slot_id and booked < capacity and starts_at > now();
  if not found then raise exception 'slot_unavailable'; end if;

  select sum(p.price_cents * ci.qty) into v_sub
  from cart_items ci join products p on p.id = ci.product_id where ci.cart_id = v_cart;

  if p_coupon is not null then
    select * into c from coupons where code = upper(p_coupon) for update;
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
                     status,subtotal_cents,discount_cents,delivery_fee_cents,total_cents)
  values (v_num,v_user,p_address_id,p_slot_id,upper(p_coupon),p_pay,
          case when p_pay = 'cash' then 'paid'::order_status else 'pending_payment' end,
          v_sub,v_disc,v_fee,v_sub - v_disc + v_fee)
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

-- Order status effects (docs/03 "Status transitions"). Only the allowed transitions pass.
-- On cancelled: release the reservation and the slot. On delivered: reserved stock leaves the
-- shelf. Callers (admin app, stripe-webhook) insert the order_events row themselves.
create or replace function apply_order_status() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status = old.status then return new; end if;

  if not (
    (old.status = 'pending_payment'  and new.status in ('paid','cancelled')) or
    (old.status = 'paid'             and new.status in ('picking','cancelled')) or
    (old.status = 'picking'          and new.status = 'out_for_delivery') or
    (old.status = 'out_for_delivery' and new.status = 'delivered')
  ) then
    raise exception 'invalid_transition: % -> %', old.status, new.status
      using errcode = '22023';
  end if;

  if new.status = 'cancelled' then
    update inventory i set reserved_qty = i.reserved_qty - oi.qty, updated_at = now()
      from order_items oi where oi.order_id = new.id and oi.product_id = i.product_id;
    update delivery_slots set booked = booked - 1 where id = new.slot_id;
  elsif new.status = 'delivered' then
    update inventory i set stock_qty = i.stock_qty - oi.qty,
                           reserved_qty = i.reserved_qty - oi.qty, updated_at = now()
      from order_items oi where oi.order_id = new.id and oi.product_id = i.product_id;
  end if;
  return new;
end $$;

create trigger orders_apply_status before update of status on orders
  for each row execute function apply_order_status();

-- Function privileges: Postgres grants execute to PUBLIC by default.
revoke execute on function handle_new_user() from public, anon, authenticated;
revoke execute on function apply_order_status() from public, anon, authenticated;
revoke execute on function place_order(uuid, uuid, text, pay_method) from public, anon;
grant execute on function place_order(uuid, uuid, text, pay_method) to authenticated;
-- is_admin stays callable: policies evaluate it as the querying role.

-- Realtime
alter publication supabase_realtime add table order_events;
alter publication supabase_realtime add table orders;
