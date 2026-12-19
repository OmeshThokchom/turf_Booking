import {
  formatMinuteRange,
  getBookingDurationMinutes,
  getBookingStartMinute,
  type BookingAddonInput,
  type LookupBookingResult,
  type PaymentMethod,
  type PublicBookingReceipt,
  type SlotReservation,
} from '@shared';
import { supabase } from '../lib/supabase';

export interface SavedRecentBooking {
  booking_code: string;
  phone_last4: string;
  booking_date: string;
  slot_label: string;
}

export interface CreatePublicBookingInput {
  pitchId: string;
  bookingDate: string;
  startMinute: number;
  durationMinutes: number;
  teamName: string;
  customerName: string;
  customerPhone: string;
  paymentMethod: PaymentMethod;
  upiUtr: string;
  customerNotes: string;
  addons?: BookingAddonInput[];
}

const RECENT_STORAGE_KEY = 'ilsa_recent_bookings_v1';

const ERROR_MESSAGES: Record<string, string> = {
  SLOT_ALREADY_TAKEN:
    'Part of the selected time range was just booked. Choose another kickoff or shorter duration',
  SLOT_IN_PAST: 'That kickoff time has already passed. Choose an upcoming slot',
  DATE_IN_PAST: 'Past dates cannot be booked',
  DATE_OUTSIDE_WINDOW: 'Selected date is outside the advance booking window',
  INVALID_SLOT_INCREMENT: 'Bookings must use 30-minute increments',
  INVALID_DURATION: 'Choose a duration between 1 hour and 6 hours',
  SLOT_OUTSIDE_HOURS: 'Selected end time exceeds arena closing hours',
  INVALID_PHONE: 'Enter a valid 10-digit WhatsApp mobile number',
  NAME_REQUIRED: 'Enter captain or player name',
  CASH_BOOKING_DISABLED: 'Cash booking is currently disabled. Pay via UPI instead',
};

export function mapBookingError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  for (const [code, text] of Object.entries(ERROR_MESSAGES)) {
    if (msg.includes(code)) return text;
  }
  return msg || 'Could not complete booking. Please try again.';
}

export async function fetchSlotReservations(
  pitchId: string,
  slotDate: string
): Promise<SlotReservation[]> {
  const { data, error } = await supabase
    .from('slot_reservations')
    .select('*')
    .eq('pitch_id', pitchId)
    .eq('slot_date', slotDate);

  if (error) throw error;
  return (data as SlotReservation[]) || [];
}

export function subscribeToPitchSlots(pitchId: string, slotDate: string, onChange: () => void) {
  const channel = supabase
    .channel(`slots-${pitchId}-${slotDate}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'slot_reservations',
        filter: `pitch_id=eq.${pitchId}`,
      },
      onChange
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

export async function createPublicBooking(
  input: CreatePublicBookingInput
): Promise<PublicBookingReceipt> {
  const { data, error } = await supabase.rpc('create_public_booking_v2', {
    p_pitch_id: input.pitchId,
    p_booking_date: input.bookingDate,
    p_start_minute: input.startMinute,
    p_duration_minutes: input.durationMinutes,
    p_customer_name: input.customerName.trim(),
    p_customer_phone: input.customerPhone.replace(/\D/g, ''),
    p_payment_method: input.paymentMethod,
    p_team_name: input.teamName.trim(),
    p_upi_utr: input.upiUtr.trim(),
    p_customer_notes: input.customerNotes.trim(),
    p_addons: input.addons ?? [],
  });

  if (error) throw error;
  return data as PublicBookingReceipt;
}

export async function lookupPublicBooking(
  bookingCode: string,
  phoneLast4: string
): Promise<LookupBookingResult | null> {
  const { data, error } = await supabase.rpc('lookup_booking', {
    p_booking_code: bookingCode.trim(),
    p_phone_last4: phoneLast4.trim(),
  });
  if (error) throw error;
  return (data as LookupBookingResult | null) ?? null;
}

export function loadRecentBookings(): SavedRecentBooking[] {
  try {
    const raw = localStorage.getItem(RECENT_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as SavedRecentBooking[]) : [];
  } catch {
    return [];
  }
}

export function saveRecentBooking(
  prev: SavedRecentBooking[],
  receipt: PublicBookingReceipt,
  phone: string
): SavedRecentBooking[] {
  const entry: SavedRecentBooking = {
    booking_code: receipt.booking_code,
    phone_last4: phone.slice(-4),
    booking_date: receipt.booking_date,
    slot_label: formatMinuteRange(
      getBookingStartMinute(receipt),
      getBookingDurationMinutes(receipt)
    ),
  };
  const updated = [
    entry,
    ...prev.filter((r) => r.booking_code !== entry.booking_code),
  ].slice(0, 6);
  try {
    localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
  return updated;
}
