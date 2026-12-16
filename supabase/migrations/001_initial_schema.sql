-- ============================================================================
-- Ima Lairembi Sports Arena (ILSA) — Turf Booking Database Schema
-- ============================================================================

create extension if not exists pgcrypto;

-- 1. Admin Users (linked to Supabase Auth)
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null default 'ILSA Admin',
  role text not null default 'owner' check (role in ('owner', 'staff')),
  created_at timestamptz not null default now()
);

-- Helper: check if current authenticated user is an admin
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admin_users where user_id = auth.uid()
  );
$$;

create or replace function public.is_owner()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admin_users where user_id = auth.uid() and role = 'owner'
  );
$$;

-- Helper: check if any admin exists yet (for first-time setup UI)
create or replace function public.has_any_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admin_users);
$$;

-- Helper: first authenticated user can claim initial owner role ONLY when table is empty
create or replace function public.claim_initial_admin(p_full_name text default 'ILSA Owner')
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_email text;
begin
  if v_uid is null then
    raise exception 'NOT_AUTHENTICATED';
  end if;

  -- Advisory lock prevents race condition during first-time setup
  perform pg_advisory_xact_lock(918273645);

  if exists (select 1 from public.admin_users) then
    return exists (select 1 from public.admin_users where user_id = v_uid);
  end if;

  select email into v_email from auth.users where id = v_uid;

  insert into public.admin_users (user_id, email, full_name, role)
  values (v_uid, coalesce(v_email, 'admin@ilsa.local'), coalesce(nullif(trim(p_full_name), ''), 'ILSA Owner'), 'owner');

  return true;
end;
$$;

-- 2. Venue Settings (single editable row, id = 1)
create table if not exists public.venue_settings (
  id integer primary key default 1 check (id = 1),
  name text not null default 'Ima Lairembi Sports Arena',
  short_name text not null default 'ILSA',
  tagline text not null default 'Football Turf · Training · Fitness',
  description text not null default 'Ima Lairembi Sports Arena is a modern sports facility in Mayang Imphal offering quality football turf rentals, structured football training, and fitness programs. Ideal for friendly matches, team practices, tournaments, and personal conditioning.',
  address text not null default 'Mayang Imphal Bazar Maning, next to Sayon Gym, Imphal, Manipur 795132',
  city text not null default 'Imphal, Manipur',
  plus_code text not null default 'JV8P+QC Mayang Imphal, Manipur',
  maps_url text not null default 'https://share.google/XGiNtXSELqPIESGzs',
  latitude double precision not null default 24.6169897,
  longitude double precision not null default 93.8860303,
  whatsapp_number text not null default '919876543210',
  contact_phone text not null default '+91 98765 43210',
  upi_id text not null default 'ilsa.arena@upi',
  upi_payee_name text not null default 'Ima Lairembi Sports Arena',
  open_hour integer not null default 6 check (open_hour >= 0 and open_hour <= 23),
  close_hour integer not null default 23 check (close_hour >= 1 and close_hour <= 24 and close_hour > open_hour),
  floodlight_start_hour integer not null default 17 check (floodlight_start_hour >= 0 and floodlight_start_hour <= 23),
  advance_percent integer not null default 30 check (advance_percent >= 0 and advance_percent <= 100),
  allow_cash_booking boolean not null default true,
  auto_confirm_cash boolean not null default false,
  booking_window_days integer not null default 14 check (booking_window_days >= 1 and booking_window_days <= 90),
  cancellation_policy text not null default 'Free reschedule up to 4 hours before kickoff. Advance UPI payments can be adjusted to another available slot.',
  amenities jsonb not null default '["FIFA-Grade Artificial Turf","LED Floodlights","Drinking Water","Parking Space","First-Aid Kit","Training & Fitness Zone"]'::jsonb,
  updated_at timestamptz not null default now()
);

-- 3. Pitches / Fields
create table if not exists public.pitches (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  size_label text not null default '7v7 / 5v5 Turf',
  description text not null default '',
  day_price integer not null default 800 check (day_price >= 0),
  night_price integer not null default 1200 check (night_price >= 0),
  weekend_day_price integer not null default 1000 check (weekend_day_price >= 0),
  weekend_night_price integer not null default 1400 check (weekend_night_price >= 0),
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Training & Fitness Programs (ILSA core offering)
create table if not exists public.training_programs (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  schedule text not null,
  price_label text not null,
  description text not null default '',
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. Bookings
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  booking_code text not null unique,
  pitch_id uuid not null references public.pitches(id) on delete restrict,
  booking_date date not null,
  start_hour integer not null check (start_hour >= 0 and start_hour <= 23),
  duration_hours integer not null default 1 check (duration_hours >= 1 and duration_hours <= 8),
  customer_name text not null,
  customer_phone text not null,
  customer_notes text not null default '',
  total_amount integer not null check (total_amount >= 0),
  paid_amount integer not null default 0 check (paid_amount >= 0),
  payment_method text not null check (payment_method in ('upi', 'cash', 'upi_cash')),
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid', 'partial', 'paid')),
  upi_utr text not null default '',
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'completed', 'cancelled', 'no_show')),
  source text not null default 'website' check (source in ('website', 'walk_in', 'phone', 'whatsapp')),
  admin_notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_bookings_date_pitch on public.bookings (booking_date, pitch_id);
create index if not exists idx_bookings_status on public.bookings (status);
create index if not exists idx_bookings_created_at on public.bookings (created_at desc);

-- 6. Slot Reservations (Atomic Double-Booking Lock + Privacy-Safe Public View)
create table if not exists public.slot_reservations (
  id uuid primary key default gen_random_uuid(),
  pitch_id uuid not null references public.pitches(id) on delete cascade,
  slot_date date not null,
  slot_hour integer not null check (slot_hour >= 0 and slot_hour <= 23),
  reservation_type text not null check (reservation_type in ('pending', 'confirmed', 'blocked')),
  booking_id uuid references public.bookings(id) on delete cascade,
  block_reason text,
  created_at timestamptz not null default now(),
  unique (pitch_id, slot_date, slot_hour),
  check (
    (booking_id is not null and block_reason is null)
    or (booking_id is null and block_reason is not null)
  )
);

create index if not exists idx_slot_res_date_pitch on public.slot_reservations (slot_date, pitch_id);

-- 7. Triggers: updated_at maintenance + automatic slot release/sync on booking status change
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_venue_settings_updated_at on public.venue_settings;
create trigger trg_venue_settings_updated_at before update on public.venue_settings
  for each row execute function public.set_updated_at();

drop trigger if exists trg_pitches_updated_at on public.pitches;
create trigger trg_pitches_updated_at before update on public.pitches
  for each row execute function public.set_updated_at();

drop trigger if exists trg_training_programs_updated_at on public.training_programs;
create trigger trg_training_programs_updated_at before update on public.training_programs
  for each row execute function public.set_updated_at();

drop trigger if exists trg_bookings_updated_at on public.bookings;
create trigger trg_bookings_updated_at before update on public.bookings
  for each row execute function public.set_updated_at();

create or replace function public.sync_booking_slot_reservations()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_hour integer;
begin
  if new.status in ('cancelled', 'no_show') then
    delete from public.slot_reservations where booking_id = new.id;
  elsif old.status in ('cancelled', 'no_show') and new.status in ('pending', 'confirmed', 'completed') then
    for v_hour in new.start_hour .. (new.start_hour + new.duration_hours - 1) loop
      begin
        insert into public.slot_reservations (
          pitch_id, slot_date, slot_hour, reservation_type, booking_id
        ) values (
          new.pitch_id,
          new.booking_date,
          v_hour,
          case when new.status = 'pending' then 'pending' else 'confirmed' end,
          new.id
        );
      exception when unique_violation then
        raise exception 'SLOT_ALREADY_TAKEN';
      end;
    end loop;
  elsif new.status in ('confirmed', 'completed') then
    update public.slot_reservations
      set reservation_type = 'confirmed'
      where booking_id = new.id;
  elsif new.status = 'pending' then
    update public.slot_reservations
      set reservation_type = 'pending'
      where booking_id = new.id;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_sync_booking_slots on public.bookings;
create trigger trg_sync_booking_slots
  after update of status on public.bookings
  for each row execute function public.sync_booking_slot_reservations();

-- 8. Server-side Pricing Helper
create or replace function public.calculate_booking_total(
  p_pitch_id uuid,
  p_date date,
  p_start_hour integer,
  p_duration_hours integer
)
returns integer
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_pitch public.pitches%rowtype;
  v_settings public.venue_settings%rowtype;
  v_is_weekend boolean;
  v_hour integer;
  v_total integer := 0;
begin
  select * into v_pitch from public.pitches where id = p_pitch_id;
  if not found then
    raise exception 'PITCH_NOT_FOUND';
  end if;

  select * into v_settings from public.venue_settings where id = 1;
  -- Postgres extract(dow): 0 = Sunday, 6 = Saturday
  v_is_weekend := extract(dow from p_date) in (0, 6);

  for v_hour in p_start_hour .. (p_start_hour + p_duration_hours - 1) loop
    if v_hour >= v_settings.floodlight_start_hour then
      v_total := v_total + case when v_is_weekend then v_pitch.weekend_night_price else v_pitch.night_price end;
    else
      v_total := v_total + case when v_is_weekend then v_pitch.weekend_day_price else v_pitch.day_price end;
    end if;
  end loop;

  return v_total;
end;
$$;

-- 9. Public Booking Creation RPC (Atomic, Double-Booking Proof, Tamper-Proof Pricing)
create or replace function public.create_public_booking(
  p_pitch_id uuid,
  p_booking_date date,
  p_start_hour integer,
  p_duration_hours integer,
  p_customer_name text,
  p_customer_phone text,
  p_payment_method text,
  p_upi_utr text default '',
  p_customer_notes text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_settings public.venue_settings%rowtype;
  v_pitch public.pitches%rowtype;
  v_total integer;
  v_code text;
  v_status text;
  v_booking_id uuid;
  v_hour integer;
  v_clean_phone text;
  v_ist_today date;
begin
  select * into v_settings from public.venue_settings where id = 1;
  select * into v_pitch from public.pitches where id = p_pitch_id and is_active = true;

  if not found then
    raise exception 'PITCH_UNAVAILABLE';
  end if;

  v_ist_today := (now() at time zone 'Asia/Kolkata')::date;

  if p_booking_date < v_ist_today then
    raise exception 'DATE_IN_PAST';
  end if;

  if p_booking_date = v_ist_today and p_start_hour <= extract(hour from (now() at time zone 'Asia/Kolkata'))::integer then
    raise exception 'SLOT_IN_PAST';
  end if;

  if p_booking_date > (v_ist_today + v_settings.booking_window_days) then
    raise exception 'DATE_OUTSIDE_WINDOW';
  end if;

  if p_duration_hours < 1 or p_duration_hours > 6 then
    raise exception 'INVALID_DURATION';
  end if;

  if p_start_hour < v_settings.open_hour or (p_start_hour + p_duration_hours) > v_settings.close_hour then
    raise exception 'OUTSIDE_OPERATING_HOURS';
  end if;

  if trim(coalesce(p_customer_name, '')) = '' then
    raise exception 'NAME_REQUIRED';
  end if;

  v_clean_phone := regexp_replace(coalesce(p_customer_phone, ''), '[^0-9]', '', 'g');
  if length(v_clean_phone) < 10 then
    raise exception 'INVALID_PHONE';
  end if;

  if p_payment_method not in ('upi', 'cash', 'upi_cash') then
    raise exception 'INVALID_PAYMENT_METHOD';
  end if;

  if p_payment_method = 'cash' and not v_settings.allow_cash_booking then
    raise exception 'CASH_BOOKING_DISABLED';
  end if;

  v_total := public.calculate_booking_total(p_pitch_id, p_booking_date, p_start_hour, p_duration_hours);

  v_status := case
    when p_payment_method = 'cash' and v_settings.auto_confirm_cash then 'confirmed'
    else 'pending'
  end;

  v_code := 'ILSA-' || to_char(p_booking_date, 'YYMMDD') || '-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 4));

  insert into public.bookings (
    booking_code,
    pitch_id,
    booking_date,
    start_hour,
    duration_hours,
    customer_name,
    customer_phone,
    customer_notes,
    total_amount,
    paid_amount,
    payment_method,
    payment_status,
    upi_utr,
    status,
    source
  ) values (
    v_code,
    p_pitch_id,
    p_booking_date,
    p_start_hour,
    p_duration_hours,
    trim(p_customer_name),
    v_clean_phone,
    trim(coalesce(p_customer_notes, '')),
    v_total,
    0,
    p_payment_method,
    'unpaid',
    trim(coalesce(p_upi_utr, '')),
    v_status,
    'website'
  ) returning id into v_booking_id;

  -- Atomically reserve every hour in the booking
  for v_hour in p_start_hour .. (p_start_hour + p_duration_hours - 1) loop
    begin
      insert into public.slot_reservations (
        pitch_id, slot_date, slot_hour, reservation_type, booking_id
      ) values (
        p_pitch_id, p_booking_date, v_hour, v_status, v_booking_id
      );
    exception when unique_violation then
      raise exception 'SLOT_ALREADY_TAKEN';
    end;
  end loop;

  return jsonb_build_object(
    'id', v_booking_id,
    'booking_code', v_code,
    'pitch_id', p_pitch_id,
    'pitch_name', v_pitch.name,
    'booking_date', p_booking_date,
    'start_hour', p_start_hour,
    'duration_hours', p_duration_hours,
    'total_amount', v_total,
    'status', v_status,
    'payment_method', p_payment_method
  );
end;
$$;

-- 10. Public Booking Lookup RPC (Privacy-safe: requires booking code + last 4 digits of phone)
create or replace function public.lookup_booking(
  p_booking_code text,
  p_phone_last4 text
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_result jsonb;
begin
  select jsonb_build_object(
    'booking_code', b.booking_code,
    'pitch_name', p.name,
    'booking_date', b.booking_date,
    'start_hour', b.start_hour,
    'duration_hours', b.duration_hours,
    'customer_name', b.customer_name,
    'total_amount', b.total_amount,
    'paid_amount', b.paid_amount,
    'payment_method', b.payment_method,
    'payment_status', b.payment_status,
    'upi_utr', b.upi_utr,
    'status', b.status,
    'created_at', b.created_at
  )
  into v_result
  from public.bookings b
  join public.pitches p on p.id = b.pitch_id
  where upper(b.booking_code) = upper(trim(p_booking_code))
    and right(regexp_replace(b.customer_phone, '[^0-9]', '', 'g'), 4) = right(regexp_replace(p_phone_last4, '[^0-9]', '', 'g'), 4)
  limit 1;

  return v_result;
end;
$$;

-- 11. Admin Walk-in / Manual Booking RPC (Atomic)
create or replace function public.admin_create_booking(
  p_pitch_id uuid,
  p_booking_date date,
  p_start_hour integer,
  p_duration_hours integer,
  p_customer_name text,
  p_customer_phone text,
  p_payment_method text,
  p_total_amount integer default null,
  p_paid_amount integer default 0,
  p_upi_utr text default '',
  p_source text default 'walk_in',
  p_admin_notes text default ''
)
returns public.bookings
language plpgsql
security definer
set search_path = public
as $$
declare
  v_total integer;
  v_paid integer;
  v_pay_status text;
  v_code text;
  v_booking public.bookings%rowtype;
  v_hour integer;
  v_clean_phone text;
begin
  if not public.is_admin() then
    raise exception 'ADMIN_ONLY';
  end if;

  v_total := coalesce(p_total_amount, public.calculate_booking_total(p_pitch_id, p_booking_date, p_start_hour, p_duration_hours));
  v_paid := greatest(0, coalesce(p_paid_amount, 0));
  v_pay_status := case
    when v_paid >= v_total and v_total > 0 then 'paid'
    when v_paid > 0 then 'partial'
    else 'unpaid'
  end;

  v_clean_phone := regexp_replace(coalesce(p_customer_phone, ''), '[^0-9]', '', 'g');
  v_code := 'ILSA-' || to_char(p_booking_date, 'YYMMDD') || '-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 4));

  insert into public.bookings (
    booking_code, pitch_id, booking_date, start_hour, duration_hours,
    customer_name, customer_phone, total_amount, paid_amount,
    payment_method, payment_status, upi_utr, status, source, admin_notes
  ) values (
    v_code, p_pitch_id, p_booking_date, p_start_hour, p_duration_hours,
    trim(p_customer_name), v_clean_phone, v_total, v_paid,
    p_payment_method, v_pay_status, trim(coalesce(p_upi_utr, '')), 'confirmed',
    p_source, trim(coalesce(p_admin_notes, ''))
  ) returning * into v_booking;

  for v_hour in p_start_hour .. (p_start_hour + p_duration_hours - 1) loop
    begin
      insert into public.slot_reservations (
        pitch_id, slot_date, slot_hour, reservation_type, booking_id
      ) values (
        p_pitch_id, p_booking_date, v_hour, 'confirmed', v_booking.id
      );
    exception when unique_violation then
      raise exception 'SLOT_ALREADY_TAKEN';
    end;
  end loop;

  return v_booking;
end;
$$;

-- 12. Admin Block / Unblock Slot RPC (Maintenance / Academy Training)
create or replace function public.admin_toggle_slot_block(
  p_pitch_id uuid,
  p_slot_date date,
  p_slot_hour integer,
  p_reason text default 'Blocked by Admin'
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_existing public.slot_reservations%rowtype;
begin
  if not public.is_admin() then
    raise exception 'ADMIN_ONLY';
  end if;

  select * into v_existing
  from public.slot_reservations
  where pitch_id = p_pitch_id and slot_date = p_slot_date and slot_hour = p_slot_hour;

  if found then
    if v_existing.booking_id is not null then
      raise exception 'SLOT_HAS_BOOKING';
    end if;
    delete from public.slot_reservations where id = v_existing.id;
    return 'unblocked';
  else
    insert into public.slot_reservations (
      pitch_id, slot_date, slot_hour, reservation_type, block_reason
    ) values (
      p_pitch_id, p_slot_date, p_slot_hour, 'blocked', coalesce(nullif(trim(p_reason), ''), 'Blocked by Admin')
    );
    return 'blocked';
  end if;
end;
$$;

-- 13. Row Level Security (RLS)
alter table public.admin_users enable row level security;
alter table public.venue_settings enable row level security;
alter table public.pitches enable row level security;
alter table public.training_programs enable row level security;
alter table public.bookings enable row level security;
alter table public.slot_reservations enable row level security;

-- admin_users: admins can view own/team records
create policy "Admins can view admin_users"
  on public.admin_users for select
  using (public.is_admin());

create policy "Owners can manage admin_users"
  on public.admin_users for all
  using (public.is_owner())
  with check (public.is_owner());

-- venue_settings: public read, admin write
create policy "Public can read venue_settings"
  on public.venue_settings for select
  using (true);

create policy "Admins can update venue_settings"
  on public.venue_settings for update
  using (public.is_admin())
  with check (public.is_admin());

-- pitches: public read, admin full manage
create policy "Public can read pitches"
  on public.pitches for select
  using (true);

create policy "Admins can manage pitches"
  on public.pitches for all
  using (public.is_admin())
  with check (public.is_admin());

-- training_programs: public read, admin full manage
create policy "Public can read training_programs"
  on public.training_programs for select
  using (true);

create policy "Admins can manage training_programs"
  on public.training_programs for all
  using (public.is_admin())
  with check (public.is_admin());

-- slot_reservations: public read (NO PII in this table!), admin full manage
create policy "Public can read slot_reservations"
  on public.slot_reservations for select
  using (true);

create policy "Admins can manage slot_reservations"
  on public.slot_reservations for all
  using (public.is_admin())
  with check (public.is_admin());

-- bookings: ONLY admins can read/update/delete directly (public uses RPCs!)
create policy "Admins can manage bookings"
  on public.bookings for all
  using (public.is_admin())
  with check (public.is_admin());

-- Grant execute on RPCs to anon and authenticated roles
grant execute on function public.has_any_admin() to anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.is_owner() to anon, authenticated;
grant execute on function public.claim_initial_admin(text) to authenticated;
grant execute on function public.calculate_booking_total(uuid, date, integer, integer) to anon, authenticated;
grant execute on function public.create_public_booking(uuid, date, integer, integer, text, text, text, text, text) to anon, authenticated;
grant execute on function public.lookup_booking(text, text) to anon, authenticated;
grant execute on function public.admin_create_booking(uuid, date, integer, integer, text, text, text, integer, integer, text, text, text) to authenticated;
grant execute on function public.admin_toggle_slot_block(uuid, date, integer, text) to authenticated;

-- 14. Seed Default ILSA Data (100% Editable in Admin App)
insert into public.venue_settings (id)
values (1)
on conflict (id) do nothing;

insert into public.pitches (name, slug, size_label, description, day_price, night_price, weekend_day_price, weekend_night_price, sort_order)
values (
  'ILSA Main Turf',
  'ilsa-main-turf',
  '7v7 / 5v5 Artificial Turf',
  'High-density FIFA-quality artificial turf with stadium LED floodlights — ideal for 5v5, 7v7 matches, team training & tournaments.',
  800,
  1200,
  1000,
  1400,
  1
)
on conflict (slug) do nothing;

insert into public.training_programs (title, schedule, price_label, description, sort_order)
select * from (values
  ('Football Training & Academy', 'Mon – Sat · 6:00 AM – 8:00 AM', 'Contact for Fees', 'Structured ball control, tactical drills, and match-readiness coaching for youth & amateur players.', 1),
  ('Fitness & Conditioning', 'Mon – Sat · Morning & Evening Batches', 'Contact for Fees', 'Agility ladders, HIIT turf circuits, stamina conditioning, and athletic recovery sessions.', 2),
  ('Tournament & Team Rentals', 'Daily · 6:00 AM – 11:00 PM', 'Custom Package', 'Book multi-hour slots or full-day tournament blocks for clubs, schools, and corporate cups.', 3)
) as v(title, schedule, price_label, description, sort_order)
where not exists (select 1 from public.training_programs);

-- 15. Enable Supabase Realtime for live slot & admin updates
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'slot_reservations'
  ) then
    alter publication supabase_realtime add table public.slot_reservations;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'bookings'
  ) then
    alter publication supabase_realtime add table public.bookings;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'venue_settings'
  ) then
    alter publication supabase_realtime add table public.venue_settings;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'pitches'
  ) then
    alter publication supabase_realtime add table public.pitches;
  end if;
end $$;
