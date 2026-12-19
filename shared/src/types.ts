export type PaymentMethod = 'upi' | 'cash' | 'upi_cash';
export type PaymentStatus = 'unpaid' | 'partial' | 'paid';
export type BookingStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'no_show';
export type BookingSource = 'website' | 'walk_in' | 'phone' | 'whatsapp';
export type ReservationType = 'pending' | 'confirmed' | 'blocked';
export type AddonCategory = 'footwear' | 'apparel' | 'equipment' | 'refreshment' | 'gear';

export interface BookingAddon {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: AddonCategory;
  unit_label: string;
  price: number;
  max_qty: number;
  is_active: boolean;
  sort_order: number;
}

export interface SelectedBookingAddon {
  addon_id: string;
  slug: string;
  name: string;
  unit_label: string;
  unit_price: number;
  qty: number;
  subtotal: number;
}

export interface BookingAddonInput {
  addon_id: string;
  slug: string;
  qty: number;
}

export interface VenueSettings {
  id: number;
  name: string;
  short_name: string;
  tagline: string;
  description: string;
  address: string;
  city: string;
  plus_code: string;
  maps_url: string;
  latitude: number;
  longitude: number;
  whatsapp_number: string;
  contact_phone: string;
  instagram_url?: string;
  facebook_url?: string;
  upi_id: string;
  upi_payee_name: string;
  open_hour: number;
  close_hour: number;
  floodlight_start_hour: number;
  advance_percent: number;
  allow_cash_booking: boolean;
  auto_confirm_cash: boolean;
  booking_window_days: number;
  cancellation_policy: string;
  amenities: string[];
  updated_at?: string;
}

export interface Pitch {
  id: string;
  name: string;
  slug: string;
  size_label: string;
  description: string;
  day_price: number;
  night_price: number;
  weekend_day_price: number;
  weekend_night_price: number;
  is_active: boolean;
  sort_order: number;
}

export interface TrainingProgram {
  id: string;
  title: string;
  schedule: string;
  price_label: string;
  description: string;
  is_active: boolean;
  sort_order: number;
}

export interface SlotReservation {
  id: string;
  pitch_id: string;
  slot_date: string; // YYYY-MM-DD
  slot_hour: number;
  slot_minute: number; // minutes from midnight in 30-min increments (e.g. 360 = 6:00 AM, 390 = 6:30 AM)
  reservation_type: ReservationType;
  booking_id: string | null;
  block_reason: string | null;
}

export interface Booking {
  id: string;
  booking_code: string;
  pitch_id: string;
  booking_date: string; // YYYY-MM-DD
  start_hour: number;
  duration_hours: number;
  start_minute: number;
  duration_minutes: number;
  team_name: string;
  customer_name: string;
  customer_phone: string;
  customer_notes: string;
  addons?: SelectedBookingAddon[];
  addons_amount?: number;
  total_amount: number;
  paid_amount: number;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  upi_utr: string;
  status: BookingStatus;
  source: BookingSource;
  admin_notes: string;
  created_at: string;
  updated_at: string;
  pitches?: Pick<Pitch, 'id' | 'name' | 'size_label'> | null;
}

export interface PublicBookingReceipt {
  id: string;
  booking_code: string;
  pitch_id: string;
  pitch_name: string;
  booking_date: string;
  start_hour: number;
  duration_hours: number;
  start_minute: number;
  duration_minutes: number;
  team_name: string;
  addons?: SelectedBookingAddon[];
  addons_amount?: number;
  total_amount: number;
  status: BookingStatus;
  payment_method: PaymentMethod;
}

export interface LookupBookingResult {
  booking_code: string;
  pitch_name: string;
  booking_date: string;
  start_hour: number;
  duration_hours: number;
  start_minute: number;
  duration_minutes: number;
  team_name: string;
  customer_name: string;
  addons?: SelectedBookingAddon[];
  addons_amount?: number;
  total_amount: number;
  paid_amount: number;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  upi_utr: string;
  status: BookingStatus;
  created_at: string;
}

export interface AdminUser {
  user_id: string;
  email: string;
  full_name: string;
  role: 'owner' | 'staff';
  created_at: string;
}
