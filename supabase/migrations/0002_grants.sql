-- Table access for the Data API.
-- New Supabase projects no longer give the anon/authenticated roles access to new
-- tables automatically, so we grant exactly what the app needs. Row Level Security
-- (from 0001) still decides WHICH rows each user can touch.
-- Run once in Supabase: SQL Editor > New query > paste > Run.

-- Signed-in users: their own private data (RLS limits it to their rows).
grant select, insert, update, delete on
  public.profiles, public.body_analyses, public.color_analyses, public.fashion_preferences,
  public.outfit_recommendations, public.saved_outfits
to authenticated;

-- Catalogue: everyone can read; writes are allowed by grant but RLS only lets admins through.
grant select on public.products, public.product_prices, public.product_matches to anon, authenticated;
grant insert, update, delete on public.products, public.product_prices, public.product_matches to authenticated;

-- Admin list and click analytics: readable only where RLS allows (admins).
grant select on public.admin_users, public.affiliate_clicks to authenticated;

-- The backend's secret key (service_role) needs full access for click logging and admin jobs.
grant all on all tables in schema public to service_role;
