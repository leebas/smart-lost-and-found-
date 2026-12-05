import { useEffect, useState } from 'react';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  CheckSquare,
  Database,
  RefreshCw,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { api } from '../api/client';
import { IntakeTrendChart } from '../components/AnalyticsCharts';
import type { AppRoute } from '../components/AppShell';
import type {
  ActivityLog,
  ItemClaim,
  ItemReport,
  SmartMatch,
  UserProfile,
} from '../types';

interface AdminOverviewPageProps {
  user: UserProfile;
  reports: ItemReport[];
  matches: SmartMatch[];
  claims: ItemClaim[];
  activities: ActivityLog[];
  onRefreshAll: () => Promise<void>;
  onNavigate: (route: AppRoute) => void;
}

export function AdminOverviewPage({
  reports,
  matches,
  claims,
  activities,
  onRefreshAll,
  onNavigate,
}: AdminOverviewPageProps) {
  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadUsers = () => {
    api
      .getAdminUsers()
      .then((res) => setUsersList(res.users))
      .catch(() => {
        // handled elsewhere
      });
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const totalLost = reports.filter((r) => r.type === 'lost').length;
  const totalFound = reports.filter((r) => r.type === 'found').length;
  const pendingVerifications = reports.filter(
    (r) => r.verificationStatus === 'pending_review'
  );
  const pendingClaims = claims.filter((c) => c.status === 'pending');
  const confirmationRequests = matches.filter(
    (m) => m.status === 'potential' && m.userConfirmationRequested
  );
  const resolvedCount = reports.filter(
    (r) => r.status === 'resolved' || r.status === 'matched'
  ).length;
  const recoveryRate =
    reports.length > 0 ? Math.round((resolvedCount / reports.length) * 100) : 0;

  const activeUsersCount = usersList.filter((u) => u.active).length;
  const demoCount = reports.filter((r) => r.isDemo).length;
  const reportById = new Map(reports.map((r) => [r.id, r]));

  const handleQuickVerify = async (reportId: string) => {
    setBusy(true);
    setError(null);
    try {
      await api.verifyReport(reportId, 'verified');
      await onRefreshAll();
      setNotice(`Verified report ${reportId}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleClearDemo = async () => {
    setBusy(true);
    setError(null);
    try {
      await api.clearDemoData();
      await onRefreshAll();
      loadUsers();
      setNotice('Demo dataset cleared. Only registered user records remain.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to clear demo data.');
    } finally {
      setBusy(false);
    }
  };

  const handleRestoreDemo = async () => {
    setBusy(true);
    setError(null);
    try {
      await api.restoreDemoData();
      await onRefreshAll();
      loadUsers();
      setNotice('Demo dataset restored.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to restore demo data.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Executive Header */}
      <div className="bg-[#0f2557] text-white rounded-lg p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-300 uppercase tracking-wider">
            <ShieldCheck className="w-4 h-4" />
            Administrator Operations Console
          </div>
          <h2 className="text-xl font-bold">System Overview &amp; Verification Queue</h2>
          <p className="text-xs text-slate-300 font-mono tabular-nums">
            {totalLost} Lost · {totalFound} Found · {matches.length} Matches ·{' '}
            {usersList.length} Accounts
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            disabled={busy || demoCount === 0}
            onClick={handleClearDemo}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-white/10 hover:bg-white/20 disabled:opacity-40 rounded transition-colors whitespace-nowrap"
          >
            <Database className="w-3.5 h-3.5" />
            Clear Demo Data
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={handleRestoreDemo}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#0f2557] bg-white hover:bg-slate-100 rounded transition-colors whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Restore Demo Data
          </button>
        </div>
      </div>

      {notice && (
        <div className="p-3.5 rounded bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800">
          {notice}
        </div>
      )}
      {error && (
        <div className="p-3.5 rounded bg-red-50 border border-red-200 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      {/* System-Wide Admin KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Registered Users</span>
            <Users className="w-4 h-4 text-[#0f2557]" />
          </div>
          <p className="mt-2.5 text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {usersList.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            {activeUsersCount} active · {usersList.length - activeUsersCount} inactive
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Pending Verifications
            </span>
            <CheckCircle2 className="w-4 h-4 text-amber-600" />
          </div>
          <p className="mt-2.5 text-2xl font-bold text-amber-700 font-mono tabular-nums">
            {pendingVerifications.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Reports awaiting admin review
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Claims &amp; Match Queue
            </span>
            <CheckSquare className="w-4 h-4 text-[#1e40af]" />
          </div>
          <p className="mt-2.5 text-2xl font-bold text-[#0f2557] font-mono tabular-nums">
            {pendingClaims.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            pending claims · {confirmationRequests.length} match requests
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              System Recovery Rate
            </span>
            <Activity className="w-4 h-4 text-emerald-700" />
          </div>
          <p className="mt-2.5 text-2xl font-bold text-emerald-700 font-mono tabular-nums">
            {recoveryRate}%
          </p>
          <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            {resolvedCount} of {reports.length} reports matched/resolved
          </p>
        </div>
      </div>

      {/* Charts & Admin Shortcuts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-lg p-6">
          <IntakeTrendChart reports={reports} matches={matches} />
        </div>

        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-6 flex flex-col justify-between space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Administration Workflows
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Jump directly to moderation, user controls, categories, and audit logs.
            </p>
          </div>
          <div className="space-y-2">
            {(
              [
                { route: 'admin-users', label: 'Manage User Accounts' },
                { route: 'admin-lost', label: 'Verify Lost Item Reports' },
                { route: 'admin-found', label: 'Verify Found Item Reports' },
                { route: 'admin-matches', label: 'Verify Claims & AI Matches' },
                { route: 'admin-categories', label: 'Manage Item Categories' },
                { route: 'admin-reports', label: 'Generate System Reports' },
              ] as const
            ).map((btn) => (
              <button
                key={btn.route}
                type="button"
                onClick={() => onNavigate(btn.route)}
                className="w-full px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded flex items-center justify-between"
              >
                <span>{btn.label}</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#0f2557]" />
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Pending Report Verification & Match Confirmation Queues */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Reports Awaiting Verification
              </h3>
              <p className="text-xs text-slate-500">
                Newly submitted reports requiring admin verification
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('admin-lost')}
              className="text-xs font-semibold text-[#0f2557] hover:underline"
            >
              Review All →
            </button>
          </div>

          {pendingVerifications.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center border border-dashed border-slate-200 rounded">
              All submitted reports have been verified.
            </p>
          ) : (
            <div className="divide-y divide-slate-200">
              {pendingVerifications.slice(0, 5).map((rep) => (
                <div
                  key={rep.id}
                  className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 truncate">
                      [{rep.type.toUpperCase()}] {rep.title}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {rep.reporterName} · {rep.building} · {rep.dateOccurred}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleQuickVerify(rep.id)}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-[#0f2557] hover:bg-[#173475] rounded shrink-0"
                  >
                    Verify
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Recent System Activity Logs
              </h3>
              <p className="text-xs text-slate-500">
                Latest actions across users and administrators
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('admin-logs')}
              className="text-xs font-semibold text-[#0f2557] hover:underline"
            >
              Full Audit Log →
            </button>
          </div>

          <div className="divide-y divide-slate-200">
            {activities.slice(0, 5).map((act) => {
              const related = reportById.get(act.targetTitle);
              return (
                <div key={act.id} className="py-2.5 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-900 truncate">
                      {act.actorName}{' '}
                      <span className="text-[11px] font-normal text-slate-500 uppercase">
                        ({act.actorRole})
                      </span>
                    </span>
                    <span className="font-mono text-[11px] text-slate-400 shrink-0">
                      {new Date(act.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 truncate">
                    {act.action}:{' '}
                    <span className="font-medium text-slate-800">
                      {related?.title ?? act.targetTitle}
                    </span>
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
