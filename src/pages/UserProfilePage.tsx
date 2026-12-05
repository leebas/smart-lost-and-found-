import { useState, type FormEvent } from 'react';
import { CheckCircle2, KeyRound, Save, ShieldCheck, User } from 'lucide-react';
import { api } from '../api/client';
import type { ItemReport, UserProfile } from '../types';

interface UserProfilePageProps {
  user: UserProfile;
  reports: ItemReport[];
  onProfileUpdated: (user: UserProfile) => void;
}

export function UserProfilePage({
  user,
  reports,
  onProfileUpdated,
}: UserProfilePageProps) {
  const [name, setName] = useState(user.name);
  const [department, setDepartment] = useState(user.department);
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const myReports = reports.filter((r) => r.userId === user.id);
  const resolvedCount = myReports.filter((r) => r.status === 'resolved').length;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      const res = await api.updateProfile({
        name,
        department,
        ...(newPassword.trim() ? { password: newPassword.trim() } : {}),
      });
      onProfileUpdated(res.user);
      setNewPassword('');
      setMessage('Profile updated successfully.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-lg bg-[#0f2557] text-white flex items-center justify-center text-lg font-mono font-bold shrink-0">
            {user.avatarInitials}
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">{user.name}</h2>
            <p className="text-xs font-mono text-slate-500 mt-0.5">{user.email}</p>
            <div className="flex flex-wrap items-center gap-2 mt-2 text-[11px]">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-slate-100 text-slate-700 rounded font-semibold">
                <User className="w-3 h-3" />
                {user.role === 'admin' ? 'Administrator' : 'Standard User'}
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded font-semibold">
                <CheckCircle2 className="w-3 h-3" />
                {user.active ? 'Account Active' : 'Deactivated'}
              </span>
              <span className="text-slate-500">
                Joined {new Date(user.createdAt).toLocaleDateString()}
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 text-center shrink-0">
          <div className="px-4 py-2 bg-slate-50 border border-slate-200 rounded">
            <p className="text-lg font-bold font-mono text-[#0f2557]">{myReports.length}</p>
            <p className="text-[11px] text-slate-500">My Reports</p>
          </div>
          <div className="px-4 py-2 bg-slate-50 border border-slate-200 rounded">
            <p className="text-lg font-bold font-mono text-emerald-700">{resolvedCount}</p>
            <p className="text-[11px] text-slate-500">Recovered</p>
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-slate-200 pb-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Account Settings
            </h3>
            <p className="text-xs text-slate-500">
              Update your display name, academic department, or password
            </p>
          </div>
          <ShieldCheck className="w-5 h-5 text-[#0f2557]" />
        </div>

        {message && (
          <div className="p-3 rounded bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800">
            {message}
          </div>
        )}
        {error && (
          <div className="p-3 rounded bg-red-50 border border-red-200 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Full Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-[#0f2557]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Department
              </label>
              <input
                type="text"
                required
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-[#0f2557]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Registered Email (Read Only)
              </label>
              <input
                type="email"
                disabled
                value={user.email}
                className="w-full px-3 py-2 text-sm border border-slate-200 bg-slate-50 text-slate-500 rounded font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                New Password (Optional)
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Leave blank to keep current"
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-[#0f2557]"
                />
              </div>
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold text-white bg-[#0f2557] hover:bg-[#173475] disabled:opacity-60 rounded transition-colors"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Saving...' : 'Save Profile Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
