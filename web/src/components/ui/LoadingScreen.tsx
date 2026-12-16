import { Loader2, RefreshCw } from 'lucide-react';

interface LoadingScreenProps {
  message?: string;
}

export function LoadingScreen({ message = 'Loading Ima Lairembi Sports Arena...' }: LoadingScreenProps) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-[#060d09] text-zinc-300">
      <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
      <p className="text-sm font-medium">{message}</p>
    </div>
  );
}

interface ErrorScreenProps {
  error: string;
  onRetry: () => void;
}

export function ErrorScreen({ error, onRetry }: ErrorScreenProps) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-[#060d09] px-4 text-center">
      <p className="text-lg font-display font-bold text-white">Connection Error</p>
      <p className="text-sm text-zinc-400 max-w-md">{error}</p>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-bold text-zinc-950 cursor-pointer"
      >
        <RefreshCw className="w-4 h-4" />
        <span>Retry</span>
      </button>
    </div>
  );
}
