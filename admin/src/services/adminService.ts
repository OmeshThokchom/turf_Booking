import type {
  Booking,
  BookingAddon,
  BookingSource,
  BookingStatus,
  PaymentMethod,
  Pitch,
  SlotReservation,
  TrainingProgram,
  VenueSettings,
} from '@shared';
import { supabase } from '../lib/supabase';

export interface AdminDataBundle {
  venue: VenueSettings | null;
  pitches: Pitch[];
  programs: TrainingProgram[];
  addons: BookingAddon[];
  bookings: Booking[];
}

export async function fetchAdminBundle(): Promise<AdminDataBundle> {
  const [venueRes, pitchesRes, programsRes, addonsRes, bookingsRes] = await Promise.all([
    supabase.from('venue_settings').select('*').eq('id', 1).single(),
    supabase.from('pitches').select('*').order('sort_order', { ascending: true }),
    supabase.from('training_programs').select('*').order('sort_order', { ascending: true }),
    supabase.from('booking_addons').select('*').order('sort_order', { ascending: true }),
    supabase
      .from('bookings')
      .select('*, pitches(id, name, size_label)')
      .order('booking_date', { ascending: false })
      .order('start_minute', { ascending: true })
      .limit(300),
  ]);

  return {
    venue: (venueRes.data as VenueSettings) ?? null,
    pitches: (pitchesRes.data as Pitch[]) || [],
    programs: (programsRes.data as TrainingProgram[]) || [],
    addons: (addonsRes.data as BookingAddon[]) || [],
    bookings: (bookingsRes.data as Booking[]) || [],
  };
}

export function subscribeToAdminRealtime(
  onChange: () => void,
  onNewBooking?: (booking: Booking) => void
) {
  // Ensure Realtime WebSocket always carries the authenticated admin JWT for RLS
  supabase.auth.getSession().then(({ data }) => {
    if (data.session?.access_token) {
      supabase.realtime.setAuth(data.session.access_token);
    }
  });

  const {
    data: { subscription: authSub },
  } = supabase.auth.onAuthStateChange((_event, session) => {
    if (session?.access_token) {
      supabase.realtime.setAuth(session.access_token);
    }
  });

  const channel = supabase
    .channel(`admin-live-sync-${Date.now()}`)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'bookings' }, (payload) => {
      onChange();
      if (onNewBooking && payload.new && typeof payload.new === 'object') {
        onNewBooking(payload.new as Booking);
      }
    })
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'bookings' }, onChange)
    .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'bookings' }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'slot_reservations' }, onChange)
    .subscribe((status) => {
      if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        onChange();
      }
    });

  return () => {
    authSub.unsubscribe();
    supabase.removeChannel(channel);
  };
}

export async function updateBookingStatus(bookingId: string, status: BookingStatus) {
  const { error } = await supabase.from('bookings').update({ status }).eq('id', bookingId);
  if (error) throw error;
}

export async function recordBookingPayment(params: {
  booking: Booking;
  paidAmount: number;
  paymentMethod: PaymentMethod;
  upiUtr: string;
}) {
  const paid = Math.max(0, Math.round(params.paidAmount));
  const payment_status =
    paid >= params.booking.total_amount && params.booking.total_amount > 0
      ? 'paid'
      : paid > 0
        ? 'partial'
        : 'unpaid';

  const updates: Record<string, unknown> = {
    paid_amount: paid,
    payment_status,
    payment_method: params.paymentMethod,
    upi_utr: params.upiUtr.trim(),
  };

  if (params.booking.status === 'pending' && paid > 0) {
    updates.status = 'confirmed';
  }

  const { error } = await supabase.from('bookings').update(updates).eq('id', params.booking.id);
  if (error) throw error;
}

export async function findBookingByCode(bookingCode: string): Promise<Booking | null> {
  const clean = bookingCode.trim().toUpperCase();
  if (!clean) return null;
  const { data, error } = await supabase
    .from('bookings')
    .select('*, pitches(id, name, size_label)')
    .ilike('booking_code', clean)
    .maybeSingle();

  if (error) throw error;
  return (data as Booking) ?? null;
}

export async function completeBookingByQr(params: {
  booking: Booking;
  paymentMethod: PaymentMethod;
  upiUtr?: string;
}): Promise<void> {
  const updates: Record<string, unknown> = {
    paid_amount: Math.max(0, Math.round(params.booking.total_amount)),
    payment_status: 'paid',
    payment_method: params.paymentMethod,
    status: 'completed',
  };
  if (params.upiUtr?.trim()) {
    updates.upi_utr = params.upiUtr.trim();
  }

  const { error } = await supabase
    .from('bookings')
    .update(updates)
    .eq('id', params.booking.id);
  if (error) throw error;
}

export async function fetchDaySlotReservations(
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

export async function toggleSlotBlock(params: {
  pitchId: string;
  slotDate: string;
  slotMinute: number;
  reason: string;
}) {
  const { error } = await supabase.rpc('admin_toggle_slot_block_v2', {
    p_pitch_id: params.pitchId,
    p_slot_date: params.slotDate,
    p_slot_minute: params.slotMinute,
    p_reason: params.reason,
  });
  if (error) throw error;
}

export async function createWalkInBooking(params: {
  pitchId: string;
  bookingDate: string;
  startMinute: number;
  durationMinutes: number;
  teamName: string;
  customerName: string;
  customerPhone: string;
  paymentMethod: PaymentMethod;
  totalAmount: number;
  paidAmount: number;
  source: BookingSource;
  adminNotes: string;
}) {
  const { error } = await supabase.rpc('admin_create_booking_v2', {
    p_pitch_id: params.pitchId,
    p_booking_date: params.bookingDate,
    p_start_minute: params.startMinute,
    p_duration_minutes: params.durationMinutes,
    p_customer_name: params.customerName.trim() || 'Walk-in Player',
    p_customer_phone: params.customerPhone.replace(/\D/g, '') || '0000000000',
    p_payment_method: params.paymentMethod,
    p_team_name: params.teamName.trim(),
    p_total_amount: params.totalAmount,
    p_paid_amount: Math.max(0, Math.round(params.paidAmount)),
    p_upi_utr: '',
    p_source: params.source,
    p_admin_notes: params.adminNotes.trim(),
  });
  if (error) throw error;
}

export async function saveVenueSettings(form: VenueSettings) {
  const { error } = await supabase
    .from('venue_settings')
    .update({
      name: form.name.trim(),
      short_name: form.short_name.trim(),
      tagline: form.tagline.trim(),
      description: form.description.trim(),
      address: form.address.trim(),
      maps_url: form.maps_url.trim(),
      whatsapp_number: form.whatsapp_number.replace(/\D/g, ''),
      contact_phone: form.contact_phone.trim(),
      instagram_url: (form.instagram_url ?? '').trim(),
      facebook_url: (form.facebook_url ?? '').trim(),
      upi_id: form.upi_id.trim(),
      upi_payee_name: form.upi_payee_name.trim(),
      open_hour: Number(form.open_hour),
      close_hour: Number(form.close_hour),
      floodlight_start_hour: Number(form.floodlight_start_hour),
      advance_percent: Number(form.advance_percent),
      allow_cash_booking: form.allow_cash_booking,
      auto_confirm_cash: form.auto_confirm_cash,
      booking_window_days: Number(form.booking_window_days),
      cancellation_policy: form.cancellation_policy.trim(),
    })
    .eq('id', 1);
  if (error) throw error;
}

export interface VenueProfilePatch {
  name: string;
  short_name: string;
  tagline: string;
  description: string;
  address: string;
  maps_url: string;
  whatsapp_number: string;
  contact_phone: string;
  instagram_url: string;
  facebook_url: string;
}

export async function saveVenueProfile(patch: VenueProfilePatch) {
  const { error } = await supabase
    .from('venue_settings')
    .update({
      name: patch.name.trim(),
      short_name: patch.short_name.trim(),
      tagline: patch.tagline.trim(),
      description: patch.description.trim(),
      address: patch.address.trim(),
      maps_url: patch.maps_url.trim(),
      whatsapp_number: patch.whatsapp_number.replace(/\D/g, ''),
      contact_phone: patch.contact_phone.trim(),
      instagram_url: patch.instagram_url.trim(),
      facebook_url: patch.facebook_url.trim(),
    })
    .eq('id', 1);
  if (error) throw error;
}

export async function updatePitch(pitch: Pitch) {
  const { error } = await supabase
    .from('pitches')
    .update({
      name: pitch.name.trim(),
      size_label: pitch.size_label.trim(),
      description: pitch.description.trim(),
      day_price: Number(pitch.day_price),
      night_price: Number(pitch.night_price),
      weekend_day_price: Number(pitch.weekend_day_price),
      weekend_night_price: Number(pitch.weekend_night_price),
      is_active: pitch.is_active,
    })
    .eq('id', pitch.id);
  if (error) throw error;
}

export async function createPitch(nextSortOrder: number): Promise<Pitch> {
  const { data, error } = await supabase
    .from('pitches')
    .insert({
      name: `ILSA Pitch ${nextSortOrder}`,
      slug: `ilsa-pitch-${Date.now()}`,
      size_label: '5v5 Artificial Turf',
      description: 'Floodlit artificial turf pitch.',
      day_price: 800,
      night_price: 1200,
      weekend_day_price: 1000,
      weekend_night_price: 1400,
      sort_order: nextSortOrder,
    })
    .select()
    .single();
  if (error) throw error;
  return data as Pitch;
}

export async function updateTrainingProgram(prog: TrainingProgram) {
  const { error } = await supabase
    .from('training_programs')
    .update({
      title: prog.title.trim(),
      schedule: prog.schedule.trim(),
      price_label: prog.price_label.trim(),
      description: prog.description.trim(),
      is_active: prog.is_active,
    })
    .eq('id', prog.id);
  if (error) throw error;
}

export async function createTrainingProgram(nextSortOrder: number): Promise<TrainingProgram> {
  const { data, error } = await supabase
    .from('training_programs')
    .insert({
      title: 'New Training Batch',
      schedule: 'Mon – Fri · 4:00 PM – 5:30 PM',
      price_label: 'Contact for Fees',
      description: 'Football coaching and fitness conditioning session.',
      sort_order: nextSortOrder,
    })
    .select()
    .single();
  if (error) throw error;
  return data as TrainingProgram;
}

export async function deleteTrainingProgram(id: string) {
  const { error } = await supabase.from('training_programs').delete().eq('id', id);
  if (error) throw error;
}

export async function fetchBookingAddons(): Promise<BookingAddon[]> {
  const { data, error } = await supabase
    .from('booking_addons')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data as BookingAddon[]) || [];
}

export async function updateBookingAddon(addon: BookingAddon) {
  const { error } = await supabase
    .from('booking_addons')
    .update({
      name: addon.name.trim(),
      description: addon.description.trim(),
      category: addon.category,
      unit_label: addon.unit_label.trim() || 'item',
      price: Math.max(0, Math.round(Number(addon.price) || 0)),
      max_qty: Math.min(50, Math.max(1, Math.round(Number(addon.max_qty) || 1))),
      is_active: addon.is_active,
      updated_at: new Date().toISOString(),
    })
    .eq('id', addon.id);
  if (error) throw error;
}

export interface CreateAddonPayload {
  name: string;
  description: string;
  category: BookingAddon['category'];
  unit_label: string;
  price: number;
  max_qty: number;
  sort_order: number;
}

export async function createBookingAddon(payload: CreateAddonPayload): Promise<BookingAddon> {
  const baseSlug = payload.name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const slug = `${baseSlug || 'gear-addon'}-${Date.now().toString(36)}`;

  const { data, error } = await supabase
    .from('booking_addons')
    .insert({
      slug,
      name: payload.name.trim(),
      description: payload.description.trim(),
      category: payload.category,
      unit_label: payload.unit_label.trim() || 'item',
      price: Math.max(0, Math.round(Number(payload.price) || 0)),
      max_qty: Math.min(50, Math.max(1, Math.round(Number(payload.max_qty) || 1))),
      is_active: true,
      sort_order: payload.sort_order,
    })
    .select()
    .single();
  if (error) throw error;
  return data as BookingAddon;
}

export async function deleteBookingAddon(addonId: string): Promise<void> {
  const { error } = await supabase.from('booking_addons').delete().eq('id', addonId);
  if (error) throw error;
}
