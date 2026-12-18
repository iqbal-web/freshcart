-- FreshCart 0016: account_summary, the numbers at the top of the Account tab in one call
-- (FC-32, US-50, ADR-045). Returns { orderCount, savedCents, lastOrderId }:
--   orderCount  every order the caller has placed, as order history lists them;
--   savedCents  coupon discounts on orders that were not cancelled ("Saved with deals");
--   lastOrderId the newest order that was not cancelled, for "Buy again", or null.
-- Security invoker, and the caller's own orders only: RLS lets an admin read every order.

create or replace function account_summary() returns jsonb
language sql stable security invoker set search_path = public as $$
  select jsonb_build_object(
    'orderCount', count(*),
    'savedCents', coalesce(sum(discount_cents) filter (where status <> 'cancelled'), 0),
    'lastOrderId', (
      select id from orders
        where user_id = auth.uid() and status <> 'cancelled'
        order by created_at desc limit 1
    )
  )
  from orders
  where user_id = auth.uid();
$$;

revoke execute on function account_summary() from public, anon;
grant execute on function account_summary() to authenticated;
