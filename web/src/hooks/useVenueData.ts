import { useCallback, useEffect, useState } from 'react';
import type { BookingAddon, Pitch, TrainingProgram, VenueSettings } from '@shared';
import { fetchPublicVenueBundle, subscribeToVenueUpdates } from '../services/venueService';

export function useVenueData() {
  const [venue, setVenue] = useState<VenueSettings | null>(null);
  const [pitches, setPitches] = useState<Pitch[]>([]);
  const [programs, setPrograms] = useState<TrainingProgram[]>([]);
  const [addons, setAddons] = useState<BookingAddon[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const bundle = await fetchPublicVenueBundle();
      setVenue(bundle.venue);
      setPitches(bundle.pitches);
      setPrograms(bundle.programs);
      setAddons(bundle.addons);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to connect to venue database.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    return subscribeToVenueUpdates(refresh);
  }, [refresh]);

  return { venue, pitches, programs, addons, loading, error, refresh };
}
