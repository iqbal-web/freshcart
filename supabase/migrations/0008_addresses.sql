-- FreshCart 0008: add_address and set_default_address (FC-22).
-- one_default_address (0001) allows a single default per user, and Postgres checks a unique
-- index row by row, so moving the default with one UPDATE can fail half way. These functions
-- clear the old default first, then set the new one, in one transaction. A per-user lock on the
-- profile row makes two at once (two devices) wait for each other instead of failing.
-- A user's first address becomes the default, so checkout always has one to preselect.
-- Security invoker: the "own addresses" policy still decides whose rows are read and written.

-- Optional arguments come last with defaults, so the generated client types let callers omit them.
create or replace function add_address(
  p_label text,
  p_line1 text,
  p_city text,
  p_line2 text default null,
  p_lat double precision default null,
  p_lng double precision default null,
  p_make_default boolean default false
) returns addresses
language plpgsql security invoker set search_path = public as $$
declare
  v_user uuid := auth.uid();
  v_label text := btrim(coalesce(p_label, ''));
  v_line1 text := btrim(coalesce(p_line1, ''));
  v_line2 text := nullif(btrim(coalesce(p_line2, '')), '');
  v_city text := btrim(coalesce(p_city, ''));
  v_default boolean;
  v_row addresses;
begin
  if v_user is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  -- Same limits as AddressInput in packages/types, so the form never sends what this refuses.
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
  v_default := coalesce(p_make_default, false)
    or not exists(select 1 from addresses where user_id = v_user);
  if v_default then
    update addresses set is_default = false where user_id = v_user and is_default;
  end if;

  insert into addresses(user_id, label, line1, line2, city, lat, lng, is_default)
    values (v_user, v_label, v_line1, v_line2, v_city, p_lat, p_lng, v_default)
    returning * into v_row;
  return v_row;
end $$;

create or replace function set_default_address(p_id uuid) returns void
language plpgsql security invoker set search_path = public as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  perform 1 from profiles where id = v_user for update;
  -- RLS hides other users' rows, so their ids look the same as ids that do not exist.
  if not exists(select 1 from addresses where id = p_id and user_id = v_user) then
    raise exception 'address_invalid' using errcode = 'P0002';
  end if;

  update addresses set is_default = false where user_id = v_user and is_default and id <> p_id;
  update addresses set is_default = true where id = p_id and not is_default;
end $$;

revoke execute on function add_address(text, text, text, text, double precision, double precision, boolean)
  from public, anon;
grant execute on function add_address(text, text, text, text, double precision, double precision, boolean)
  to authenticated;
revoke execute on function set_default_address(uuid) from public, anon;
grant execute on function set_default_address(uuid) to authenticated;
