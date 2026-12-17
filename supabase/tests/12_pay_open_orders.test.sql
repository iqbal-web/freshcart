-- FC-26: attach_payment refuses a cancelled order, so a shopper is never asked to pay for an
-- order the 30-minute cleanup has cancelled; open orders still take their payment.
begin;
create extension if not exists pgtap with schema extensions;

select plan(5);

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

-- A card order of 2 × 500 + 299 delivery = 1299.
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
select pg_temp.card_order('open', '12121212-0000-4000-8000-000000000001');
select pg_temp.card_order('expired', '12121212-0000-4000-8000-000000000002');

-- The cleanup's work: the second order was left unpaid for too long.
update orders set status = 'cancelled' where id = (select id from ids where name = 'expired');

set local role service_role;
select lives_ok($$ select attach_payment((select id from ids where name = 'open'), 'pi_open', 1299) $$,
  'an open order takes its payment');
select throws_ok($$ select attach_payment((select id from ids where name = 'open'), 'pi_open', 1) $$,
  '22023', 'payment_mismatch', 'the amount must still be the order total');
select throws_ok($$ select attach_payment((select id from ids where name = 'expired'), 'pi_expired', 1299) $$,
  '22023', 'order_cancelled', 'a cancelled order takes no payment');
reset role;

select is((select count(*)::int from payments where stripe_intent_id = 'pi_expired'), 0,
  'no payment is recorded for the cancelled order');

-- A paid order may still be asked again (a repeated request): its intent is kept.
update orders set status = 'paid' where id = (select id from ids where name = 'open');
set local role service_role;
select lives_ok($$ select attach_payment((select id from ids where name = 'open'), 'pi_open', 1299) $$,
  'a paid order is asked again without error');
reset role;

select * from finish();
rollback;
