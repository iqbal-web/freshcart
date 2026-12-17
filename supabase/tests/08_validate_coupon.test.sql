-- FC-19: validate_coupon returns a live code's terms, ignores case and spaces, and returns
-- nothing for unknown, expired or used-up codes. The coupons table itself stays unreadable.
begin;
create extension if not exists pgtap with schema extensions;

select plan(8);

insert into coupons (code, type, value, min_order_cents, max_uses, used_count, expires_at) values
  ('PGTAPPCT', 'percent', 10, 2000, null, 0, null),
  ('PGTAPFIX', 'fixed', 500, 0, 5, 4, now() + interval '1 day'),
  ('PGTAPOLD', 'percent', 20, 0, null, 0, now() - interval '1 day'),
  ('PGTAPUSED', 'fixed', 300, 0, 2, 2, null);

set local role anon;
select results_eq(
  $$ select code, type::text, value, min_order_cents from validate_coupon('pgtappct') $$,
  $$ values ('PGTAPPCT', 'percent', 10, 2000) $$,
  'a guest can check a code, case-insensitively'
);
select results_eq(
  $$ select code from validate_coupon('  PGTAPFIX ') $$,
  $$ values ('PGTAPFIX') $$,
  'surrounding spaces are ignored; one use left still counts'
);
select is_empty($$ select * from validate_coupon('PGTAPOLD') $$, 'an expired code is invalid');
select is_empty($$ select * from validate_coupon('PGTAPUSED') $$, 'a used-up code is invalid');
select is_empty($$ select * from validate_coupon('NOPE') $$, 'an unknown code is invalid');
select throws_ok($$ select * from coupons $$, '42501', null, 'anon still cannot read coupons');
reset role;

set local role authenticated;
set local request.jwt.claims to '{"sub":"aaaaaaaa-0000-4000-8000-000000000001","role":"authenticated"}';
select results_eq(
  $$ select value from validate_coupon('PGTAPPCT') $$,
  $$ values (10) $$,
  'a signed-in shopper can check a code'
);
select throws_ok($$ select * from coupons $$, '42501', null, 'authenticated still cannot read coupons');
reset role;

select * from finish();
rollback;
