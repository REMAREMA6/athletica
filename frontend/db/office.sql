-- Office, step 1: what the marketer can change on a product. Run once in the Neon SQL Editor.
create table if not exists office_products (
  slug text primary key,
  price numeric(10,2) check (price >= 0),
  sizes text[],
  in_stock boolean not null default true,
  hidden boolean not null default false,
  updated_at timestamptz not null default now()
);
