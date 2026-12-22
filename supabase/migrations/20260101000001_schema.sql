-- Sagara Electronics: core schema.

create extension if not exists pg_trgm with schema extensions;

-- Privileges are opt-in: nothing in `public` is reachable through the Data API
-- until a later migration grants it explicitly.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
alter default privileges revoke execute on functions from public;

create type public.app_locale as enum ('id', 'en');
create type public.user_role as enum ('ADMIN', 'SALES');
create type public.product_status as enum ('DRAFT', 'PUBLISHED', 'ARCHIVED');
create type public.product_availability as enum ('IN_STOCK', 'LIMITED', 'PRE_ORDER', 'OUT_OF_STOCK');
create type public.inquiry_status as enum ('NEW', 'ASSIGNED', 'CONTACTED', 'QUOTED', 'WON', 'LOST', 'CLOSED');
create type public.follow_up_type as enum ('CALL', 'EMAIL', 'WHATSAPP', 'MEETING', 'OTHER');
create type public.notification_type as enum ('INQUIRY_CREATED', 'INQUIRY_ASSIGNED', 'INQUIRY_STATUS_CHANGED');

create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ---------------------------------------------------------------- identity
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text not null check (length(btrim(full_name)) between 2 and 120),
  phone text,
  role public.user_role not null default 'SALES',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index profiles_email_key on public.profiles (lower(email));
create index profiles_role_idx on public.profiles (role) where is_active;

-- ---------------------------------------------------------------- catalog
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null constraint categories_slug_key unique
    check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  image_path text,
  sort_order integer not null default 0,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.category_translations (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories (id) on delete cascade,
  locale public.app_locale not null,
  name text not null check (length(btrim(name)) > 0),
  description text not null default '',
  constraint category_translations_locale_key unique (category_id, locale)
);

create table public.brands (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) > 0),
  slug text not null constraint brands_slug_key unique
    check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  logo_path text,
  description_id text not null default '',
  description_en text not null default '',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index brands_name_key on public.brands (lower(name));

create table public.products (
  id uuid primary key default gen_random_uuid(),
  sku text not null check (sku ~ '^[A-Z0-9][A-Z0-9._/-]{1,63}$'),
  model text not null check (length(btrim(model)) > 0),
  slug text not null constraint products_slug_key unique
    check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  brand_id uuid not null references public.brands (id) on delete restrict,
  category_id uuid not null references public.categories (id) on delete restrict,
  regular_price numeric(15, 2) not null check (regular_price > 0),
  promo_price numeric(15, 2) check (promo_price > 0),
  effective_price numeric(15, 2) generated always as (coalesce(promo_price, regular_price)) stored,
  currency char(3) not null default 'IDR' check (currency = 'IDR'),
  availability public.product_availability not null default 'IN_STOCK',
  status public.product_status not null default 'DRAFT',
  is_featured boolean not null default false,
  published_at timestamptz,
  archived_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint products_sku_key unique (sku),
  constraint products_promo_not_above_regular check (promo_price is null or promo_price <= regular_price)
);
create index products_brand_idx on public.products (brand_id);
create index products_category_idx on public.products (category_id);
create index products_listing_idx on public.products (status, created_at desc);
create index products_price_idx on public.products (effective_price) where status = 'PUBLISHED';
create index products_featured_idx on public.products (created_at desc) where status = 'PUBLISHED' and is_featured;
create index products_sku_trgm on public.products using gin (sku extensions.gin_trgm_ops);
create index products_model_trgm on public.products using gin (model extensions.gin_trgm_ops);

create table public.product_translations (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  locale public.app_locale not null,
  name text not null default '',
  description text not null default '',
  highlights text[] not null default '{}',
  seo_title text not null default '',
  seo_description text not null default '',
  constraint product_translations_locale_key unique (product_id, locale)
);
create index product_translations_name_trgm on public.product_translations using gin (name extensions.gin_trgm_ops);

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  storage_path text not null check (length(storage_path) between 1 and 500),
  alt_id text not null default '',
  alt_en text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create index product_images_product_idx on public.product_images (product_id, sort_order);

create table public.product_specifications (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  name_id text not null check (length(btrim(name_id)) > 0),
  name_en text not null check (length(btrim(name_en)) > 0),
  value_id text not null check (length(btrim(value_id)) > 0),
  value_en text not null check (length(btrim(value_en)) > 0),
  sort_order integer not null default 0
);
create index product_specifications_product_idx on public.product_specifications (product_id, sort_order);

-- ---------------------------------------------------------------- customers & inquiries
create table public.customers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  company_name text not null,
  email text not null,
  email_normalized text generated always as (lower(btrim(email))) stored
    constraint customers_email_normalized_key unique,
  phone text not null,
  country text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create sequence public.inquiry_number_seq;

create table public.inquiries (
  id uuid primary key default gen_random_uuid(),
  inquiry_number text not null default '' constraint inquiries_number_key unique, -- set by trigger
  customer_id uuid not null references public.customers (id) on delete restrict,
  assigned_to uuid references public.profiles (id) on delete set null,
  status public.inquiry_status not null default 'NEW',
  message text not null default '' check (length(message) <= 2000),
  -- Contact details exactly as submitted. The shared customer record is never
  -- overwritten by an anonymous form post, so differences are visible here.
  contact_name text not null,
  contact_company text not null,
  contact_email text not null,
  contact_phone text not null,
  contact_country text not null,
  locale public.app_locale not null default 'id',
  privacy_consent_at timestamptz not null,
  submission_key uuid not null constraint inquiries_submission_key unique,
  items_signature text not null,
  submitted_at timestamptz not null default now(),
  assigned_at timestamptz,
  updated_at timestamptz not null default now()
);
create index inquiries_customer_idx on public.inquiries (customer_id, submitted_at desc);
create index inquiries_assigned_idx on public.inquiries (assigned_to, status);
create index inquiries_status_idx on public.inquiries (status, submitted_at desc);
create index inquiries_submitted_idx on public.inquiries (submitted_at desc);

create table public.inquiry_items (
  id uuid primary key default gen_random_uuid(),
  inquiry_id uuid not null references public.inquiries (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  product_name_id text not null,
  product_name_en text not null,
  sku_snapshot text not null,
  quantity integer not null check (quantity between 1 and 9999),
  unit_price_snapshot numeric(15, 2) not null check (unit_price_snapshot >= 0),
  currency char(3) not null default 'IDR',
  constraint inquiry_items_product_key unique (inquiry_id, product_id)
);
create index inquiry_items_product_idx on public.inquiry_items (product_id);

create table public.inquiry_status_history (
  id uuid primary key default gen_random_uuid(),
  inquiry_id uuid not null references public.inquiries (id) on delete cascade,
  previous_status public.inquiry_status,
  new_status public.inquiry_status not null,
  changed_by uuid references public.profiles (id) on delete set null,
  description text check (length(description) <= 500),
  created_at timestamptz not null default now()
);
create index inquiry_status_history_idx on public.inquiry_status_history (inquiry_id, created_at);
create index inquiry_status_history_actor_idx on public.inquiry_status_history (changed_by);

create table public.inquiry_internal_notes (
  id uuid primary key default gen_random_uuid(),
  inquiry_id uuid not null references public.inquiries (id) on delete cascade,
  author_id uuid references public.profiles (id) on delete set null,
  body text not null check (length(btrim(body)) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index inquiry_internal_notes_idx on public.inquiry_internal_notes (inquiry_id, created_at);
create index inquiry_internal_notes_author_idx on public.inquiry_internal_notes (author_id);

create table public.inquiry_follow_ups (
  id uuid primary key default gen_random_uuid(),
  inquiry_id uuid not null references public.inquiries (id) on delete cascade,
  author_id uuid references public.profiles (id) on delete set null,
  type public.follow_up_type not null,
  summary text not null check (length(btrim(summary)) between 1 and 1000),
  scheduled_at timestamptz not null,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);
create index inquiry_follow_ups_idx on public.inquiry_follow_ups (inquiry_id, scheduled_at);
create index inquiry_follow_ups_author_idx on public.inquiry_follow_ups (author_id);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  type public.notification_type not null,
  inquiry_id uuid references public.inquiries (id) on delete cascade,
  data jsonb not null default '{}',
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);
create index notifications_inquiry_idx on public.notifications (inquiry_id);

-- ---------------------------------------------------------------- settings & abuse control
create table public.website_settings (
  id uuid primary key default gen_random_uuid(),
  singleton boolean not null default true unique check (singleton),
  company_name text not null,
  logo_path text,
  description_id text not null default '',
  description_en text not null default '',
  address text not null default '',
  phone text not null default '',
  email text not null default '',
  whatsapp_number text not null default '' check (whatsapp_number ~ '^([1-9][0-9]{7,14})?$'),
  linkedin_url text not null default '',
  instagram_url text not null default '',
  facebook_url text not null default '',
  youtube_url text not null default '',
  meta_title_id text not null default '',
  meta_title_en text not null default '',
  meta_description_id text not null default '',
  meta_description_en text not null default '',
  default_locale public.app_locale not null default 'id',
  updated_at timestamptz not null default now()
);

create table public.rate_limit_events (
  id uuid primary key default gen_random_uuid(),
  bucket text not null,
  created_at timestamptz not null default now()
);
create index rate_limit_events_idx on public.rate_limit_events (bucket, created_at);

do $$
declare t text;
begin
  foreach t in array array['profiles','categories','brands','products','customers','inquiries','website_settings'] loop
    execute format('create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()', t);
  end loop;
end $$;

insert into public.website_settings (
  company_name, description_id, description_en, address, phone, email,
  meta_title_id, meta_title_en, meta_description_id, meta_description_en
) values (
  'Sagara Electronics',
  'Pemasok perangkat elektronik dan teknologi untuk kebutuhan bisnis di Indonesia.',
  'Electronics and technology supply for businesses in Indonesia.',
  'Jl. Contoh Niaga No. 18, Jakarta Selatan 12190, Indonesia',
  '+62 21 5550 0100',
  'sales@sagara-electronics.example',
  'Sagara Electronics | Katalog Elektronik untuk Bisnis',
  'Sagara Electronics | Business Electronics Catalog',
  'Jelajahi laptop, jaringan, server, printer, dan perangkat keamanan dengan harga terbuka. Kirim satu permintaan untuk banyak produk.',
  'Browse laptops, networking, servers, printers and security devices with public pricing. Send one inquiry for many products.'
);
