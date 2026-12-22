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
