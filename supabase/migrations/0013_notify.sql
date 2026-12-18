-- FreshCart 0013: push on order status changes (FC-28, US-41, ADR-040).
-- Each new order_events row asks the notify Edge Function to send a push, through pg_net, so the
-- insert never waits for the network and a failed call never undoes it. The function's URL and a
-- shared secret come from Vault (see supabase/README.md), so neither is written into the repo;
-- until both are set, the trigger does nothing and orders work as before.

create extension if not exists pg_net with schema extensions;

create or replace function private.notify_order_event() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_url text;
  v_secret text;
begin
  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'notify_url';
  select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'notify_secret';
  if v_url is null or v_secret is null then
    return new;
  end if;
  perform net.http_post(
    url := v_url,
    body := jsonb_build_object('eventId', new.id),
    headers := jsonb_build_object('Content-Type', 'application/json', 'X-Notify-Secret', v_secret),
    timeout_milliseconds := 5000
  );
  return new;
exception when others then
  -- A push is never worth losing a status change for.
  raise warning 'notify_order_event failed: %', sqlerrm;
  return new;
end $$;

revoke execute on function private.notify_order_event() from public, anon, authenticated;

create trigger order_events_notify after insert on order_events
  for each row execute function private.notify_order_event();
