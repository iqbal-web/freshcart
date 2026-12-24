-- FreshCart 0012: no payment for a cancelled order (FC-26, ADR-038).
-- place_order hands back the order a request already placed, whatever became of it since. A
-- card order left unpaid is cancelled after 30 minutes (0011), so a shopper coming back later
-- would be offered a payment for an order that no longer exists, and refunded after paying.
-- attach_payment now refuses that order with 'order_cancelled'; place-order answers 409
-- order_expired. Other statuses keep working: a paid order's intent has already succeeded,
-- and place-order then hands back no client secret.

create or replace function attach_payment(p_order uuid, p_intent text, p_amount int)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_status order_status;
begin
  select status into v_status from orders
  where id = p_order and pay_method = 'card' and total_cents = p_amount;
  if not found then
    raise exception 'payment_mismatch' using errcode = '22023';
  end if;
  if v_status = 'cancelled' then
    raise exception 'order_cancelled' using errcode = '22023';
  end if;
  insert into payments (order_id, stripe_intent_id, amount_cents, status)
  values (p_order, p_intent, p_amount, 'requires_payment')
  on conflict (stripe_intent_id) do nothing;
end $$;

-- create or replace keeps the grants from 0011 (service role only).
