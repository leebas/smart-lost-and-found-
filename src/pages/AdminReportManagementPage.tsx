import { useState } from 'react';
import {
  CheckCircle2,
  Database,
  Download,
  FileSpreadsheet,
  RefreshCw,
  Search,
  Trash2,
  XCircle,
} from 'lucide-react';
import { api } from '../api/client';
import { ItemMedia } from '../components/ItemMedia';
import type {
  ItemReport,
  ReportStatus,
  ReportType,
  SmartMatch,
  VerificationStatus,
} from '../types';

interface AdminReportManagementPageProps {
  reports: ItemReport[];
  matches: SmartMatch[];
  onRefreshAll: () => Promise<void>;
}

function downloadCsvFile(filename: string, header: string[], rows: string[][]) {
  const csvLines = [
    header.join(','),
    ...rows.map((cols) =>
      cols
        .map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`)
        .join(',')
    ),
  ];
  const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function AdminReportManagementPage({
  reports,
  matches,
  onRefreshAll,
}: AdminReportManagementPageProps) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | ReportType>('all');
  const [verificationFilter, setVerificationFilter] = useState<'all' | VerificationStatus>('all');
  const [originFilter, setOriginFilter] = useState<'all' | 'user' | 'demo'>('all');

  const [busyId, setBusyId] = useState<string | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const filtered = reports.filter((r) => {
    if (typeFilter !== 'all' && r.type !== typeFilter) return false;
    if (verificationFilter !== 'all' && r.verificationStatus !== verificationFilter) {
      return false;
    }
    if (originFilter === 'user' && r.isDemo) return false;
    if (originFilter === 'demo' && !r.isDemo) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const hay =
        `${r.id} ${r.title} ${r.category} ${r.building} ${r.reporterName} ${r.reporterEmail}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const handleVerify = async (reportId: string, status: VerificationStatus) => {
    setBusyId(reportId);
    setError(null);
    setNotice(null);
    try {
      await api.verifyReport(
        reportId,
        status,
        status === 'rejected' ? 'Rejected during report moderation review.' : undefined
      );
      await onRefreshAll();
      setNotice(`Report ${reportId} marked as ${status.replace('_', ' ')}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification update failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleStatusChange = async (reportId: string, status: ReportStatus) => {
    setBusyId(reportId);
    setError(null);
    setNotice(null);
    try {
      await api.updateReportStatusAdmin(reportId, status);
      await onRefreshAll();
      setNotice(`Updated report ${reportId} status to ${status}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Status update failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (reportId: string) => {
    setBusyId(reportId);
    setError(null);
    setNotice(null);
    try {
      await api.deleteReport(reportId);
      await onRefreshAll();
      setNotice(`Deleted report ${reportId}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleClearDemo = async () => {
    setBulkBusy(true);
    setError(null);
    setNotice(null);
    try {
      await api.clearDemoData();
      await onRefreshAll();
      setNotice('Demo dataset cleared. Only registered user records remain.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to clear demo data.');
    } finally {
      setBulkBusy(false);
    }
  };

  const handleRestoreDemo = async () => {
    setBulkBusy(true);
    setError(null);
    setNotice(null);
    try {
      await api.restoreDemoData();
      await onRefreshAll();
      setNotice('Demo dataset restored.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to restore demo data.');
    } finally {
      setBulkBusy(false);
    }
  };

  const exportInventoryReport = () => {
    const dateStamp = new Date().toISOString().slice(0, 10);
    downloadCsvFile(
      `system-inventory-report-${dateStamp}.csv`,
      [
        'Report ID',
        'Type',
        'Title',
        'Category',
        'Building',
        'Location',
        'Date Occurred',
        'Verification',
        'Recovery Status',
        'Reporter Name',
        'Reporter Email',
        'Origin',
      ],
      filtered.map((r) => [
        r.id,
        r.type,
        r.title,
        r.category,
        r.building,
        r.location,
        r.dateOccurred,
        r.verificationStatus,
        r.status,
        r.reporterName,
        r.reporterEmail,
        r.isDemo ? 'Demo' : 'User',
      ])
    );
    setNotice(`Generated inventory report CSV (${filtered.length} records).`);
  };

  const exportRecoveryReport = () => {
    const dateStamp = new Date().toISOString().slice(0, 10);
    const reportById = new Map(reports.map((r) => [r.id, r]));
    downloadCsvFile(
      `system-matches-recovery-report-${dateStamp}.csv`,
      [
        'Match ID',
        'Status',
        'Similarity %',
        'Lost Item',
        'Lost Reporter',
        'Found Item',
        'Found Reporter',
        'User Confirmation Requested',
        'Reviewed By',
      ],
      matches.map((m) => {
        const lost = reportById.get(m.lostReportId);
        const found = reportById.get(m.foundReportId);
        return [
          m.id,
          m.status,
          `${m.similarityScore}%`,
          lost?.title ?? m.lostReportId,
          lost?.reporterName ?? '-',
          found?.title ?? m.foundReportId,
          found?.reporterName ?? '-',
          m.userConfirmationRequested ? 'Yes' : 'No',
          m.reviewedBy ?? 'Unreviewed',
        ];
      })
    );
    setNotice(`Generated match & recovery report CSV (${matches.length} pairs).`);
  };

  const exportPendingQueueReport = () => {
    const dateStamp = new Date().toISOString().slice(0, 10);
    const pending = reports.filter((r) => r.verificationStatus === 'pending_review');
    downloadCsvFile(
      `pending-verification-queue-${dateStamp}.csv`,
      ['Report ID', 'Type', 'Title', 'Category', 'Location', 'Date', 'Reporter'],
      pending.map((r) => [
        r.id,
        r.type,
        r.title,
        r.category,
        r.location,
        r.dateOccurred,
        `${r.reporterName} (${r.reporterEmail})`,
      ])
    );
    setNotice(`Generated pending verification queue CSV (${pending.length} records).`);
  };

  const demoCount = reports.filter((r) => r.isDemo).length;
  const userCount = reports.filter((r) => !r.isDemo).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Report Management</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Moderate all campus lost and found records, generate downloadable system reports, and manage dataset state.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={bulkBusy || demoCount === 0}
            onClick={handleClearDemo}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-40 rounded"
          >
            <Database className="w-3.5 h-3.5" />
            Clear Demo Data
          </button>
          <button
            type="button"
            disabled={bulkBusy}
            onClick={handleRestoreDemo}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0f2557] hover:bg-[#173475] disabled:opacity-60 rounded"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Restore Demo Data
          </button>
        </div>
      </div>

      {/* Generate System Reports Section */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
        <div className="flex items-center gap-2">
          <FileSpreadsheet className="w-4 h-4 text-[#0f2557]" />
          <h3 className="text-sm font-semibold text-slate-900">
            Generate System Reports (CSV Export)
          </h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={exportInventoryReport}
            className="p-3.5 text-left border border-slate-200 hover:border-[#0f2557] rounded bg-slate-50 hover:bg-white transition-colors flex items-center justify-between gap-3"
          >
            <div>
              <p className="text-xs font-semibold text-slate-900">
                Filtered Inventory Report
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {filtered.length} matching lost/found records
              </p>
            </div>
            <Download className="w-4 h-4 text-[#0f2557] shrink-0" />
          </button>

          <button
            type="button"
            onClick={exportRecoveryReport}
            className="p-3.5 text-left border border-slate-200 hover:border-[#0f2557] rounded bg-slate-50 hover:bg-white transition-colors flex items-center justify-between gap-3"
          >
            <div>
              <p className="text-xs font-semibold text-slate-900">
                Matches &amp; Recovery Summary
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {matches.length} AI match evaluations
              </p>
            </div>
            <Download className="w-4 h-4 text-[#0f2557] shrink-0" />
          </button>

          <button
            type="button"
            onClick={exportPendingQueueReport}
            className="p-3.5 text-left border border-slate-200 hover:border-[#0f2557] rounded bg-slate-50 hover:bg-white transition-colors flex items-center justify-between gap-3"
          >
            <div>
              <p className="text-xs font-semibold text-slate-900">
                Pending Verification Queue
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {reports.filter((r) => r.verificationStatus === 'pending_review').length}{' '}
                awaiting review
              </p>
            </div>
            <Download className="w-4 h-4 text-[#0f2557] shrink-0" />
          </button>
        </div>
      </section>

      {/* Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-5 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by report ID, title, category, or reporter..."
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
          value={verificationFilter}
          onChange={(e) =>
            setVerificationFilter(e.target.value as 'all' | VerificationStatus)
          }
          className="md:col-span-3 px-3 py-2 text-xs border border-slate-300 rounded bg-white"
        >
          <option value="all">All Verification States</option>
          <option value="pending_review">Pending Verification</option>
          <option value="verified">Verified</option>
          <option value="rejected">Rejected</option>
        </select>
        <select
          value={originFilter}
          onChange={(e) =>
            setOriginFilter(e.target.value as 'all' | 'user' | 'demo')
          }
          className="md:col-span-2 px-3 py-2 text-xs border border-slate-300 rounded bg-white"
        >
          <option value="all">All ({reports.length})</option>
          <option value="user">User ({userCount})</option>
          <option value="demo">Demo ({demoCount})</option>
        </select>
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

      {/* Full Report Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">Item</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Reporter</th>
                <th className="py-3 px-4">Verification</th>
                <th className="py-3 px-4">Recovery Status</th>
                <th className="py-3 px-4 text-right">Moderation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500">
                    No reports match the selected filters.
                  </td>
                </tr>
              ) : (
                filtered.map((rep) => (
                  <tr key={rep.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <ItemMedia
                          imageUrl={rep.imageUrl}
                          title={rep.title}
                          category={rep.category}
                          className="w-10 h-10 rounded shrink-0"
                        />
                        <div className="min-w-0 max-w-[200px]">
                          <p className="font-semibold text-slate-900 truncate">
                            {rep.title}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {rep.category} · {rep.building}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`font-semibold uppercase text-[11px] ${
                          rep.type === 'lost' ? 'text-red-700' : 'text-emerald-700'
                        }`}
                      >
                        {rep.type}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      <div>{rep.reporterName}</div>
                      <div className="text-[11px] text-slate-400">
                        {rep.isDemo ? 'Demo' : 'Registered User'}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[11px] font-semibold border ${
                          rep.verificationStatus === 'verified'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : rep.verificationStatus === 'rejected'
                            ? 'bg-red-50 text-red-700 border-red-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}
                      >
                        {rep.verificationStatus === 'pending_review'
                          ? 'Pending'
                          : rep.verificationStatus}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <select
                        disabled={busyId === rep.id}
                        value={rep.status}
                        onChange={(e) =>
                          handleStatusChange(rep.id, e.target.value as ReportStatus)
                        }
                        className="px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                      >
                        <option value="pending">Pending</option>
                        <option value="matched">Matched</option>
                        <option value="resolved">Recovered</option>
                        <option value="archived">Archived</option>
                      </select>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {rep.verificationStatus !== 'verified' && (
                          <button
                            type="button"
                            disabled={busyId === rep.id}
                            onClick={() => handleVerify(rep.id, 'verified')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-white bg-[#0f2557] hover:bg-[#173475] rounded"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            Verify
                          </button>
                        )}
                        {rep.verificationStatus !== 'rejected' && (
                          <button
                            type="button"
                            disabled={busyId === rep.id}
                            onClick={() => handleVerify(rep.id, 'rejected')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-amber-800 border border-amber-200 hover:bg-amber-50 rounded"
                          >
                            <XCircle className="w-3 h-3" />
                            Reject
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={busyId === rep.id}
                          onClick={() => handleDelete(rep.id)}
                          className="inline-flex items-center gap-1 px-2 py-1 text-xs text-red-600 hover:bg-red-50 rounded"
                          title="Delete report"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
