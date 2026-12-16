import { useEffect, useState } from 'react';
import { KeyRound, Loader2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface AccountSecurityCardProps {
  onSaved: (msg: string) => Promise<void>;
}

export function AccountSecurityCard({ onSaved }: AccountSecurityCardProps) {
  const [email, setEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setEmail(data.user?.email || '');
    });
  }, []);

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSaving(true);
    try {
      const { error: err } = await supabase.auth.updateUser({ password: newPassword });
      if (err) throw err;
      setNewPassword('');
      setConfirmPassword('');
      await onSaved('Admin password updated!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update password.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleUpdatePassword}
      className="rounded-3xl border border-white/10 bg-zinc-950/90 p-5 space-y-3.5"
    >
      <div>
        <h3 className="font-display font-bold text-white text-base">Admin Account Security</h3>
        <p className="text-xs text-zinc-400">
          Signed in as <span className="font-mono text-emerald-300">{email || 'admin@ilsa.in'}</span>
        </p>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2">
        <div>
          <label className="block text-[11px] font-semibold text-zinc-400 mb-1">New Password</label>
          <input
            type="password"
            minLength={8}
            required
            placeholder="Min 8 characters"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-sm text-white focus:border-emerald-400 focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
            Confirm Password
          </label>
          <input
            type="password"
            minLength={8}
            required
            placeholder="Re-enter password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-sm text-white focus:border-emerald-400 focus:outline-none"
          />
        </div>
      </div>

      {error && <p className="text-xs text-rose-300">{error}</p>}

      <button
        type="submit"
        disabled={saving}
        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/15 hover:bg-emerald-500/25 px-4 py-2 text-xs font-bold text-emerald-300 cursor-pointer"
      >
        {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <KeyRound className="w-3.5 h-3.5" />}
        <span>Update Admin Password</span>
      </button>
    </form>
  );
}
