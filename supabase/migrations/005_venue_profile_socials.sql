-- ============================================================================
-- ILSA Turf Booking - Venue Social Profile Links (Instagram & Facebook)
-- ============================================================================

alter table public.venue_settings
  add column if not exists instagram_url text not null default '',
  add column if not exists facebook_url text not null default '';
