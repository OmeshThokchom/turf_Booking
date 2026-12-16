import type { Pitch, TrainingProgram, VenueSettings } from '@shared';
import { supabase } from '../lib/supabase';

export interface VenueBundle {
  venue: VenueSettings;
  pitches: Pitch[];
  programs: TrainingProgram[];
}

export async function fetchPublicVenueBundle(): Promise<VenueBundle> {
  const [venueRes, pitchesRes, programsRes] = await Promise.all([
    supabase.from('venue_settings').select('*').eq('id', 1).single(),
    supabase
      .from('pitches')
      .select('*')
      .eq('is_active', true)
      .order('sort_order', { ascending: true }),
    supabase
      .from('training_programs')
      .select('*')
      .eq('is_active', true)
      .order('sort_order', { ascending: true }),
  ]);

  if (venueRes.error) throw venueRes.error;

  return {
    venue: venueRes.data as VenueSettings,
    pitches: (pitchesRes.data as Pitch[]) || [],
    programs: (programsRes.data as TrainingProgram[]) || [],
  };
}

export function subscribeToVenueUpdates(onChange: () => void) {
  const channel = supabase
    .channel('public-venue-live')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'venue_settings' }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'pitches' }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'training_programs' }, onChange)
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
