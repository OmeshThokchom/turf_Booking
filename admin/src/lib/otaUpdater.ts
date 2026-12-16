import { Capacitor } from '@capacitor/core';
import { CapacitorUpdater } from '@capgo/capacitor-updater';

export const GITHUB_REPO = 'OmeshThokchom/turf_Booking';
export const OTA_RELEASE_TAG = 'admin-latest';
export const GITHUB_RELEASE_API_URL = `https://api.github.com/repos/${GITHUB_REPO}/releases/tags/${OTA_RELEASE_TAG}`;
export const FALLBACK_APK_URL = `https://github.com/${GITHUB_REPO}/releases/download/${OTA_RELEASE_TAG}/ilsa-admin.apk`;

export interface ReleaseInfo {
  version: string;
  bundleUrl: string | null;
  bundleChecksum: string | null;
  apkUrl: string;
  notes: string;
  publishedAt: string;
}

interface GitHubReleaseAsset {
  name: string;
  browser_download_url: string;
  digest?: string | null;
}

interface GitHubReleaseResponse {
  name?: string;
  tag_name?: string;
  body?: string;
  published_at?: string;
  assets?: GitHubReleaseAsset[];
}

function extractSha256Checksum(digest?: string | null, releaseBody?: string): string | null {
  if (typeof digest === 'string') {
    const cleaned = digest.trim().replace(/^sha256:/i, '').toLowerCase();
    if (/^[0-9a-f]{64}$/.test(cleaned)) {
      return cleaned;
    }
  }
  if (typeof releaseBody === 'string') {
    const match = releaseBody.match(/Bundle-SHA256:\s*([0-9a-fA-F]{64})/);
    if (match) {
      return match[1].toLowerCase();
    }
  }
  return null;
}

export function getBuiltInAppVersion(): string {
  return typeof __APP_VERSION__ === 'string' && __APP_VERSION__ ? __APP_VERSION__ : '1.0.0';
}

function cleanVersion(raw: string): string {
  const match = raw.trim().match(/(\d+\.\d+\.\d+)/);
  if (match) return match[1];
  return raw.trim().replace(/^v/i, '');
}

/**
 * Returns > 0 if `a > b`, 0 if equal, < 0 if `a < b`.
 */
export function compareSemver(a: string, b: string): number {
  const pa = cleanVersion(a).split('.').map((n) => parseInt(n, 10) || 0);
  const pb = cleanVersion(b).split('.').map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length, 3);
  for (let i = 0; i < len; i++) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

/**
 * Must be called on startup so CapacitorUpdater confirms the current bundle booted cleanly
 * and cancels automatic rollback to the previous bundle.
 */
export async function notifyOtaAppReady(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await CapacitorUpdater.notifyAppReady();
  } catch {
    // Ignore on non-native / first-run environments
  }
}

export async function getActiveBundleVersion(): Promise<string> {
  const builtIn = getBuiltInAppVersion();
  if (!Capacitor.isNativePlatform()) return builtIn;
  try {
    const current = await CapacitorUpdater.current();
    const activeVer = current?.bundle?.version;
    if (activeVer && activeVer !== 'builtin') {
      return cleanVersion(activeVer);
    }
  } catch {
    // Fall back to built-in version
  }
  return builtIn;
}

export async function fetchLatestGitHubRelease(): Promise<ReleaseInfo | null> {
  const res = await fetch(GITHUB_RELEASE_API_URL, {
    headers: {
      Accept: 'application/vnd.github+json',
    },
    cache: 'no-store',
  });

  if (res.status === 404) {
    // Release hasn't been published yet
    return null;
  }
  if (!res.ok) {
    throw new Error(`GitHub release check failed (${res.status})`);
  }

  const data = (await res.json()) as GitHubReleaseResponse;
  const assets = data.assets ?? [];
  const bundleAsset = assets.find((a) => a.name === 'admin-bundle.zip');
  const apkAsset =
    assets.find((a) => a.name === 'ilsa-admin.apk') ??
    assets.find((a) => a.name.endsWith('.apk'));

  const versionSource = data.name || data.tag_name || getBuiltInAppVersion();
  const bodyText = (data.body || '').trim();
  return {
    version: cleanVersion(versionSource),
    bundleUrl: bundleAsset?.browser_download_url ?? null,
    bundleChecksum: extractSha256Checksum(bundleAsset?.digest, bodyText),
    apkUrl: apkAsset?.browser_download_url ?? FALLBACK_APK_URL,
    notes: bodyText,
    publishedAt: data.published_at || '',
  };
}

/**
 * Checks if a bundle for `version` was already downloaded and is ready to activate.
 */
export async function findDownloadedBundle(version: string): Promise<string | null> {
  if (!Capacitor.isNativePlatform()) return null;
  try {
    const { bundles } = await CapacitorUpdater.list();
    const match = bundles.find(
      (b) =>
        cleanVersion(b.version) === cleanVersion(version) &&
        (b.status === 'pending' || b.status === 'success')
    );
    return match?.id ?? null;
  } catch {
    return null;
  }
}

/**
 * Downloads the OTA bundle silently in the background (with required SHA-256 checksum
 * verification for @capgo/capacitor-updater v7+) and stages it for next launch.
 */
export async function downloadAndStageOtaBundle(
  bundleUrl: string,
  version: string,
  checksum: string
): Promise<{ bundleId: string }> {
  if (!checksum) {
    throw new Error('Release bundle SHA-256 checksum is missing');
  }
  const bundle = await CapacitorUpdater.download({
    url: bundleUrl,
    version,
    checksum,
  });
  await CapacitorUpdater.next({ id: bundle.id });
  return { bundleId: bundle.id };
}

/**
 * Subscribes to native download progress events (0-100).
 */
export async function subscribeOtaDownloadProgress(
  onProgress: (percent: number) => void
): Promise<() => void> {
  if (!Capacitor.isNativePlatform()) return () => {};
  try {
    const handle = await CapacitorUpdater.addListener('download', (info) => {
      if (typeof info?.percent === 'number') {
        onProgress(Math.max(0, Math.min(100, Math.round(info.percent))));
      }
    });
    return () => {
      handle.remove().catch(() => {});
    };
  } catch {
    return () => {};
  }
}

/**
 * Immediately switches to a downloaded OTA bundle (reloads the WebView cleanly).
 */
export async function applyStagedOtaBundle(bundleId: string): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  await CapacitorUpdater.set({ id: bundleId });
}
