import { useState } from 'react';
import { Cpu, Lock, Search, ShieldCheck } from 'lucide-react';
import { ClaimModal } from '../components/ClaimModal';
import { ItemMedia } from '../components/ItemMedia';
import type { AppRoute } from '../components/AppShell';
import type {
  CategoryRecord,
  ItemClaim,
  ItemReport,
  ReportStatus,
  UserProfile,
} from '../types';

interface SearchItemsPageProps {
  user: UserProfile;
  reports: ItemReport[];
  claims: ItemClaim[];
  categories: CategoryRecord[];
  onNavigate: (route: AppRoute) => void;
  onRefreshAll: () => Promise<void>;
}

export function SearchItemsPage({
  user,
  reports,
  claims,
  categories,
  onNavigate,
  onRefreshAll,
}: SearchItemsPageProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | ReportStatus>('all');
  const [claimingItem, setClaimingItem] = useState<ItemReport | null>(null);
  const [claimBanner, setClaimBanner] = useState<string | null>(null);

  // Regular users only browse verified/active Found items; private lost reports are never exposed publicly
  const availableFoundItems = reports.filter(
    (r) => r.type === 'found' && r.verificationStatus !== 'rejected'
  );

  const myLostReports = reports.filter(
    (r) => r.type === 'lost' && r.userId === user.id && r.status !== 'archived'
  );

  const filtered = availableFoundItems.filter((r) => {
    if (categoryFilter !== 'all' && r.category !== categoryFilter) return false;
    if (statusFilter !== 'all' && r.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const hay = `${r.title} ${r.category} ${r.building} ${r.location}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const activeCategoryNames = categories
    .filter((c) => c.active)
    .map((c) => c.name);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Browse Found Custody Items</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Found item descriptions and photos are masked to prevent false claims. Submit
            ownership proof on any candidate item for administrator review.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('ai-matching')}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0f2557] hover:bg-[#173475] rounded transition-colors self-start sm:self-auto whitespace-nowrap"
        >
          <Cpu className="w-3.5 h-3.5" />
          Open AI Matching Results
        </button>
      </div>

      <div className="bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 flex items-center gap-2.5 text-xs text-slate-700">
        <Lock className="w-4 h-4 text-[#0f2557] shrink-0" />
        <span>
          <strong>Privacy Protection Active:</strong> Other users&apos; lost item reports are
          completely hidden. View your own lost submissions in{' '}
          <button
            type="button"
            onClick={() => onNavigate('my-reports')}
            className="font-semibold text-[#0f2557] hover:underline"
          >
            My Reports
          </button>
          .
        </span>
      </div>

      {claimBanner && (
        <div className="p-3.5 rounded bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800">
          {claimBanner}
        </div>
      )}

      {/* Search & Filters */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-6 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search found item category or campus building..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-[#0f2557]"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="md:col-span-3 px-3 py-2 text-xs border border-slate-300 rounded bg-white"
          >
            <option value="all">All Categories</option>
            {activeCategoryNames.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | ReportStatus)}
            className="md:col-span-3 px-3 py-2 text-xs border border-slate-300 rounded bg-white"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending Claim</option>
            <option value="matched">Matched</option>
            <option value="resolved">Recovered</option>
          </select>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
          <span>
            Showing <strong className="text-slate-800 tabular-nums">{filtered.length}</strong>{' '}
            found custody item(s)
          </span>
          {(search || categoryFilter !== 'all' || statusFilter !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCategoryFilter('all');
                setStatusFilter('all');
              }}
              className="text-[#0f2557] font-semibold hover:underline"
            >
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg p-12 text-center space-y-2">
          <p className="text-sm font-medium text-slate-700">
            No found items match your filter criteria.
          </p>
          <p className="text-xs text-slate-500">
            Submit a private Lost Item report so the matching engine alerts you when a match arrives.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((rep) => {
            const isOwnSubmission = rep.userId === user.id;
            const masked = Boolean(rep.isMasked) && !isOwnSubmission;
            const myClaim = claims.find(
              (c) => c.foundReportId === rep.id && c.claimantUserId === user.id
            );

            return (
              <article
                key={rep.id}
                className="bg-white border border-slate-200 rounded-lg p-5 flex gap-4"
              >
                <ItemMedia
                  imageUrl={rep.imageUrl}
                  title={rep.title}
                  category={rep.category}
                  masked={masked}
                  className="w-24 h-24 rounded shrink-0"
                />
                <div className="min-w-0 flex-1 flex flex-col justify-between space-y-2">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-semibold uppercase tracking-wider text-emerald-700">
                        Found · {rep.verificationStatus === 'verified' ? 'Verified Custody' : 'Pending Review'}
                      </span>
                      <span className="font-mono text-slate-500 capitalize">
                        {rep.status}
                      </span>
                    </div>
                    <h3 className="mt-1 text-base font-semibold text-slate-900 truncate">
                      {rep.title}
                    </h3>
                    <p className="text-xs text-slate-500 truncate">
                      {rep.category} · {rep.building} ·{' '}
                      <span className="font-mono tabular-nums">{rep.dateOccurred}</span>
                    </p>
                    <p className="mt-1.5 text-xs text-slate-600 line-clamp-2">
                      {masked
                        ? 'Detailed marks, description, and uploaded photo are hidden until you verify ownership.'
                        : rep.description}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                    {isOwnSubmission ? (
                      <span className="text-slate-500 font-medium">
                        Submitted by you
                      </span>
                    ) : myClaim ? (
                      <span
                        className={`font-semibold capitalize ${
                          myClaim.status === 'approved'
                            ? 'text-emerald-700'
                            : myClaim.status === 'rejected'
                            ? 'text-red-600'
                            : 'text-amber-700'
                        }`}
                      >
                        Claim {myClaim.status}
                      </span>
                    ) : (
                      <span className="text-slate-500 truncate">
                        Campus Security Desk
                      </span>
                    )}

                    {!isOwnSubmission &&
                      rep.status !== 'resolved' &&
                      (!myClaim || myClaim.status === 'rejected') && (
                        <button
                          type="button"
                          onClick={() => {
                            setClaimBanner(null);
                            setClaimingItem(rep);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0f2557] hover:bg-[#173475] rounded transition-colors shrink-0"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                          Claim Ownership
                        </button>
                      )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {claimingItem && (
        <ClaimModal
          foundReport={claimingItem}
          myLostReports={myLostReports}
          onClose={() => setClaimingItem(null)}
          onClaimSubmitted={async () => {
            await onRefreshAll();
            setClaimBanner(
              'Ownership claim submitted securely. Campus Administration will compare your proof details and update status on your dashboard.'
            );
          }}
        />
      )}
    </div>
  );
}
