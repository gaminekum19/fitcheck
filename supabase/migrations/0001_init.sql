-- FitCheck initial schema (blueprint §12).
-- Run once in Supabase: Dashboard > SQL Editor > New query > paste this file > Run.
-- Every table has Row Level Security on. Users can only see their own private rows.
-- The product catalogue is public to read and writable only by admins.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Admins. No policies allow writes, so only the SQL Editor (or the server's
-- secret key) can add an admin. Ordinary users can never make themselves admin.
-- ---------------------------------------------------------------------------
create table public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admin_users enable row level security;

create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.admin_users a where a.user_id = (select auth.uid()));
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

create policy "admins can see the admin list" on public.admin_users
  for select to authenticated using ((select public.is_admin()));

-- Shared trigger to keep updated_at current.
create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- User-owned tables
-- ---------------------------------------------------------------------------
create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) <= 80),
  preferences_summary jsonb not null default '{}'::jsonb,
  photo_consent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.body_analyses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  body_shape_estimate text not null check (body_shape_estimate in
    ('pear', 'rectangle', 'hourglass', 'inverted_triangle', 'apple', 'uncertain')),
  confidence numeric(4, 3) check (confidence between 0 and 1),
  quality jsonb not null default '{}'::jsonb,
  proportions jsonb,            -- only stored when landmarks were reliable
  user_corrected boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.color_analyses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  undertone_estimate text not null check (undertone_estimate in ('warm', 'cool', 'neutral', 'uncertain')),
  palette jsonb not null default '[]'::jsonb,
  confidence numeric(4, 3) check (confidence between 0 and 1),
  quality jsonb not null default '{}'::jsonb,
  user_corrected boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.fashion_preferences (
  user_id uuid primary key references auth.users (id) on delete cascade,
  preferred_styles text[] not null default '{}',
  colours text[] not null default '{}',
  sizes jsonb not null default '{}'::jsonb,
  budget_min_inr integer check (budget_min_inr >= 0),
  budget_max_inr integer check (budget_max_inr >= 0),
  coverage text,
  dislikes text[] not null default '{}',
  updated_at timestamptz not null default now()
);

create table public.outfit_recommendations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  selected_occasion text not null,
  custom_occasion text,
  outfits jsonb not null,
  explanation text,
  source text not null default 'rules' check (source in ('rules', 'rules+gemini')),
  body_analysis_id uuid references public.body_analyses (id) on delete set null,
  color_analysis_id uuid references public.color_analyses (id) on delete set null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Catalogue (public read, admin write)
-- ---------------------------------------------------------------------------
create table public.products (
  id uuid primary key default gen_random_uuid(),
  platform text not null check (platform in ('meesho', 'flipkart', 'amazon', 'myntra', 'ajio', 'other')),
  retailer_product_id text,
  product_name text not null,
  brand text,
  category text not null check (category in
    ('tops', 'bottoms', 'dresses', 'ethnic', 'winterwear', 'coords', 'skirts', 'footwear', 'accessories', 'other')),
  subcategory text,
  colour text,
  pattern text,
  fabric text,
  sizes text[] not null default '{}',
  occasion_tags text[] not null default '{}',
  attributes jsonb not null default '{}'::jsonb,
  image_url text,
  normal_product_url text not null check (normal_product_url ~ '^https://'),
  affiliate_url text check (affiliate_url is null or affiliate_url ~ '^https://'),
  affiliate_status text not null default 'normal_link'
    check (affiliate_status in ('approved_affiliate', 'normal_link', 'pending', 'unavailable')),
  status text not null default 'draft' check (status in ('draft', 'active', 'disabled', 'archived')),
  link_check_status text not null default 'unchecked'
    check (link_check_status in ('unchecked', 'ok', 'broken', 'not_exact_product')),
  link_checked_at timestamptz,
  match_group_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- an affiliate URL may only be marked approved when one is actually stored
  constraint affiliate_needs_url check (affiliate_status <> 'approved_affiliate' or affiliate_url is not null),
  unique (platform, retailer_product_id)
);
create index products_category_idx on public.products (category) where status = 'active';
create index products_platform_idx on public.products (platform);
create index products_match_group_idx on public.products (match_group_id);
create index products_occasion_idx on public.products using gin (occasion_tags);

create table public.product_prices (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  variant text,
  price_inr numeric(10, 2) not null check (price_inr > 0),
  currency text not null default 'INR' check (currency = 'INR'),
  availability text not null default 'unknown' check (availability in ('in_stock', 'out_of_stock', 'unknown')),
  source_type text not null check (source_type in ('manual_verified', 'approved_feed', 'approved_api')),
  last_verified_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index product_prices_product_idx on public.product_prices (product_id, last_verified_at desc);

create table public.product_matches (
  match_group_id uuid not null,
  product_id uuid not null references public.products (id) on delete cascade,
  match_type text not null check (match_type in ('exact', 'similar')),
  confidence numeric(4, 3) check (confidence between 0 and 1),
  verification_status text not null default 'unverified' check (verification_status in ('verified', 'unverified', 'rejected')),
  created_at timestamptz not null default now(),
  primary key (match_group_id, product_id)
);

-- ---------------------------------------------------------------------------
-- More user-owned tables
-- ---------------------------------------------------------------------------
create table public.saved_outfits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  recommendation_id uuid references public.outfit_recommendations (id) on delete cascade,
  product_id uuid references public.products (id) on delete cascade,
  outfit_index integer,
  created_at timestamptz not null default now(),
  constraint saved_something check (recommendation_id is not null or product_id is not null)
);
create index saved_outfits_user_idx on public.saved_outfits (user_id);

-- Click analytics: no IP, no user agent. Written only by the backend.
create table public.affiliate_clicks (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  platform text not null,
  link_type text not null check (link_type in ('affiliate', 'direct')),
  user_id uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index affiliate_clicks_product_idx on public.affiliate_clicks (product_id, created_at desc);

create index body_analyses_user_idx on public.body_analyses (user_id, created_at desc);
create index color_analyses_user_idx on public.color_analyses (user_id, created_at desc);
create index outfit_recommendations_user_idx on public.outfit_recommendations (user_id, created_at desc);

create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();
create trigger prefs_touch before update on public.fashion_preferences
  for each row execute function public.touch_updated_at();
create trigger products_touch before update on public.products
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.body_analyses enable row level security;
alter table public.color_analyses enable row level security;
alter table public.fashion_preferences enable row level security;
alter table public.outfit_recommendations enable row level security;
alter table public.products enable row level security;
alter table public.product_prices enable row level security;
alter table public.product_matches enable row level security;
alter table public.saved_outfits enable row level security;
alter table public.affiliate_clicks enable row level security;

-- Own rows only: select / insert / update / delete.
do $$
declare t text;
begin
  foreach t in array array['profiles', 'body_analyses', 'color_analyses', 'fashion_preferences',
                           'outfit_recommendations', 'saved_outfits']
  loop
    execute format('create policy "own rows: read" on public.%I for select to authenticated using ((select auth.uid()) = user_id)', t);
    execute format('create policy "own rows: insert" on public.%I for insert to authenticated with check ((select auth.uid()) = user_id)', t);
    execute format('create policy "own rows: update" on public.%I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
    execute format('create policy "own rows: delete" on public.%I for delete to authenticated using ((select auth.uid()) = user_id)', t);
  end loop;
end $$;

-- Catalogue: anyone reads active products; admins read and write everything.
create policy "public reads active products" on public.products
  for select to anon, authenticated using (status = 'active' or (select public.is_admin()));
create policy "admins write products" on public.products
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "public reads prices of active products" on public.product_prices
  for select to anon, authenticated using (
    exists (select 1 from public.products p where p.id = product_id and (p.status = 'active' or (select public.is_admin())))
  );
create policy "admins write prices" on public.product_prices
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "public reads verified matches" on public.product_matches
  for select to anon, authenticated using (verification_status = 'verified' or (select public.is_admin()));
create policy "admins write matches" on public.product_matches
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- Clicks: only admins can read. Inserts come from the backend with the secret key.
create policy "admins read clicks" on public.affiliate_clicks
  for select to authenticated using ((select public.is_admin()));

-- ---------------------------------------------------------------------------
-- Create a profile row automatically when someone signs up.
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (user_id, display_name)
  values (new.id, nullif(left(coalesce(new.raw_user_meta_data ->> 'display_name', ''), 80), ''));
  insert into public.fashion_preferences (user_id) values (new.id);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
