import { supabase } from '../lib/supabase';
import { hydrateSessionFromNative } from '../lib/backgroundMonitor';

const VERIFIED_ADMIN_UID_KEY = 'ilsa_admin_verified_uid_v1';

export type AdminSessionCheckResult =
  | 'authorized'
  | 'unauthorized'
  | 'no_session'
  | 'transient_error';

function saveVerifiedAdminUid(uid: string | null) {
  try {
    if (uid) window.localStorage.setItem(VERIFIED_ADMIN_UID_KEY, uid);
    else window.localStorage.removeItem(VERIFIED_ADMIN_UID_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function getCachedVerifiedAdminUid(): string | null {
  try {
    return window.localStorage.getItem(VERIFIED_ADMIN_UID_KEY);
  } catch {
    return null;
  }
}

export async function checkHasAnyAdmin(): Promise<boolean> {
  const { data } = await supabase.rpc('has_any_admin');
  return Boolean(data);
}

/**
 * Verifies the saved admin session without signing the user out on
 * temporary network drops, offline launches, or just-expired JWTs.
 */
export async function verifyAdminSession(): Promise<{
  status: AdminSessionCheckResult;
  userId: string | null;
}> {
  // 1. On Android, pull any newer session rotated by the background monitor first
  await hydrateSessionFromNative();

  const { data: sessionData, error: sessionErr } = await supabase.auth.getSession();
  let session = sessionData.session;

  if (!session) {
    if (sessionErr) return { status: 'transient_error', userId: null };
    return { status: 'no_session', userId: null };
  }

  // 2. Proactively refresh if access token is expired or within 90s of expiry
  const nowSec = Math.floor(Date.now() / 1000);
  if (session.expires_at && session.expires_at - nowSec < 90) {
    try {
      const { data: refreshed, error: refreshErr } = await supabase.auth.refreshSession();
      if (!refreshErr && refreshed.session) {
        session = refreshed.session;
      } else if (refreshErr && isInvalidGrantError(refreshErr.message)) {
        // One last attempt: native background service may have rotated the refresh token
        const recovered = await hydrateSessionFromNative();
        if (recovered) {
          const { data: after } = await supabase.auth.getSession();
          if (after.session) session = after.session;
        } else {
          saveVerifiedAdminUid(null);
          return { status: 'no_session', userId: null };
        }
      }
    } catch {
      return { status: 'transient_error', userId: session.user.id };
    }
  }

  // 3. Check admin privilege via RPC; retry once after refresh on 401/JWT errors
  try {
    let { data, error } = await supabase.rpc('is_admin');
    if (error && isAuthTokenError(error.message)) {
      const { data: refreshed } = await supabase.auth.refreshSession();
      if (refreshed.session) {
        session = refreshed.session;
        const retry = await supabase.rpc('is_admin');
        data = retry.data;
        error = retry.error;
      }
    }

    if (error) {
      return { status: 'transient_error', userId: session.user.id };
    }

    if (data === true) {
      saveVerifiedAdminUid(session.user.id);
      return { status: 'authorized', userId: session.user.id };
    }

    // Explicit non-admin account (no error, RPC returned false)
    saveVerifiedAdminUid(null);
    return { status: 'unauthorized', userId: session.user.id };
  } catch {
    return { status: 'transient_error', userId: session.user.id };
  }
}

export async function signUpInitialOwner(email: string, password: string, fullName: string) {
  const { data: signUpData, error: signUpErr } = await supabase.auth.signUp({
    email: email.trim(),
    password,
  });
  if (signUpErr) throw signUpErr;

  if (!signUpData.session) {
    return { needsEmailConfirm: true as const };
  }

  const { data: claimed, error: claimErr } = await supabase.rpc('claim_initial_admin', {
    p_full_name: fullName.trim() || 'ILSA Owner',
  });
  if (claimErr) throw claimErr;
  if (!claimed) {
    throw new Error('An admin account already exists. Ask the owner to add you as staff.');
  }

  saveVerifiedAdminUid(signUpData.session.user.id);
  return { needsEmailConfirm: false as const };
}

export async function signInAdmin(
  email: string,
  password: string,
  claimIfEmpty: boolean,
  fullName?: string
) {
  const { data: signInData, error: signInErr } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (signInErr) throw signInErr;

  if (claimIfEmpty) {
    await supabase.rpc('claim_initial_admin', {
      p_full_name: fullName?.trim() || 'ILSA Owner',
    });
  }

  const { data: isAdmin, error: adminErr } = await supabase.rpc('is_admin');
  if (adminErr) throw adminErr;
  if (!isAdmin) {
    saveVerifiedAdminUid(null);
    await supabase.auth.signOut();
    throw new Error('This account does not have ILSA Admin privileges.');
  }

  if (signInData.session?.user.id) {
    saveVerifiedAdminUid(signInData.session.user.id);
  }
}

export async function signOutAdmin() {
  saveVerifiedAdminUid(null);
  await supabase.auth.signOut();
}

function isAuthTokenError(message?: string): boolean {
  if (!message) return false;
  const m = message.toLowerCase();
  return m.includes('jwt') || m.includes('expired') || m.includes('unauthorized') || m.includes('401');
}

function isInvalidGrantError(message?: string): boolean {
  if (!message) return false;
  const m = message.toLowerCase();
  return (
    m.includes('invalid refresh token') ||
    m.includes('refresh token not found') ||
    m.includes('already used') ||
    m.includes('invalid_grant')
  );
}
