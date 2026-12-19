-- ============================================================================
-- ILSA Turf Booking - Public Aggregate Arena Stats RPC (Privacy-Safe)
-- ============================================================================

create or replace function public.get_public_arena_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_ist_today date;
  v_total_bookings integer := 0;
  v_total_hours numeric := 0;
  v_unique_teams integer := 0;
  v_floodlight_matches integer := 0;
  v_daily jsonb := '[]'::jsonb;
  v_sessions jsonb := '{}'::jsonb;
begin
  v_ist_today := (now() at time zone 'Asia/Kolkata')::date;

  select
    count(*)::integer,
    coalesce(round(sum(coalesce(duration_minutes, duration_hours * 60))::numeric / 60.0, 1), 0),
    count(distinct lower(trim(coalesce(nullif(team_name, ''), customer_name))))::integer,
    count(*) filter (where coalesce(start_minute, start_hour * 60) >= 18 * 60)::integer
  into
    v_total_bookings,
    v_total_hours,
    v_unique_teams,
    v_floodlight_matches
  from public.bookings
  where status in ('pending', 'confirmed', 'completed');

  -- Last 7 days daily hours & booking counts (IST)
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'date', d::text,
        'label', to_char(d, 'Dy'),
        'hours', coalesce(round(b.mins::numeric / 60.0, 1), 0),
        'bookings', coalesce(b.cnt, 0)
      )
      order by d asc
    ),
    '[]'::jsonb
  )
  into v_daily
  from generate_series(v_ist_today - 6, v_ist_today, interval '1 day') as g(d)
  left join (
    select
      booking_date,
      count(*)::integer as cnt,
      sum(coalesce(duration_minutes, duration_hours * 60))::integer as mins
    from public.bookings
    where status in ('pending', 'confirmed', 'completed')
      and booking_date between (v_ist_today - 6) and v_ist_today
    group by booking_date
  ) b on b.booking_date = g.d::date;

  -- Session mood breakdown (hours played by lighting period)
  select jsonb_build_object(
    'sunrise', coalesce(round(sum(case when coalesce(start_minute, start_hour * 60) < 12 * 60 then coalesce(duration_minutes, duration_hours * 60) else 0 end)::numeric / 60.0, 1), 0),
    'daylight', coalesce(round(sum(case when coalesce(start_minute, start_hour * 60) >= 12 * 60 and coalesce(start_minute, start_hour * 60) < 15 * 60 then coalesce(duration_minutes, duration_hours * 60) else 0 end)::numeric / 60.0, 1), 0),
    'golden', coalesce(round(sum(case when coalesce(start_minute, start_hour * 60) >= 15 * 60 and coalesce(start_minute, start_hour * 60) < 18 * 60 then coalesce(duration_minutes, duration_hours * 60) else 0 end)::numeric / 60.0, 1), 0),
    'night', coalesce(round(sum(case when coalesce(start_minute, start_hour * 60) >= 18 * 60 then coalesce(duration_minutes, duration_hours * 60) else 0 end)::numeric / 60.0, 1), 0)
  )
  into v_sessions
  from public.bookings
  where status in ('pending', 'confirmed', 'completed');

  return jsonb_build_object(
    'total_bookings', v_total_bookings,
    'total_hours', v_total_hours,
    'unique_teams', v_unique_teams,
    'floodlight_matches', v_floodlight_matches,
    'daily', v_daily,
    'sessions', v_sessions
  );
end;
$$;

grant execute on function public.get_public_arena_stats() to anon, authenticated;
