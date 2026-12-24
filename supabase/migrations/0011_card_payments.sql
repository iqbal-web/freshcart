-- FreshCart 0011: card payments (FC-26, ADR-038).
-- place-order creates a Stripe PaymentIntent for a card order and records it with
-- attach_payment; stripe-webhook reports what Stripe says through record_payment. Both run
-- only as the service role, from Edge Functions that hold the key (CLAUDE.md rule 7).
-- An unpaid card order holds stock and a slot, so cancel_unpaid_orders cancels it after 30
-- minutes; the status trigger (0003) then releases both. A payment that succeeds after that is
-- reported as 'late', and the webhook refunds it.

-- Records the PaymentIntent made for an order. Safe to repeat: the same intent is kept once.
create or replace function attach_payment(p_order uuid, p_intent text, p_amount int)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (
    select 1 from orders
    where id = p_order and pay_method = 'card' and total_cents = p_amount
  ) then
    raise exception 'payment_mismatch' using errcode = '22023';
  end if;
  insert into payments (order_id, stripe_intent_id, amount_cents, status)
  values (p_order, p_intent, p_amount, 'requires_payment')
  on conflict (stripe_intent_id) do nothing;
end $$;

-- Applies one Stripe outcome ('succeeded', 'failed' or 'refunded') to the payment and its
-- order, in one transaction, and says what happened:
--   paid      the order moved to paid, with its event
--   failed    the payment is marked failed; the order waits for another try
--   late      the money arrived but the order was cancelled: refund it (asked again on every
--             repeat until the refund is recorded, so a refund that failed is retried)
--   refunded  the refund is recorded
--   already   nothing to do: Stripe repeated an event, or a failure came after a success
--   unknown   no payment with this intent
create or replace function record_payment(p_intent text, p_status text)
returns text
language plpgsql security definer set search_path = public as $$
declare
  v_pay payments%rowtype;
  v_order_status order_status;
begin
  if p_status is null or p_status not in ('succeeded', 'failed', 'refunded') then
    raise exception 'invalid_status' using errcode = '22023';
  end if;

  select * into v_pay from payments where stripe_intent_id = p_intent for update;
  if not found then return 'unknown'; end if;
  -- Locked too, so a payment and the unpaid-order cleanup cannot pass each other.
  select status into v_order_status from orders where id = v_pay.order_id for update;

  if v_pay.status = 'refunded' then return 'already'; end if;

  if p_status = 'refunded' then
    update payments set status = 'refunded' where id = v_pay.id;
    return 'refunded';
  end if;

  if p_status = 'failed' then
    if v_pay.status = 'succeeded' then return 'already'; end if;
    if v_pay.status = 'failed' then return 'already'; end if;
    update payments set status = 'failed' where id = v_pay.id;
    return 'failed';
  end if;

  -- succeeded
  if v_pay.status <> 'succeeded' then
    update payments set status = 'succeeded' where id = v_pay.id;
  end if;
  if v_order_status = 'pending_payment' then
    update orders set status = 'paid' where id = v_pay.order_id;
    insert into order_events (order_id, status) values (v_pay.order_id, 'paid');
    return 'paid';
  end if;
  if v_order_status = 'cancelled' then return 'late'; end if;
  return 'already';
end $$;

-- Cancels orders still waiting for payment after p_age, with their event, and returns how many.
-- Rows another transaction holds (a payment being recorded) are skipped until the next run.
create or replace function cancel_unpaid_orders(p_age interval default interval '30 minutes')
returns int
language plpgsql security definer set search_path = public as $$
declare
  v_count int;
begin
  with stale as (
    select id from orders
    where status = 'pending_payment' and created_at < now() - p_age
    for update skip locked
  ), cancelled as (
    update orders o set status = 'cancelled' from stale where o.id = stale.id returning o.id
  )
  insert into order_events (order_id, status) select id, 'cancelled' from cancelled;
  get diagnostics v_count = row_count;
  return v_count;
end $$;

revoke execute on function attach_payment(uuid, text, int) from public, anon, authenticated;
revoke execute on function record_payment(text, text) from public, anon, authenticated;
revoke execute on function cancel_unpaid_orders(interval) from public, anon, authenticated;
grant execute on function attach_payment(uuid, text, int) to service_role;
grant execute on function record_payment(text, text) to service_role;
grant execute on function cancel_unpaid_orders(interval) to service_role;

-- Every five minutes, so an order is released at most 35 minutes after it was placed.
select cron.schedule('cancel-unpaid-orders', '*/5 * * * *', 'select public.cancel_unpaid_orders()');
