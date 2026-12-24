-- FreshCart 0014: reorder, a past order back into the cart in one call (FC-30, US-44, ADR-043).
-- Each line is added on top of what the cart already holds, capped like set_cart_qty: at the
-- stock left (stock - reserved) and at 99. A line with no stock left, or a product no longer
-- sold, is not added and comes back in `unavailable` with the name it was bought under, so the
-- app can say which. Today's prices apply in the cart; the order keeps the prices it was paid.
-- Returns { added: [{ productId, qty }], unavailable: [{ productId, name }] }, qty being what was
-- added, not the new cart total.
-- Security invoker: RLS still decides which orders can be read and whose cart is written. The
-- user_id check keeps an admin, who can read every order, from reordering someone else's.

create or replace function reorder(p_order uuid) returns jsonb
language plpgsql security invoker set search_path = public as $$
declare
  v_user uuid := auth.uid();
  v_cart uuid;
  v_line record;
  v_available int;
  v_in_cart int;
  v_qty int;
  v_added jsonb := '[]'::jsonb;
  v_unavailable jsonb := '[]'::jsonb;
begin
  if v_user is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if not exists (select 1 from orders where id = p_order and user_id = v_user) then
    raise exception 'order_not_found' using errcode = 'P0002';
  end if;

  select id into v_cart from carts where user_id = v_user;
  if v_cart is null then
    insert into carts(user_id) values (v_user)
      on conflict (user_id) do update set updated_at = now()
      returning id into v_cart;
  end if;

  for v_line in
    select oi.product_id, oi.name_snapshot, oi.qty
      from order_items oi
      where oi.order_id = p_order
      order by oi.name_snapshot
  loop
    -- Inactive products are hidden by RLS, and a product with no inventory row has no stock.
    select greatest(0, i.stock_qty - i.reserved_qty) into v_available
      from inventory i join products p on p.id = i.product_id
      where i.product_id = v_line.product_id and p.is_active;
    v_available := coalesce(v_available, 0);

    if v_available = 0 then
      v_unavailable := v_unavailable
        || jsonb_build_object('productId', v_line.product_id, 'name', v_line.name_snapshot);
      continue;
    end if;

    select coalesce(max(qty), 0) into v_in_cart
      from cart_items where cart_id = v_cart and product_id = v_line.product_id;
    v_qty := least(99, v_available, v_in_cart + v_line.qty);

    -- Nothing to add when the cart already holds all that can be bought.
    if v_qty > v_in_cart then
      insert into cart_items(cart_id, product_id, qty) values (v_cart, v_line.product_id, v_qty)
        on conflict (cart_id, product_id) do update set qty = excluded.qty;
      v_added := v_added
        || jsonb_build_object('productId', v_line.product_id, 'qty', v_qty - v_in_cart);
    end if;
  end loop;

  update carts set updated_at = now() where id = v_cart;
  return jsonb_build_object('added', v_added, 'unavailable', v_unavailable);
end $$;

revoke execute on function reorder(uuid) from public, anon;
grant execute on function reorder(uuid) to authenticated;
