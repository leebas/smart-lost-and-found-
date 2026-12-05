import {
  ArrowRight,
  Bell,
  CheckCircle2,
  Clock,
  Cpu,
  PackageCheck,
  PackageSearch,
  Search,
  Send,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { ItemMedia } from '../components/ItemMedia';
import type { AppRoute } from '../components/AppShell';
import type {
  ItemClaim,
  ItemReport,
  NotificationItem,
  SmartMatch,
  UserProfile,
} from '../types';

interface UserDashboardProps {
  user: UserProfile;
  reports: ItemReport[];
  matches: SmartMatch[];
  claims: ItemClaim[];
  notifications: NotificationItem[];
  onNavigate: (route: AppRoute) => void;
}

const VERIFICATION_LABEL: Record<ItemReport['verificationStatus'], string> = {
  pending_review: 'Awaiting Admin Verification',
  verified: 'Verified',
  rejected: 'Rejected',
};

export function UserDashboard({
  user,
  reports,
  matches,
  claims,
  notifications,
  onNavigate,
}: UserDashboardProps) {
  // Strictly scope personal reports and claims to the signed-in user
  const myReports = reports.filter((r) => r.userId === user.id);
  const myLostCount = myReports.filter((r) => r.type === 'lost').length;
  const myClaims = claims.filter((c) => c.claimantUserId === user.id);
  const myPendingClaimsCount = myClaims.filter((c) => c.status === 'pending').length;
  const myRecoveredCount = myReports.filter((r) => r.status === 'resolved').length;

  const myReportIds = new Set(myReports.map((r) => r.id));
  const myMatches = matches
    .filter(
      (m) => myReportIds.has(m.lostReportId) || myReportIds.has(m.foundReportId)
    )
    .sort((a, b) => b.similarityScore - a.similarityScore);

  const myPendingMatches = myMatches.filter((m) => m.status === 'potential');
  const myUnreadNotifications = notifications.filter((n) => !n.read);

  const reportById = new Map(reports.map((r) => [r.id, r]));

  return (
    <div className="space-y-6">
      {/* Personal Welcome Header */}
      <div className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0f2557]">
            My Private Workspace
          </p>
          <h2 className="text-xl font-bold text-slate-900 mt-0.5">
            Welcome back, {user.name}
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            {user.department} · Manage your private lost item reports, review masked AI
            matches, and track ownership claim statuses.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('report-lost')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0f2557] hover:bg-[#173475] rounded transition-colors whitespace-nowrap"
          >
            <PackageSearch className="w-3.5 h-3.5" />
            Report Lost Item
          </button>
          <button
            type="button"
            onClick={() => onNavigate('report-found')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded transition-colors whitespace-nowrap"
          >
            <PackageCheck className="w-3.5 h-3.5 text-[#0f2557]" />
            Report Found Item
          </button>
        </div>
      </div>

      {/* Personal Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">My Lost Reports</span>
            <PackageSearch className="w-4 h-4 text-[#0f2557]" />
          </div>
          <p className="mt-2.5 text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {myLostCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Private to you &amp; campus admin
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">My Ownership Claims</span>
            <ShieldCheck className="w-4 h-4 text-[#1e40af]" />
          </div>
          <p className="mt-2.5 text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {myClaims.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {myPendingClaimsCount} pending review
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              AI Matches For Me
            </span>
            <Cpu className="w-4 h-4 text-[#0f2557]" />
          </div>
          <p className="mt-2.5 text-2xl font-bold text-[#0f2557] font-mono tabular-nums">
            {myMatches.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {myPendingMatches.length} potential matches
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Recovered Items
            </span>
            <CheckCircle2 className="w-4 h-4 text-emerald-700" />
          </div>
          <p className="mt-2.5 text-2xl font-bold text-emerald-700 font-mono tabular-nums">
            {myRecoveredCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">Handover completed</p>
        </div>
      </div>

      {/* Main Two-Column User Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* My Submitted Reports (Strictly Own Reports Only) */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                My Submitted Reports
              </h3>
              <p className="text-xs text-slate-500">
                Only your own lost and found reports are accessible from your account
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('my-reports')}
              className="text-xs font-semibold text-[#0f2557] hover:underline whitespace-nowrap"
            >
              Manage My Reports →
            </button>
          </div>

          {myReports.length === 0 ? (
            <div className="py-10 text-center space-y-3 border border-dashed border-slate-200 rounded">
              <p className="text-sm text-slate-600">
                You have not submitted any lost or found reports yet.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('report-lost')}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#0f2557] rounded hover:bg-[#173475]"
              >
                Submit Your First Report
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {myReports.slice(0, 5).map((rep) => (
                <div key={rep.id} className="py-3.5 first:pt-0 last:pb-0 flex items-center gap-4">
                  <ItemMedia
                    imageUrl={rep.imageUrl}
                    title={rep.title}
                    category={rep.category}
                    className="w-14 h-12 rounded shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-[11px]">
                      <span
                        className={`font-semibold uppercase ${
                          rep.type === 'lost' ? 'text-red-700' : 'text-emerald-700'
                        }`}
                      >
                        {rep.type}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span
                        className={`font-medium ${
                          rep.verificationStatus === 'verified'
                            ? 'text-emerald-700'
                            : rep.verificationStatus === 'rejected'
                            ? 'text-red-600'
                            : 'text-amber-700'
                        }`}
                      >
                        {VERIFICATION_LABEL[rep.verificationStatus]}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-slate-900 truncate mt-0.5">
                      {rep.title}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {rep.building} ·{' '}
                      <span className="font-mono tabular-nums">{rep.dateOccurred}</span>
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-xs font-semibold capitalize text-slate-700">
                      {rep.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Quick Links + Notifications */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-[#0f2557] text-white rounded-lg p-6 space-y-4">
            <h3 className="text-base font-semibold">User Quick Links</h3>
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => onNavigate('search-items')}
                className="w-full py-2.5 px-4 text-xs font-semibold text-[#0f2557] bg-white hover:bg-slate-100 rounded transition-colors flex items-center justify-between"
              >
                <span className="inline-flex items-center gap-2">
                  <Search className="w-3.5 h-3.5" />
                  Browse Found Items &amp; Claim
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('ai-matching')}
                className="w-full py-2.5 px-4 text-xs font-semibold text-white bg-[#173475] hover:bg-[#1e40af] border border-white/15 rounded transition-colors flex items-center justify-between"
              >
                <span className="inline-flex items-center gap-2">
                  <Cpu className="w-3.5 h-3.5" />
                  View AI Matching Results
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('my-profile')}
                className="w-full py-2.5 px-4 text-xs font-semibold text-slate-200 border border-white/20 hover:bg-white/10 rounded transition-colors flex items-center justify-between"
              >
                <span>Update My Profile</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#0f2557]" />
                <h3 className="text-sm font-semibold text-slate-900">
                  Recent Notifications
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('notifications')}
                className="text-xs font-semibold text-[#0f2557] hover:underline"
              >
                View All ({myUnreadNotifications.length} unread)
              </button>
            </div>
            {notifications.length === 0 ? (
              <p className="text-xs text-slate-500 py-3">No notifications right now.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {notifications.slice(0, 3).map((n) => (
                  <div key={n.id} className="py-2.5 first:pt-0 last:pb-0">
                    <p className="text-xs font-semibold text-slate-900 truncate">
                      {n.title}
                    </p>
                    <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5">
                      {n.message}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* My Ownership Claim Status Tracker */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              My Ownership Claims Status
            </h3>
            <p className="text-xs text-slate-500">
              Track Pending, Approved, or Rejected decisions for your submitted proof-of-ownership claims
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('search-items')}
            className="text-xs font-semibold text-[#0f2557] hover:underline whitespace-nowrap"
          >
            Browse Found Items →
          </button>
        </div>

        {myClaims.length === 0 ? (
          <p className="text-xs text-slate-500 py-4">
            You have not submitted any ownership claims yet. When a match appears or you find
            a custody item, submit ownership proof to start verification.
          </p>
        ) : (
          <div className="divide-y divide-slate-200">
            {myClaims.map((claim) => {
              const found = reportById.get(claim.foundReportId);
              const linkedLost = claim.lostReportId
                ? reportById.get(claim.lostReportId)
                : undefined;

              return (
                <div
                  key={claim.id}
                  className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono text-slate-400">{claim.id}</span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span
                        className={`inline-flex items-center gap-1 font-semibold capitalize ${
                          claim.status === 'approved'
                            ? 'text-emerald-700'
                            : claim.status === 'rejected'
                            ? 'text-red-600'
                            : 'text-amber-700'
                        }`}
                      >
                        {claim.status === 'pending' && <Clock className="w-3.5 h-3.5" />}
                        {claim.status === 'approved' && (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        )}
                        {claim.status === 'rejected' && <XCircle className="w-3.5 h-3.5" />}
                        {claim.status}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span className="text-slate-500 font-mono tabular-nums">
                        {new Date(claim.createdAt).toLocaleDateString()}
                      </span>
                    </div>

                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {found ? `${found.title} (${found.building})` : `Found Item #${claim.foundReportId}`}
                      {linkedLost ? ` · Linked: ${linkedLost.title}` : ''}
                    </p>
                    <p className="text-xs text-slate-600 truncate">
                      Proof submitted: {claim.proofColorBrand} — {claim.proofIdentifyingMarks}
                    </p>
                    {claim.adminNotes && (
                      <p className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded px-3 py-1.5 mt-1">
                        <strong>Admin Decision Note:</strong> {claim.adminNotes}
                      </p>
                    )}
                  </div>

                  <div className="shrink-0">
                    <button
                      type="button"
                      onClick={() => onNavigate('ai-matching')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#0f2557] bg-slate-100 hover:bg-slate-200 rounded"
                    >
                      View Details
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Potential Matches Involving My Reports */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              AI Matches For Your Reports
            </h3>
            <p className="text-xs text-slate-500">
              Inspect candidate matches and submit ownership proof for admin review
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('ai-matching')}
            className="text-xs font-semibold text-[#0f2557] hover:underline whitespace-nowrap"
          >
            Open AI Matching Results →
          </button>
        </div>

        {myMatches.length === 0 ? (
          <p className="text-xs text-slate-500 py-4">
            No AI matches linked to your reports yet. Visit AI Matching Results to run a scan.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {myMatches.slice(0, 4).map((m) => {
              const lost = reportById.get(m.lostReportId);
              const found = reportById.get(m.foundReportId);
              if (!lost || !found) return null;
              const claim = myClaims.find((c) => c.foundReportId === found.id);
              return (
                <div
                  key={m.id}
                  className="p-4 border border-slate-200 rounded-lg flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#0f2557] tabular-nums">
                      {m.similarityScore}% Match ·{' '}
                      <span className="capitalize">{m.status}</span>
                    </p>
                    <p className="text-sm font-semibold text-slate-900 truncate mt-0.5">
                      {lost.title} ↔ {found.title}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5 truncate">
                      {claim
                        ? `Ownership claim: ${claim.status}`
                        : 'Submit ownership details to verify'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('ai-matching')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#0f2557] bg-slate-100 hover:bg-slate-200 rounded shrink-0"
                  >
                    <Send className="w-3 h-3" />
                    Inspect
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
