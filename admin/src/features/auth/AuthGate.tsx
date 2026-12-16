import { useEffect, useState } from 'react';
import { AlertCircle, KeyRound, Loader2, Lock, Mail, ShieldCheck, User } from 'lucide-react';
import { checkHasAnyAdmin, signInAdmin, signUpInitialOwner } from '../../services/authService';

const OFFICIAL_EMAIL = (import.meta.env.VITE_ADMIN_OFFICIAL_EMAIL as string | undefined)?.trim() || '';
const DEMO_PASSWORD = (import.meta.env.VITE_ADMIN_DEMO_PASSWORD as string | undefined) || '';

interface AuthGateProps {
  onAuthenticated: () => void;
}

export function AuthGate({ onAuthenticated }: AuthGateProps) {
  const [checkingSetup, setCheckingSetup] = useState(true);
  const [needsInitialSetup, setNeedsInitialSetup] = useState(false);
  const [mode, setMode] = useState<'login' | 'signup'>('login');

  const [fullName, setFullName] = useState('ILSA Owner');
  const [email, setEmail] = useState(OFFICIAL_EMAIL);
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  useEffect(() => {
    checkHasAnyAdmin()
      .then((hasAdmin) => {
        setNeedsInitialSetup(!hasAdmin);
        setMode(hasAdmin ? 'login' : 'signup');
      })
      .catch(() => setNeedsInitialSetup(false))
      .finally(() => setCheckingSetup(false));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setSubmitting(true);

    try {
      if (mode === 'signup') {
        const res = await signUpInitialOwner(email, password, fullName);
        if (res.needsEmailConfirm) {
          setInfo(
            'Account created! Check your email inbox to confirm your address, then sign in below to activate Owner access.'
          );
          setMode('login');
          return;
        }
        onAuthenticated();
      } else {
        await signInAdmin(email, password, needsInitialSetup, fullName);
        onAuthenticated();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  if (checkingSetup) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#07100c]">
        <Loader2 className="w-7 h-7 animate-spin text-emerald-400" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#07100c] px-4 py-10">
      <div className="w-full max-w-sm rounded-3xl border border-emerald-500/20 bg-zinc-950/90 p-6 shadow-2xl">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-emerald-600 text-zinc-950 font-display font-bold text-lg shadow-lg shadow-emerald-500/25">
            ILSA
          </div>
          <h1 className="mt-4 font-display text-xl font-bold text-white">
            {mode === 'signup' ? 'First-Time Owner Setup' : 'ILSA Turf Admin'}
          </h1>
          <p className="mt-1 text-xs text-zinc-400">
            {mode === 'signup'
              ? 'Create the first Owner account for Ima Lairembi Sports Arena.'
              : 'Sign in to manage bookings, slots, pricing & WhatsApp confirmations.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === 'signup' && (
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">Owner Name</label>
              <div className="relative">
                <User className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your name"
                  className="w-full rounded-xl border border-white/15 bg-black/50 pl-10 pr-3.5 py-2.5 text-sm text-white focus:border-emerald-400 focus:outline-none"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">Admin Email</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={OFFICIAL_EMAIL || 'admin@ilsa.in'}
                className="w-full rounded-xl border border-white/15 bg-black/50 pl-10 pr-3.5 py-2.5 text-sm text-white focus:border-emerald-400 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full rounded-xl border border-white/15 bg-black/50 pl-10 pr-3.5 py-2.5 text-sm text-white focus:border-emerald-400 focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-500/35 bg-rose-950/40 p-3 text-xs text-rose-200">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          {info && (
            <div className="flex items-start gap-2 rounded-xl border border-emerald-500/35 bg-emerald-950/40 p-3 text-xs text-emerald-200">
              <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
              <span>{info}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 hover:bg-emerald-400 py-3 text-sm font-bold text-zinc-950 transition shadow-lg shadow-emerald-500/20 cursor-pointer"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{mode === 'signup' ? 'Create Owner Account' : 'Sign In to Admin'}</span>
          </button>

          {mode === 'login' && OFFICIAL_EMAIL && DEMO_PASSWORD && (
            <button
              type="button"
              onClick={() => {
                setEmail(OFFICIAL_EMAIL);
                setPassword(DEMO_PASSWORD);
              }}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 py-2.5 text-xs font-semibold text-emerald-300 transition cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>Fill Official Admin ({OFFICIAL_EMAIL})</span>
            </button>
          )}
        </form>

        {needsInitialSetup && (
          <button
            type="button"
            onClick={() => setMode(mode === 'signup' ? 'login' : 'signup')}
            className="mt-4 w-full text-center text-xs text-emerald-400 hover:underline cursor-pointer"
          >
            {mode === 'signup'
              ? 'Already created an account? Sign in instead'
              : 'Need to register first owner account?'}
          </button>
        )}
      </div>
    </div>
  );
}
