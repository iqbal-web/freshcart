-- FC-13: the signup trigger creates a profile and a cart, and copies the sign-up form's name
-- and phone from user metadata, keeping only plausible values (migration 0005).
begin;
create extension if not exists pgtap with schema extensions;

select plan(5);

insert into auth.users (instance_id, id, aud, role, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-000000000000', 'aaaaaaaa-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'a@pgtap.test',
   '{"full_name":"  Riya Sen  ","phone":"+880 1711-000000"}'),
  ('00000000-0000-0000-0000-000000000000', 'bbbbbbbb-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'b@pgtap.test',
   '{"full_name":"R","phone":"call me maybe"}'),
  ('00000000-0000-0000-0000-000000000000', 'cccccccc-0000-4000-8000-000000000003', 'authenticated', 'authenticated', 'c@pgtap.test',
   '{}'),
  ('00000000-0000-0000-0000-000000000000', 'dddddddd-0000-4000-8000-000000000004', 'authenticated', 'authenticated', 'd@pgtap.test',
   null);

select results_eq(
  $$ select full_name, phone from profiles where id = 'aaaaaaaa-0000-4000-8000-000000000001' $$,
  $$ values ('Riya Sen', '+880 1711-000000') $$,
  'name and phone are copied, trimmed');
select results_eq(
  $$ select full_name, phone from profiles where id = 'bbbbbbbb-0000-4000-8000-000000000002' $$,
  $$ values (null::text, null::text) $$,
  'a too-short name and a non-phone are dropped');
select results_eq(
  $$ select full_name, phone from profiles where id = 'cccccccc-0000-4000-8000-000000000003' $$,
  $$ values (null::text, null::text) $$,
  'empty metadata (sign-in path) gives an empty profile');
select is((select count(*)::int from profiles where id = 'dddddddd-0000-4000-8000-000000000004'), 1,
  'null metadata still creates a profile');
select is(
  (select count(*)::int from carts where user_id in (
    'aaaaaaaa-0000-4000-8000-000000000001', 'bbbbbbbb-0000-4000-8000-000000000002',
    'cccccccc-0000-4000-8000-000000000003', 'dddddddd-0000-4000-8000-000000000004')),
  4, 'every new user gets a cart');

select * from finish();
rollback;
