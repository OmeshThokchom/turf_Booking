import { useMemo, useState } from 'react';
import { Loader2, Search, X } from 'lucide-react';
import {
  formatDisplayDate,
  formatDurationLabel,
  formatINR,
  formatMinuteRange,
  formatPaymentMethodLabel,
  getBookingDurationMinutes,
  getBookingStartMinute,
  normalizeBookingAddons,
  type LookupBookingResult,
  type Pitch,
  type VenueSettings,
} from '@shared';
import { lookupPublicBooking, type SavedRecentBooking } from '../../services/bookingService';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { InvoicePdfRow } from '../../components/ui/InvoicePdfRow';
import {
  canNativeSharePdf,
  downloadBookingInvoicePdf,
  shareBookingInvoicePdf,
} from '../../lib/invoicePdf';

interface TrackBookingModalProps {
  open: boolean;
  onClose: () => void;
  venue: VenueSettings;
  pitches: Pitch[];
  recentBookings: SavedRecentBooking[];
}

export function TrackBookingModal({
  open,
  onClose,
  venue,
  pitches,
  recentBookings,
}: TrackBookingModalProps) {
  const [code, setCode] = useState('');
  const [last4, setLast4] = useState('');
  const [loading, setLoading] = useState(false);
  const [pdfBusy, setPdfBusy] = useState<'download' | 'share' | null>(null);
  const [pdfSaved, setPdfSaved] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<LookupBookingResult | null>(null);
  const supportsShare = useMemo(() => canNativeSharePdf(), []);

  if (!open) return null;

  const runLookup = async (bookingCode: string, phoneLast4: string) => {
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const data = await lookupPublicBooking(bookingCode, phoneLast4);
      if (!data) {
        setError('No booking matches that ID and last 4 phone digits');
      } else {
        setResult(data);
      }
    } catch {
      setError('Could not look up booking right now');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || last4.replace(/\D/g, '').length < 4) {
      setError('Enter both your booking ID and the last 4 digits of your phone number');
      return;
    }
    runLookup(code, last4);
  };

  const buildLookupPdfPayload = () => {
    if (!result) return null;
    const matchedPitch =
      pitches.find((p) => p.name.toLowerCase() === result.pitch_name.toLowerCase()) ?? pitches[0] ?? null;
    return {
      venue,
      pitch: matchedPitch,
      bookingCode: result.booking_code,
      pitchName: result.pitch_name,
      bookingDate: result.booking_date,
      startMinute: getBookingStartMinute(result),
      durationMinutes: getBookingDurationMinutes(result),
      teamName: result.team_name,
      customerName: result.customer_name,
      customerPhone: last4 ? `******${last4}` : undefined,
      addons: normalizeBookingAddons(result.addons),
      totalAmount: result.total_amount,
      paidAmount: result.paid_amount,
      paymentMethod: result.payment_method,
      paymentStatus: result.payment_status,
      status: result.status,
      upiUtr: result.upi_utr,
      createdAt: result.created_at,
    };
  };

  const handleDownloadInvoice = async () => {
    const payload = buildLookupPdfPayload();
    if (!payload || pdfBusy) return;
    setPdfBusy('download');
    try {
      await downloadBookingInvoicePdf(payload);
      setPdfSaved(true);
      window.setTimeout(() => setPdfSaved(false), 2200);
    } finally {
      setPdfBusy(null);
    }
  };

  const handleShareInvoice = async () => {
    const payload = buildLookupPdfPayload();
    if (!payload || pdfBusy) return;
    setPdfBusy('share');
    try {
      await shareBookingInvoicePdf(payload);
    } finally {
      setPdfBusy(null);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1b1814]/55 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[90dvh] overflow-y-auto hud-card hud-frame hud-border-ink bg-[#f8f4ea] p-4 sm:p-6 text-[#221f1b]"
      >
        <div className="flex items-center justify-between pb-4 border-b border-[#221f1b]/12">
          <div>
            <p className="font-wc-hand text-base text-[#2b6b49] leading-none">Matchday Lookup</p>
            <h3 className="font-wc-serif text-2xl font-semibold text-[#221f1b] mt-0.5">
              Track booking
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="h-8 w-8 inline-flex items-center justify-center hud-cut-sm hud-outline hud-border-ink-soft bg-[#f4efe2] text-[#5c5347] hover:bg-[#221f1b] hover:text-[#f4efe2] transition-colors duration-150 cursor-pointer"
          >
            <X className="w-4 h-4" strokeWidth={1.6} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div>
            <label className="block text-xs font-medium text-[#5c5347] mb-1.5">Booking ID</label>
            <input
              type="text"
              placeholder="ILSA-261217-A9F2"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              className="w-full h-10 hud-cell hud-outline hud-border-ink-soft bg-[#f4efe2] px-3.5 font-wc-mono text-sm text-[#221f1b] placeholder:text-[#9c9180] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#5c5347] mb-1.5">
              Last 4 digits of phone number
            </label>
            <input
              type="text"
              maxLength={4}
              inputMode="numeric"
              placeholder="4321"
              value={last4}
              onChange={(e) => setLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
              className="w-full h-10 hud-cell hud-outline hud-border-ink-soft bg-[#f4efe2] px-3.5 font-wc-mono text-sm text-[#221f1b] placeholder:text-[#9c9180] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full h-10 items-center justify-center gap-2 hud-cut hud-sheen bg-[#221f1b] hover:bg-[#35302a] text-sm font-medium text-[#f4efe2] transition-colors duration-150 cursor-pointer"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.6} />
            ) : (
              <Search className="w-4 h-4" strokeWidth={1.6} />
            )}
            <span>Check status</span>
          </button>
        </form>

        {recentBookings.length > 0 && !result && (
          <div className="mt-5 border-t border-[#221f1b]/10 pt-4">
            <p className="font-wc-mono text-[10px] uppercase tracking-wider text-[#7a7062] mb-2">
              Recent on this device
            </p>
            <div className="space-y-1.5">
              {recentBookings.slice(0, 3).map((b) => (
                <button
                  key={b.booking_code}
                  type="button"
                  onClick={() => {
                    setCode(b.booking_code);
                    setLast4(b.phone_last4);
                    runLookup(b.booking_code, b.phone_last4);
                  }}
                  className="flex w-full h-9 items-center justify-between hud-cell hud-frame hud-border-ink-soft bg-[#f4efe2] hover:bg-[#eae2cf] px-3 text-left text-xs transition-colors duration-150 cursor-pointer"
                >
                  <span className="font-wc-mono font-medium text-[#221f1b]">{b.booking_code}</span>
                  <span className="font-wc-mono text-[#7a7062]">
                    {b.booking_date} · {b.slot_label}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {error && (
          <p className="mt-4 hud-card-sm hud-frame hud-border-rust bg-[#c8442a]/[0.08] p-3 text-xs text-[#9c2f1b]">
            {error}
          </p>
        )}

        {result && (
          <div className="mt-4 min-w-0 overflow-hidden hud-card-sm hud-frame hud-border-ink-soft bg-[#f4efe2] p-3.5 sm:p-4 space-y-2.5 text-sm">
            <div className="flex items-center justify-between">
              <span className="font-wc-mono font-medium text-[#221f1b]">{result.booking_code}</span>
              <StatusBadge status={result.status} />
            </div>
            {result.team_name && (
              <p className="text-xs font-medium text-[#2b6b49]">{result.team_name}</p>
            )}
            <p className="text-xs text-[#5c5347]">
              {result.pitch_name} · {formatDisplayDate(result.booking_date)} ·{' '}
              <span className="font-wc-mono text-[#221f1b]">
                {formatMinuteRange(
                  getBookingStartMinute(result),
                  getBookingDurationMinutes(result)
                )}{' '}
                ({formatDurationLabel(getBookingDurationMinutes(result))})
              </span>
            </p>
            {normalizeBookingAddons(result.addons).length > 0 && (
              <div className="pt-2 border-t border-[#221f1b]/10 space-y-1 text-xs">
                <p className="text-[11px] font-medium text-[#7a7062]">Matchday add-ons</p>
                {normalizeBookingAddons(result.addons).map((a) => (
                  <div key={a.addon_id || a.slug} className="flex items-center justify-between gap-2">
                    <span className="text-[#221f1b] truncate">
                      <span className="font-wc-mono font-medium text-[#2b6b49]">{a.qty}×</span>{' '}
                      {a.name}
                    </span>
                    <span className="font-wc-mono text-[#5c5347] shrink-0">
                      {formatINR(a.subtotal)}
                    </span>
                  </div>
                ))}
              </div>
            )}
            <div className="grid grid-cols-2 gap-3 pt-2.5 border-t border-[#221f1b]/10 text-xs">
              <div>
                <p className="text-[#7a7062]">Paid / Total</p>
                <p className="font-wc-mono font-medium text-[#221f1b] mt-0.5">
                  {formatINR(result.paid_amount)} / {formatINR(result.total_amount)}
                </p>
              </div>
              <div>
                <p className="text-[#7a7062]">Method</p>
                <p className="font-medium text-[#221f1b] mt-0.5">
                  {formatPaymentMethodLabel(result.payment_method)}
                </p>
              </div>
            </div>

            <div className="pt-1">
              <InvoicePdfRow
                compact
                bookingCode={result.booking_code}
                busy={pdfBusy}
                saved={pdfSaved}
                showShare={supportsShare}
                onDownload={handleDownloadInvoice}
                onShare={handleShareInvoice}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
