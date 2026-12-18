-- FreshCart 0017: edit and delete saved addresses (FC-32, ADR-046).
-- Orders point at the address they were delivered to (orders.address_id), and order details
-- and tracking read it from there, so an address an order used is never changed or removed:
--   update_address  changes an unused address in place; a used one is archived and a new row
--                   takes its place (and its default flag), so past orders keep the old text;
--   delete_address  removes an unused address; a used one is archived (hidden from the list).
-- Deleting the default makes the oldest remaining address the default, so checkout still has
-- one to preselect. Archived addresses cannot be ordered to (trigger on orders), which covers a
-- checkout draft that still holds one. Both functions lock the caller's profile row like 0008.
-- Security invoker: the "own addresses" policy still decides whose rows are read and written.

alter table addresses add column archived_at timestamptz;
alter table addresses add constraint archived_not_default
  check (archived_at is null or not is_default);

create or replace function update_address(
  p_id uuid,
  p_label text,
  p_line1 text,
  p_city text,
  p_line2 text default null,
  p_lat double precision default null,
  p_lng double precision default null
) returns addresses
language plpgsql security invoker set search_path = public as $$
declare
  v_user uuid := auth.uid();
  v_label text := btrim(coalesce(p_label, ''));
  v_line1 text := btrim(coalesce(p_line1, ''));
  v_line2 text := nullif(btrim(coalesce(p_line2, '')), '');
  v_city text := btrim(coalesce(p_city, ''));
  v_old addresses;
  v_row addresses;
begin
  if v_user is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  -- Same limits as add_address and AddressForm in packages/types.
  if char_length(v_label) not between 1 and 30
    or char_length(v_line1) not between 1 and 120
    or char_length(coalesce(v_line2, '')) > 120
    or char_length(v_city) not between 1 and 60
    or (p_lat is null) <> (p_lng is null)
    or p_lat not between -90 and 90
    or p_lng not between -180 and 180 then
    raise exception 'invalid_address' using errcode = '22023';
  end if;

  perform 1 from profiles where id = v_user for update;
  select * into v_old from addresses
    where id = p_id and user_id = v_user and archived_at is null;
  if not found then
    raise exception 'address_invalid' using errcode = 'P0002';
  end if;

  if not exists(select 1 from orders where address_id = p_id) then
    update addresses
      set label = v_label, line1 = v_line1, line2 = v_line2, city = v_city, lat = p_lat, lng = p_lng
      where id = p_id
      returning * into v_row;
    return v_row;
  end if;

  -- Used by an order: keep the old row for that order, and save the edit as a new address.
  update addresses set is_default = false, archived_at = now() where id = p_id;
  insert into addresses(user_id, label, line1, line2, city, lat, lng, is_default)
    values (v_user, v_label, v_line1, v_line2, v_city, p_lat, p_lng, v_old.is_default)
    returning * into v_row;
  return v_row;
end $$;

create or replace function delete_address(p_id uuid) returns void
language plpgsql security invoker set search_path = public as $$
declare
  v_user uuid := auth.uid();
  v_old addresses;
begin
  if v_user is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  perform 1 from profiles where id = v_user for update;
  select * into v_old from addresses
    where id = p_id and user_id = v_user and archived_at is null;
  if not found then
    raise exception 'address_invalid' using errcode = 'P0002';
  end if;

  if exists(select 1 from orders where address_id = p_id) then
    update addresses set is_default = false, archived_at = now() where id = p_id;
  else
    delete from addresses where id = p_id;
  end if;

  if v_old.is_default then
    update addresses set is_default = true
      where id = (
        select id from addresses
          where user_id = v_user and archived_at is null
          order by created_at, id
          limit 1
      );
  end if;
end $$;

-- An archived address is not a delivery address any more.
create or replace function orders_address_not_archived() returns trigger
language plpgsql set search_path = public as $$
begin
  if exists(select 1 from addresses where id = new.address_id and archived_at is not null) then
    raise exception 'address_invalid' using errcode = 'P0002';
  end if;
  return new;
end $$;

create trigger orders_address_not_archived
  before insert on orders
  for each row execute function orders_address_not_archived();

revoke execute on function update_address(uuid, text, text, text, text, double precision, double precision)
  from public, anon;
grant execute on function update_address(uuid, text, text, text, text, double precision, double precision)
  to authenticated;
revoke execute on function delete_address(uuid) from public, anon;
grant execute on function delete_address(uuid) to authenticated;
