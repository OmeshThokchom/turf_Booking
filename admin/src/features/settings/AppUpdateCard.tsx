import { Check, Download, Loader2, RefreshCw, Smartphone, Sparkles } from 'lucide-react';
import type { OtaUpdateState } from '../../hooks/useOtaUpdater';
import { openExternalUrl } from '../../lib/native';

interface AppUpdateCardProps {
  ota: OtaUpdateState;
}

export function AppUpdateCard({ ota }: AppUpdateCardProps) {
  const isBusy = ota.status === 'checking' || ota.status === 'downloading';

  let statusLine = 'Checks GitHub Releases silently on startup';
  if (ota.status === 'checking') statusLine = 'Checking GitHub Releases...';
  else if (ota.status === 'downloading')
    statusLine =
      ota.downloadPercent != null && ota.downloadPercent > 0
        ? `Downloading v${ota.latestVersion} silently... ${ota.downloadPercent}%`
        : `Downloading v${ota.latestVersion} silently in background...`;
  else if (ota.status === 'ready')
    statusLine = `v${ota.latestVersion} downloaded — applies automatically on next launch`;
  else if (ota.status === 'up_to_date')
    statusLine = `Up to date (latest v${ota.latestVersion || ota.currentVersion})`;
  else if (ota.status === 'update_available_web')
    statusLine = `v${ota.latestVersion} is live on GitHub Releases`;
  else if (ota.status === 'no_release')
    statusLine = 'No GitHub Release published yet (triggers on next push to main)';
  else if (ota.status === 'error') statusLine = ota.errorMessage || 'Update check failed';

  return (
    <section className="admin-glass rounded-xl border border-white/[0.09] bg-[#19191b] p-4 sm:p-5 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-[#141415] text-[#2bb673]">
            <Smartphone className="w-4 h-4" strokeWidth={1.7} />
          </span>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-[#ededed] truncate">App updates (OTA)</h3>
            <p className="text-xs text-[#85858b] mt-0.5 truncate">
              Automatic updates via GitHub Releases
            </p>
          </div>
        </div>
        <span className="shrink-0 rounded-lg border border-white/[0.08] bg-[#141415] px-2.5 py-1 font-mono-num text-xs text-[#ededed]">
          v{ota.currentVersion}
        </span>
      </div>

      <div className="rounded-lg border border-white/[0.06] bg-[#141415] px-3.5 py-3 text-xs flex items-center gap-2.5">
        {isBusy ? (
          <Loader2 className="w-4 h-4 shrink-0 animate-spin text-[#2bb673]" strokeWidth={1.5} />
        ) : ota.status === 'ready' ? (
          <Sparkles className="w-4 h-4 shrink-0 text-[#2bb673]" strokeWidth={1.5} />
        ) : ota.status === 'up_to_date' ? (
          <Check className="w-4 h-4 shrink-0 text-[#2bb673]" strokeWidth={1.5} />
        ) : (
          <RefreshCw className="w-3.5 h-3.5 shrink-0 text-[#85858b]" strokeWidth={1.5} />
        )}
        <span className={ota.status === 'error' ? 'text-[#f3a6a8]' : 'text-[#a1a1a6]'}>
          {statusLine}
        </span>
      </div>

      <div className="grid grid-cols-2 sm:flex sm:items-center sm:justify-end gap-2.5 pt-2 border-t border-white/[0.06]">
        {ota.status === 'ready' && ota.readyBundleId ? (
          <button
            type="button"
            onClick={ota.applyNow}
            className="h-9 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2bb673] hover:bg-[#34c780] px-3.5 text-xs font-semibold text-[#0e1411] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" strokeWidth={1.8} />
            <span>Apply v{ota.latestVersion}</span>
          </button>
        ) : (
          <button
            type="button"
            disabled={isBusy}
            onClick={ota.checkNow}
            className="h-9 inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/[0.1] bg-[#232325] hover:bg-[#2b2b2e] disabled:opacity-60 px-3.5 text-xs font-medium text-[#ededed] transition-colors cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${isBusy ? 'animate-spin' : ''}`} strokeWidth={1.7} />
            <span>Check update</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => openExternalUrl(ota.apkUrl)}
          className="h-9 inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#141415] hover:bg-[#232325] px-3.5 text-xs font-medium text-[#b4b6be] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5 shrink-0" strokeWidth={1.7} />
          <span>Latest APK</span>
        </button>
      </div>
    </section>
  );
}
