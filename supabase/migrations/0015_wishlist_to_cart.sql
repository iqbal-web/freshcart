-- FreshCart 0015: wishlist_to_cart, "Add all to cart" on the wishlist in one call (FC-31, US-21,
-- ADR-044). Each saved product the cart does not hold yet goes in with a quantity of 1; one the
-- cart already holds is left as it is, so a second tap adds nothing. A product with no stock
-- left comes back in `unavailable` by name. Products no longer sold are hidden by RLS and skipped,
-- as the wishlist screen does not show them either. The wishlist itself is kept.
-- Returns the same shape as reorder: { added: [{ productId, qty }], unavailable: [{ productId, name }] }.
-- Security invoker: RLS keeps the caller to their own favorites and their own cart.

create or replace function wishlist_to_cart() returns jsonb
language plpgsql security invoker set search_path = public as $$
declare
  v_user uuid := auth.uid();
  v_cart uuid;
  v_item record;
  v_added jsonb := '[]'::jsonb;
  v_unavailable jsonb := '[]'::jsonb;
begin
  if v_user is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  select id into v_cart from carts where user_id = v_user;
  if v_cart is null then
    insert into carts(user_id) values (v_user)
      on conflict (user_id) do update set updated_at = now()
      returning id into v_cart;
  end if;

  for v_item in
    select f.product_id, p.name,
           coalesce(greatest(0, i.stock_qty - i.reserved_qty), 0) as available
      from favorites f
      join products p on p.id = f.product_id and p.is_active
      left join inventory i on i.product_id = f.product_id
      where f.user_id = v_user
        and not exists (
          select 1 from cart_items ci where ci.cart_id = v_cart and ci.product_id = f.product_id
        )
      order by f.created_at desc
  loop
    if v_item.available = 0 then
      v_unavailable := v_unavailable
        || jsonb_build_object('productId', v_item.product_id, 'name', v_item.name);
      continue;
    end if;
    insert into cart_items(cart_id, product_id, qty) values (v_cart, v_item.product_id, 1);
    v_added := v_added || jsonb_build_object('productId', v_item.product_id, 'qty', 1);
  end loop;

  update carts set updated_at = now() where id = v_cart;
  return jsonb_build_object('added', v_added, 'unavailable', v_unavailable);
end $$;

revoke execute on function wishlist_to_cart() from public, anon;
grant execute on function wishlist_to_cart() to authenticated;
