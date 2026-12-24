-- FC-26: attach_payment records a card order's PaymentIntent once; record_payment moves the
-- order to paid exactly once however often Stripe repeats itself, never undoes a success, and
-- reports a payment for a cancelled order as late until it is refunded; cancel_unpaid_orders
-- releases card orders left unpaid. Only the service role may call any of them.
begin;
create extension if not exists pgtap with schema extensions;

select plan(26);

insert into auth.users (instance_id, id, aud, role, email) values
  ('00000000-0000-0000-0000-000000000000', 'aaaaaaaa-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'a@pgtap.test');
insert into addresses (id, user_id, label, line1, city) values
  ('ffffffff-0000-4000-8000-00000000000a', 'aaaaaaaa-0000-4000-8000-000000000001', 'Home', '1 A St', 'Dhaka');
insert into categories (id, name, slug) values ('cccccccc-0000-4000-8000-000000000001', 'pgTAP', 'pgtap-cat');
insert into products (id, category_id, name, slug, unit, price_cents, is_active) values
  ('dddddddd-0000-4000-8000-000000000001', 'cccccccc-0000-4000-8000-000000000001', 'pgTAP milk', 'pgtap-milk', '1 l', 500, true);
insert into inventory (product_id, stock_qty) values ('dddddddd-0000-4000-8000-000000000001', 20);
insert into delivery_slots (id, starts_at, ends_at, capacity) values
  ('eeeeeeee-0000-4000-8000-000000000001', now() + interval '1 day', now() + interval '1 day 2 hours', 5);

create temp table ids (name text primary key, id uuid) on commit drop;
grant all on ids to authenticated, service_role;

-- Two card orders of 2 × 500 + 299 delivery = 1299 each.
create function pg_temp.card_order(p_name text, p_request uuid) returns void language plpgsql as $f$
begin
  insert into cart_items (cart_id, product_id, qty)
  select id, 'dddddddd-0000-4000-8000-000000000001', 2 from carts
  where user_id = 'aaaaaaaa-0000-4000-8000-000000000001';
  set local role authenticated;
  set local request.jwt.claims to '{"sub":"aaaaaaaa-0000-4000-8000-000000000001","role":"authenticated"}';
  insert into ids select p_name, order_id from place_order(
    'ffffffff-0000-4000-8000-00000000000a', 'eeeeeeee-0000-4000-8000-000000000001', 'card', p_request);
  reset role;
end $f$;
select pg_temp.card_order('first', '13131313-0000-4000-8000-000000000001');

-- ── Who may call them ──────────────────────────────────────────────────────
set local role authenticated;
select throws_ok($$ select attach_payment((select id from ids where name = 'first'), 'pi_first', 1299) $$,
  '42501', null, 'a shopper cannot attach a payment');
select throws_ok($$ select record_payment('pi_first', 'succeeded') $$,
  '42501', null, 'a shopper cannot record a payment');
select throws_ok($$ select cancel_unpaid_orders() $$,
  '42501', null, 'a shopper cannot cancel unpaid orders');
reset role;
set local role anon;
select throws_ok($$ select record_payment('pi_first', 'succeeded') $$,
  '42501', null, 'anon cannot record a payment');
reset role;

-- ── Attaching a PaymentIntent ──────────────────────────────────────────────
set local role service_role;
select throws_ok($$ select attach_payment((select id from ids where name = 'first'), 'pi_first', 1) $$,
  '22023', 'payment_mismatch', 'the amount must be the order total');
select lives_ok($$ select attach_payment((select id from ids where name = 'first'), 'pi_first', 1299) $$,
  'the service role attaches the intent');
select lives_ok($$ select attach_payment((select id from ids where name = 'first'), 'pi_first', 1299) $$,
  'attaching it again is harmless');
select results_eq(
  $$ select stripe_intent_id, amount_cents, status from payments where order_id = (select id from ids where name = 'first') $$,
  $$ values ('pi_first', 1299, 'requires_payment') $$,
  'one payment row, waiting');

-- ── Recording what Stripe says ─────────────────────────────────────────────
select is(record_payment('pi_nobody', 'succeeded'), 'unknown', 'an unknown intent changes nothing');
select throws_ok($$ select record_payment('pi_first', 'pending') $$,
  '22023', 'invalid_status', 'only succeeded, failed or refunded');

select is(record_payment('pi_first', 'failed'), 'failed', 'a failed attempt is recorded');
select is((select status::text from orders where id = (select id from ids where name = 'first')),
  'pending_payment', 'the order waits for another try');

select is(record_payment('pi_first', 'succeeded'), 'paid', 'a success pays the order');
select is(record_payment('pi_first', 'succeeded'), 'already', 'Stripe repeating it changes nothing');
select is(record_payment('pi_first', 'failed'), 'already', 'a failure after a success is ignored');
select results_eq(
  $$ select o.status::text, p.status, (select count(*)::int from order_events e where e.order_id = o.id and e.status = 'paid')
     from orders o join payments p on p.order_id = o.id where o.id = (select id from ids where name = 'first') $$,
  $$ values ('paid', 'succeeded', 1) $$,
  'paid once, with one paid event');
reset role;

-- ── Unpaid orders are released ─────────────────────────────────────────────
select pg_temp.card_order('second', '13131313-0000-4000-8000-000000000002');
set local role service_role;
select lives_ok($$ select attach_payment((select id from ids where name = 'second'), 'pi_second', 1299) $$,
  'the second order has its intent');
select lives_ok($$ select cancel_unpaid_orders() $$, 'the cleanup runs');
select is((select status::text from orders where id = (select id from ids where name = 'second')),
  'pending_payment', 'an order just placed is left alone');
reset role;

update orders set created_at = now() - interval '31 minutes' where id = (select id from ids where name = 'second');
set local role service_role;
select cmp_ok(cancel_unpaid_orders(), '>=', 1, 'an order unpaid for over 30 minutes is cancelled');
reset role;
select results_eq(
  $$ select o.status::text, (select count(*)::int from order_events e where e.order_id = o.id and e.status = 'cancelled')
     from orders o where o.id = (select id from ids where name = 'second') $$,
  $$ values ('cancelled', 1) $$,
  'cancelled, with its event');
select results_eq(
  $$ select (select reserved_qty from inventory where product_id = 'dddddddd-0000-4000-8000-000000000001'),
            (select booked from delivery_slots where id = 'eeeeeeee-0000-4000-8000-000000000001') $$,
  $$ values (2, 1) $$,
  'its stock and slot are released; the paid order keeps its own');

-- ── A payment that arrives too late is refunded ────────────────────────────
set local role service_role;
select is(record_payment('pi_second', 'succeeded'), 'late', 'money for a cancelled order: refund it');
select is(record_payment('pi_second', 'succeeded'), 'late', 'asked again until the refund is recorded');
select is(record_payment('pi_second', 'refunded'), 'refunded', 'the refund is recorded');
reset role;

select isnt_empty(
  $$ select 1 from cron.job where jobname = 'cancel-unpaid-orders' and schedule = '*/5 * * * *' $$,
  'the cleanup runs every five minutes'
);

select * from finish();
rollback;
