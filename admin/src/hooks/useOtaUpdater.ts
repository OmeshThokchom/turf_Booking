import { useCallback, useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import {
  applyStagedOtaBundle,
  compareSemver,
  downloadAndStageOtaBundle,
  FALLBACK_APK_URL,
  fetchLatestGitHubRelease,
  findDownloadedBundle,
  getActiveBundleVersion,
  getBuiltInAppVersion,
  notifyOtaAppReady,
  subscribeOtaDownloadProgress,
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
  downloadPercent: number | null;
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
  const [downloadPercent, setDownloadPercent] = useState<number | null>(null);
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
      setDownloadPercent(null);
      if (manual) setStatus('checking');

      let startedDownload = false;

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
          const existingId = await findDownloadedBundle(release.version);
          if (existingId) {
            setReadyBundleId(existingId);
            setStatus('ready');
            return;
          }

          if (!release.bundleChecksum) {
            setErrorMessage('Update checksum missing — please download the latest APK.');
            setStatus('error');
            return;
          }

          startedDownload = true;
          setDownloadPercent(0);
          setStatus('downloading');
          const { bundleId } = await downloadAndStageOtaBundle(
            release.bundleUrl,
            release.version,
            release.bundleChecksum
          );
          setDownloadPercent(100);
          setReadyBundleId(bundleId);
          setStatus('ready');
        } else {
          setStatus('update_available_web');
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Could not check for updates';
        if (manual || startedDownload) {
          setErrorMessage(message);
          setStatus('error');
        } else {
          setStatus('idle');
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

    let removeAppListener: (() => void) | undefined;
    let removeProgressListener: (() => void) | undefined;

    if (isNative) {
      CapApp.addListener('appStateChange', ({ isActive }) => {
        if (isActive) {
          runCheck(false);
        }
      })
        .then((handle) => {
          removeAppListener = () => handle.remove();
        })
        .catch(() => {});

      subscribeOtaDownloadProgress((percent) => {
        setDownloadPercent(percent);
      }).then((unsub) => {
        removeProgressListener = unsub;
      });
    }

    return () => {
      window.clearTimeout(startupTimer);
      if (removeAppListener) removeAppListener();
      if (removeProgressListener) removeProgressListener();
    };
  }, [isNative, runCheck]);

  const checkNow = useCallback(async () => {
    await runCheck(true);
  }, [runCheck]);

  const applyNow = useCallback(async () => {
    if (!readyBundleId) return;
    try {
      await applyStagedOtaBundle(readyBundleId);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to apply downloaded update');
      setStatus('error');
    }
  }, [readyBundleId]);

  return {
    status,
    isNative,
    currentVersion,
    latestVersion,
    downloadPercent,
    releaseNotes,
    apkUrl,
    readyBundleId,
    errorMessage,
    checkNow,
    applyNow,
  };
}
