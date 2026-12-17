-- FreshCart 0007: validate_coupon, so the cart can check a code before checkout (FC-19, US-14).
-- coupons has no grants (0002): shoppers never read the table. This security-definer function
-- answers one code at a time with only what the cart needs to show the discount, and null for
-- a code that does not exist, has expired or is used up. The minimum order is returned rather
-- than checked, because the cart total changes after the code is applied; the app shows
-- "Spend $X more", and place_order checks everything again under a lock.

create or replace function validate_coupon(p_code text)
returns table(code text, type coupon_type, value int, min_order_cents int)
language sql stable security definer set search_path = public as $$
  select c.code, c.type, c.value, c.min_order_cents
  from coupons c
  where c.code = upper(btrim(p_code))
    and (c.expires_at is null or c.expires_at > now())
    and (c.max_uses is null or c.used_count < c.max_uses);
$$;

revoke execute on function validate_coupon(text) from public;
grant execute on function validate_coupon(text) to anon, authenticated;
