import { useCallback, useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import {
  applyStagedOtaBundle,
  compareSemver,
  downloadAndStageOtaBundle,
  FALLBACK_APK_URL,
  fetchLatestGitHubRelease,
  getActiveBundleVersion,
  getBuiltInAppVersion,
  notifyOtaAppReady,
} from '../lib/otaUpdater';

export type OtaStatus =
  | 'idle'
  | 'checking'
  | 'up_to_date'
  | 'downloading'
  | 'ready'
  | 'update_available_web'
  | 'no_release'
  | 'error';

export interface OtaUpdateState {
  status: OtaStatus;
  isNative: boolean;
  currentVersion: string;
  latestVersion: string | null;
  releaseNotes: string;
  apkUrl: string;
  readyBundleId: string | null;
  errorMessage: string;
  checkNow: () => Promise<void>;
  applyNow: () => Promise<void>;
}

const CHECK_COOLDOWN_MS = 15 * 60 * 1000; // 15 minutes for automatic background checks

export function useOtaUpdater(): OtaUpdateState {
  const isNative = Capacitor.isNativePlatform();
  const [status, setStatus] = useState<OtaStatus>('idle');
  const [currentVersion, setCurrentVersion] = useState<string>(getBuiltInAppVersion());
  const [latestVersion, setLatestVersion] = useState<string | null>(null);
  const [releaseNotes, setReleaseNotes] = useState<string>('');
  const [apkUrl, setApkUrl] = useState<string>(FALLBACK_APK_URL);
  const [readyBundleId, setReadyBundleId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>('');

  const lastCheckAtRef = useRef<number>(0);
  const inFlightRef = useRef<boolean>(false);

  const runCheck = useCallback(
    async (manual: boolean) => {
      if (inFlightRef.current) return;
      if (!manual && Date.now() - lastCheckAtRef.current < CHECK_COOLDOWN_MS) return;

      inFlightRef.current = true;
      lastCheckAtRef.current = Date.now();
      setErrorMessage('');
      if (manual) setStatus('checking');

      try {
        const activeVer = await getActiveBundleVersion();
        setCurrentVersion(activeVer);

        const release = await fetchLatestGitHubRelease();
        if (!release) {
          setStatus('no_release');
          return;
        }

        setLatestVersion(release.version);
        setReleaseNotes(release.notes);
        setApkUrl(release.apkUrl);

        if (compareSemver(release.version, activeVer) <= 0) {
          setStatus('up_to_date');
          return;
        }

        // Newer version available!
        if (isNative && release.bundleUrl) {
          setStatus('downloading');
          const { bundleId } = await downloadAndStageOtaBundle(release.bundleUrl, release.version);
          setReadyBundleId(bundleId);
          setStatus('ready');
        } else {
          setStatus('update_available_web');
        }
      } catch (err) {
        if (manual) {
          setErrorMessage(err instanceof Error ? err.message : 'Could not check for updates');
          setStatus('error');
        }
      } finally {
        inFlightRef.current = false;
      }
    },
    [isNative]
  );

  // Confirm current bundle booted safely + trigger silent background check on launch & foreground resume
  useEffect(() => {
    notifyOtaAppReady();
    getActiveBundleVersion().then(setCurrentVersion).catch(() => {});

    const startupTimer = window.setTimeout(() => {
      runCheck(false);
    }, 2500);

    let removeListener: (() => void) | undefined;
    if (isNative) {
      CapApp.addListener('appStateChange', ({ isActive }) => {
        if (isActive) {
          runCheck(false);
        }
      })
        .then((handle) => {
          removeListener = () => handle.remove();
        })
        .catch(() => {});
    }

    return () => {
      window.clearTimeout(startupTimer);
      if (removeListener) removeListener();
    };
  }, [isNative, runCheck]);

  const checkNow = useCallback(async () => {
    await runCheck(true);
  }, [runCheck]);

  const applyNow = useCallback(async () => {
    if (!readyBundleId) return;
    await applyStagedOtaBundle(readyBundleId);
  }, [readyBundleId]);

  return {
    status,
    isNative,
    currentVersion,
    latestVersion,
    releaseNotes,
    apkUrl,
    readyBundleId,
    errorMessage,
    checkNow,
    applyNow,
  };
}
