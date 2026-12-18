import { useEffect, useState } from 'react';
import { KeyRound, Loader2, ShieldCheck } from 'lucide-react';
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
      setError('Password must be at least 8 characters');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setSaving(true);
    try {
      const { error: err } = await supabase.auth.updateUser({ password: newPassword });
      if (err) throw err;
      setNewPassword('');
      setConfirmPassword('');
      await onSaved('Admin password updated');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update password');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleUpdatePassword}
      className="admin-glass rounded-xl border border-white/[0.09] bg-[#19191b] p-5 space-y-3.5"
    >
      <div className="flex items-center gap-3">
        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-[#141415] text-[#2bb673]">
          <ShieldCheck className="w-4 h-4" strokeWidth={1.7} />
        </span>
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-[#ededed]">Account security</h3>
          <p className="text-xs text-[#85858b] mt-0.5 truncate">
            Signed in as <span className="font-mono-num text-[#ededed]">{email || 'admin@ilsa.in'}</span>
          </p>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="block text-xs text-[#a1a1a6] mb-1.5">New password</label>
          <input
            type="password"
            minLength={8}
            required
            placeholder="Minimum 8 characters"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="w-full h-10 rounded-lg border border-white/[0.1] bg-[#141415] px-3 text-sm text-[#ededed] focus:border-white/[0.28] focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs text-[#a1a1a6] mb-1.5">Confirm password</label>
          <input
            type="password"
            minLength={8}
            required
            placeholder="Re-enter password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-full h-10 rounded-lg border border-white/[0.1] bg-[#141415] px-3 text-sm text-[#ededed] focus:border-white/[0.28] focus:outline-none"
          />
        </div>
      </div>

      {error && <p className="text-xs text-[#e5484d]">{error}</p>}

      <div className="flex justify-end pt-2 border-t border-white/[0.06]">
        <button
          type="submit"
          disabled={saving}
          className="h-9 w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#ededed] hover:bg-white disabled:opacity-60 px-4 text-xs font-semibold text-[#111214] transition-colors cursor-pointer"
        >
          {saving ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.8} />
          ) : (
            <KeyRound className="w-3.5 h-3.5" strokeWidth={1.8} />
          )}
          <span>Update password</span>
        </button>
      </div>
    </form>
  );
}
