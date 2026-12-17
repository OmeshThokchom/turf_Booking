import { Check, Download, Loader2, Share2 } from 'lucide-react';
import { getInvoiceFileName } from '../../lib/invoicePdf';

interface InvoicePdfRowProps {
  bookingCode: string;
  busy: 'download' | 'share' | null;
  saved: boolean;
  showShare?: boolean;
  compact?: boolean;
  onDownload: () => void;
  onShare?: () => void;
}

/** Crisp custom two-tone PDF document icon matching the ILSA cotton & vermilion palette. */
function PdfDocumentIcon({ className = 'w-6 h-7' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Paper sheet with folded corner */}
      <path
        d="M4.5 2.25h12.2L23.5 9v19.25a1.5 1.5 0 0 1-1.5 1.5H6a1.5 1.5 0 0 1-1.5-1.5V3.75a1.5 1.5 0 0 1 1.5-1.5Z"
        fill="#f8f4ea"
        stroke="#221f1b"
        strokeOpacity="0.32"
        strokeWidth="1.35"
        strokeLinejoin="round"
      />
      <path
        d="M16.5 2.4V8a1.25 1.25 0 0 0 1.25 1.25h5.5"
        stroke="#221f1b"
        strokeOpacity="0.32"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Subtle document ink lines */}
      <path
        d="M8.25 12.25h8.2M8.25 15.25h11.2"
        stroke="#221f1b"
        strokeOpacity="0.22"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      {/* Vermilion PDF stamp ribbon */}
      <rect x="2" y="18.2" width="24" height="8.6" rx="2.2" fill="#c8442a" />
      <text
        x="14"
        y="24.5"
        textAnchor="middle"
        fill="#f8f4ea"
        fontSize="6.7"
        fontWeight="700"
        fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
        letterSpacing="0.7"
      >
        PDF
      </text>
    </svg>
  );
}

export function InvoicePdfRow({
  bookingCode,
  busy,
  saved,
  showShare = false,
  compact = false,
  onDownload,
  onShare,
}: InvoicePdfRowProps) {
  const fileName = getInvoiceFileName(bookingCode);

  return (
    <div
      className={`group flex min-w-0 w-full items-center justify-between gap-2.5 sm:gap-3 overflow-hidden rounded-xl border border-[#221f1b]/14 bg-[#f4efe2] hover:border-[#221f1b]/30 transition-colors duration-150 ${
        compact ? 'px-2.5 py-2 sm:px-3 sm:py-2.5' : 'px-3 py-2.5 sm:px-3.5'
      }`}
    >
      {/* Left: Clickable Document Identity */}
      <button
        type="button"
        disabled={busy !== null}
        onClick={onDownload}
        className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1 overflow-hidden text-left cursor-pointer disabled:cursor-wait"
      >
        <span
          className={`inline-flex shrink-0 items-center justify-center rounded-lg border border-[#221f1b]/10 bg-[#f8f4ea] shadow-[0_2px_6px_rgba(34,31,27,0.06)] transition-transform duration-150 group-hover:scale-[1.03] ${
            compact ? 'h-9 w-9' : 'h-9 w-9 sm:h-10 sm:w-10'
          }`}
        >
          <PdfDocumentIcon className={compact ? 'w-5 h-6' : 'w-5 h-6 sm:w-6 sm:h-7'} />
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 min-w-0">
            <p className="text-xs font-semibold text-[#221f1b] truncate">Booking Invoice</p>
            <span className="shrink-0 inline-flex items-center rounded border border-[#221f1b]/12 bg-[#f8f4ea] px-1.5 py-0.5 font-wc-mono text-[9px] uppercase tracking-wider text-[#6d6356]">
              PDF
            </span>
          </div>
          <p className="font-wc-mono text-[10px] sm:text-[10.5px] text-[#7a7062] truncate mt-0.5">
            {fileName}
          </p>
        </div>
      </button>

      {/* Right: Mobile Circular Icon Actions -> Desktop Pill with Label (zero layout shift) */}
      <div className="flex items-center gap-1.5 shrink-0">
        {showShare && onShare && (
          <button
            type="button"
            disabled={busy !== null}
            onClick={onShare}
            aria-label="Share PDF invoice"
            title="Share PDF invoice"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#221f1b]/16 bg-[#f8f4ea] text-[#4c443a] hover:bg-[#221f1b] hover:text-[#f4efe2] disabled:opacity-55 transition-colors duration-150 cursor-pointer active:scale-95"
          >
            {busy === 'share' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.8} />
            ) : (
              <Share2 className="w-3.5 h-3.5" strokeWidth={1.7} />
            )}
          </button>
        )}

        <button
          type="button"
          disabled={busy !== null}
          onClick={onDownload}
          aria-label="Download PDF invoice"
          title="Download PDF invoice"
          className={`inline-grid h-8 w-8 sm:w-auto sm:min-w-[82px] place-items-center rounded-full border sm:px-3 text-[11px] font-medium whitespace-nowrap transition-colors duration-150 cursor-pointer disabled:cursor-wait active:scale-95 ${
            saved
              ? 'border-[#2b6b49]/40 bg-[#2b6b49]/[0.12] text-[#2b6b49]'
              : 'border-[#221f1b] bg-[#221f1b] text-[#f4efe2] hover:bg-[#35302a]'
          }`}
        >
          <span
            className={`col-start-1 row-start-1 inline-flex items-center justify-center gap-1.5 transition-opacity duration-150 ${
              busy === 'download' || saved ? 'opacity-0' : 'opacity-100'
            }`}
          >
            <Download className="w-3.5 h-3.5 shrink-0" strokeWidth={1.85} />
            <span className="hidden sm:inline">Save</span>
          </span>

          <span
            aria-hidden={busy !== 'download'}
            className={`col-start-1 row-start-1 inline-flex items-center justify-center transition-opacity duration-150 ${
              busy === 'download' ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.85} />
          </span>

          <span
            aria-hidden={!saved || busy === 'download'}
            className={`col-start-1 row-start-1 inline-flex items-center justify-center gap-1 transition-opacity duration-150 ${
              saved && busy !== 'download' ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
            <span className="hidden sm:inline">Saved</span>
          </span>
        </button>
      </div>
    </div>
  );
}
