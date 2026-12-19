import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { ArrowUpRight, Check, Copy } from 'lucide-react';
import {
  buildCustomerToTurfWhatsAppMessage,
  buildWhatsAppUrl,
  calculateSuggestedAdvance,
  formatDisplayDate,
  formatDurationLabel,
  formatINR,
  formatMinuteRange,
  formatPaymentMethodLabel,
  getBookingDurationMinutes,
  getBookingStartMinute,
  normalizeBookingAddons,
  type Pitch,
  type PublicBookingReceipt,
  type VenueSettings,
} from '@shared';
import { UpiQrCard } from '../../components/ui/UpiQrCard';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { InvoicePdfRow } from '../../components/ui/InvoicePdfRow';
import { lookupPublicBooking } from '../../services/bookingService';
import {
  buildBookingVerificationPayload,
  canNativeSharePdf,
  downloadBookingInvoicePdf,
  shareBookingInvoicePdf,
} from '../../lib/invoicePdf';

export interface ReceiptViewState {
  data: PublicBookingReceipt;
  teamName: string;
  customerName: string;
  customerPhone: string;
  upiUtr: string;
}

interface BookingReceiptCardProps {
  venue: VenueSettings;
  pitch?: Pitch | null;
  squadFormat?: string;
  customerNotes?: string;
  receipt: ReceiptViewState;
  onBookAnother: () => void;
}

export function BookingReceiptCard({
  venue,
  pitch,
  squadFormat,
  customerNotes,
  receipt,
  onBookAnother,
}: BookingReceiptCardProps) {
  const [copiedCode, setCopiedCode] = useState(false);
  const [pdfBusy, setPdfBusy] = useState<'download' | 'share' | null>(null);
  const [pdfSaved, setPdfSaved] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [liveStatus, setLiveStatus] = useState(receipt.data.status);
  const [livePaidAmount, setLivePaidAmount] = useState(0);
  const supportsShare = useMemo(() => canNativeSharePdf(), []);

  const phoneLast4 = receipt.customerPhone.replace(/\D/g, '').slice(-4);

  // Sync live booking status & paid amount from Supabase (updates when admin approves or scans QR)
  useEffect(() => {
    setLiveStatus(receipt.data.status);
    setLivePaidAmount(0);
  }, [receipt.data.booking_code, receipt.data.status]);

  useEffect(() => {
    if (phoneLast4.length < 4) return;
    let active = true;

    const syncLiveStatus = async () => {
      try {
        const fresh = await lookupPublicBooking(receipt.data.booking_code, phoneLast4);
        if (!active || !fresh) return;
        setLiveStatus(fresh.status);
        setLivePaidAmount(fresh.paid_amount ?? 0);
      } catch {
        // Ignore transient network errors
      }
    };

    syncLiveStatus();
    const interval = window.setInterval(syncLiveStatus, 12000);
    const onFocus = () => syncLiveStatus();
    window.addEventListener('focus', onFocus);

    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
  }, [receipt.data.booking_code, phoneLast4]);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(receipt.data.booking_code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const startMinute = getBookingStartMinute(receipt.data);
  const durationMinutes = getBookingDurationMinutes(receipt.data);
  const resolvedTeamName = receipt.teamName || receipt.data.team_name || '';

  // Generate crisp live verification QR code for the on-screen pass
  useEffect(() => {
    let active = true;
    const payload = buildBookingVerificationPayload({
      bookingCode: receipt.data.booking_code,
      pitchName: receipt.data.pitch_name,
      bookingDate: receipt.data.booking_date,
      startMinute,
      durationMinutes,
      totalAmount: receipt.data.total_amount,
      status: liveStatus,
      teamName: resolvedTeamName,
    });

    QRCode.toDataURL(payload, {
      width: 240,
      margin: 1,
      color: {
        dark: '#0f1f18',
        light: '#ffffff',
      },
      errorCorrectionLevel: 'M',
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });

    return () => {
      active = false;
    };
  }, [
    receipt.data.booking_code,
    receipt.data.pitch_name,
    receipt.data.booking_date,
    receipt.data.total_amount,
    liveStatus,
    startMinute,
    durationMinutes,
    resolvedTeamName,
  ]);

  const whatsappUrl = buildWhatsAppUrl(
    venue.whatsapp_number,
    buildCustomerToTurfWhatsAppMessage({
      venue,
      bookingCode: receipt.data.booking_code,
      pitchName: receipt.data.pitch_name,
      bookingDate: receipt.data.booking_date,
      startMinute,
      durationMinutes,
      teamName: resolvedTeamName,
      customerName: receipt.customerName,
      customerPhone: receipt.customerPhone,
      totalAmount: receipt.data.total_amount,
      paymentMethod: receipt.data.payment_method,
      upiUtr: receipt.upiUtr,
    })
  );

  const advanceAmt = calculateSuggestedAdvance(receipt.data.total_amount, venue);
  const upiAmount =
    receipt.data.payment_method === 'upi_cash' && advanceAmt > 0
      ? advanceAmt
      : receipt.data.total_amount;

  const buildPdfPayload = (
    override?: { status: typeof liveStatus; paidAmount: number }
  ) => ({
    venue,
    pitch: pitch ?? null,
    bookingCode: receipt.data.booking_code,
    pitchName: receipt.data.pitch_name,
    bookingDate: receipt.data.booking_date,
    startMinute,
    durationMinutes,
    teamName: resolvedTeamName,
    customerName: receipt.customerName,
    customerPhone: receipt.customerPhone,
    customerNotes,
    squadFormat,
    addons: normalizeBookingAddons(receipt.data.addons),
    totalAmount: receipt.data.total_amount,
    paidAmount: override ? override.paidAmount : livePaidAmount,
    paymentMethod: receipt.data.payment_method,
    status: override ? override.status : liveStatus,
    upiUtr: receipt.upiUtr,
  });

  const fetchLatestBeforePdf = async () => {
    if (phoneLast4.length < 4) return undefined;
    try {
      const fresh = await lookupPublicBooking(receipt.data.booking_code, phoneLast4);
      if (fresh) {
        setLiveStatus(fresh.status);
        setLivePaidAmount(fresh.paid_amount ?? 0);
        return { status: fresh.status, paidAmount: fresh.paid_amount ?? 0 };
      }
    } catch {
      // Fall back to current in-memory status
    }
    return undefined;
  };

  const handleDownloadPdf = async () => {
    if (pdfBusy) return;
    setPdfBusy('download');
    try {
      const latest = await fetchLatestBeforePdf();
      await downloadBookingInvoicePdf(buildPdfPayload(latest));
      setPdfSaved(true);
      window.setTimeout(() => setPdfSaved(false), 2200);
    } finally {
      setPdfBusy(null);
    }
  };

  const handleSharePdf = async () => {
    if (pdfBusy) return;
    setPdfBusy('share');
    try {
      const latest = await fetchLatestBeforePdf();
      await shareBookingInvoicePdf(buildPdfPayload(latest));
    } finally {
      setPdfBusy(null);
    }
  };

  const balanceDue = Math.max(0, receipt.data.total_amount - livePaidAmount);
  const receiptAddons = useMemo(
    () => normalizeBookingAddons(receipt.data.addons),
    [receipt.data.addons]
  );

  return (
    <div className="overflow-hidden hud-card hud-frame hud-border-ink bg-[#fdfcf9]">
      {/* ================================================================= */}
      {/* FIFA-Style Stadium Obsidian Masthead + Championship Gold Trim     */}
      {/* ================================================================= */}
      <div className="relative bg-[#0f1f18] px-4 py-4 sm:px-6 sm:py-5 text-[#f4efe2] border-b-2 border-[#c5a253]">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="/brand/ilsa-official-logo.svg"
              alt="ILSA"
              className="h-8 w-8 shrink-0 object-contain"
            />
            <div className="min-w-0">
              <p className="font-wc-mono text-[9.5px] uppercase tracking-[0.16em] text-[#c5a253] truncate">
                Official Matchday Invoice
              </p>
              <p className="text-xs font-medium text-[#f4efe2]/85 truncate">
                {venue.name}
              </p>
            </div>
          </div>
          <div className="shrink-0">
            <StatusBadge status={liveStatus} />
          </div>
        </div>

        <div className="mt-3.5 pt-3 border-t border-white/10 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="font-wc-mono text-[9px] uppercase tracking-[0.14em] text-[#9eb0a5]">
              Invoice / Pass ID
            </p>
            <h3 className="font-wc-mono text-base sm:text-lg font-semibold tracking-wide text-white truncate mt-0.5">
              {receipt.data.booking_code}
            </h3>
          </div>

          <button
            type="button"
            onClick={handleCopyCode}
            aria-label="Copy booking ID"
            className={`inline-grid shrink-0 h-8 min-w-[78px] sm:min-w-[126px] place-items-center hud-cut-sm hud-outline px-3 text-[11px] font-medium whitespace-nowrap transition-colors duration-150 cursor-pointer active:scale-95 ${
              copiedCode
                ? 'hud-border-emerald bg-[#5cd694]/15 text-[#7ee8ae]'
                : 'hud-border-dark bg-white/[0.08] hover:bg-white/[0.16] text-[#f4efe2]'
            }`}
          >
            <span
              className={`col-start-1 row-start-1 inline-flex items-center justify-center gap-1.5 transition-opacity duration-150 ${
                copiedCode ? 'opacity-0' : 'opacity-100'
              }`}
            >
              <Copy className="w-3.5 h-3.5 opacity-80 shrink-0" strokeWidth={1.6} />
              <span className="sm:hidden">Copy</span>
              <span className="hidden sm:inline">Copy ID</span>
            </span>
            <span
              aria-hidden={!copiedCode}
              className={`col-start-1 row-start-1 inline-flex items-center justify-center gap-1.5 transition-opacity duration-150 ${
                copiedCode ? 'opacity-100' : 'opacity-0'
              }`}
            >
              <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
              <span>Copied</span>
            </span>
          </button>
        </div>
      </div>

      {/* ================================================================= */}
      {/* Open Flat Editorial Invoice Body (Hairlines Only — Zero Boxes)    */}
      {/* ================================================================= */}
      <div className="p-4 sm:p-6">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
          <div
            className={
              receipt.data.payment_method !== 'cash'
                ? 'min-w-0 w-full lg:col-span-6 space-y-4'
                : 'min-w-0 w-full lg:col-span-12 space-y-4'
            }
          >
            {/* Flat 2x2 Fixture & Squad Hairline Grid */}
            <div className="grid grid-cols-2 gap-x-4 gap-y-3 pb-4 border-b border-[#0f1f18]/12">
              <div className="min-w-0">
                <p className="font-wc-mono text-[9.5px] uppercase tracking-[0.12em] text-[#7b847e]">
                  Fixture Date
                </p>
                <p className="text-xs sm:text-sm font-semibold text-[#181a19] mt-0.5 truncate">
                  {formatDisplayDate(receipt.data.booking_date)}
                </p>
              </div>

              <div className="min-w-0">
                <p className="font-wc-mono text-[9.5px] uppercase tracking-[0.12em] text-[#7b847e]">
                  Kickoff Window
                </p>
                <p className="font-wc-mono text-xs sm:text-[13px] font-semibold text-[#1b5e3c] mt-0.5 truncate">
                  {formatMinuteRange(startMinute, durationMinutes)}
                </p>
                <p className="font-wc-mono text-[10.5px] text-[#7b847e]">
                  {formatDurationLabel(durationMinutes)}
                </p>
              </div>

              <div className="min-w-0">
                <p className="font-wc-mono text-[9.5px] uppercase tracking-[0.12em] text-[#7b847e]">
                  Pitch Allocation
                </p>
                <p className="text-xs sm:text-sm font-semibold text-[#181a19] mt-0.5 truncate">
                  {receipt.data.pitch_name}
                  {squadFormat ? ` · ${squadFormat}` : ''}
                </p>
              </div>

              <div className="min-w-0">
                <p className="font-wc-mono text-[9.5px] uppercase tracking-[0.12em] text-[#7b847e]">
                  {resolvedTeamName ? 'Squad & Captain' : 'Booked By'}
                </p>
                {resolvedTeamName && (
                  <p className="text-xs sm:text-sm font-semibold text-[#1b5e3c] mt-0.5 truncate">
                    {resolvedTeamName}
                  </p>
                )}
                <p
                  className={`font-medium text-[#181a19] truncate ${
                    resolvedTeamName ? 'text-[11px]' : 'text-xs sm:text-sm mt-0.5'
                  }`}
                >
                  {receipt.customerName}
                </p>
                <p className="font-wc-mono text-[10.5px] text-[#525a55] truncate">
                  {receipt.customerPhone}
                </p>
              </div>
            </div>

            {/* Selected Matchday Gear Add-ons (when present) */}
            {receiptAddons.length > 0 && (
              <div className="pb-4 border-b border-[#0f1f18]/12 space-y-1.5">
                <p className="font-wc-mono text-[9.5px] uppercase tracking-[0.12em] text-[#7b847e]">
                  Matchday Gear Add-ons (Counter Pickup)
                </p>
                <div className="space-y-1">
                  {receiptAddons.map((item) => (
                    <div
                      key={item.addon_id || item.slug}
                      className="flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="text-[#181a19] truncate">
                        <span className="font-wc-mono font-semibold text-[#1b5e3c]">
                          {item.qty}×
                        </span>{' '}
                        {item.name}
                      </span>
                      <span className="font-wc-mono font-medium text-[#181a19] shrink-0">
                        {formatINR(item.subtotal)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Digital QR Verification Seal + Open Financial Ledger */}
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-dashed border-[#0f1f18]/18">
              {/* Left: Scannable Gate Pass QR with Emerald Viewfinder Brackets */}
              <div className="flex items-center gap-3 min-w-0">
                {qrDataUrl && (
                  <div className="relative shrink-0 p-1.5 bg-white">
                    <span className="pointer-events-none absolute top-0 left-0 h-2.5 w-2.5 border-t-2 border-l-2 border-[#1b5e3c]" />
                    <span className="pointer-events-none absolute top-0 right-0 h-2.5 w-2.5 border-t-2 border-r-2 border-[#1b5e3c]" />
                    <span className="pointer-events-none absolute bottom-0 left-0 h-2.5 w-2.5 border-b-2 border-l-2 border-[#1b5e3c]" />
                    <span className="pointer-events-none absolute bottom-0 right-0 h-2.5 w-2.5 border-b-2 border-r-2 border-[#1b5e3c]" />
                    <img
                      src={qrDataUrl}
                      alt={`Verification QR for ${receipt.data.booking_code}`}
                      className="h-[72px] w-[72px] sm:h-[82px] sm:w-[82px] block"
                    />
                  </div>
                )}

                <div className="min-w-0">
                  <p className="font-wc-mono text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[#1b5e3c]">
                    Gate Pass QR
                  </p>
                  <p className="text-xs font-medium text-[#181a19] mt-0.5">
                    Scan at Arena Desk
                  </p>
                  <p className="text-[11px] text-[#7b847e] mt-0.5 leading-snug">
                    Verified electronic pass
                  </p>
                </div>
              </div>

              {/* Right: Clean Right-Aligned Ledger Amount */}
              <div className="text-right shrink-0">
                <p className="font-wc-mono text-[9.5px] uppercase tracking-[0.12em] text-[#7b847e]">
                  {balanceDue === 0 ? 'Paid in Full' : 'Balance Due'}
                </p>
                <p className="font-wc-serif text-2xl sm:text-[28px] font-semibold text-[#0f1f18] leading-none mt-1">
                  {formatINR(balanceDue === 0 ? receipt.data.total_amount : balanceDue)}
                </p>
                <p className="font-wc-mono text-[10px] text-[#1b5e3c] mt-1">
                  {balanceDue === 0
                    ? 'Verified at arena'
                    : livePaidAmount > 0
                      ? `Paid ${formatINR(livePaidAmount)} · ₹0 fee`
                      : '₹0 online fee'}
                </p>
                <p className="text-[11px] text-[#525a55] mt-0.5">
                  {formatPaymentMethodLabel(receipt.data.payment_method)}
                </p>
              </div>
            </div>

            {/* Official PDF Invoice Attachment Row */}
            <InvoicePdfRow
              bookingCode={receipt.data.booking_code}
              busy={pdfBusy}
              saved={pdfSaved}
              showShare={supportsShare}
              onDownload={handleDownloadPdf}
              onShare={handleSharePdf}
            />

            {/* Primary WhatsApp & Book Another Actions */}
            <div className="space-y-2 pt-0.5">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="flex w-full h-10 sm:h-11 items-center justify-center gap-2 hud-cut hud-sheen bg-[#1b5e3c] hover:bg-[#154c30] px-4 sm:px-5 text-xs sm:text-sm font-medium text-[#fdfcf9] transition-colors duration-150"
              >
                <span>
                  {receipt.data.payment_method === 'cash'
                    ? 'Send booking on WhatsApp'
                    : 'Send booking and UPI screenshot on WhatsApp'}
                </span>
                <ArrowUpRight className="w-4 h-4 shrink-0" strokeWidth={1.6} />
              </a>

              <button
                type="button"
                onClick={onBookAnother}
                className="w-full h-9 hud-cut hud-outline hud-border-ink-soft bg-transparent hover:bg-[#f4efe2] text-xs font-medium text-[#525a55] hover:text-[#181a19] transition-colors duration-150 cursor-pointer"
              >
                Book another slot
              </button>
            </div>
          </div>

          {receipt.data.payment_method !== 'cash' && (
            <div className="min-w-0 w-full lg:col-span-6">
              <UpiQrCard
                upiId={venue.upi_id}
                payeeName={venue.upi_payee_name}
                amount={upiAmount}
                note={`ILSA ${receipt.data.booking_code}`}
                label={
                  receipt.data.payment_method === 'upi_cash'
                    ? `Pay ${venue.advance_percent}% advance via UPI`
                    : 'Pay full amount via UPI'
                }
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
