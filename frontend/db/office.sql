-- Office tables. Safe to run more than once: it only adds what is missing.
create table if not exists office_products (
  slug text primary key,
  price numeric(10,2) check (price >= 0),
  sizes text[],
  in_stock boolean not null default true,
  hidden boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table office_products add column if not exists affiliate_url text;

-- Announcement, home banners and category names/order, one row each.
create table if not exists office_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

-- Clicks on affiliate links, counted per product per day.
create table if not exists office_clicks (
  slug text not null,
  day date not null default current_date,
  clicks integer not null default 0,
  primary key (slug, day)
);

-- Managing products: edited or new details, deleted products, uploaded pictures.
alter table office_products add column if not exists details jsonb;
alter table office_products add column if not exists is_new boolean not null default false;
alter table office_products add column if not exists deleted boolean not null default false;

create table if not exists office_images (
  id uuid primary key default gen_random_uuid(),
  type text not null,
  bytes bytea not null,
  created_at timestamptz not null default now()
);
