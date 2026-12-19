import type { Booking, PaymentMethod, VenueSettings } from './types';
import {
  formatDisplayDate,
  formatDurationLabel,
  formatINR,
  formatMinuteRange,
  getBookingDurationMinutes,
  getBookingStartMinute,
} from './date';

export function sanitizeWhatsAppNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  const clean = sanitizeWhatsAppNumber(phone);
  return `https://wa.me/${clean}?text=${encodeURIComponent(message)}`;
}

export function normalizeSocialUrl(
  raw: string | undefined | null,
  platform: 'instagram' | 'facebook'
): string {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^(www\.)?(instagram\.com|instagr\.am|facebook\.com|fb\.com|fb\.me|m\.facebook\.com)\//i.test(trimmed)) {
    return `https://${trimmed.replace(/^\/+/, '')}`;
  }
  const handle = trimmed.replace(/^@+/, '').replace(/^\/+|\/+$/g, '');
  if (!handle) return '';
  return platform === 'instagram'
    ? `https://instagram.com/${handle}`
    : `https://facebook.com/${handle}`;
}

export function buildUpiPayUrl(params: {
  upiId: string;
  payeeName: string;
  amount: number;
  note: string;
}): string {
  const qs = new URLSearchParams({
    pa: params.upiId.trim(),
    pn: params.payeeName.trim(),
    am: String(Math.max(1, Math.round(params.amount))),
    cu: 'INR',
    tn: params.note.slice(0, 60),
  });
  return `upi://pay?${qs.toString()}`;
}

export function formatPaymentMethodLabel(method: PaymentMethod): string {
  switch (method) {
    case 'upi':
      return 'UPI Transfer';
    case 'cash':
      return 'Cash at Turf';
    case 'upi_cash':
      return 'UPI Advance + Cash at Turf';
  }
}

/**
 * Customer -> Turf WhatsApp message right after booking on website
 */
export function buildCustomerToTurfWhatsAppMessage(params: {
  venue: Pick<VenueSettings, 'name' | 'short_name'>;
  bookingCode: string;
  pitchName: string;
  bookingDate: string;
  startMinute: number;
  durationMinutes: number;
  teamName?: string;
  customerName: string;
  customerPhone: string;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  upiUtr?: string;
}): string {
  const lines = [
    `Hello ${params.venue.short_name}, I just booked a turf slot:`,
    ``,
    `*Booking ID:* ${params.bookingCode}`,
    `*Pitch:* ${params.pitchName}`,
    `*Date:* ${formatDisplayDate(params.bookingDate)}`,
    `*Time:* ${formatMinuteRange(params.startMinute, params.durationMinutes)} (${formatDurationLabel(params.durationMinutes)})`,
  ];
  if (params.teamName?.trim()) {
    lines.push(`*Team:* ${params.teamName.trim()}`);
  }
  lines.push(
    `*Contact:* ${params.customerName} (${params.customerPhone})`,
    `*Total:* ${formatINR(params.totalAmount)}`,
    `*Payment:* ${formatPaymentMethodLabel(params.paymentMethod)}`
  );
  if (params.upiUtr?.trim()) {
    lines.push(`*UPI UTR:* ${params.upiUtr.trim()}`);
  }
  lines.push(``);
  if (params.paymentMethod === 'cash') {
    lines.push(`Please confirm my booking. I will pay in cash at the turf.`);
  } else {
    lines.push(`Sharing my UPI payment screenshot here for quick verification.`);
  }
  return lines.join('\n');
}

/**
 * Admin -> Customer WhatsApp confirmation message
 */
export function buildAdminConfirmWhatsAppMessage(
  venue: Pick<VenueSettings, 'name' | 'address' | 'maps_url'>,
  booking: Booking,
  pitchName: string
): string {
  const balance = Math.max(0, booking.total_amount - booking.paid_amount);
  const startMinute = getBookingStartMinute(booking);
  const durationMinutes = getBookingDurationMinutes(booking);
  const lines = [
    `*Booking Confirmed — ${venue.name}*`,
    ``,
    `*Booking ID:* ${booking.booking_code}`,
  ];
  if (booking.team_name?.trim()) {
    lines.push(`*Team:* ${booking.team_name.trim()}`);
  }
  lines.push(
    `*Contact:* ${booking.customer_name}`,
    `*Pitch:* ${pitchName}`,
    `*Date:* ${formatDisplayDate(booking.booking_date)}`,
    `*Time:* ${formatMinuteRange(startMinute, durationMinutes)} (${formatDurationLabel(durationMinutes)})`,
    `*Total:* ${formatINR(booking.total_amount)}`,
    `*Paid:* ${formatINR(booking.paid_amount)} | *Balance Due:* ${formatINR(balance)}`,
    ``,
    `*Location:* ${venue.address}`,
    `*Maps:* ${venue.maps_url}`,
    ``,
    `Please arrive 10 mins before kickoff. See you on the pitch.`
  );
  return lines.join('\n');
}

/**
 * Admin -> Customer WhatsApp payment / match reminder
 */
export function buildAdminReminderWhatsAppMessage(
  venue: Pick<VenueSettings, 'name' | 'upi_id' | 'maps_url'>,
  booking: Booking,
  pitchName: string
): string {
  const balance = Math.max(0, booking.total_amount - booking.paid_amount);
  const startMinute = getBookingStartMinute(booking);
  const durationMinutes = getBookingDurationMinutes(booking);
  const teamLabel = booking.team_name?.trim() ? ` (${booking.team_name.trim()})` : '';
  const lines = [
    `*Match Reminder — ${venue.name}*`,
    ``,
    `Hi ${booking.customer_name}${teamLabel}, reminder for your upcoming turf slot:`,
    `*Booking ID:* ${booking.booking_code}`,
    `*Pitch:* ${pitchName}`,
    `*Date:* ${formatDisplayDate(booking.booking_date)}`,
    `*Time:* ${formatMinuteRange(startMinute, durationMinutes)} (${formatDurationLabel(durationMinutes)})`,
  ];
  if (balance > 0) {
    lines.push(`*Pending Balance:* ${formatINR(balance)} (UPI: ${venue.upi_id} or Cash at Turf)`);
  } else {
    lines.push(`*Payment:* Paid in full`);
  }
  lines.push(`*Maps:* ${venue.maps_url}`);
  return lines.join('\n');
}

export function buildProgramEnquiryMessage(
  venue: Pick<VenueSettings, 'name'>,
  programTitle: string
): string {
  return `Hello ${venue.name}! I'm interested in "${programTitle}". Could you please share details on timings and fees?`;
}
