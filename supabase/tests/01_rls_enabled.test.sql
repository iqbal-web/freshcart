-- FC-12: every table is behind RLS, and the API roles get only the grants ADR-019 lists.
-- Runs in a transaction that rolls back, so it is safe on the hosted project too.
begin;
create extension if not exists pgtap with schema extensions;

select plan(4);

select is_empty(
  $$ select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity $$,
  'every table in public has row-level security enabled'
);

select is_empty(
  $$ select table_name || ' ' || privilege_type from information_schema.role_table_grants
     where grantee = 'anon' and table_schema = 'public'
       and not (privilege_type = 'SELECT'
                and table_name in ('categories','products','inventory','delivery_slots')) $$,
  'anon can only read the four catalog tables'
);

select is_empty(
  $$ select grantee || ' ' || privilege_type from information_schema.role_table_grants
     where table_schema = 'public' and table_name = 'coupons'
       and grantee in ('anon','authenticated') $$,
  'coupons have no grants for API roles'
);

select is_empty(
  $$ select table_name || ' ' || privilege_type from information_schema.role_table_grants
     where grantee = 'authenticated' and table_schema = 'public'
       and table_name in ('orders','order_items','order_events','payments','profiles')
       and privilege_type in ('INSERT','DELETE','TRUNCATE')
       and not (table_name = 'order_events' and privilege_type = 'INSERT') $$,
  'signed-in users cannot insert or delete orders, items, payments or profiles directly'
);

select * from finish();
rollback;
