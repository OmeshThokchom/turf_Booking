import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, ArrowUpRight } from 'lucide-react';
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
      color: { dark: '#111214', light: '#ffffff' },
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
      // Ignore clipboard failures
    }
  };

  return (
    <div className="rounded-xl border border-white/[0.08] bg-[#17181b] p-4">
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/[0.08]">
        <span className="text-xs font-medium text-[#a1a3a8]">
          {label || 'Scan or pay via UPI'}
        </span>
        <span className="font-mono-num text-sm font-medium text-[#ededee]">
          {formatINR(amount)}
        </span>
      </div>

      <div className="mt-4 flex flex-col sm:flex-row items-center gap-4">
        <div className="bg-white p-2 rounded-lg shrink-0">
          {qrDataUrl ? (
            <img
              src={qrDataUrl}
              alt="UPI payment QR code"
              className="w-32 h-32 block rounded"
            />
          ) : (
            <div className="w-32 h-32 flex items-center justify-center text-[#7c7f87] text-xs">
              Generating QR
            </div>
          )}
        </div>

        <div className="flex-1 w-full space-y-3 text-center sm:text-left">
          <div>
            <p className="text-xs text-[#7c7f87]">UPI ID</p>
            <div className="mt-1 flex items-center justify-center sm:justify-start gap-2">
              <code className="font-mono-num text-xs text-[#ededee] bg-[#202226] px-2.5 py-1.5 rounded-md border border-white/[0.08] break-all">
                {upiId}
              </code>
              <button
                type="button"
                onClick={handleCopy}
                className="h-8 w-8 inline-flex items-center justify-center rounded-md border border-white/[0.08] bg-[#202226] hover:bg-[#272a2f] text-[#a1a3a8] hover:text-[#ededee] transition-colors duration-150 cursor-pointer"
                title="Copy UPI ID"
              >
                {copied ? (
                  <Check className="w-4 h-4 text-[#2bb673]" strokeWidth={1.5} />
                ) : (
                  <Copy className="w-4 h-4" strokeWidth={1.5} />
                )}
              </button>
            </div>
          </div>

          <a
            href={upiUrl}
            className="inline-flex w-full sm:w-auto items-center justify-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#202226] hover:bg-[#272a2f] text-[#ededee] font-medium text-xs px-3.5 h-9 transition-colors duration-150 btn-highlight"
          >
            <span>Open UPI app</span>
            <ArrowUpRight className="w-4 h-4 text-[#a1a3a8]" strokeWidth={1.5} />
          </a>

          <p className="text-xs text-[#7c7f87] leading-relaxed">
            Pay with GPay, PhonePe, or Paytm, then enter the UTR below or share the screenshot on WhatsApp.
          </p>
        </div>
      </div>
    </div>
  );
}
