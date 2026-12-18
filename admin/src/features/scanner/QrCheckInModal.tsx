import { useCallback, useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import {
  AlertCircle,
  Banknote,
  Camera,
  CheckCircle2,
  Loader2,
  QrCode,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import {
  formatDisplayDate,
  formatDurationLabel,
  formatINR,
  formatMinuteRange,
  getBookingDurationMinutes,
  getBookingStartMinute,
  type Booking,
  type PaymentMethod,
} from '@shared';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useDialog } from '../../components/ui/DialogProvider';
import { hapticTap } from '../../lib/native';
import { completeBookingByQr, findBookingByCode } from '../../services/adminService';

interface QrCheckInModalProps {
  open: boolean;
  onClose: () => void;
  onCompleted: () => Promise<void>;
}

/** Extracts an ILSA booking code from either our structured Gate Pass QR or raw code text. */
function extractBookingCode(raw: string): string | null {
  const text = (raw || '').trim();
  if (!text) return null;

  const explicit = text.match(/ID:\s*([A-Z0-9-]{6,32})/i);
  if (explicit?.[1]) return explicit[1].toUpperCase();

  const ilsaPattern = text.match(/\b(ILSA-[A-Z0-9]{4,10}-[A-Z0-9]{3,8})\b/i);
  if (ilsaPattern?.[1]) return ilsaPattern[1].toUpperCase();

  if (/^[A-Z0-9-]{6,24}$/i.test(text)) return text.toUpperCase();
  return null;
}

export function QrCheckInModal({ open, onClose, onCompleted }: QrCheckInModalProps) {
  const { toast } = useDialog();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastScanAtRef = useRef<number>(0);

  const [cameraState, setCameraState] = useState<'idle' | 'starting' | 'live' | 'error'>('idle');
  const [cameraError, setCameraError] = useState('');
  const [manualCode, setManualCode] = useState('');
  const [lookingUp, setLookingUp] = useState(false);
  const [lookupError, setLookupError] = useState('');
  const [booking, setBooking] = useState<Booking | null>(null);
  const [payMethod, setPayMethod] = useState<PaymentMethod>('cash');
  const [upiUtr, setUpiUtr] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [justDone, setJustDone] = useState(false);

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraState('idle');
  }, []);

  const lookupBooking = useCallback(
    async (code: string) => {
      stopCamera();
      setLookingUp(true);
      setLookupError('');
      setJustDone(false);
      try {
        const found = await findBookingByCode(code);
        if (!found) {
          setLookupError(`No booking found for ID "${code}".`);
          setBooking(null);
          return;
        }
        hapticTap(true);
        setBooking(found);
        setPayMethod(found.payment_method === 'upi' ? 'upi' : 'cash');
        setUpiUtr(found.upi_utr || '');
      } catch (err) {
        setLookupError(err instanceof Error ? err.message : 'Could not look up booking');
        setBooking(null);
      } finally {
        setLookingUp(false);
      }
    },
    [stopCamera]
  );

  const startCamera = useCallback(async () => {
    stopCamera();
    setCameraError('');
    setLookupError('');

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setCameraState('error');
      setCameraError('Camera is not available on this device — enter the Booking ID manually below.');
      return;
    }

    setCameraState('starting');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 960 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      streamRef.current = stream;

      const video = videoRef.current;
      if (!video) {
        stopCamera();
        return;
      }
      video.srcObject = stream;
      video.setAttribute('playsinline', 'true');
      await video.play();
      setCameraState('live');

      const tick = (now: number) => {
        if (!streamRef.current || !videoRef.current) return;
        if (now - lastScanAtRef.current >= 140) {
          lastScanAtRef.current = now;
          const v = videoRef.current;
          if (v.readyState === v.HAVE_ENOUGH_DATA && v.videoWidth > 0 && v.videoHeight > 0) {
            const canvas = canvasRef.current ?? document.createElement('canvas');
            canvasRef.current = canvas;
            const scale = Math.min(1, 640 / v.videoWidth);
            const w = Math.floor(v.videoWidth * scale);
            const h = Math.floor(v.videoHeight * scale);
            if (canvas.width !== w || canvas.height !== h) {
              canvas.width = w;
              canvas.height = h;
            }
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            if (ctx) {
              ctx.drawImage(v, 0, 0, w, h);
              const imgData = ctx.getImageData(0, 0, w, h);
              const decoded = jsQR(imgData.data, w, h, { inversionAttempts: 'dontInvert' });
              if (decoded?.data) {
                const code = extractBookingCode(decoded.data);
                if (code) {
                  setManualCode(code);
                  lookupBooking(code);
                  return;
                } else {
                  setLookupError('Scanned QR is not a valid ILSA Matchday Pass.');
                }
              }
            }
          }
        }
        rafRef.current = requestAnimationFrame(tick);
      };

      rafRef.current = requestAnimationFrame(tick);
    } catch (err) {
      setCameraState('error');
      const msg = err instanceof Error ? err.message : '';
      if (msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('denied')) {
        setCameraError('Camera permission denied — allow camera access or enter the Booking ID below.');
      } else {
        setCameraError('Could not access camera — enter the Booking ID manually below.');
      }
    }
  }, [lookupBooking, stopCamera]);

  useEffect(() => {
    if (!open) {
      stopCamera();
      setBooking(null);
      setManualCode('');
      setLookupError('');
      setJustDone(false);
      return;
    }
    startCamera();
    return () => stopCamera();
  }, [open, startCamera, stopCamera]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const balanceDue = booking ? Math.max(0, booking.total_amount - booking.paid_amount) : 0;
  const isCancelled = booking?.status === 'cancelled' || booking?.status === 'no_show';
  const alreadyCompletedAndPaid =
    Boolean(booking) && booking!.status === 'completed' && balanceDue === 0;

  const handleConfirmPaidAndComplete = async () => {
    if (!booking || confirming) return;
    setConfirming(true);
    try {
      await completeBookingByQr({
        booking,
        paymentMethod: payMethod,
        upiUtr: payMethod === 'upi' ? upiUtr : undefined,
      });
      hapticTap(true);
      setJustDone(true);
      setBooking({
        ...booking,
        paid_amount: booking.total_amount,
        payment_status: 'paid',
        payment_method: payMethod,
        status: 'completed',
      });
      await onCompleted();
      toast({
        message: `${booking.booking_code} marked Paid in Full & Completed`,
        tone: 'success',
      });
    } catch (err) {
      toast({
        message: err instanceof Error ? err.message : 'Could not complete booking',
        tone: 'error',
      });
    } finally {
      setConfirming(false);
    }
  };

  const handleScanNext = () => {
    hapticTap();
    setBooking(null);
    setManualCode('');
    setLookupError('');
    setJustDone(false);
    startCamera();
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const extracted = extractBookingCode(manualCode);
    if (!extracted) {
      setLookupError('Enter a valid Booking ID (e.g. ILSA-261219-F8B7)');
      return;
    }
    lookupBooking(extracted);
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[72] flex items-end sm:items-center justify-center bg-black/80 p-3 sm:p-4 backdrop-blur-sm"
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="admin-glass-modal w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-2xl border border-white/[0.12] bg-[#18191d]"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-white/[0.08]">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#2bb673]/30 bg-[#2bb673]/12 text-[#4cc38a]">
              <QrCode className="w-4 h-4" strokeWidth={1.8} />
            </span>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-white truncate">Admin QR Check-In</h3>
              <p className="text-[11px] text-[#85858b] truncate">
                Scan customer pass to mark Paid &amp; Completed
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close scanner"
            className="h-8 w-8 shrink-0 inline-flex items-center justify-center rounded-lg text-[#85858b] hover:bg-white/[0.06] hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" strokeWidth={1.7} />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* STAGE 1: Live Camera Viewfinder (when no booking loaded yet) */}
          {!booking && (
            <>
              <div className="relative overflow-hidden rounded-xl border border-white/[0.1] bg-[#0d0e11] aspect-[4/3] flex items-center justify-center">
                <video
                  ref={videoRef}
                  muted
                  playsInline
                  className={`h-full w-full object-cover ${
                    cameraState === 'live' ? 'opacity-100' : 'opacity-0'
                  }`}
                />

                {/* Emerald Corner Scanner Brackets + Real-World Animated Laser Sweep */}
                {cameraState === 'live' && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <div className="relative h-44 w-44 rounded-lg shadow-[0_0_0_9999px_rgba(0,0,0,0.42)]">
                      <span className="absolute -top-0.5 -left-0.5 h-6 w-6 border-t-2 border-l-2 border-[#2bb673] rounded-tl-md" />
                      <span className="absolute -top-0.5 -right-0.5 h-6 w-6 border-t-2 border-r-2 border-[#2bb673] rounded-tr-md" />
                      <span className="absolute -bottom-0.5 -left-0.5 h-6 w-6 border-b-2 border-l-2 border-[#2bb673] rounded-bl-md" />
                      <span className="absolute -bottom-0.5 -right-0.5 h-6 w-6 border-b-2 border-r-2 border-[#2bb673] rounded-br-md" />
                      <div className="absolute inset-2 overflow-hidden">
                        <div className="qr-laser-line w-full">
                          <div className="h-[2px] w-full rounded-full bg-[#34d987] shadow-[0_0_12px_2px_rgba(43,182,115,0.85)]" />
                          <div className="h-5 w-full bg-gradient-to-b from-[#2bb673]/30 to-transparent" />
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {cameraState === 'starting' && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-xs text-[#9fa1aa]">
                    <Loader2 className="w-5 h-5 animate-spin text-[#2bb673]" strokeWidth={1.7} />
                    <span>Starting rear camera...</span>
                  </div>
                )}

                {cameraState === 'error' && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 p-5 text-center">
                    <Camera className="w-6 h-6 text-[#74767e]" strokeWidth={1.6} />
                    <p className="text-xs text-[#a1a1a6] leading-relaxed">{cameraError}</p>
                    <button
                      type="button"
                      onClick={startCamera}
                      className="h-8 inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#1e2025] hover:bg-[#272a31] px-3 text-xs font-medium text-[#ededed] cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.7} />
                      <span>Retry camera</span>
                    </button>
                  </div>
                )}

                {lookingUp && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/70 text-xs text-white">
                    <Loader2 className="w-5 h-5 animate-spin text-[#2bb673]" strokeWidth={1.8} />
                    <span>Verifying pass...</span>
                  </div>
                )}
              </div>

              {/* Manual Booking ID Entry Fallback */}
              <form onSubmit={handleManualSubmit} className="space-y-2">
                <label className="block text-[11px] font-medium text-[#8e9098]">
                  Or enter Booking ID manually
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Search
                      className="w-3.5 h-3.5 text-[#74767e] absolute left-3 top-1/2 -translate-y-1/2"
                      strokeWidth={1.6}
                    />
                    <input
                      type="text"
                      value={manualCode}
                      onChange={(e) => setManualCode(e.target.value.toUpperCase())}
                      placeholder="ILSA-261219-F8B7"
                      className="w-full h-9 rounded-xl border border-white/[0.1] bg-[#111214] pl-8 pr-3 font-mono-num text-xs text-[#ededed] placeholder:text-[#696a70] focus:border-white/[0.28] focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={lookingUp}
                    className="h-9 shrink-0 rounded-xl bg-[#ededed] hover:bg-white px-3.5 text-xs font-semibold text-[#111214] cursor-pointer"
                  >
                    Verify
                  </button>
                </div>
              </form>

              {lookupError && (
                <div className="flex items-start gap-2 rounded-xl border border-[#e5484d]/30 bg-[#e5484d]/10 p-3 text-xs text-[#f3a6a8]">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#e5484d]" strokeWidth={1.7} />
                  <span>{lookupError}</span>
                </div>
              )}
            </>
          )}

          {/* STAGE 2: Verified Matchday Pass -> Instant Paid & Complete */}
          {booking && (
            <div className="space-y-4">
              {/* Booking Summary */}
              <div className="rounded-xl border border-white/[0.08] bg-[#131417] p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-num text-xs font-semibold text-[#4cc38a]">
                    {booking.booking_code}
                  </span>
                  <StatusBadge status={booking.status} />
                </div>

                <div>
                  <p className="text-base font-semibold text-white">
                    {booking.team_name?.trim()
                      ? `${booking.team_name.trim()} · ${booking.customer_name}`
                      : booking.customer_name}
                  </p>
                  <p className="font-mono-num text-xs text-[#a1a1a6] mt-0.5">
                    {formatDisplayDate(booking.booking_date)} ·{' '}
                    {formatMinuteRange(
                      getBookingStartMinute(booking),
                      getBookingDurationMinutes(booking)
                    )}{' '}
                    ({formatDurationLabel(getBookingDurationMinutes(booking))})
                  </p>
                  <p className="text-xs text-[#74767e] mt-0.5">
                    {booking.pitches?.name || 'ILSA Main Turf'} ·{' '}
                    <span className="font-mono-num">{booking.customer_phone}</span>
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-white/[0.06] text-xs">
                  <div>
                    <p className="text-[10.5px] text-[#74767e]">Total</p>
                    <p className="font-mono-num font-semibold text-white mt-0.5">
                      {formatINR(booking.total_amount)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10.5px] text-[#74767e]">Paid</p>
                    <p className="font-mono-num font-semibold text-[#4cc38a] mt-0.5">
                      {formatINR(booking.paid_amount)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10.5px] text-[#74767e]">Balance</p>
                    <p
                      className={`font-mono-num font-semibold mt-0.5 ${
                        balanceDue === 0 ? 'text-[#4cc38a]' : 'text-[#eab354]'
                      }`}
                    >
                      {balanceDue === 0 ? '₹0' : formatINR(balanceDue)}
                    </p>
                  </div>
                </div>
              </div>

              {isCancelled ? (
                <div className="flex items-start gap-2.5 rounded-xl border border-[#e5484d]/30 bg-[#e5484d]/10 p-3.5 text-xs text-[#f3a6a8]">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#e5484d]" strokeWidth={1.7} />
                  <span>
                    This booking is marked <strong>{booking.status}</strong> and cannot be checked
                    in.
                  </span>
                </div>
              ) : alreadyCompletedAndPaid ? (
                <div className="flex items-center gap-2.5 rounded-xl border border-[#2bb673]/35 bg-[#2bb673]/12 p-3.5 text-xs text-[#80e2af]">
                  <CheckCircle2 className="w-5 h-5 shrink-0 text-[#2bb673]" strokeWidth={1.9} />
                  <div>
                    <p className="font-semibold text-white">
                      {justDone ? 'Check-In Complete & Paid!' : 'Already Verified & Paid in Full'}
                    </p>
                    <p className="text-[11px] text-[#a6dec0] mt-0.5">
                      Slot is completed with {formatINR(booking.total_amount)} collected.
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  {balanceDue > 0 && (
                    <div className="space-y-2.5">
                      <p className="text-xs font-medium text-[#a1a1a6]">Payment received via</p>
                      <div className="grid grid-cols-2 gap-2">
                        {(
                          [
                            { id: 'cash', label: 'Cash at Turf' },
                            { id: 'upi', label: 'UPI at Counter' },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setPayMethod(opt.id)}
                            className={`h-9 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                              payMethod === opt.id
                                ? 'border-[#2bb673]/60 bg-[#2bb673]/15 text-white'
                                : 'border-white/[0.08] bg-[#121316] text-[#8e9098]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>

                      {payMethod === 'upi' && (
                        <input
                          type="text"
                          value={upiUtr}
                          onChange={(e) => setUpiUtr(e.target.value)}
                          placeholder="Optional UPI UTR reference"
                          className="w-full h-9 rounded-xl border border-white/[0.1] bg-[#111214] px-3 font-mono-num text-xs text-[#ededed] placeholder:text-[#696a70] focus:border-white/[0.28] focus:outline-none"
                        />
                      )}
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={confirming}
                    onClick={handleConfirmPaidAndComplete}
                    className="flex w-full h-11 items-center justify-center gap-2 rounded-xl bg-[#2bb673] hover:bg-[#34c780] disabled:opacity-65 px-4 text-xs sm:text-sm font-semibold text-[#0e1411] transition-colors cursor-pointer"
                  >
                    {confirming ? (
                      <Loader2 className="w-4 h-4 animate-spin" strokeWidth={2} />
                    ) : (
                      <Banknote className="w-4 h-4" strokeWidth={1.9} />
                    )}
                    <span>
                      {balanceDue > 0
                        ? `Collect ${formatINR(balanceDue)} · Mark Paid & Complete`
                        : 'Mark Slot Completed'}
                    </span>
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={handleScanNext}
                className="flex w-full h-9 items-center justify-center gap-1.5 rounded-xl border border-white/[0.1] bg-[#212328] hover:bg-[#2a2c33] text-xs font-medium text-[#d4d5dc] transition-colors cursor-pointer"
              >
                <QrCode className="w-3.5 h-3.5" strokeWidth={1.7} />
                <span>Scan another pass</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
