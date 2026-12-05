import { useState } from 'react';
import { Download } from 'lucide-react';
import {
  CategoryBreakdownChart,
  IntakeTrendChart,
  SimilarityDistributionChart,
} from '../components/AnalyticsCharts';
import type { ItemReport, SmartMatch } from '../types';

interface AnalyticsPageProps {
  reports: ItemReport[];
  matches: SmartMatch[];
}

export function AnalyticsPage({ reports, matches }: AnalyticsPageProps) {
  const [originFilter, setOriginFilter] = useState<'all' | 'user' | 'demo'>('all');

  const filteredReports = reports.filter((r) => {
    if (originFilter === 'user') return !r.isDemo;
    if (originFilter === 'demo') return r.isDemo;
    return true;
  });

  const filteredMatches = matches.filter((m) => {
    if (originFilter === 'user') return !m.isDemo;
    if (originFilter === 'demo') return m.isDemo;
    return true;
  });

  const avgSimilarity =
    filteredMatches.length > 0
      ? Math.round(
          filteredMatches.reduce((acc, m) => acc + m.similarityScore, 0) /
            filteredMatches.length
        )
      : 0;

  const resolvedCount = filteredReports.filter(
    (r) => r.status === 'resolved' || r.status === 'matched'
  ).length;
  const matchEfficiency =
    filteredReports.length > 0
      ? Math.round((resolvedCount / filteredReports.length) * 100)
      : 0;

  const buildingStats = Array.from(
    filteredReports.reduce((map, r) => {
      const current = map.get(r.building) ?? { building: r.building, lost: 0, found: 0 };
      if (r.type === 'lost') current.lost += 1;
      else current.found += 1;
      map.set(r.building, current);
      return map;
    }, new Map<string, { building: string; lost: number; found: number }>())
  )
    .map(([, val]) => ({ ...val, total: val.lost + val.found }))
    .sort((a, b) => b.total - a.total);

  const handleExportCsv = () => {
    const header = [
      'ID',
      'Type',
      'Title',
      'Category',
      'Building',
      'Location',
      'Date',
      'Status',
      'Origin',
      'Reporter',
    ];
    const rows = filteredReports.map((r) =>
      [
        r.id,
        r.type,
        `"${r.title.replace(/"/g, '""')}"`,
        `"${r.category}"`,
        `"${r.building}"`,
        `"${r.location.replace(/"/g, '""')}"`,
        r.dateOccurred,
        r.status,
        r.isDemo ? 'Demo Data' : 'User Record',
        `"${r.reporterName.replace(/"/g, '""')}"`,
      ].join(',')
    );
    const csv = [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `lost-found-report-${originFilter}-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Analytics &amp; Reports
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time statistics computed directly from database records.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-200 rounded">
            {(
              [
                { id: 'all', label: 'All Records' },
                { id: 'user', label: 'User Records' },
                { id: 'demo', label: 'Demo Data' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setOriginFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap ${
                  originFilter === tab.id
                    ? 'bg-white text-[#0f2557] border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0f2557] hover:bg-[#173475] rounded transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Summary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs font-medium text-slate-500">Match &amp; Resolution Rate</p>
          <p className="mt-2 text-2xl font-bold text-emerald-700 font-mono tabular-nums">
            {matchEfficiency}%
          </p>
          <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            {resolvedCount} of {filteredReports.length} reports matched or resolved
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs font-medium text-slate-500">Average Match Score</p>
          <p className="mt-2 text-2xl font-bold text-[#0f2557] font-mono tabular-nums">
            {avgSimilarity}%
          </p>
          <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            Across {filteredMatches.length} match records
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs font-medium text-slate-500">Total Reports Analyzed</p>
          <p className="mt-2 text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {filteredReports.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            {filteredReports.filter((r) => !r.isDemo).length} user ·{' '}
            {filteredReports.filter((r) => r.isDemo).length} demo
          </p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6">
          <IntakeTrendChart reports={filteredReports} matches={filteredMatches} />
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6 space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Match Score Distribution
            </h3>
            <p className="text-xs text-slate-500">
              Count of matches grouped by similarity percentage range
            </p>
          </div>
          <SimilarityDistributionChart matches={filteredMatches} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-6 space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Category Distribution
            </h3>
            <p className="text-xs text-slate-500">
              Navy indicates Lost reports; blue indicates Found reports
            </p>
          </div>
          <CategoryBreakdownChart reports={filteredReports} />
        </div>

        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-6 space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Reports by Location
            </h3>
            <p className="text-xs text-slate-500">
              Campus buildings ordered by report volume
            </p>
          </div>

          {buildingStats.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500">
              No building statistics available.
            </p>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="py-2">Building</th>
                  <th className="py-2 text-right">Lost</th>
                  <th className="py-2 text-right">Found</th>
                  <th className="py-2 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {buildingStats.map((b) => (
                  <tr key={b.building}>
                    <td className="py-2.5 font-medium text-slate-900">{b.building}</td>
                    <td className="py-2.5 text-right font-mono tabular-nums text-slate-600">
                      {b.lost}
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums text-[#1e40af]">
                      {b.found}
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums font-semibold text-slate-900">
                      {b.total}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
