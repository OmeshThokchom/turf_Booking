import { useMemo, useState } from 'react';
import {
  buildAdminConfirmWhatsAppMessage,
  buildWhatsAppUrl,
  getBookingDurationMinutes,
  getBookingStartMinute,
  getIstNow,
  type Booking,
  type Pitch,
  type VenueSettings,
} from '@shared';
import { hapticTap, openExternalUrl } from '../../lib/native';
import { useDialog } from '../../components/ui/DialogProvider';
import { updateBookingStatus } from '../../services/adminService';

export interface CalendarDayCell {
  dateStr: string;
  dayNum: number;
  inMonth: boolean;
  isToday: boolean;
  isPast: boolean;
  bookings: Booking[];
  confirmedCount: number;
  pendingCount: number;
  bookedHours: number;
  totalAmount: number;
  pendingDues: number;
}

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function toDateStr(year: number, monthIndex: number, day: number): string {
  return `${year}-${pad2(monthIndex + 1)}-${pad2(day)}`;
}

export function useCalendarData(
  venue: VenueSettings,
  pitches: Pitch[],
  bookings: Booking[],
  onRefresh: () => Promise<void>
) {
  const { toast } = useDialog();
  const istNow = useMemo(() => getIstNow(), []);
  const [initY, initM] = useMemo(() => {
    const [y, m] = istNow.dateStr.split('-').map(Number);
    return [y, m - 1] as const;
  }, [istNow.dateStr]);

  const [viewYear, setViewYear] = useState(initY);
  const [viewMonth, setViewMonth] = useState(initM); // 0..11
  const [selectedDate, setSelectedDate] = useState(istNow.dateStr);
  const [approvingId, setApprovingId] = useState<string | null>(null);

  const pitchNameMap = useMemo(() => {
    const m = new Map<string, string>();
    for (const p of pitches) m.set(p.id, p.name);
    return m;
  }, [pitches]);

  const getPitchName = (b: Booking) =>
    b.pitches?.name || pitchNameMap.get(b.pitch_id) || 'Main Turf';

  // Index active bookings by YYYY-MM-DD sorted chronologically
  const bookingsByDate = useMemo(() => {
    const map = new Map<string, Booking[]>();
    for (const b of bookings) {
      if (b.status === 'cancelled' || b.status === 'no_show') continue;
      const list = map.get(b.booking_date) ?? [];
      list.push(b);
      map.set(b.booking_date, list);
    }
    for (const list of map.values()) {
      list.sort((a, b) => getBookingStartMinute(a) - getBookingStartMinute(b));
    }
    return map;
  }, [bookings]);

  // Build Monday-first calendar grid (35 or 42 cells)
  const cells: CalendarDayCell[] = useMemo(() => {
    const firstOfMonth = new Date(Date.UTC(viewYear, viewMonth, 1));
    const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
    // Monday = 0 ... Sunday = 6
    const startOffset = (firstOfMonth.getUTCDay() + 6) % 7;
    const totalCells = startOffset + daysInMonth > 35 ? 42 : 35;

    const list: CalendarDayCell[] = [];
    for (let idx = 0; idx < totalCells; idx++) {
      const cellDate = new Date(Date.UTC(viewYear, viewMonth, 1 - startOffset + idx));
      const y = cellDate.getUTCFullYear();
      const m = cellDate.getUTCMonth();
      const d = cellDate.getUTCDate();
      const dateStr = toDateStr(y, m, d);
      const dayBookings = bookingsByDate.get(dateStr) ?? [];

      let confirmedCount = 0;
      let pendingCount = 0;
      let bookedMins = 0;
      let totalAmount = 0;
      let paidAmount = 0;

      for (const b of dayBookings) {
        if (b.status === 'pending') pendingCount++;
        else confirmedCount++;
        bookedMins += getBookingDurationMinutes(b);
        totalAmount += b.total_amount;
        paidAmount += b.paid_amount;
      }

      list.push({
        dateStr,
        dayNum: d,
        inMonth: m === viewMonth,
        isToday: dateStr === istNow.dateStr,
        isPast: dateStr < istNow.dateStr,
        bookings: dayBookings,
        confirmedCount,
        pendingCount,
        bookedHours: Number((bookedMins / 60).toFixed(1)),
        totalAmount,
        pendingDues: Math.max(0, totalAmount - paidAmount),
      });
    }
    return list;
  }, [viewYear, viewMonth, bookingsByDate, istNow.dateStr]);

  const monthSummary = useMemo(() => {
    let matches = 0;
    let hours = 0;
    let revenue = 0;
    let pending = 0;
    for (const c of cells) {
      if (!c.inMonth) continue;
      matches += c.bookings.length;
      hours += c.bookedHours;
      revenue += c.totalAmount;
      pending += c.pendingCount;
    }
    return {
      matches,
      hours: Number(hours.toFixed(1)),
      revenue,
      pending,
    };
  }, [cells]);

  const selectedCell = useMemo(() => {
    const found = cells.find((c) => c.dateStr === selectedDate);
    if (found) return found;
    const dayBookings = bookingsByDate.get(selectedDate) ?? [];
    let confirmedCount = 0;
    let pendingCount = 0;
    let bookedMins = 0;
    let totalAmount = 0;
    let paidAmount = 0;
    for (const b of dayBookings) {
      if (b.status === 'pending') pendingCount++;
      else confirmedCount++;
      bookedMins += getBookingDurationMinutes(b);
      totalAmount += b.total_amount;
      paidAmount += b.paid_amount;
    }
    return {
      dateStr: selectedDate,
      dayNum: Number(selectedDate.slice(8, 10)),
      inMonth: true,
      isToday: selectedDate === istNow.dateStr,
      isPast: selectedDate < istNow.dateStr,
      bookings: dayBookings,
      confirmedCount,
      pendingCount,
      bookedHours: Number((bookedMins / 60).toFixed(1)),
      totalAmount,
      pendingDues: Math.max(0, totalAmount - paidAmount),
    };
  }, [cells, selectedDate, bookingsByDate, istNow.dateStr]);

  const goPrevMonth = () => {
    hapticTap();
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    hapticTap();
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const goToday = () => {
    hapticTap();
    setViewYear(initY);
    setViewMonth(initM);
    setSelectedDate(istNow.dateStr);
  };

  const selectDate = (dateStr: string) => {
    hapticTap();
    setSelectedDate(dateStr);
    const [y, m] = dateStr.split('-').map(Number);
    if (y !== viewYear || m - 1 !== viewMonth) {
      setViewYear(y);
      setViewMonth(m - 1);
    }
  };

  const handleQuickApprove = async (bookingId: string) => {
    hapticTap(true);
    setApprovingId(bookingId);
    try {
      await updateBookingStatus(bookingId, 'confirmed');
      await onRefresh();
    } catch (err) {
      toast({
        message: err instanceof Error ? err.message : 'Could not approve booking',
        tone: 'error',
      });
    } finally {
      setApprovingId(null);
    }
  };

  const openConfirmWhatsApp = (booking: Booking) => {
    hapticTap();
    openExternalUrl(
      buildWhatsAppUrl(
        booking.customer_phone,
        buildAdminConfirmWhatsAppMessage(venue, booking, getPitchName(booking))
      )
    );
  };

  return {
    monthLabel: `${MONTH_NAMES[viewMonth]} ${viewYear}`,
    cells,
    monthSummary,
    selectedDate,
    selectedCell,
    approvingId,
    getPitchName,
    goPrevMonth,
    goNextMonth,
    goToday,
    selectDate,
    handleQuickApprove,
    openConfirmWhatsApp,
  };
}

export type CalendarData = ReturnType<typeof useCalendarData>;
