-- Harden function search_path and tighten EXECUTE privileges
alter function public.set_updated_at() set search_path = public;
alter function public.calculate_booking_total(uuid, date, integer, integer) security invoker;

-- Revoke PUBLIC/anon execute on admin-only & trigger functions
revoke all on function public.sync_booking_slot_reservations() from public, anon, authenticated;
revoke all on function public.claim_initial_admin(text) from public, anon;
grant execute on function public.claim_initial_admin(text) to authenticated;

revoke all on function public.admin_create_booking(uuid, date, integer, integer, text, text, text, integer, integer, text, text, text) from public, anon;
grant execute on function public.admin_create_booking(uuid, date, integer, integer, text, text, text, integer, integer, text, text, text) to authenticated;

revoke all on function public.admin_toggle_slot_block(uuid, date, integer, text) from public, anon;
grant execute on function public.admin_toggle_slot_block(uuid, date, integer, text) to authenticated;

revoke all on function public.is_owner() from public, anon;
grant execute on function public.is_owner() to authenticated;
