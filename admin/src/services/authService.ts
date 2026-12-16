import { supabase } from '../lib/supabase';

export async function checkHasAnyAdmin(): Promise<boolean> {
  const { data } = await supabase.rpc('has_any_admin');
  return Boolean(data);
}

export async function checkIsCurrentUserAdmin(): Promise<boolean> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) return false;

  const { data } = await supabase.rpc('is_admin');
  return Boolean(data);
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

  return { needsEmailConfirm: false as const };
}

export async function signInAdmin(
  email: string,
  password: string,
  claimIfEmpty: boolean,
  fullName?: string
) {
  const { error: signInErr } = await supabase.auth.signInWithPassword({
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
    await supabase.auth.signOut();
    throw new Error('This account does not have ILSA Admin privileges.');
  }
}

export async function signOutAdmin() {
  await supabase.auth.signOut();
}
