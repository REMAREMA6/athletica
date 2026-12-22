-- Office, step 1: what the marketer can change on a product. Run once in the Supabase SQL editor.
create table if not exists public.office_products (
  slug text primary key,
  price numeric(10,2) check (price >= 0),
  sizes text[],
  in_stock boolean not null default true,
  hidden boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.office_products enable row level security;
grant select on public.office_products to anon, authenticated;
grant insert, update on public.office_products to authenticated;

-- Everyone may read (the store shows it). Only an admin may write.
drop policy if exists office_read on public.office_products;
create policy office_read on public.office_products for select using (true);
drop policy if exists office_insert on public.office_products;
create policy office_insert on public.office_products for insert to authenticated
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
drop policy if exists office_update on public.office_products;
create policy office_update on public.office_products for update to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- Make your user an admin (create the user first under Authentication > Users):
-- update auth.users set raw_app_meta_data = raw_app_meta_data || '{"role":"admin"}' where email = 'YOUR EMAIL';
