import { useCallback, useEffect, useState } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { supabase } from '../lib/supabase';
import { hydrateSessionFromNative, stopBackgroundMonitor } from '../lib/backgroundMonitor';
import {
  getCachedVerifiedAdminUid,
  signOutAdmin,
  verifyAdminSession,
} from '../services/authService';

export function useAdminAuth() {
  const [checked, setChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);

  const verify = useCallback(async () => {
    const res = await verifyAdminSession();

    if (res.status === 'authorized') {
      setAuthenticated(true);
    } else if (res.status === 'transient_error') {
      // Offline or temporary network blip — keep existing admin session signed in
      const cachedUid = getCachedVerifiedAdminUid();
      if (res.userId && (!cachedUid || cachedUid === res.userId)) {
        setAuthenticated(true);
      }
    } else if (res.status === 'unauthorized') {
      await stopBackgroundMonitor();
      await signOutAdmin();
      setAuthenticated(false);
    } else {
      // Genuine no_session: stay logged out without wiping anything unexpectedly
      setAuthenticated(false);
    }

    setChecked(true);
  }, []);

  useEffect(() => {
    verify();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        // On Android, check if the background service rotated the token before logging out
        if (Capacitor.isNativePlatform()) {
          hydrateSessionFromNative().then((recovered) => {
            if (!recovered) setAuthenticated(false);
          });
        } else {
          setAuthenticated(false);
        }
      } else if (
        (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') &&
        session &&
        getCachedVerifiedAdminUid() === session.user.id
      ) {
        setAuthenticated(true);
      }
    });

    // Silently re-verify when connectivity returns or when Android resumes from background
    const onOnline = () => {
      verify();
    };
    window.addEventListener('online', onOnline);

    let active = true;
    let appStateHandle: { remove: () => Promise<void> } | null = null;
    if (Capacitor.isNativePlatform()) {
      CapacitorApp.addListener('appStateChange', ({ isActive }) => {
        if (isActive) {
          hydrateSessionFromNative().then(() => {
            if (active) verify();
          });
        }
      })
        .then((h) => {
          if (active) appStateHandle = h;
          else h.remove().catch(() => {});
        })
        .catch(() => {});
    }

    return () => {
      active = false;
      subscription.unsubscribe();
      window.removeEventListener('online', onOnline);
      appStateHandle?.remove().catch(() => {});
    };
  }, [verify]);

  const logout = useCallback(async () => {
    await stopBackgroundMonitor();
    await signOutAdmin();
    setAuthenticated(false);
  }, []);

  return {
    checked,
    authenticated,
    markAuthenticated: () => setAuthenticated(true),
    logout,
  };
}
