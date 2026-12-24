-- FC-22: add_address makes the first address the default and can move the default to a new
-- one; set_default_address moves it atomically; neither touches another user's addresses;
-- guests and bad input are refused.
begin;
create extension if not exists pgtap with schema extensions;

select plan(16);

insert into auth.users (instance_id, id, aud, role, email) values
  ('00000000-0000-0000-0000-000000000000', 'aaaaaaaa-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'a@pgtap.test'),
  ('00000000-0000-0000-0000-000000000000', 'bbbbbbbb-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'b@pgtap.test');
insert into addresses (id, user_id, label, line1, city, is_default) values
  ('eeeeeeee-0000-4000-8000-00000000000b', 'bbbbbbbb-0000-4000-8000-000000000002', 'Home', '1 B Street', 'Springfield', true);

set local role anon;
select throws_ok(
  $$ select add_address('Home', '1 Road', 'Town') $$,
  '42501', null, 'anon cannot call add_address'
);
select throws_ok(
  $$ select set_default_address('eeeeeeee-0000-4000-8000-00000000000b') $$,
  '42501', null, 'anon cannot call set_default_address'
);
reset role;

set local role authenticated;
set local request.jwt.claims to '{"sub":"aaaaaaaa-0000-4000-8000-000000000001","role":"authenticated"}';

create temp table ids (name text primary key, id uuid) on commit drop;
grant all on ids to authenticated;

insert into ids select 'home', (add_address(' Home ', ' 12 Market Street ', 'Springfield', '  ', 23.81, 90.41)).id;
select results_eq(
  $$ select label, line1, line2, city, lat, lng, is_default from addresses where id = (select id from ids where name = 'home') $$,
  $$ values ('Home', '12 Market Street', null::text, 'Springfield', 23.81::float8, 90.41::float8, true) $$,
  'the first address is trimmed, stored and made the default'
);

insert into ids select 'work', (add_address('Work', '7 Mill Lane', 'Springfield', 'Floor 3')).id;
select is(
  (select is_default from addresses where id = (select id from ids where name = 'work')),
  false, 'a later address is not the default unless asked'
);

insert into ids select 'gym', (add_address('Gym', '3 Park Row', 'Springfield', p_make_default => true)).id;
select results_eq(
  $$ select label from addresses where is_default $$,
  $$ values ('Gym') $$,
  'asking for the default moves it to the new address'
);

select lives_ok(
  $$ select set_default_address((select id from ids where name = 'work')) $$,
  'set_default_address moves the default'
);
select results_eq(
  $$ select label from addresses where is_default $$,
  $$ values ('Work') $$,
  'exactly one default, the chosen one'
);
select lives_ok(
  $$ select set_default_address((select id from ids where name = 'work')) $$,
  'choosing the current default again is a no-op'
);
select is((select count(*)::int from addresses where is_default), 1, 'still exactly one default');

select throws_ok(
  $$ select set_default_address('eeeeeeee-0000-4000-8000-00000000000b') $$,
  'P0002', 'address_invalid', 'another user''s address is refused'
);
select throws_ok(
  $$ select set_default_address('eeeeeeee-0000-4000-8000-0000000000ff') $$,
  'P0002', 'address_invalid', 'an unknown address is refused'
);

select throws_ok(
  $$ select add_address('  ', '1 Road', 'Town') $$,
  '22023', 'invalid_address', 'a blank label is refused'
);
select throws_ok(
  $$ select add_address('Home', '1 Road', '') $$,
  '22023', 'invalid_address', 'a blank city is refused'
);
select throws_ok(
  $$ select add_address('Home', '1 Road', 'Town', null, 23.8) $$,
  '22023', 'invalid_address', 'a pin needs both coordinates'
);
select throws_ok(
  $$ select add_address('Home', '1 Road', 'Town', null, 91, 90) $$,
  '22023', 'invalid_address', 'coordinates must be on the globe'
);
reset role;

select results_eq(
  $$ select is_default from addresses where id = 'eeeeeeee-0000-4000-8000-00000000000b' $$,
  $$ values (true) $$,
  'the other user''s default is untouched'
);

select * from finish();
rollback;
