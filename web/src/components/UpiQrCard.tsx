import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, ExternalLink, QrCode } from 'lucide-react';
import { buildUpiPayUrl, formatINR } from '@shared';

interface UpiQrCardProps {
  upiId: string;
  payeeName: string;
  amount: number;
  note: string;
  label?: string;
}

export function UpiQrCard({ upiId, payeeName, amount, note, label }: UpiQrCardProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);

  const upiUrl = buildUpiPayUrl({ upiId, payeeName, amount, note });

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(upiUrl, {
      width: 240,
      margin: 2,
      color: {
        dark: '#052e16',
        light: '#ffffff',
      },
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
  }, [upiUrl]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(upiId);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored
    }
  };

  return (
    <div className="rounded-2xl border border-emerald-500/25 bg-emerald-950/25 p-4">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 text-emerald-300 text-xs font-semibold uppercase tracking-wider">
          <QrCode className="w-4 h-4" />
          <span>{label || 'Scan & Pay via UPI'}</span>
        </div>
        <span className="text-sm font-bold text-white bg-emerald-500/20 border border-emerald-500/30 px-2.5 py-0.5 rounded-full">
          {formatINR(amount)}
        </span>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-4">
        <div className="bg-white p-2 rounded-xl shadow-lg shrink-0">
          {qrDataUrl ? (
            <img
              src={qrDataUrl}
              alt="UPI Payment QR Code"
              className="w-36 h-36 sm:w-32 sm:h-32 block rounded"
            />
          ) : (
            <div className="w-32 h-32 flex items-center justify-center text-zinc-500 text-xs">
              Loading QR...
            </div>
          )}
        </div>

        <div className="flex-1 w-full space-y-2.5 text-center sm:text-left">
          <div>
            <p className="text-xs text-zinc-400">UPI ID</p>
            <div className="mt-1 flex items-center justify-center sm:justify-start gap-2">
              <code className="text-sm font-semibold text-emerald-200 bg-black/40 px-2.5 py-1 rounded-lg border border-white/10 break-all">
                {upiId}
              </code>
              <button
                type="button"
                onClick={handleCopy}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-zinc-200 transition"
                title="Copy UPI ID"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <a
            href={upiUrl}
            className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-sm px-4 py-2.5 transition shadow-lg shadow-emerald-500/20"
          >
            <span>Open GPay / PhonePe / Paytm</span>
            <ExternalLink className="w-4 h-4" />
          </a>
          <p className="text-[11px] text-zinc-400 leading-relaxed">
            Scan QR or tap above on mobile. After paying, enter the UTR below or share your screenshot on WhatsApp.
          </p>
        </div>
      </div>
    </div>
  );
}
