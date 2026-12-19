import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';

export interface DailyArenaPoint {
  date: string;
  label: string;
  hours: number;
  bookings: number;
}

export interface SessionBreakdown {
  sunrise: number;
  daylight: number;
  golden: number;
  night: number;
}

export interface ArenaPublicStats {
  totalBookings: number;
  totalHours: number;
  uniqueTeams: number;
  floodlightMatches: number;
  daily: DailyArenaPoint[];
  sessions: SessionBreakdown;
}

const FALLBACK_DAYS: DailyArenaPoint[] = [
  { date: 'd1', label: 'Mon', hours: 0, bookings: 0 },
  { date: 'd2', label: 'Tue', hours: 0, bookings: 0 },
  { date: 'd3', label: 'Wed', hours: 0, bookings: 0 },
  { date: 'd4', label: 'Thu', hours: 0, bookings: 0 },
  { date: 'd5', label: 'Fri', hours: 0, bookings: 0 },
  { date: 'd6', label: 'Sat', hours: 0, bookings: 0 },
  { date: 'd7', label: 'Sun', hours: 0, bookings: 0 },
];

export function useArenaStats() {
  const [stats, setStats] = useState<ArenaPublicStats>({
    totalBookings: 0,
    totalHours: 0,
    uniqueTeams: 0,
    floodlightMatches: 0,
    daily: FALLBACK_DAYS,
    sessions: { sunrise: 0, daylight: 0, golden: 0, night: 0 },
  });
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        const { data, error } = await supabase.rpc('get_public_arena_stats');
        if (!active || error || !data || typeof data !== 'object') return;
        const d = data as Record<string, unknown>;
        const rawDaily = Array.isArray(d.daily) ? (d.daily as DailyArenaPoint[]) : FALLBACK_DAYS;
        const rawSessions = (d.sessions ?? {}) as Partial<SessionBreakdown>;

        setStats({
          totalBookings: Math.max(0, Number(d.total_bookings) || 0),
          totalHours: Math.max(0, Number(d.total_hours) || 0),
          uniqueTeams: Math.max(0, Number(d.unique_teams) || 0),
          floodlightMatches: Math.max(0, Number(d.floodlight_matches) || 0),
          daily: rawDaily.length > 0 ? rawDaily : FALLBACK_DAYS,
          sessions: {
            sunrise: Math.max(0, Number(rawSessions.sunrise) || 0),
            daylight: Math.max(0, Number(rawSessions.daylight) || 0),
            golden: Math.max(0, Number(rawSessions.golden) || 0),
            night: Math.max(0, Number(rawSessions.night) || 0),
          },
        });
      } finally {
        if (active) setLoaded(true);
      }
    };

    load();
    return () => {
      active = false;
    };
  }, []);

  return { stats, loaded };
}

/** Smooth ease-out count-up animation synced to scroll reveal. */
export function useCountUp(target: number, active: boolean, durationMs = 1150): number {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!active) return;
    if (target <= 0) {
      setValue(0);
      return;
    }

    let rafId = 0;
    const start = performance.now();

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(target * eased);
      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        setValue(target);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [target, active, durationMs]);

  return value;
}
