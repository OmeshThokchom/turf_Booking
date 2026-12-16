import type { Pitch, VenueSettings } from './types';
import { isWeekendDateStr } from './date';

export function getHourlyPrice(
  pitch: Pick<Pitch, 'day_price' | 'night_price' | 'weekend_day_price' | 'weekend_night_price'>,
  dateStr: string,
  hour: number,
  floodlightStartHour: number
): number {
  const weekend = isWeekendDateStr(dateStr);
  const isNight = hour >= floodlightStartHour;
  if (isNight) {
    return weekend ? pitch.weekend_night_price : pitch.night_price;
  }
  return weekend ? pitch.weekend_day_price : pitch.day_price;
}

export function calculateRangeTotal(
  pitch: Pick<Pitch, 'day_price' | 'night_price' | 'weekend_day_price' | 'weekend_night_price'>,
  dateStr: string,
  startHour: number,
  durationHours: number,
  floodlightStartHour: number
): number {
  let total = 0;
  for (let h = startHour; h < startHour + durationHours; h++) {
    total += getHourlyPrice(pitch, dateStr, h, floodlightStartHour);
  }
  return total;
}

export function calculateSuggestedAdvance(totalAmount: number, settings: Pick<VenueSettings, 'advance_percent'>): number {
  if (settings.advance_percent <= 0) return 0;
  const raw = (totalAmount * settings.advance_percent) / 100;
  return Math.ceil(raw / 50) * 50; // round cleanly to nearest ₹50
}
