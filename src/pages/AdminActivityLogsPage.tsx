import { useState } from 'react';
import { Activity, Download, Search } from 'lucide-react';
import type { ActivityLog, ItemReport, UserRole } from '../types';

interface AdminActivityLogsPageProps {
  activities: ActivityLog[];
  reports: ItemReport[];
}

export function AdminActivityLogsPage({
  activities,
  reports,
}: AdminActivityLogsPageProps) {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [targetFilter, setTargetFilter] = useState<
    'all' | ActivityLog['targetType']
  >('all');

  const reportById = new Map(reports.map((r) => [r.id, r]));

  const filtered = activities.filter((a) => {
    if (roleFilter !== 'all' && a.actorRole !== roleFilter) return false;
    if (targetFilter !== 'all' && a.targetType !== targetFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const targetTitle = reportById.get(a.targetTitle)?.title ?? a.targetTitle;
      const hay = `${a.actorName} ${a.action} ${targetTitle} ${a.targetType}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const handleExportLogs = () => {
    const header = ['Timestamp', 'Actor', 'Role', 'Action', 'Target Type', 'Target'];
    const rows = filtered.map((a) => {
      const targetTitle = reportById.get(a.targetTitle)?.title ?? a.targetTitle;
      return [
        a.createdAt,
        a.actorName,
        a.actorRole,
        a.action,
        a.targetType,
        targetTitle,
      ]
        .map((c) => `"${String(c).replace(/"/g, '""')}"`)
        .join(',');
    });
    const csv = [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `system-activity-logs-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">System Activity Logs</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Chronological audit trail of user submissions, match evaluations, verification decisions, and configuration changes.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportLogs}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0f2557] hover:bg-[#173475] rounded transition-colors self-start sm:self-auto whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5" />
          Export Audit Log CSV
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-6 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by actor name, action, or target item..."
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-[#0f2557]"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value as 'all' | UserRole)}
          className="md:col-span-3 px-3 py-2 text-xs border border-slate-300 rounded bg-white"
        >
          <option value="all">All Actor Roles</option>
          <option value="user">User Actions</option>
          <option value="admin">Admin Actions</option>
        </select>
        <select
          value={targetFilter}
          onChange={(e) =>
            setTargetFilter(e.target.value as 'all' | ActivityLog['targetType'])
          }
          className="md:col-span-3 px-3 py-2 text-xs border border-slate-300 rounded bg-white"
        >
          <option value="all">All Event Targets</option>
          <option value="lost">Lost Reports</option>
          <option value="found">Found Reports</option>
          <option value="match">AI Matches</option>
          <option value="user">User Accounts</option>
          <option value="category">Categories</option>
        </select>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Actor</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Action</th>
                <th className="py-3 px-4">Target</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-500">
                    <Activity className="w-5 h-5 text-slate-300 mx-auto mb-2" />
                    No system activity logs match your filters.
                  </td>
                </tr>
              ) : (
                filtered.map((act) => {
                  const targetLabel =
                    reportById.get(act.targetTitle)?.title ?? act.targetTitle;
                  return (
                    <tr key={act.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                        {new Date(act.createdAt).toLocaleString()}
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        {act.actorName}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-block px-2 py-0.5 rounded font-semibold uppercase text-[11px] ${
                            act.actorRole === 'admin'
                              ? 'bg-[#0f2557]/10 text-[#0f2557]'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {act.actorRole}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-700">{act.action}</td>
                      <td className="py-3 px-4 text-slate-800">
                        <span className="font-mono text-[11px] uppercase text-slate-400 mr-2">
                          [{act.targetType}]
                        </span>
                        <span className="font-medium">{targetLabel}</span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
