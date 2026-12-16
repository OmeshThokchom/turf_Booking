import { Loader2, RefreshCw } from 'lucide-react';

export function LoadingScreen({
  message = 'Loading Ima Lairembi Sports Arena',
}: {
  message?: string;
}) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-[#111214] text-[#a1a3a8]">
      <Loader2 className="w-5 h-5 animate-spin text-[#7c7f87]" strokeWidth={1.5} />
      <p className="text-sm">{message}</p>
    </div>
  );
}

export function ErrorScreen({ error, onRetry }: { error: string; onRetry: () => void }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-[#111214] px-6 text-center">
      <p className="text-base font-medium text-[#ededee]">Could not load arena schedule</p>
      <p className="text-sm text-[#a1a3a8] max-w-md">{error}</p>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex items-center gap-2 rounded-lg bg-[#ededee] hover:bg-white px-4 h-10 text-sm font-medium text-[#111214] transition-colors duration-150 cursor-pointer"
      >
        <RefreshCw className="w-4 h-4" strokeWidth={1.5} />
        <span>Try again</span>
      </button>
    </div>
  );
}
