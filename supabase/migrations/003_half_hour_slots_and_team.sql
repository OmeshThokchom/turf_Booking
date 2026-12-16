-- ============================================================================
-- 003: Flexible 30-minute Slot Booking (e.g. 6:00 AM - 8:30 AM) + Team Name
-- ============================================================================

-- 1. Add minute-based columns + team_name to bookings
alter table public.bookings
  add column if not exists team_name text not null default '',
  add column if not exists start_minute integer,
  add column if not exists duration_minutes integer;

update public.bookings
set
  start_minute = coalesce(start_minute, start_hour * 60),
  duration_minutes = coalesce(duration_minutes, duration_hours * 60)
where start_minute is null or duration_minutes is null;

alter table public.bookings
  alter column start_minute set not null,
  alter column duration_minutes set not null,
  alter column start_minute set default 360,
  alter column duration_minutes set default 60;

alter table public.bookings
  drop constraint if exists bookings_start_minute_check,
  drop constraint if exists bookings_duration_minutes_check;

alter table public.bookings
  add constraint bookings_start_minute_check
    check (start_minute >= 0 and start_minute <= 1410 and start_minute % 30 = 0),
  add constraint bookings_duration_minutes_check
    check (duration_minutes >= 30 and duration_minutes <= 480 and duration_minutes % 30 = 0);

-- 2. Upgrade slot_reservations from hourly (slot_hour) to 30-minute blocks (slot_minute)
alter table public.slot_reservations
  add column if not exists slot_minute integer;

update public.slot_reservations
set slot_minute = slot_hour * 60
where slot_minute is null;

alter table public.slot_reservations
  alter column slot_minute set not null;

alter table public.slot_reservations
  drop constraint if exists slot_reservations_pitch_id_slot_date_slot_hour_key,
  drop constraint if exists slot_reservations_slot_minute_check;

alter table public.slot_reservations
  add constraint slot_reservations_slot_minute_check
    check (slot_minute >= 0 and slot_minute <= 1410 and slot_minute % 30 = 0),
  add constraint slot_reservations_pitch_date_minute_unique
    unique (pitch_id, slot_date, slot_minute);

-- Ensure existing whole-hour booking reservations also occupy their :30 half-hour block
insert into public.slot_reservations (pitch_id, slot_date, slot_hour, slot_minute, reservation_type, booking_id)
select sr.pitch_id, sr.slot_date, sr.slot_hour, sr.slot_minute + 30, sr.reservation_type, sr.booking_id
from public.slot_reservations sr
where sr.booking_id is not null
  and sr.slot_minute % 60 = 0
on conflict (pitch_id, slot_date, slot_minute) do nothing;

-- 3. Update booking status sync trigger to use 30-minute blocks
create or replace function public.sync_booking_slot_reservations()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_min integer;
begin
  if new.status in ('cancelled', 'no_show') then
    delete from public.slot_reservations where booking_id = new.id;
  elsif old.status in ('cancelled', 'no_show') and new.status in ('pending', 'confirmed', 'completed') then
    v_min := new.start_minute;
    while v_min < (new.start_minute + new.duration_minutes) loop
      begin
        insert into public.slot_reservations (
          pitch_id, slot_date, slot_hour, slot_minute, reservation_type, booking_id
        ) values (
          new.pitch_id,
          new.booking_date,
          v_min / 60,
          v_min,
          case when new.status = 'pending' then 'pending' else 'confirmed' end,
          new.id
        );
      exception when unique_violation then
        raise exception 'SLOT_ALREADY_TAKEN';
      end;
      v_min := v_min + 30;
    end loop;
  elsif new.status in ('confirmed', 'completed') then
    update public.slot_reservations set reservation_type = 'confirmed' where booking_id = new.id;
  elsif new.status = 'pending' then
    update public.slot_reservations set reservation_type = 'pending' where booking_id = new.id;
  end if;
  return new;
end;
$$;

-- 4. Pro-rata 30-minute pricing calculator
create or replace function public.calculate_booking_total_minutes(
  p_pitch_id uuid,
  p_date date,
  p_start_minute integer,
  p_duration_minutes integer
)
returns integer
language plpgsql
stable
security invoker
set search_path = public
as $$
declare
  v_pitch public.pitches%rowtype;
  v_settings public.venue_settings%rowtype;
  v_is_weekend boolean;
  v_min integer;
  v_total numeric := 0;
  v_hourly integer;
begin
  select * into v_pitch from public.pitches where id = p_pitch_id;
  if not found then
    raise exception 'PITCH_NOT_FOUND';
  end if;

  select * into v_settings from public.venue_settings where id = 1;
  v_is_weekend := extract(dow from p_date) in (0, 6);

  v_min := p_start_minute;
  while v_min < (p_start_minute + p_duration_minutes) loop
    if (v_min / 60) >= v_settings.floodlight_start_hour then
      v_hourly := case when v_is_weekend then v_pitch.weekend_night_price else v_pitch.night_price end;
    else
      v_hourly := case when v_is_weekend then v_pitch.weekend_day_price else v_pitch.day_price end;
    end if;
    v_total := v_total + (v_hourly / 2.0);
    v_min := v_min + 30;
  end loop;

  return round(v_total)::integer;
end;
$$;

-- 5. Flexible Public Booking Creation RPC (30-min steps + Team Name)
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

  v_total := public.calculate_booking_total_minutes(p_pitch_id, p_booking_date, p_start_minute, p_duration_minutes);

  v_status := case
    when p_payment_method = 'cash' and v_settings.auto_confirm_cash then 'confirmed'
    else 'pending'
  end;

  v_code := 'ILSA-' || to_char(p_booking_date, 'YYMMDD') || '-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 4));

  insert into public.bookings (
    booking_code, pitch_id, booking_date,
    start_hour, duration_hours, start_minute, duration_minutes,
    customer_name, team_name, customer_phone, customer_notes,
    total_amount, paid_amount, payment_method, payment_status,
    upi_utr, status, source
  ) values (
    v_code, p_pitch_id, p_booking_date,
    p_start_minute / 60, greatest(1, ceil(p_duration_minutes / 60.0)::integer),
    p_start_minute, p_duration_minutes,
    trim(p_customer_name), trim(coalesce(p_team_name, '')),
    v_clean_phone, trim(coalesce(p_customer_notes, '')),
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
    'total_amount', v_total,
    'status', v_status,
    'payment_method', p_payment_method
  );
end;
$$;

-- 6. Update lookup_booking to include start_minute, duration_minutes, and team_name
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

-- 7. Flexible Admin Walk-in Booking RPC (30-min steps + Team Name)
create or replace function public.admin_create_booking_v2(
  p_pitch_id uuid,
  p_booking_date date,
  p_start_minute integer,
  p_duration_minutes integer,
  p_customer_name text,
  p_customer_phone text,
  p_payment_method text,
  p_team_name text default '',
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
  v_min integer;
  v_clean_phone text;
begin
  if not public.is_admin() then
    raise exception 'ADMIN_ONLY';
  end if;

  if p_start_minute % 30 <> 0 or p_duration_minutes % 30 <> 0 or p_duration_minutes < 30 then
    raise exception 'INVALID_SLOT_INCREMENT';
  end if;

  v_total := coalesce(p_total_amount, public.calculate_booking_total_minutes(p_pitch_id, p_booking_date, p_start_minute, p_duration_minutes));
  v_paid := greatest(0, coalesce(p_paid_amount, 0));
  v_pay_status := case
    when v_paid >= v_total and v_total > 0 then 'paid'
    when v_paid > 0 then 'partial'
    else 'unpaid'
  end;

  v_clean_phone := regexp_replace(coalesce(p_customer_phone, ''), '[^0-9]', '', 'g');
  v_code := 'ILSA-' || to_char(p_booking_date, 'YYMMDD') || '-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 4));

  insert into public.bookings (
    booking_code, pitch_id, booking_date,
    start_hour, duration_hours, start_minute, duration_minutes,
    customer_name, team_name, customer_phone,
    total_amount, paid_amount, payment_method, payment_status,
    upi_utr, status, source, admin_notes
  ) values (
    v_code, p_pitch_id, p_booking_date,
    p_start_minute / 60, greatest(1, ceil(p_duration_minutes / 60.0)::integer),
    p_start_minute, p_duration_minutes,
    trim(p_customer_name), trim(coalesce(p_team_name, '')),
    v_clean_phone, v_total, v_paid, p_payment_method, v_pay_status,
    trim(coalesce(p_upi_utr, '')), 'confirmed', p_source, trim(coalesce(p_admin_notes, ''))
  ) returning * into v_booking;

  v_min := p_start_minute;
  while v_min < (p_start_minute + p_duration_minutes) loop
    begin
      insert into public.slot_reservations (
        pitch_id, slot_date, slot_hour, slot_minute, reservation_type, booking_id
      ) values (
        p_pitch_id, p_booking_date, v_min / 60, v_min, 'confirmed', v_booking.id
      );
    exception when unique_violation then
      raise exception 'SLOT_ALREADY_TAKEN';
    end;
    v_min := v_min + 30;
  end loop;

  return v_booking;
end;
$$;

-- 8. Flexible Admin Block / Unblock 30-min Slot RPC
create or replace function public.admin_toggle_slot_block_v2(
  p_pitch_id uuid,
  p_slot_date date,
  p_slot_minute integer,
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
  where pitch_id = p_pitch_id and slot_date = p_slot_date and slot_minute = p_slot_minute;

  if found then
    if v_existing.booking_id is not null then
      raise exception 'SLOT_HAS_BOOKING';
    end if;
    delete from public.slot_reservations where id = v_existing.id;
    return 'unblocked';
  else
    insert into public.slot_reservations (
      pitch_id, slot_date, slot_hour, slot_minute, reservation_type, block_reason
    ) values (
      p_pitch_id, p_slot_date, p_slot_minute / 60, p_slot_minute, 'blocked',
      coalesce(nullif(trim(p_reason), ''), 'Blocked by Admin')
    );
    return 'blocked';
  end if;
end;
$$;

-- 9. Tighten privileges cleanly
revoke all on function public.sync_booking_slot_reservations() from public, anon, authenticated;
grant execute on function public.calculate_booking_total_minutes(uuid, date, integer, integer) to anon, authenticated;
grant execute on function public.create_public_booking_v2(uuid, date, integer, integer, text, text, text, text, text, text) to anon, authenticated;

revoke all on function public.admin_create_booking_v2(uuid, date, integer, integer, text, text, text, text, integer, integer, text, text, text) from public, anon;
grant execute on function public.admin_create_booking_v2(uuid, date, integer, integer, text, text, text, text, integer, integer, text, text, text) to authenticated;

revoke all on function public.admin_toggle_slot_block_v2(uuid, date, integer, text) from public, anon;
grant execute on function public.admin_toggle_slot_block_v2(uuid, date, integer, text) to authenticated;
