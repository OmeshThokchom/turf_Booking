import { useEffect, useState } from 'react';
import { AlertCircle, CalendarClock, KeyRound, Loader2, ShieldCheck, Smartphone } from 'lucide-react';
import { checkHasAnyAdmin, signInAdmin, signUpInitialOwner } from '../../services/authService';
import { IlsaLogo } from '../../components/ui/IlsaLogo';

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
      <div className="min-h-screen flex items-center justify-center bg-[#111214]">
        <Loader2 className="w-5 h-5 animate-spin text-[#85858b]" strokeWidth={1.5} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#111214] lg:grid lg:grid-cols-12">
      {/* Desktop Left Arena Operations Panel */}
      <div className="hidden lg:flex lg:col-span-6 xl:col-span-7 flex-col justify-between border-r border-white/[0.07] bg-[#0c0d0f] p-12 xl:p-16 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-28 -bottom-28 h-96 w-96 rounded-full border border-[#2bb673]/15"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -bottom-12 h-64 w-64 rounded-full border border-[#2bb673]/10"
        />

        <div className="flex items-center gap-3">
          <IlsaLogo variant="mark" className="h-11 w-11 shrink-0" />
          <span className="font-mono-num text-[11px] uppercase tracking-[0.18em] text-[#7c7e86]">
            ILSA Operations Desk
          </span>
        </div>

        <div className="max-w-lg space-y-6">
          <h1 className="text-3xl xl:text-4xl font-semibold tracking-[-0.03em] text-white leading-tight">
            Ima Lairembi Sport Arena command center.
          </h1>
          <p className="text-sm text-[#8e9098] leading-relaxed">
            Approve online matchday bookings, manage 30-minute turf blocks, log walk-ins, and
            track arena collections in real time across desktop and Android.
          </p>

          <div className="grid grid-cols-3 gap-3 pt-2">
            {[
              { Icon: CalendarClock, title: '30-min grid', sub: 'Live slot & walk-in board' },
              { Icon: ShieldCheck, title: 'Supabase RLS', sub: 'Role-protected owner desk' },
              { Icon: Smartphone, title: 'Android + Web', sub: 'Synced across devices' },
            ].map(({ Icon, title, sub }) => (
              <div
                key={title}
                className="rounded-xl border border-white/[0.07] bg-[#141518] p-3.5 space-y-1.5"
              >
                <Icon className="w-4 h-4 text-[#2bb673]" strokeWidth={1.6} />
                <p className="text-xs font-medium text-[#ededed]">{title}</p>
                <p className="text-[11px] text-[#74767e] leading-snug">{sub}</p>
              </div>
            ))}
          </div>
        </div>

        <p className="font-mono-num text-[11px] text-[#696a70]">
          Mayang Imphal Bazar Maning, Manipur 795132
        </p>
      </div>

      {/* Right / Mobile Sign-In Form */}
      <div className="min-h-screen lg:min-h-0 lg:col-span-6 xl:col-span-5 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-sm rounded-2xl border border-white/[0.08] bg-[#16171a] p-6 sm:p-7">
          <div className="mb-6">
            <div className="lg:hidden mb-4">
              <IlsaLogo variant="mark" className="h-10 w-10 shrink-0" />
            </div>

            <h2 className="text-xl font-semibold tracking-[-0.02em] text-white">
              {mode === 'signup' ? 'Owner setup' : 'Admin sign in'}
            </h2>
            <p className="mt-1 text-xs text-[#85858b]">
              {mode === 'signup'
                ? 'Register the initial owner account for Ima Lairembi Sport Arena'
                : 'Sign in with your authorized arena credentials'}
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
                  className="w-full h-10 rounded-lg border border-white/[0.1] bg-[#111214] px-3 text-sm text-[#ededed] focus:border-white/[0.28] focus:outline-none"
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
                className="w-full h-10 rounded-lg border border-white/[0.1] bg-[#111214] px-3 text-sm text-[#ededed] focus:border-white/[0.28] focus:outline-none"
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
                className="w-full h-10 rounded-lg border border-white/[0.1] bg-[#111214] px-3 text-sm text-[#ededed] focus:border-white/[0.28] focus:outline-none"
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
              className="flex w-full h-10 items-center justify-center gap-2 rounded-lg bg-[#ededee] hover:bg-white text-sm font-medium text-[#111214] transition-colors cursor-pointer"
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
                className="flex w-full h-9 items-center justify-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#202226] hover:bg-[#282b30] text-xs font-medium text-[#a1a1a6] hover:text-white transition-colors cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5 text-[#85858b]" strokeWidth={1.5} />
                <span>Fill official account ({OFFICIAL_EMAIL})</span>
              </button>
            )}

            {needsInitialSetup && (
              <button
                type="button"
                onClick={() => setMode(mode === 'signup' ? 'login' : 'signup')}
                className="w-full text-center text-xs text-[#85858b] hover:text-[#ededed] pt-1 cursor-pointer"
              >
                {mode === 'signup'
                  ? 'Already registered? Sign in instead'
                  : 'First time? Create owner account'}
              </button>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}
