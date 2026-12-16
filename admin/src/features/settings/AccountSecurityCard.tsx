import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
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
      className="rounded-xl border border-white/[0.08] bg-[#19191b] p-5 space-y-3.5"
    >
      <div>
        <h3 className="text-base font-medium text-[#ededed]">Account security</h3>
        <p className="text-xs text-[#85858b] mt-0.5">
          Signed in as <span className="font-mono-num text-[#ededed]">{email || 'admin@ilsa.in'}</span>
        </p>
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

      <button
        type="submit"
        disabled={saving}
        className="h-9 inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#232325] hover:bg-[#2b2b2e] px-4 text-xs font-medium text-[#ededed] transition-colors duration-150 cursor-pointer"
      >
        {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.5} />}
        <span>Update password</span>
      </button>
    </form>
  );
}
