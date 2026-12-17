import type { Booking, Pitch, VenueSettings } from '@shared';
import { useViewport } from '../../hooks/useViewport';
import { useCalendarData } from './useCalendarData';
import { DesktopCalendarView } from './desktop/DesktopCalendarView';
import { MobileCalendarView } from './mobile/MobileCalendarView';

interface CalendarTabProps {
  venue: VenueSettings;
  pitches: Pitch[];
  bookings: Booking[];
  onOpenInSlots: (dateStr: string) => void;
  onRefresh: () => Promise<void>;
}

export function CalendarTab({
  venue,
  pitches,
  bookings,
  onOpenInSlots,
  onRefresh,
}: CalendarTabProps) {
  const { isDesktop } = useViewport();
  const data = useCalendarData(venue, pitches, bookings, onRefresh);

  return isDesktop ? (
    <DesktopCalendarView data={data} onOpenInSlots={onOpenInSlots} />
  ) : (
    <MobileCalendarView data={data} onOpenInSlots={onOpenInSlots} />
  );
}
