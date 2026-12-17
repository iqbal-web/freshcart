-- FreshCart 0005: the signup trigger copies full name and phone from the sign-up form (FC-13).
-- The app sends them as user metadata with signInWithOtp (options.data), so the profile is
-- complete the moment the account exists, with no second write from the client.
-- Metadata is written by the user, so it is trimmed and only kept when it is a plausible
-- value; anything else becomes null (US-A2: name 2+ chars, phone optional).

create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_name text := nullif(btrim(new.raw_user_meta_data ->> 'full_name'), '');
  v_phone text := nullif(btrim(new.raw_user_meta_data ->> 'phone'), '');
begin
  if v_name is not null and char_length(v_name) not between 2 and 80 then
    v_name := null;
  end if;
  if v_phone is not null and v_phone !~ '^\+?[0-9 ()-]{6,20}$' then
    v_phone := null;
  end if;

  insert into profiles(id, full_name, phone) values (new.id, v_name, v_phone);
  insert into carts(user_id) values (new.id);
  return new;
end $$;

revoke execute on function handle_new_user() from public, anon, authenticated;
