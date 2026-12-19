-- ============================================================================
-- ILSA Turf Booking - Phase 2: Matchday Gear Add-ons (Boots, Jerseys, Ball, etc.)
-- ============================================================================

-- 1. Catalog table of arena gear add-ons (admin-configurable prices & availability)
create table if not exists public.booking_addons (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null default '',
  category text not null default 'gear' check (category in ('footwear', 'apparel', 'equipment', 'refreshment', 'gear')),
  unit_label text not null default 'item',
  price integer not null check (price >= 0),
  max_qty integer not null default 10 check (max_qty >= 1 and max_qty <= 50),
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.booking_addons enable row level security;

drop policy if exists "Public can read active booking addons" on public.booking_addons;
create policy "Public can read active booking addons"
  on public.booking_addons for select
  using (is_active = true or public.is_admin());

drop policy if exists "Admins manage booking addons" on public.booking_addons;
create policy "Admins manage booking addons"
  on public.booking_addons for all
  using (public.is_admin())
  with check (public.is_admin());

-- Seed default ILSA Matchday Gear catalog (idempotent)
insert into public.booking_addons (slug, name, description, category, unit_label, price, max_qty, is_active, sort_order)
values
  ('football-boots', 'Football Boots / Studs', 'Turf-ready AG/TF studs available in sizes UK 6–11', 'footwear', 'pair', 100, 14, true, 1),
  ('team-jerseys', 'Team Jerseys / Bibs Set', 'Breathable numbered match jerseys (7 shirts per set)', 'apparel', 'set', 150, 4, true, 2),
  ('match-ball', 'FIFA Match Ball', 'Size 5 thermo-bonded turf match football', 'equipment', 'ball', 80, 3, true, 3),
  ('gk-gloves', 'Goalkeeper Gloves', 'Padded latex-grip keeper match gloves', 'equipment', 'pair', 60, 4, true, 4),
  ('water-pack', 'Chilled Water Pack', '12 x 500ml chilled mineral water bottles', 'refreshment', 'pack', 100, 6, true, 5)
on conflict (slug) do nothing;

-- 2. Add snapshot & add-on subtotal columns onto bookings
alter table public.bookings
  add column if not exists addons jsonb not null default '[]'::jsonb,
  add column if not exists addons_amount integer not null default 0 check (addons_amount >= 0);

-- 3. Upgrade create_public_booking_v2 with optional server-verified p_addons parameter
drop function if exists public.create_public_booking_v2(uuid, date, integer, integer, text, text, text, text, text, text);

create or replace function public.create_public_booking_v2(
  p_pitch_id uuid,
  p_booking_date date,
  p_start_minute integer,
  p_duration_minutes integer,
  p_customer_name text,
  p_customer_phone text,
  p_payment_method text,
  p_team_name text default '',
  p_upi_utr text default '',
  p_customer_notes text default '',
  p_addons jsonb default '[]'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_settings public.venue_settings%rowtype;
  v_pitch public.pitches%rowtype;
  v_pitch_total integer;
  v_addons_total integer := 0;
  v_addons_snapshot jsonb := '[]'::jsonb;
  v_item jsonb;
  v_addon public.booking_addons%rowtype;
  v_qty integer;
  v_sub integer;
  v_total integer;
  v_code text;
  v_status text;
  v_booking_id uuid;
  v_min integer;
  v_clean_phone text;
  v_ist_now timestamp;
  v_ist_today date;
  v_now_minute integer;
begin
  select * into v_settings from public.venue_settings where id = 1;
  select * into v_pitch from public.pitches where id = p_pitch_id and is_active = true;

  if not found then
    raise exception 'PITCH_UNAVAILABLE';
  end if;

  v_ist_now := now() at time zone 'Asia/Kolkata';
  v_ist_today := v_ist_now::date;
  v_now_minute := (extract(hour from v_ist_now)::integer * 60) + extract(minute from v_ist_now)::integer;

  if p_booking_date < v_ist_today then
    raise exception 'DATE_IN_PAST';
  end if;

  if p_booking_date = v_ist_today and p_start_minute <= v_now_minute then
    raise exception 'SLOT_IN_PAST';
  end if;

  if p_booking_date > (v_ist_today + v_settings.booking_window_days) then
    raise exception 'DATE_OUTSIDE_WINDOW';
  end if;

  if p_start_minute % 30 <> 0 or p_duration_minutes % 30 <> 0 then
    raise exception 'INVALID_SLOT_INCREMENT';
  end if;

  if p_duration_minutes < 60 or p_duration_minutes > 360 then
    raise exception 'INVALID_DURATION';
  end if;

  if p_start_minute < (v_settings.open_hour * 60) or (p_start_minute + p_duration_minutes) > (v_settings.close_hour * 60) then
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

  -- Server-verify selected add-ons against live catalog prices
  if p_addons is not null and jsonb_typeof(p_addons) = 'array' then
    for v_item in select * from jsonb_array_elements(p_addons) loop
      v_qty := coalesce((v_item->>'qty')::integer, 0);
      if v_qty <= 0 then
        continue;
      end if;

      select * into v_addon
      from public.booking_addons
      where is_active = true
        and (
          (coalesce(v_item->>'addon_id', '') <> '' and id::text = (v_item->>'addon_id'))
          or (coalesce(v_item->>'slug', '') <> '' and slug = (v_item->>'slug'))
        )
      limit 1;

      if found then
        v_qty := least(v_qty, v_addon.max_qty);
        v_sub := v_addon.price * v_qty;
        v_addons_total := v_addons_total + v_sub;
        v_addons_snapshot := v_addons_snapshot || jsonb_build_array(
          jsonb_build_object(
            'addon_id', v_addon.id,
            'slug', v_addon.slug,
            'name', v_addon.name,
            'unit_label', v_addon.unit_label,
            'unit_price', v_addon.price,
            'qty', v_qty,
            'subtotal', v_sub
          )
        );
      end if;
    end loop;
  end if;

  v_pitch_total := public.calculate_booking_total_minutes(p_pitch_id, p_booking_date, p_start_minute, p_duration_minutes);
  v_total := v_pitch_total + v_addons_total;

  v_status := case
    when p_payment_method = 'cash' and v_settings.auto_confirm_cash then 'confirmed'
    else 'pending'
  end;

  v_code := 'ILSA-' || to_char(p_booking_date, 'YYMMDD') || '-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 4));

  insert into public.bookings (
    booking_code, pitch_id, booking_date,
    start_hour, duration_hours, start_minute, duration_minutes,
    customer_name, team_name, customer_phone, customer_notes,
    addons, addons_amount,
    total_amount, paid_amount, payment_method, payment_status,
    upi_utr, status, source
  ) values (
    v_code, p_pitch_id, p_booking_date,
    p_start_minute / 60, greatest(1, ceil(p_duration_minutes / 60.0)::integer),
    p_start_minute, p_duration_minutes,
    trim(p_customer_name), trim(coalesce(p_team_name, '')),
    v_clean_phone, trim(coalesce(p_customer_notes, '')),
    v_addons_snapshot, v_addons_total,
    v_total, 0, p_payment_method, 'unpaid',
    trim(coalesce(p_upi_utr, '')), v_status, 'website'
  ) returning id into v_booking_id;

  -- Atomically lock every 30-minute block
  v_min := p_start_minute;
  while v_min < (p_start_minute + p_duration_minutes) loop
    begin
      insert into public.slot_reservations (
        pitch_id, slot_date, slot_hour, slot_minute, reservation_type, booking_id
      ) values (
        p_pitch_id, p_booking_date, v_min / 60, v_min, v_status, v_booking_id
      );
    exception when unique_violation then
      raise exception 'SLOT_ALREADY_TAKEN';
    end;
    v_min := v_min + 30;
  end loop;

  return jsonb_build_object(
    'id', v_booking_id,
    'booking_code', v_code,
    'pitch_id', p_pitch_id,
    'pitch_name', v_pitch.name,
    'booking_date', p_booking_date,
    'start_hour', p_start_minute / 60,
    'duration_hours', greatest(1, ceil(p_duration_minutes / 60.0)::integer),
    'start_minute', p_start_minute,
    'duration_minutes', p_duration_minutes,
    'team_name', trim(coalesce(p_team_name, '')),
    'addons', v_addons_snapshot,
    'addons_amount', v_addons_total,
    'total_amount', v_total,
    'status', v_status,
    'payment_method', p_payment_method
  );
end;
$$;

grant execute on function public.create_public_booking_v2(uuid, date, integer, integer, text, text, text, text, text, text, jsonb) to anon, authenticated;

-- 4. Update lookup_booking to also return addons & addons_amount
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
    'start_minute', b.start_minute,
    'duration_minutes', b.duration_minutes,
    'customer_name', b.customer_name,
    'team_name', b.team_name,
    'addons', coalesce(b.addons, '[]'::jsonb),
    'addons_amount', coalesce(b.addons_amount, 0),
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
    and right(b.customer_phone, 4) = right(regexp_replace(coalesce(p_phone_last4, ''), '[^0-9]', '', 'g'), 4)
  limit 1;

  return v_result;
end;
$$;
