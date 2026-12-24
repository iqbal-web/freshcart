-- FC-37: products from the admin (ADR-051).
--   product-images  a public Storage bucket for product photos; only admins write to it.
--   create_product  makes a product and its stock row (0) in one transaction, with a slug made
--                   from the name, so a product never exists without inventory.
-- Editing is a plain update under "admin update products" (0004). Products are hidden
-- (is_active = false), never deleted: past orders and carts keep pointing at them.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 2097152,
        array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- Public bucket: anyone can fetch a photo by its public URL. Listing, uploading, replacing and
-- removing are for admins only. Storage reads the object before removing it, hence select.
create policy "admin read product images" on storage.objects for select to authenticated
  using (bucket_id = 'product-images' and (select private.is_admin((select auth.uid()))));
create policy "admin upload product images" on storage.objects for insert to authenticated
  with check (bucket_id = 'product-images' and (select private.is_admin((select auth.uid()))));
create policy "admin update product images" on storage.objects for update to authenticated
  using (bucket_id = 'product-images' and (select private.is_admin((select auth.uid()))))
  with check (bucket_id = 'product-images' and (select private.is_admin((select auth.uid()))));
create policy "admin delete product images" on storage.objects for delete to authenticated
  using (bucket_id = 'product-images' and (select private.is_admin((select auth.uid()))));

-- 'Organic Bananas!' -> 'organic-bananas'; a taken slug gets -2, -3, ...
create or replace function private.product_slug(p_name text) returns text
language plpgsql stable set search_path = public as $$
declare
  v_base text := trim(both '-' from regexp_replace(lower(p_name), '[^a-z0-9]+', '-', 'g'));
  v_slug text;
  v_n int := 1;
begin
  if v_base = '' then v_base := 'product'; end if;
  v_slug := v_base;
  while exists (select 1 from products where slug = v_slug) loop
    v_n := v_n + 1;
    v_slug := v_base || '-' || v_n;
  end loop;
  return v_slug;
end $$;
revoke execute on function private.product_slug(text) from public;
grant execute on function private.product_slug(text) to authenticated;

create or replace function create_product(
  p_category uuid,
  p_name text,
  p_unit text,
  p_price_cents int,
  p_compare_at_cents int default null,
  p_description text default null,
  p_is_active boolean default true
) returns uuid
language plpgsql security invoker set search_path = public as $$
declare
  v_id uuid;
begin
  if not (select private.is_admin(auth.uid())) then
    raise exception 'not_admin' using errcode = '42501';
  end if;
  if not exists (select 1 from categories where id = p_category) then
    raise exception 'category_not_found' using errcode = 'P0002';
  end if;
  if coalesce(trim(p_name), '') = '' or coalesce(trim(p_unit), '') = '' then
    raise exception 'invalid_product' using errcode = '22023';
  end if;

  insert into products (category_id, name, slug, unit, price_cents, compare_at_cents,
                        description, is_active)
  values (p_category, trim(p_name), private.product_slug(p_name), trim(p_unit), p_price_cents,
          p_compare_at_cents, nullif(trim(p_description), ''), p_is_active)
  returning id into v_id;

  insert into inventory (product_id, stock_qty) values (v_id, 0);
  return v_id;
end $$;

revoke execute on function create_product(uuid, text, text, int, int, text, boolean) from public, anon;
grant execute on function create_product(uuid, text, text, int, int, text, boolean) to authenticated;
