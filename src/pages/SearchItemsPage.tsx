import { useState } from 'react';
import { Cpu, Search } from 'lucide-react';
import { ItemMedia } from '../components/ItemMedia';
import type { AppRoute } from '../components/AppShell';
import type {
  CategoryRecord,
  ItemReport,
  ReportStatus,
  ReportType,
} from '../types';

interface SearchItemsPageProps {
  reports: ItemReport[];
  categories: CategoryRecord[];
  onNavigate: (route: AppRoute) => void;
}

export function SearchItemsPage({
  reports,
  categories,
  onNavigate,
}: SearchItemsPageProps) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | ReportType>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | ReportStatus>('all');

  const availableReports = reports.filter(
    (r) => r.verificationStatus !== 'rejected'
  );

  const filtered = availableReports.filter((r) => {
    if (typeFilter !== 'all' && r.type !== typeFilter) return false;
    if (categoryFilter !== 'all' && r.category !== categoryFilter) return false;
    if (statusFilter !== 'all' && r.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const hay =
        `${r.title} ${r.description} ${r.location} ${r.building} ${r.colorBrand} ${r.category}`.toLowerCase();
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
          <h2 className="text-xl font-bold text-slate-900">Search Campus Items</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Browse lost and found items reported across campus buildings and compare details.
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

      {/* Search & Filters */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search item name, building, color, or keyword..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-[#0f2557]"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'all' | ReportType)}
            className="md:col-span-2 px-3 py-2 text-xs border border-slate-300 rounded bg-white"
          >
            <option value="all">Lost &amp; Found</option>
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
          </select>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
          <span>
            Showing <strong className="text-slate-800">{filtered.length}</strong>{' '}
            available items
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

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg p-12 text-center space-y-2">
          <p className="text-sm font-medium text-slate-700">
            No items match your search criteria.
          </p>
          <p className="text-xs text-slate-500">
            Try clearing filters or submit a new Lost or Found report.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((rep) => (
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
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span
                      className={`font-semibold uppercase tracking-wider ${
                        rep.type === 'lost' ? 'text-red-700' : 'text-emerald-700'
                      }`}
                    >
                      {rep.type} · {rep.verificationStatus === 'verified' ? 'Verified' : 'Pending Review'}
                    </span>
                    <span className="font-mono text-slate-500 capitalize">
                      {rep.status}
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
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-slate-500 truncate">
                    Contact: {rep.contactPreference}
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate('ai-matching')}
                    className="inline-flex items-center gap-1 font-semibold text-[#0f2557] hover:underline shrink-0"
                  >
                    <Cpu className="w-3.5 h-3.5" />
                    Check Match
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
