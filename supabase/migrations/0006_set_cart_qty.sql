-- FreshCart 0006: set_cart_qty, the one write path for cart quantities (FC-18, US-10, US-11).
-- cart_items has no stock check, so a plain upsert could hold more than can be bought. This
-- function caps the quantity at the stock left (stock - reserved) in the same statement that
-- writes it and returns the quantity it stored, so the app can roll its optimistic value back
-- to that number and say why. 0 removes the line. Stock is not reserved here: place_order
-- locks and checks it again at checkout.
-- Security invoker: RLS on carts and cart_items still decides whose cart is written.

create or replace function set_cart_qty(p_product uuid, p_qty int) returns int
language plpgsql security invoker set search_path = public as $$
declare
  v_user uuid := auth.uid();
  v_cart uuid;
  v_available int;
  v_qty int;
begin
  if v_user is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if p_qty is null or p_qty < 0 or p_qty > 99 then
    raise exception 'invalid_qty' using errcode = '22023';
  end if;

  select id into v_cart from carts where user_id = v_user;
  if v_cart is null then
    -- Every account gets a cart at sign-up; this covers accounts made before that trigger.
    insert into carts(user_id) values (v_user)
      on conflict (user_id) do update set updated_at = now()
      returning id into v_cart;
  end if;

  -- Inactive products are hidden by RLS, so they count as no stock.
  select greatest(0, i.stock_qty - i.reserved_qty) into v_available
    from inventory i join products p on p.id = i.product_id
    where i.product_id = p_product and p.is_active;
  v_qty := least(p_qty, coalesce(v_available, 0));

  if v_qty = 0 then
    delete from cart_items where cart_id = v_cart and product_id = p_product;
  else
    insert into cart_items(cart_id, product_id, qty) values (v_cart, p_product, v_qty)
      on conflict (cart_id, product_id) do update set qty = excluded.qty;
  end if;
  update carts set updated_at = now() where id = v_cart;

  return v_qty;
end $$;

revoke execute on function set_cart_qty(uuid, int) from public, anon;
grant execute on function set_cart_qty(uuid, int) to authenticated;
