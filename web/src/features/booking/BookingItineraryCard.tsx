import { ArrowRight, CalendarDays, Clock, MapPin, Users } from 'lucide-react';
import {
  formatDisplayDate,
  formatDurationLabel,
  formatINR,
  formatMinuteRange,
  type Pitch,
} from '@shared';
import type { BookingStep } from './BookingStepper';

interface BookingItineraryCardProps {
  pitch: Pitch;
  selectedDate: string;
  startMinute: number | null;
  durationMinutes: number;
  totalAmount: number;
  teamName: string;
  customerName: string;
  customerPhone: string;
  currentStep: BookingStep;
  onEditStep: (step: BookingStep) => void;
  primaryCtaLabel?: string;
  primaryCtaDisabled?: boolean;
  onPrimaryCta?: () => void;
}

export function BookingItineraryCard({
  pitch,
  selectedDate,
  startMinute,
  durationMinutes,
  totalAmount,
  teamName,
  customerName,
  customerPhone,
  currentStep,
  onEditStep,
  primaryCtaLabel,
  primaryCtaDisabled,
  onPrimaryCta,
}: BookingItineraryCardProps) {
  return (
    <aside className="rounded-2xl border border-white/[0.08] bg-[#17181b] p-5 space-y-4">
      <div className="flex items-center justify-between border-b border-white/[0.08] pb-3.5">
        <div>
          <p className="text-xs text-[#7c7f87]">Match pass summary</p>
          <h3 className="text-sm font-medium text-[#ededee] mt-0.5">{pitch.name}</h3>
        </div>
        {startMinute !== null && (
          <span className="rounded-md bg-[#2bb673]/15 px-2 py-0.5 font-mono-num text-[11px] font-medium text-[#2bb673]">
            {formatDurationLabel(durationMinutes)}
          </span>
        )}
      </div>

      {/* Itinerary Rows */}
      <div className="space-y-3 text-xs">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2 min-w-0">
            <MapPin className="w-3.5 h-3.5 text-[#7c7f87] shrink-0 mt-0.5" strokeWidth={1.5} />
            <div className="min-w-0">
              <p className="text-[#7c7f87]">Pitch</p>
              <p className="text-[#ededee] font-medium mt-0.5 truncate">{pitch.size_label}</p>
            </div>
          </div>
          {currentStep > 1 && (
            <button
              type="button"
              onClick={() => onEditStep(1)}
              className="text-[#2bb673] hover:text-[#34c780] font-medium cursor-pointer shrink-0"
            >
              Change
            </button>
          )}
        </div>

        <div className="flex items-start gap-2">
          <CalendarDays className="w-3.5 h-3.5 text-[#7c7f87] shrink-0 mt-0.5" strokeWidth={1.5} />
          <div>
            <p className="text-[#7c7f87]">Date</p>
            <p className="text-[#ededee] font-medium mt-0.5">{formatDisplayDate(selectedDate)}</p>
          </div>
        </div>

        <div className="flex items-start gap-2">
          <Clock className="w-3.5 h-3.5 text-[#7c7f87] shrink-0 mt-0.5" strokeWidth={1.5} />
          <div>
            <p className="text-[#7c7f87]">Kickoff window</p>
            {startMinute !== null ? (
              <p className="font-mono-num text-[#ededee] font-medium mt-0.5">
                {formatMinuteRange(startMinute, durationMinutes)}
              </p>
            ) : (
              <p className="text-[#6a6d75] mt-0.5">Pick kickoff time on the left</p>
            )}
          </div>
        </div>

        {(teamName.trim() || customerName.trim()) && (
          <div className="flex items-start justify-between gap-2 pt-3 border-t border-white/[0.06]">
            <div className="flex items-start gap-2 min-w-0">
              <Users className="w-3.5 h-3.5 text-[#7c7f87] shrink-0 mt-0.5" strokeWidth={1.5} />
              <div className="min-w-0">
                <p className="text-[#7c7f87]">Squad & contact</p>
                {teamName.trim() && (
                  <p className="text-[#2bb673] font-medium mt-0.5 truncate">{teamName.trim()}</p>
                )}
                {customerName.trim() && (
                  <p className="text-[#ededee] mt-0.5 truncate">{customerName.trim()}</p>
                )}
                {customerPhone.trim() && (
                  <p className="font-mono-num text-[#a1a3a8] mt-0.5">+91 {customerPhone.trim()}</p>
                )}
              </div>
            </div>
            {currentStep === 3 && (
              <button
                type="button"
                onClick={() => onEditStep(2)}
                className="text-[#2bb673] hover:text-[#34c780] font-medium cursor-pointer shrink-0"
              >
                Edit
              </button>
            )}
          </div>
        )}
      </div>

      {/* Price Total */}
      <div className="rounded-xl border border-white/[0.08] bg-[#141518] p-3.5">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-xs text-[#a1a3a8]">Total turf fee</span>
          <span className="font-mono-num text-lg font-medium text-[#ededee]">
            {startMinute !== null ? formatINR(totalAmount) : '—'}
          </span>
        </div>
        <p className="text-[11px] text-[#7c7f87] mt-1">
          No gateway surcharge · Pay direct UPI or cash at turf
        </p>
      </div>

      {/* Desktop Step Action Button (Steps 1 & 2) */}
      {primaryCtaLabel && onPrimaryCta && (
        <button
          type="button"
          disabled={primaryCtaDisabled}
          onClick={onPrimaryCta}
          className="hidden lg:flex w-full h-11 items-center justify-center gap-2 rounded-xl bg-[#2bb673] hover:bg-[#34c780] disabled:bg-[#202226] disabled:text-[#6a6d75] px-5 text-sm font-medium text-[#111214] transition-colors duration-150 active:scale-[0.98] cursor-pointer disabled:cursor-not-allowed"
        >
          <span>{primaryCtaLabel}</span>
          <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
        </button>
      )}
    </aside>
  );
}
