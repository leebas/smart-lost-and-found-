import { useState, type FormEvent } from 'react';
import { ArrowLeft, KeyRound, ShieldCheck, UserCheck } from 'lucide-react';
import { api, setStoredToken } from '../api/client';
import type { UserProfile, UserRole } from '../types';

interface AuthPageProps {
  onSuccess: (user: UserProfile) => void;
  onBackToLanding: () => void;
}

export function AuthPage({ onSuccess, onBackToLanding }: AuthPageProps) {
  const [portalType, setPortalType] = useState<UserRole>('user');
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [department, setDepartment] = useState('Computer Science & Engineering');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePortalSwitch = (nextPortal: UserRole) => {
    setPortalType(nextPortal);
    setMode('login');
    setError(null);
    setEmail('');
    setPassword('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res =
        portalType === 'user' && mode === 'register'
          ? await api.register({ name, email, password, department })
          : await api.login(email, password, portalType);
      setStoredToken(res.token);
      onSuccess(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async (
    demoEmail: string,
    demoPassword: string,
    demoPortal: UserRole
  ) => {
    setError(null);
    setPortalType(demoPortal);
    setMode('login');
    setLoading(true);
    try {
      const res = await api.login(demoEmail, demoPassword, demoPortal);
      setStoredToken(res.token);
      onSuccess(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 grid grid-cols-1 lg:grid-cols-12">
      {/* Left Navy Info Panel */}
      <div className="lg:col-span-5 bg-[#0f2557] text-white p-8 sm:p-12 flex flex-col justify-between">
        <div>
          <button
            type="button"
            onClick={onBackToLanding}
            className="inline-flex items-center gap-2 text-xs font-medium text-slate-300 hover:text-white"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home Page
          </button>

          <div className="mt-10 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Role-Based Access Control
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold leading-snug">
              Smart Lost &amp; Found Matching System
            </h1>
            <p className="text-sm text-slate-200 leading-relaxed max-w-md">
              Select <strong>User Login</strong> to report lost or found items and track
              recovery, or select <strong>Admin Login</strong> for report verification,
              user management, and match approvals.
            </p>
          </div>
        </div>

        <div className="mt-10 space-y-3 pt-6 border-t border-white/15">
          <p className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
            Demo Credentials by Role
          </p>
          <div className="grid grid-cols-1 gap-2.5">
            <button
              type="button"
              disabled={loading}
              onClick={() =>
                handleDemoLogin('maya.lin@campus.edu', 'UserDemo2026!', 'user')
              }
              className="w-full text-left p-3.5 rounded bg-[#173475] hover:bg-[#1e40af] border border-white/15 transition-colors flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-sm font-semibold text-white">
                  <UserCheck className="w-4 h-4 text-slate-200 shrink-0" />
                  <span>User Demo · Maya Lin</span>
                </div>
                <p className="mt-0.5 text-xs text-slate-300 font-mono truncate">
                  maya.lin@campus.edu · Opens User Dashboard
                </p>
              </div>
              <span className="text-xs font-semibold text-white whitespace-nowrap">
                User Login →
              </span>
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={() =>
                handleDemoLogin('admin.vance@campus.edu', 'AdminDemo2026!', 'admin')
              }
              className="w-full text-left p-3.5 rounded bg-[#173475] hover:bg-[#1e40af] border border-white/15 transition-colors flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-sm font-semibold text-white">
                  <ShieldCheck className="w-4 h-4 text-slate-200 shrink-0" />
                  <span>Admin Demo · Elena Vance</span>
                </div>
                <p className="mt-0.5 text-xs text-slate-300 font-mono truncate">
                  admin.vance@campus.edu · Opens Admin Console
                </p>
              </div>
              <span className="text-xs font-semibold text-white whitespace-nowrap">
                Admin Login →
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Right Auth Form */}
      <div className="lg:col-span-7 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-lg p-8 space-y-6">
          {/* Separate Portal Selector: User Login vs Admin Login */}
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-2">
              Select Portal
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handlePortalSwitch('user')}
                className={`py-2.5 px-3 text-xs font-semibold rounded border transition-colors flex items-center justify-center gap-2 ${
                  portalType === 'user'
                    ? 'bg-[#0f2557] text-white border-[#0f2557]'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <UserCheck className="w-4 h-4" />
                User Login
              </button>
              <button
                type="button"
                onClick={() => handlePortalSwitch('admin')}
                className={`py-2.5 px-3 text-xs font-semibold rounded border transition-colors flex items-center justify-center gap-2 ${
                  portalType === 'admin'
                    ? 'bg-[#0f2557] text-white border-[#0f2557]'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
                Admin Login
              </button>
            </div>
          </div>

          {portalType === 'user' && (
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`py-2 text-xs font-semibold rounded transition-colors ${
                  mode === 'login'
                    ? 'bg-white text-[#0f2557] border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Existing User
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError(null);
                }}
                className={`py-2 text-xs font-semibold rounded transition-colors ${
                  mode === 'register'
                    ? 'bg-white text-[#0f2557] border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Register User
              </button>
            </div>
          )}

          <div>
            <h2 className="text-xl font-bold text-slate-900">
              {portalType === 'admin'
                ? 'Administrator Login'
                : mode === 'login'
                ? 'Student / Staff User Login'
                : 'New User Registration'}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              {portalType === 'admin'
                ? 'Restricted to verified administrators for report moderation, match approval, and user control.'
                : mode === 'login'
                ? 'Sign in to access My Dashboard, submit reports, and track item recovery.'
                : 'Creates a standard User account stored in the database.'}
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="p-3 rounded bg-red-50 border border-red-200 text-xs font-medium text-red-700"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {portalType === 'user' && mode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Rahul Sharma"
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-[#0f2557]"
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
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-[#0f2557]"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {portalType === 'admin' ? 'Administrator Email' : 'Email Address'}
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={
                  portalType === 'admin' ? 'admin.vance@campus.edu' : 'name@campus.edu'
                }
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-[#0f2557]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={
                  portalType === 'user' && mode === 'register'
                    ? 'Minimum 6 characters'
                    : 'Enter password'
                }
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-[#0f2557]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#0f2557] hover:bg-[#173475] disabled:opacity-60 rounded transition-colors inline-flex items-center justify-center gap-2"
            >
              <KeyRound className="w-4 h-4" />
              {loading
                ? 'Authenticating...'
                : portalType === 'admin'
                ? 'Sign In to Admin Console'
                : mode === 'login'
                ? 'Sign In to User Dashboard'
                : 'Register & Open User Dashboard'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
