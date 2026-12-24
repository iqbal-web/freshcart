-- FC-28: a new order event asks notify for a push through pg_net, with the secret from Vault;
-- without the Vault settings nothing is sent and the event is still written.
begin;
create extension if not exists pgtap with schema extensions;

select plan(6);

insert into auth.users (instance_id, id, aud, role, email) values
  ('00000000-0000-0000-0000-000000000000', 'aaaaaaaa-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'a@pgtap.test');
insert into addresses (id, user_id, label, line1, city) values
  ('ffffffff-0000-4000-8000-00000000000a', 'aaaaaaaa-0000-4000-8000-000000000001', 'Home', '1 A St', 'Dhaka');
insert into delivery_slots (id, starts_at, ends_at, capacity) values
  ('eeeeeeee-0000-4000-8000-000000000001', now() + interval '1 day', now() + interval '1 day 2 hours', 5);
insert into orders (id, number, user_id, address_id, slot_id, pay_method, status,
                    subtotal_cents, discount_cents, delivery_fee_cents, total_cents)
values ('dddddddd-0000-4000-8000-0000000000d1', 'FC-9001', 'aaaaaaaa-0000-4000-8000-000000000001',
        'ffffffff-0000-4000-8000-00000000000a', 'eeeeeeee-0000-4000-8000-000000000001', 'cash', 'paid',
        1000, 0, 299, 1299);

select has_trigger('order_events', 'order_events_notify', 'new events call notify');

-- Not set up: nothing is sent, the event is still written.
create temp table queued as select count(*) as n from net.http_request_queue;
insert into order_events (order_id, status) values ('dddddddd-0000-4000-8000-0000000000d1', 'paid');
select is((select count(*) from net.http_request_queue), (select n from queued),
  'without the Vault settings no request is made');
select is((select count(*)::int from order_events where order_id = 'dddddddd-0000-4000-8000-0000000000d1'), 1,
  'the event is written all the same');

-- Set up: one request per event, to the URL, with the secret and the event id.
select vault.create_secret('https://example.test/functions/v1/notify', 'notify_url');
select vault.create_secret('s3cret', 'notify_secret');
update orders set status = 'picking' where id = 'dddddddd-0000-4000-8000-0000000000d1';
insert into order_events (order_id, status) values ('dddddddd-0000-4000-8000-0000000000d1', 'picking');

select is((select count(*) from net.http_request_queue), (select n from queued) + 1,
  'one request for the new event');
select is(
  (select url from net.http_request_queue order by id desc limit 1),
  'https://example.test/functions/v1/notify', 'it goes to the notify function');
select ok(
  (select headers->>'X-Notify-Secret' = 's3cret'
      and convert_from(body, 'utf8')::jsonb = jsonb_build_object(
        'eventId', (select max(id) from order_events))
   from net.http_request_queue order by id desc limit 1),
  'it carries the secret and the event id');

select * from finish();
rollback;
