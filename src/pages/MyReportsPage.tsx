import { useState, type FormEvent } from 'react';
import { Cpu, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { api } from '../api/client';
import { ItemMedia } from '../components/ItemMedia';
import type { AppRoute } from '../components/AppShell';
import type {
  CategoryRecord,
  ItemCategory,
  ItemClaim,
  ItemReport,
  ReportStatus,
  ReportType,
  UserProfile,
} from '../types';

interface MyReportsPageProps {
  user: UserProfile;
  reports: ItemReport[];
  claims: ItemClaim[];
  categories: CategoryRecord[];
  onRefreshAll: () => Promise<void>;
  onNavigate: (route: AppRoute) => void;
}

const VERIFICATION_STYLES: Record<
  ItemReport['verificationStatus'],
  { label: string; cls: string }
> = {
  verified: {
    label: 'Verified by Admin',
    cls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  pending_review: {
    label: 'Pending Admin Verification',
    cls: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  rejected: {
    label: 'Rejected by Admin',
    cls: 'bg-red-50 text-red-700 border-red-200',
  },
};

export function MyReportsPage({
  user,
  reports,
  claims,
  categories,
  onRefreshAll,
  onNavigate,
}: MyReportsPageProps) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | ReportType>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | ReportStatus>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const [editing, setEditing] = useState<ItemReport | null>(null);
  const [deleting, setDeleting] = useState<ItemReport | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Strictly scoped to the logged-in user's own submitted reports
  const myReports = reports.filter((r) => r.userId === user.id);

  const filtered = myReports.filter((r) => {
    if (typeFilter !== 'all' && r.type !== typeFilter) return false;
    if (statusFilter !== 'all' && r.status !== statusFilter) return false;
    if (categoryFilter !== 'all' && r.category !== categoryFilter) return false;

    if (search.trim()) {
      const q = search.toLowerCase();
      const hay = `${r.title} ${r.description} ${r.location} ${r.colorBrand}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const activeCategoryNames = categories
    .filter((c) => c.active)
    .map((c) => c.name);

  const handleSaveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setBusy(true);
    setError(null);
    try {
      await api.updateReport(editing.id, {
        title: editing.title,
        category: editing.category,
        location: editing.location,
        building: editing.building,
        dateOccurred: editing.dateOccurred,
        colorBrand: editing.colorBrand,
        identifyingMarks: editing.identifyingMarks,
        description: editing.description,
      });
      await onRefreshAll();
      setEditing(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleting) return;
    setBusy(true);
    setError(null);
    try {
      await api.deleteReport(deleting.id);
      await onRefreshAll();
      setDeleting(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">My Private Reports</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Your lost item descriptions and uploaded images are private to you and campus administrators. Manage your submissions and linked claim status here.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('report-lost')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0f2557] hover:bg-[#173475] rounded transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Report Lost
          </button>
          <button
            type="button"
            onClick={() => onNavigate('report-found')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Report Found
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search your report title, location, or brand..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-[#0f2557]"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'all' | ReportType)}
            className="md:col-span-2 px-3 py-2 text-xs border border-slate-300 rounded bg-white"
          >
            <option value="all">All Types</option>
            <option value="lost">Lost Only</option>
            <option value="found">Found Only</option>
          </select>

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
            className="md:col-span-2 px-3 py-2 text-xs border border-slate-300 rounded bg-white"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="matched">Matched</option>
            <option value="resolved">Recovered</option>
            <option value="archived">Archived</option>
          </select>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-500">
          <span>
            Showing <strong className="text-slate-800">{filtered.length}</strong> of{' '}
            {myReports.length} personal reports
          </span>
          {(search || typeFilter !== 'all' || categoryFilter !== 'all' || statusFilter !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setTypeFilter('all');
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

      {error && (
        <div
          role="alert"
          className="p-3.5 rounded bg-red-50 border border-red-200 text-xs font-medium text-red-700"
        >
          {error}
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg p-12 text-center space-y-3">
          <p className="text-sm font-medium text-slate-700">
            {myReports.length === 0
              ? 'You have not submitted any reports yet.'
              : 'No personal reports match your current filters.'}
          </p>
          <button
            type="button"
            onClick={() => onNavigate('report-lost')}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#0f2557] hover:bg-[#173475] rounded"
          >
            Report a Lost Item
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((rep) => {
            const verStyle = VERIFICATION_STYLES[rep.verificationStatus];
            return (
              <article
                key={rep.id}
                className="bg-white border border-slate-200 rounded-lg p-5 flex gap-4"
              >
                <ItemMedia
                  imageUrl={rep.imageUrl}
                  title={rep.title}
                  category={rep.category}
                  className="w-24 h-24 rounded shrink-0"
                />
                <div className="min-w-0 flex-1 flex flex-col justify-between space-y-2">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span
                        className={`font-semibold uppercase tracking-wider ${
                          rep.type === 'lost' ? 'text-red-700' : 'text-emerald-700'
                        }`}
                      >
                        {rep.type} · {rep.isDemo ? 'Demo' : 'User Record'}
                      </span>
                      <span className="font-mono text-slate-600 capitalize">
                        Recovery: {rep.status}
                      </span>
                    </div>
                    <h3 className="mt-1 text-base font-semibold text-slate-900 truncate">
                      {rep.title}
                    </h3>
                    <p className="text-xs text-slate-500 truncate">
                      {rep.category} · {rep.location} · {rep.dateOccurred}
                    </p>
                    <p className="mt-1.5 text-xs text-slate-600 line-clamp-2">
                      {rep.description}
                    </p>

                    <div className="mt-2 space-y-1">
                      <span
                        className={`inline-block px-2 py-0.5 text-[11px] font-medium border rounded ${verStyle.cls}`}
                      >
                        {verStyle.label}
                      </span>
                      {claims
                        .filter((c) => c.lostReportId === rep.id)
                        .slice(0, 1)
                        .map((linkedClaim) => (
                          <p
                            key={linkedClaim.id}
                            className={`text-[11px] font-semibold capitalize ${
                              linkedClaim.status === 'approved'
                                ? 'text-emerald-700'
                                : linkedClaim.status === 'rejected'
                                ? 'text-red-600'
                                : 'text-amber-700'
                            }`}
                          >
                            Ownership Claim Status: {linkedClaim.status}
                          </p>
                        ))}
                      {rep.verificationStatus === 'rejected' && rep.rejectionReason && (
                        <p className="mt-1 text-[11px] text-red-600">
                          Reason: {rep.rejectionReason}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onNavigate('ai-matching')}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#0f2557] hover:underline"
                    >
                      <Cpu className="w-3.5 h-3.5" />
                      Check AI Matches
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setEditing({ ...rep })}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded"
                      >
                        <Pencil className="w-3 h-3" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleting(rep)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50 rounded"
                      >
                        <Trash2 className="w-3 h-3" />
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Edit Modal (item details only — status/verification managed by Admin) */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-lg w-full max-w-lg p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                Edit Report ({editing.type.toUpperCase()})
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Title
                </label>
                <input
                  type="text"
                  required
                  value={editing.title}
                  onChange={(e) =>
                    setEditing({ ...editing, title: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Category
                  </label>
                  <select
                    value={editing.category}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        category: e.target.value as ItemCategory,
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded bg-white"
                  >
                    {activeCategoryNames.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Date
                  </label>
                  <input
                    type="date"
                    required
                    value={editing.dateOccurred}
                    onChange={(e) =>
                      setEditing({ ...editing, dateOccurred: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Location
                </label>
                <input
                  type="text"
                  required
                  value={editing.location}
                  onChange={(e) =>
                    setEditing({ ...editing, location: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  required
                  value={editing.description}
                  onChange={(e) =>
                    setEditing({ ...editing, description: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#0f2557] hover:bg-[#173475] rounded"
                >
                  {busy ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleting && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-lg w-full max-w-md p-6 space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Delete Report?</h3>
            <p className="text-sm text-slate-600">
              Are you sure you want to delete <strong>{deleting.title}</strong> and
              its linked match records?
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleting(null)}
                className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleConfirmDelete}
                className="px-4 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded"
              >
                {busy ? 'Deleting...' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
