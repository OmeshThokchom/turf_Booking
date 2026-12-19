import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  addDaysToDateStr,
  buildSelectedAddons,
  calculateMinuteRangeTotal,
  getIstNow,
  sumSelectedAddons,
  type BookingAddon,
  type PaymentMethod,
  type Pitch,
  type PublicBookingReceipt,
  type VenueSettings,
} from '@shared';
import { useSlotAvailability } from './useSlotAvailability';
import { createPublicBooking, mapBookingError } from '../services/bookingService';
import { getSessionMeta, type SessionFilter } from '../features/booking/SlotGrid';
import type { ReceiptViewState } from '../features/booking/BookingReceiptCard';
import type { MatchFormatKey, PitchLightingMode } from '../features/booking/Pitch3DFormation';

export type BookingStep = 1 | 2 | 3 | 4;
export type DesktopSlide = 1 | 2 | 3 | 4;

export const BOOKING_DURATION_PRESETS = [
  { minutes: 60, label: '1 hr', sub: '1 match' },
  { minutes: 90, label: '1.5 hrs', sub: '2 quick matches' },
  { minutes: 120, label: '2 hrs', sub: '2 full matches' },
  { minutes: 150, label: '2.5 hrs', sub: 'Extended' },
  { minutes: 180, label: '3 hrs', sub: '3 matches' },
  { minutes: 240, label: '4 hrs', sub: 'Tournament' },
] as const;

export const SQUAD_PLAYER_COUNT: Record<MatchFormatKey, number> = {
  '5v5': 10,
  '6v6': 12,
  '7v7': 14,
};

export interface BookingPreset {
  dateStr?: string;
  startMinute?: number;
  durationMinutes?: number;
  pitchId?: string;
  nonce: number;
}

const BOOKING_DRAFT_KEY = 'ilsa_booking_draft_v1';
const BOOKING_DRAFT_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours

interface StoredBookingDraft {
  savedAt: number;
  appliedPresetNonce: number | null;
  step: BookingStep;
  desktopSlide: DesktopSlide;
  selectedPitchId: string;
  selectedDate: string;
  startMinute: number | null;
  durationMinutes: number;
  sessionFilter: SessionFilter;
  squadFormat: MatchFormatKey;
  addonQuantities: Record<string, number>;
  teamName: string;
  customerName: string;
  customerPhone: string;
  customerNotes: string;
  receipt: ReceiptViewState | null;
}

function isValidStep(v: unknown): v is BookingStep {
  return v === 1 || v === 2 || v === 3 || v === 4;
}

function isValidDesktopSlide(v: unknown): v is DesktopSlide {
  return v === 1 || v === 2 || v === 3 || v === 4;
}

function isValidSessionFilter(v: unknown): v is SessionFilter {
  return v === 'all' || v === 'sunrise' || v === 'daylight' || v === 'golden' || v === 'night';
}

function isValidSquadFormat(v: unknown): v is MatchFormatKey {
  return v === '5v5' || v === '6v6' || v === '7v7';
}

function loadBookingDraft(
  dateOptions: string[],
  pitches: Pitch[]
): StoredBookingDraft | null {
  try {
    const raw = window.localStorage.getItem(BOOKING_DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredBookingDraft>;
    if (!parsed || typeof parsed !== 'object') return null;

    if (
      typeof parsed.savedAt !== 'number' ||
      Date.now() - parsed.savedAt > BOOKING_DRAFT_TTL_MS
    ) {
      window.localStorage.removeItem(BOOKING_DRAFT_KEY);
      return null;
    }

    const fallbackDate = dateOptions[0] || getIstNow().dateStr;
    const dateStillValid =
      typeof parsed.selectedDate === 'string' && dateOptions.includes(parsed.selectedDate);
    const selectedDate = dateStillValid ? parsed.selectedDate! : fallbackDate;

    const pitchExists =
      typeof parsed.selectedPitchId === 'string' &&
      pitches.some((p) => p.id === parsed.selectedPitchId);
    const selectedPitchId = pitchExists ? parsed.selectedPitchId! : pitches[0]?.id || '';

    const receipt =
      parsed.receipt &&
      typeof parsed.receipt === 'object' &&
      parsed.receipt.data &&
      typeof parsed.receipt.data.booking_code === 'string'
        ? parsed.receipt
        : null;

    const startMinute =
      dateStillValid && typeof parsed.startMinute === 'number' ? parsed.startMinute : null;
    const durationMinutes =
      typeof parsed.durationMinutes === 'number'
        ? Math.max(60, Math.min(360, parsed.durationMinutes))
        : 90;

    const customerName = typeof parsed.customerName === 'string' ? parsed.customerName : '';
    const customerPhone = typeof parsed.customerPhone === 'string' ? parsed.customerPhone : '';

    // Sanitize restored mobile step (1: Date, 2: Kickoff, 3: Add-ons, 4: Team & Confirm)
    let step: BookingStep = isValidStep(parsed.step) ? parsed.step : 1;
    if (!receipt) {
      if (!dateStillValid) {
        step = 1;
      } else if (step >= 3 && startMinute === null) {
        step = 2;
      }
    } else {
      step = 4;
    }

    // Sanitize restored desktop slide (1: Date, 2: Kickoff, 3: Add-ons, 4: Team & Confirm)
    let desktopSlide: DesktopSlide = isValidDesktopSlide(parsed.desktopSlide)
      ? parsed.desktopSlide
      : 1;
    if (!receipt) {
      if (!dateStillValid) {
        desktopSlide = 1;
      } else if (desktopSlide >= 3 && startMinute === null) {
        desktopSlide = 2;
      }
    } else {
      desktopSlide = 4;
    }

    const rawAddons =
      parsed.addonQuantities && typeof parsed.addonQuantities === 'object'
        ? (parsed.addonQuantities as Record<string, number>)
        : {};
    const addonQuantities: Record<string, number> = {};
    for (const [k, v] of Object.entries(rawAddons)) {
      if (typeof v === 'number' && v > 0) addonQuantities[k] = Math.floor(v);
    }

    return {
      savedAt: parsed.savedAt,
      appliedPresetNonce:
        typeof parsed.appliedPresetNonce === 'number' ? parsed.appliedPresetNonce : null,
      step,
      desktopSlide,
      selectedPitchId,
      selectedDate,
      startMinute,
      durationMinutes,
      sessionFilter: isValidSessionFilter(parsed.sessionFilter) ? parsed.sessionFilter : 'all',
      squadFormat: isValidSquadFormat(parsed.squadFormat) ? parsed.squadFormat : '7v7',
      addonQuantities,
      teamName: typeof parsed.teamName === 'string' ? parsed.teamName : '',
      customerName,
      customerPhone,
      customerNotes: typeof parsed.customerNotes === 'string' ? parsed.customerNotes : '',
      receipt,
    };
  } catch {
    return null;
  }
}

function saveBookingDraft(draft: StoredBookingDraft): void {
  try {
    window.localStorage.setItem(BOOKING_DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // Ignore storage quota or private mode errors
  }
}

interface UseBookingControllerParams {
  venue: VenueSettings;
  pitches: Pitch[];
  addons: BookingAddon[];
  preset: BookingPreset | null;
  onBookingCreated: (receipt: PublicBookingReceipt, phone: string) => void;
}

export function useBookingController({
  venue,
  pitches,
  addons,
  preset,
  onBookingCreated,
}: UseBookingControllerParams) {
  const istNow = useMemo(() => getIstNow(), []);
  const dateOptions = useMemo(() => {
    const windowDays = Math.min(Math.max(venue.booking_window_days || 14, 1), 90);
    return Array.from({ length: windowDays + 1 }, (_, idx) => addDaysToDateStr(istNow.dateStr, idx));
  }, [istNow.dateStr, venue.booking_window_days]);

  const initialDraft = useMemo(
    () => loadBookingDraft(dateOptions, pitches),
    // Read stored draft once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const isFreshPreset = Boolean(
    preset && preset.nonce !== initialDraft?.appliedPresetNonce
  );

  const appliedPresetNonceRef = useRef<number | null>(
    isFreshPreset ? preset!.nonce : initialDraft?.appliedPresetNonce ?? null
  );

  const [step, setStep] = useState<BookingStep>(() =>
    isFreshPreset ? 1 : initialDraft?.step ?? 1
  );
  const [desktopSlide, setDesktopSlide] = useState<DesktopSlide>(() =>
    isFreshPreset ? 1 : initialDraft?.desktopSlide ?? 1
  );

  const [selectedPitchId, setSelectedPitchId] = useState<string>(() => {
    if (isFreshPreset && preset?.pitchId) return preset.pitchId;
    return initialDraft?.selectedPitchId || pitches[0]?.id || '';
  });
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    if (isFreshPreset && preset?.dateStr) return preset.dateStr;
    return initialDraft?.selectedDate || istNow.dateStr;
  });
  const [startMinute, setStartMinute] = useState<number | null>(() => {
    if (isFreshPreset) {
      return typeof preset?.startMinute === 'number' ? preset.startMinute : null;
    }
    return initialDraft?.startMinute ?? null;
  });
  const [durationMinutes, setDurationMinutes] = useState<number>(() => {
    if (isFreshPreset && typeof preset?.durationMinutes === 'number') {
      return preset.durationMinutes;
    }
    return initialDraft?.durationMinutes ?? 90;
  });
  const [sessionFilter, setSessionFilter] = useState<SessionFilter>(
    () => initialDraft?.sessionFilter ?? 'all'
  );
  const [squadFormat, setSquadFormat] = useState<MatchFormatKey>(
    () => initialDraft?.squadFormat ?? '7v7'
  );
  const [addonQuantities, setAddonQuantities] = useState<Record<string, number>>(
    () => (isFreshPreset ? {} : initialDraft?.addonQuantities ?? {})
  );

  const [teamName, setTeamName] = useState(() => initialDraft?.teamName ?? '');
  const [customerName, setCustomerName] = useState(() => initialDraft?.customerName ?? '');
  const [customerPhone, setCustomerPhone] = useState(() => initialDraft?.customerPhone ?? '');
  const [customerNotes, setCustomerNotes] = useState(() => initialDraft?.customerNotes ?? '');
  const paymentMethod: PaymentMethod = 'cash';
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [receipt, setReceipt] = useState<ReceiptViewState | null>(() =>
    isFreshPreset ? null : initialDraft?.receipt ?? null
  );
  const [celebrateNonce, setCelebrateNonce] = useState(0);

  useEffect(() => {
    if (!selectedPitchId && pitches.length > 0) setSelectedPitchId(pitches[0].id);
  }, [pitches, selectedPitchId]);

  // Apply only genuinely NEW presets (never re-apply an old preset after tab switch/reload)
  useEffect(() => {
    if (!preset) return;
    if (appliedPresetNonceRef.current === preset.nonce) return;

    appliedPresetNonceRef.current = preset.nonce;
    if (preset.pitchId) setSelectedPitchId(preset.pitchId);
    if (preset.dateStr) setSelectedDate(preset.dateStr);
    if (typeof preset.durationMinutes === 'number') setDurationMinutes(preset.durationMinutes);
    if (typeof preset.startMinute === 'number') {
      setStartMinute(preset.startMinute);
    } else {
      setStartMinute(null);
    }
    setStep(1);
    setDesktopSlide(1);
    setAddonQuantities({});
    setReceipt(null);
    setErrorMsg('');
  }, [preset]);

  // Persist booking progress continuously so reloads & tab switches keep the exact step/inputs
  useEffect(() => {
    saveBookingDraft({
      savedAt: Date.now(),
      appliedPresetNonce: appliedPresetNonceRef.current,
      step,
      desktopSlide,
      selectedPitchId,
      selectedDate,
      startMinute,
      durationMinutes,
      sessionFilter,
      squadFormat,
      addonQuantities,
      teamName,
      customerName,
      customerPhone,
      customerNotes,
      receipt,
    });
  }, [
    step,
    desktopSlide,
    selectedPitchId,
    selectedDate,
    startMinute,
    durationMinutes,
    sessionFilter,
    squadFormat,
    addonQuantities,
    teamName,
    customerName,
    customerPhone,
    customerNotes,
    receipt,
  ]);

  const activePitch = pitches.find((p) => p.id === selectedPitchId) ?? pitches[0];
  const { reservationByMinute, loading: loadingSlots } = useSlotAvailability(
    activePitch?.id,
    selectedDate
  );

  const openMinute = venue.open_hour * 60;
  const closeMinute = venue.close_hour * 60;
  const floodlightMinute = venue.floodlight_start_hour * 60;

  const activeLightingMode: PitchLightingMode = useMemo(() => {
    if (startMinute !== null) {
      return getSessionMeta(startMinute, floodlightMinute).key;
    }
    if (sessionFilter !== 'all') {
      return sessionFilter;
    }
    return 'night';
  }, [startMinute, sessionFilter, floodlightMinute]);

  const slotMinutes = useMemo(() => {
    const list: number[] = [];
    for (let m = openMinute; m < closeMinute; m += 30) list.push(m);
    return list;
  }, [openMinute, closeMinute]);

  const isSlotPast = useCallback(
    (slotMin: number) => {
      const liveIst = getIstNow();
      return selectedDate === liveIst.dateStr && slotMin <= liveIst.totalMinutes;
    },
    [selectedDate]
  );

  const getMaxAvailableDuration = useCallback(
    (fromMin: number): number => {
      let available = 0;
      for (let offset = 0; offset < 360; offset += 30) {
        const block = fromMin + offset;
        if (block >= closeMinute) break;
        if (reservationByMinute.has(block) || isSlotPast(block)) break;
        available += 30;
      }
      return available;
    },
    [closeMinute, reservationByMinute, isSlotPast]
  );

  const maxAvailableDuration = useMemo(() => {
    if (startMinute === null) return 360;
    return getMaxAvailableDuration(startMinute);
  }, [startMinute, getMaxAvailableDuration]);

  // Wait for slots to finish loading and skip once a receipt is already confirmed
  useEffect(() => {
    if (receipt || loadingSlots || startMinute === null) return;
    if (maxAvailableDuration < 60) {
      setStartMinute(null);
      if (step >= 3) {
        setStep(2);
        setErrorMsg('That kickoff slot is no longer available — pick another open time');
      }
      if (desktopSlide >= 3) {
        setDesktopSlide(2);
        setErrorMsg('That kickoff slot is no longer available — pick another open time');
      }
    } else if (durationMinutes > maxAvailableDuration) {
      setDurationMinutes(maxAvailableDuration);
    }
  }, [receipt, loadingSlots, startMinute, durationMinutes, maxAvailableDuration, step, desktopSlide]);

  const canStartAt = useCallback(
    (slotMin: number) => getMaxAvailableDuration(slotMin) >= 60,
    [getMaxAvailableDuration]
  );

  const canExtendTo = useCallback(
    (slotMin: number) => {
      if (startMinute === null || slotMin <= startMinute) return false;
      const proposedDuration = slotMin - startMinute + 30;
      return proposedDuration >= 60 && proposedDuration <= Math.min(360, maxAvailableDuration);
    },
    [startMinute, maxAvailableDuration]
  );

  const selectPitch = useCallback((id: string) => {
    setSelectedPitchId(id);
    setStartMinute(null);
    setErrorMsg('');
  }, []);

  const selectDate = useCallback((dateStr: string) => {
    setSelectedDate(dateStr);
    setStartMinute(null);
    setErrorMsg('');
  }, []);

  const handleSelectSlot = useCallback(
    (slotMin: number) => {
      if (reservationByMinute.has(slotMin) || isSlotPast(slotMin)) return;
      setErrorMsg('');

      if (startMinute === slotMin) {
        setStartMinute(null);
        return;
      }

      if (startMinute !== null && slotMin > startMinute && canExtendTo(slotMin)) {
        const proposedDuration = slotMin - startMinute + 30;
        if (proposedDuration >= 60) {
          setDurationMinutes(proposedDuration);
          return;
        }
      }

      const maxFromHere = getMaxAvailableDuration(slotMin);
      if (maxFromHere >= 60) {
        setStartMinute(slotMin);
        setDurationMinutes((prev) => Math.min(Math.max(prev, 60), maxFromHere));
      }
    },
    [reservationByMinute, isSlotPast, startMinute, canExtendTo, getMaxAvailableDuration]
  );

  const handleChangeDuration = useCallback(
    (nextDuration: number) => {
      const clamped = Math.max(60, Math.min(360, nextDuration));
      if (startMinute !== null && clamped > maxAvailableDuration) return;
      setErrorMsg('');
      setDurationMinutes(clamped);
    },
    [startMinute, maxAvailableDuration]
  );

  const setAddonQuantity = useCallback(
    (addonId: string, nextQty: number) => {
      const target = addons.find((a) => a.id === addonId);
      const maxQty = target?.max_qty ?? 10;
      const clamped = Math.min(Math.max(0, Math.floor(nextQty)), maxQty);
      setAddonQuantities((prev) => {
        if (clamped <= 0) {
          const copy = { ...prev };
          delete copy[addonId];
          return copy;
        }
        return { ...prev, [addonId]: clamped };
      });
    },
    [addons]
  );

  const clearAddons = useCallback(() => {
    setAddonQuantities({});
  }, []);

  const selectedAddons = useMemo(
    () => buildSelectedAddons(addons, addonQuantities),
    [addons, addonQuantities]
  );

  const addonsAmount = useMemo(() => sumSelectedAddons(selectedAddons), [selectedAddons]);

  const pitchAmount = useMemo(() => {
    if (!activePitch) return 0;
    if (startMinute !== null && durationMinutes >= 60) {
      return calculateMinuteRangeTotal(
        activePitch,
        selectedDate,
        startMinute,
        durationMinutes,
        venue.floodlight_start_hour
      );
    }
    return Math.round((activePitch.day_price * durationMinutes) / 60);
  }, [activePitch, selectedDate, startMinute, durationMinutes, venue.floodlight_start_hour]);

  const totalAmount = pitchAmount + addonsAmount;

  const perPlayerSplit = Math.ceil(totalAmount / SQUAD_PLAYER_COUNT[squadFormat]);

  const goToStep = useCallback((next: BookingStep) => {
    setErrorMsg('');
    setStep(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const goToDesktopSlide = useCallback((next: DesktopSlide) => {
    setErrorMsg('');
    setDesktopSlide(next);
  }, []);

  const validateContactFields = useCallback((): string | null => {
    const cleanPhone = customerPhone.replace(/\D/g, '');
    if (customerName.trim().length < 2) {
      return 'Enter captain or contact name';
    }
    if (cleanPhone.length < 10) {
      return 'Enter a valid 10-digit WhatsApp number';
    }
    return null;
  }, [customerName, customerPhone]);

  const handleContinueFromStep1 = useCallback(
    (e?: React.FormEvent) => {
      if (e) e.preventDefault();
      goToStep(2);
    },
    [goToStep]
  );

  const handleContinueFromStep2 = useCallback(() => {
    if (startMinute === null || durationMinutes < 60) {
      setErrorMsg('Select an open kickoff time to continue');
      return;
    }
    goToStep(addons.length > 0 ? 3 : 4);
  }, [startMinute, durationMinutes, addons.length, goToStep]);

  const handleContinueFromStep3 = useCallback(() => {
    goToStep(4);
  }, [goToStep]);

  const handleConfirmBooking = useCallback(
    async (e?: React.FormEvent, options?: { redirectOnErrorStep?: boolean }) => {
      if (e) e.preventDefault();
      const shouldRedirect = options?.redirectOnErrorStep ?? false;

      if (!activePitch || startMinute === null || durationMinutes < 60) {
        setErrorMsg('Select an open kickoff slot first');
        if (shouldRedirect) goToStep(2);
        return;
      }

      const contactErr = validateContactFields();
      if (contactErr) {
        setErrorMsg(contactErr);
        return;
      }

      const cleanPhone = customerPhone.replace(/\D/g, '');
      setSubmitting(true);
      setErrorMsg('');
      try {
        const created = await createPublicBooking({
          pitchId: activePitch.id,
          bookingDate: selectedDate,
          startMinute,
          durationMinutes,
          teamName,
          customerName,
          customerPhone: cleanPhone,
          paymentMethod,
          upiUtr: '',
          customerNotes,
          addons: selectedAddons.map((a) => ({
            addon_id: a.addon_id,
            slug: a.slug,
            qty: a.qty,
          })),
        });

        setReceipt({
          data: created,
          teamName: teamName.trim(),
          customerName: customerName.trim(),
          customerPhone: cleanPhone,
          upiUtr: '',
        });
        setCelebrateNonce(Date.now());
        onBookingCreated(created, cleanPhone);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } catch (err) {
        setErrorMsg(mapBookingError(err));
      } finally {
        setSubmitting(false);
      }
    },
    [
      activePitch,
      startMinute,
      durationMinutes,
      validateContactFields,
      customerPhone,
      selectedDate,
      teamName,
      customerName,
      paymentMethod,
      customerNotes,
      selectedAddons,
      onBookingCreated,
      goToStep,
    ]
  );

  const handleBookAnother = useCallback(() => {
    setReceipt(null);
    setStartMinute(null);
    setAddonQuantities({});
    setCustomerNotes('');
    setDesktopSlide(1);
    goToStep(1);
  }, [goToStep]);

  return {
    dateOptions,
    addons,
    addonQuantities,
    setAddonQuantity,
    clearAddons,
    selectedAddons,
    pitchAmount,
    addonsAmount,
    step,
    goToStep,
    desktopSlide,
    goToDesktopSlide,
    activePitch,
    selectedPitchId,
    selectPitch,
    selectedDate,
    selectDate,
    startMinute,
    setStartMinute,
    durationMinutes,
    handleChangeDuration,
    maxAvailableDuration,
    sessionFilter,
    setSessionFilter,
    squadFormat,
    setSquadFormat,
    activeLightingMode,
    slotMinutes,
    reservationByMinute,
    loadingSlots,
    isSlotPast,
    canStartAt,
    canExtendTo,
    handleSelectSlot,
    totalAmount,
    perPlayerSplit,
    teamName,
    setTeamName,
    customerName,
    setCustomerName,
    customerPhone,
    setCustomerPhone,
    customerNotes,
    setCustomerNotes,
    submitting,
    errorMsg,
    setErrorMsg,
    receipt,
    celebrateNonce,
    handleContinueFromStep1,
    handleContinueFromStep2,
    handleContinueFromStep3,
    handleConfirmBooking,
    handleBookAnother,
  };
}

export type BookingController = ReturnType<typeof useBookingController>;
