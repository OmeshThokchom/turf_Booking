import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { stopBackgroundMonitor } from '../lib/backgroundMonitor';
import { checkIsCurrentUserAdmin, signOutAdmin } from '../services/authService';

export function useAdminAuth() {
  const [checked, setChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);

  const verify = useCallback(async () => {
    const ok = await checkIsCurrentUserAdmin();
    if (!ok) {
      await stopBackgroundMonitor();
      await signOutAdmin();
      setAuthenticated(false);
    } else {
      setAuthenticated(true);
    }
    setChecked(true);
  }, []);

  useEffect(() => {
    verify();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) setAuthenticated(false);
    });
    return () => subscription.unsubscribe();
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
