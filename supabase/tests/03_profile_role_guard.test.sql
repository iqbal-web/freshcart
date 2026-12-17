-- FC-12: the profiles_guard_role trigger (ADR-019). A shopper cannot make themselves admin.
begin;
create extension if not exists pgtap with schema extensions;

select plan(8);

insert into auth.users (instance_id, id, aud, role, email) values
  ('00000000-0000-0000-0000-000000000000', 'aaaaaaaa-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'a@pgtap.test'),
  ('00000000-0000-0000-0000-000000000000', 'bbbbbbbb-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'b@pgtap.test'),
  ('00000000-0000-0000-0000-000000000000', 'adadadad-0000-4000-8000-000000000003', 'authenticated', 'authenticated', 'admin@pgtap.test');
update profiles set role = 'admin' where id = 'adadadad-0000-4000-8000-000000000003';

select is((select count(*)::int from profiles where id = 'aaaaaaaa-0000-4000-8000-000000000001'), 1,
  'signup trigger creates a profile');

-- Shopper
set local role authenticated;
set local request.jwt.claims to '{"sub":"aaaaaaaa-0000-4000-8000-000000000001","role":"authenticated"}';

select throws_ok(
  $$ update profiles set role = 'admin' where id = 'aaaaaaaa-0000-4000-8000-000000000001' $$,
  '42501', 'role_change_forbidden', 'shopper cannot make themselves admin');
select lives_ok(
  $$ update profiles set full_name = 'Shopper A' where id = 'aaaaaaaa-0000-4000-8000-000000000001' $$,
  'shopper can edit their own name');
select lives_ok(
  $$ update profiles set full_name = 'Hacked' where id = 'bbbbbbbb-0000-4000-8000-000000000002' $$,
  'editing someone else''s profile runs but matches no row');

-- Admin: the trigger lets an admin change a role (here their own). Editing another user's
-- profile is still blocked by the policy's WITH CHECK; promotion is done in SQL (supabase/README).
reset role;
set local role authenticated;
set local request.jwt.claims to '{"sub":"adadadad-0000-4000-8000-000000000003","role":"authenticated"}';

select lives_ok(
  $$ update profiles set role = 'shopper' where id = 'adadadad-0000-4000-8000-000000000003' $$,
  'an admin may change a role');

-- Backend connection (no user): allowed, this is how admins are promoted.
reset role;
set local request.jwt.claims to '';

select lives_ok(
  $$ update profiles set role = 'admin' where id = 'bbbbbbbb-0000-4000-8000-000000000002' $$,
  'a backend connection may change roles');

select results_eq(
  $$ select coalesce(full_name, '-'), role::text from profiles
     where id in ('aaaaaaaa-0000-4000-8000-000000000001','bbbbbbbb-0000-4000-8000-000000000002')
     order by id $$,
  $$ values ('Shopper A', 'shopper'), ('-', 'admin') $$,
  'only the allowed changes were saved');

select is((select role::text from profiles where id = 'adadadad-0000-4000-8000-000000000003'), 'shopper',
  'admin role change was saved');

select * from finish();
rollback;
