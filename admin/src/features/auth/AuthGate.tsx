import { useEffect, useState } from 'react';
import { AlertCircle, KeyRound, Loader2 } from 'lucide-react';
import { checkHasAnyAdmin, signInAdmin, signUpInitialOwner } from '../../services/authService';

const OFFICIAL_EMAIL =
  (import.meta.env.VITE_ADMIN_OFFICIAL_EMAIL as string | undefined)?.trim() || '';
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
            'Account created. Confirm your email address, then sign in to activate owner access.'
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
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (checkingSetup) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#141415]">
        <Loader2 className="w-5 h-5 animate-spin text-[#85858b]" strokeWidth={1.5} />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#141415] px-4 py-10">
      <div className="w-full max-w-sm rounded-2xl border border-white/[0.08] bg-[#19191b] p-6">
        <div className="mb-6">
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="flex h-7 w-7 items-center justify-center rounded-md border border-white/[0.12] bg-[#232325] text-[#ededed]"
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <rect x="1" y="2" width="12" height="10" rx="1" stroke="currentColor" strokeWidth="1.25" />
                <line x1="7" y1="2" x2="7" y2="12" stroke="currentColor" strokeWidth="1.25" />
                <circle cx="7" cy="7" r="2" stroke="#2bb673" strokeWidth="1.25" />
              </svg>
            </span>
            <span className="text-sm font-medium text-[#ededed]">ILSA Turf Admin</span>
          </div>

          <h1 className="mt-5 text-xl font-medium tracking-[-0.02em] text-[#ededed]">
            {mode === 'signup' ? 'Owner setup' : 'Sign in'}
          </h1>
          <p className="mt-1 text-xs text-[#85858b]">
            {mode === 'signup'
              ? 'Register the initial owner account for Ima Lairembi Sports Arena'
              : 'Manage bookings, hourly slots, rates, and WhatsApp confirmations'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === 'signup' && (
            <div>
              <label className="block text-xs text-[#a1a1a6] mb-1.5">Owner name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Full name"
                className="w-full h-10 rounded-lg border border-white/[0.1] bg-[#141415] px-3 text-sm text-[#ededed] focus:border-white/[0.28] focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="block text-xs text-[#a1a1a6] mb-1.5">Official email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={OFFICIAL_EMAIL || 'admin@ilsa.in'}
              className="w-full h-10 rounded-lg border border-white/[0.1] bg-[#141415] px-3 text-sm text-[#ededed] focus:border-white/[0.28] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs text-[#a1a1a6] mb-1.5">Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="w-full h-10 rounded-lg border border-white/[0.1] bg-[#141415] px-3 text-sm text-[#ededed] focus:border-white/[0.28] focus:outline-none"
            />
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-[#e5484d]/30 bg-[#e5484d]/10 p-3 text-xs text-[#f3a6a8]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#e5484d]" strokeWidth={1.5} />
              <span>{error}</span>
            </div>
          )}

          {info && (
            <div className="rounded-lg border border-white/[0.1] bg-[#232325] p-3 text-xs text-[#ededed]">
              {info}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full h-10 items-center justify-center gap-2 rounded-lg bg-[#ededee] hover:bg-white text-sm font-medium text-[#141415] transition-colors duration-150 cursor-pointer"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />}
            <span>{mode === 'signup' ? 'Create owner account' : 'Sign in'}</span>
          </button>

          {mode === 'login' && OFFICIAL_EMAIL && DEMO_PASSWORD && (
            <button
              type="button"
              onClick={() => {
                setEmail(OFFICIAL_EMAIL);
                setPassword(DEMO_PASSWORD);
              }}
              className="flex w-full h-9 items-center justify-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#232325] hover:bg-[#2b2b2e] text-xs font-medium text-[#a1a1a6] hover:text-[#ededed] transition-colors duration-150 cursor-pointer"
            >
              <KeyRound className="w-4 h-4 text-[#85858b]" strokeWidth={1.5} />
              <span>Fill official account ({OFFICIAL_EMAIL})</span>
            </button>
          )}
        </form>

        {needsInitialSetup && (
          <button
            type="button"
            onClick={() => setMode(mode === 'signup' ? 'login' : 'signup')}
            className="mt-4 w-full text-center text-xs text-[#a1a1a6] hover:text-[#ededed] cursor-pointer"
          >
            {mode === 'signup' ? 'Already have an account? Sign in' : 'Create initial owner account'}
          </button>
        )}
      </div>
    </div>
  );
}
