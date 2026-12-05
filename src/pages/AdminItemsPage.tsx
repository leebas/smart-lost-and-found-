import { useState } from 'react';
import { CheckCircle2, Search, Trash2, XCircle } from 'lucide-react';
import { api } from '../api/client';
import { ItemMedia } from '../components/ItemMedia';
import type {
  CategoryRecord,
  ItemReport,
  ReportStatus,
  ReportType,
  VerificationStatus,
} from '../types';

interface AdminItemsPageProps {
  itemType: ReportType;
  reports: ItemReport[];
  categories: CategoryRecord[];
  onRefreshAll: () => Promise<void>;
}

export function AdminItemsPage({
  itemType,
  reports,
  categories,
  onRefreshAll,
}: AdminItemsPageProps) {
  const [search, setSearch] = useState('');
  const [verificationFilter, setVerificationFilter] = useState<'all' | VerificationStatus>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | ReportStatus>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const [rejecting, setRejecting] = useState<ItemReport | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const typeReports = reports.filter((r) => r.type === itemType);

  const filtered = typeReports.filter((r) => {
    if (verificationFilter !== 'all' && r.verificationStatus !== verificationFilter) return false;
    if (statusFilter !== 'all' && r.status !== statusFilter) return false;
    if (categoryFilter !== 'all' && r.category !== categoryFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const hay =
        `${r.title} ${r.description} ${r.location} ${r.reporterName} ${r.reporterEmail}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const handleVerify = async (reportId: string) => {
    setBusyId(reportId);
    setError(null);
    setNotice(null);
    try {
      await api.verifyReport(reportId, 'verified');
      await onRefreshAll();
      setNotice(`Report ${reportId} verified successfully.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmReject = async () => {
    if (!rejecting) return;
    setBusyId(rejecting.id);
    setError(null);
    setNotice(null);
    try {
      await api.verifyReport(
        rejecting.id,
        'rejected',
        rejectReason.trim() || 'Rejected by administrator during review.'
      );
      await onRefreshAll();
      setNotice(`Report ${rejecting.id} rejected.`);
      setRejecting(null);
      setRejectReason('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Rejection failed.');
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
      setNotice(`Updated report ${reportId} recovery status to ${status}.`);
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

  const titleLabel = itemType === 'lost' ? 'All Lost Items' : 'All Found Items';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">{titleLabel}</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Verify or reject submitted {itemType} item reports, update recovery status, and manage custody records.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono">
          <span className="px-3 py-1.5 bg-white border border-slate-200 rounded">
            Total: <strong>{typeReports.length}</strong>
          </span>
          <span className="px-3 py-1.5 bg-amber-50 border border-amber-200 text-amber-800 rounded">
            Pending Review:{' '}
            <strong>
              {typeReports.filter((r) => r.verificationStatus === 'pending_review').length}
            </strong>
          </span>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-4 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search ${itemType} items, location, or reporter...`}
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-[#0f2557]"
          />
        </div>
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
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="md:col-span-3 px-3 py-2 text-xs border border-slate-300 rounded bg-white"
        >
          <option value="all">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.name}>
              {c.name}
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

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">Item</th>
                <th className="py-3 px-4">Category &amp; Location</th>
                <th className="py-3 px-4">Reporter</th>
                <th className="py-3 px-4">Verification</th>
                <th className="py-3 px-4">Recovery Status</th>
                <th className="py-3 px-4 text-right">Admin Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500">
                    No {itemType} item reports match your filter criteria.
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
                          className="w-11 h-11 rounded shrink-0"
                        />
                        <div className="min-w-0 max-w-[210px]">
                          <p className="font-semibold text-slate-900 truncate">
                            {rep.title}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {rep.colorBrand}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      <div className="font-medium text-slate-800">{rep.category}</div>
                      <div className="text-[11px] text-slate-500">
                        {rep.building} ·{' '}
                        <span className="font-mono">{rep.dateOccurred}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      <div>{rep.reporterName}</div>
                      <div className="text-[11px] font-mono text-slate-400">
                        {rep.isDemo ? 'Demo' : 'User'}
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
                          ? 'Pending Review'
                          : rep.verificationStatus === 'verified'
                          ? 'Verified'
                          : 'Rejected'}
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
                            onClick={() => handleVerify(rep.id)}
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
                            onClick={() => {
                              setRejecting(rep);
                              setRejectReason('');
                            }}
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

      {/* Reject Reason Modal */}
      {rejecting && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-lg w-full max-w-md p-6 space-y-4">
            <h3 className="text-lg font-bold text-slate-900">
              Reject {itemType === 'lost' ? 'Lost' : 'Found'} Report
            </h3>
            <p className="text-xs text-slate-600">
              Provide a clear reason for rejecting <strong>{rejecting.title}</strong>.
              The submitter will be notified.
            </p>
            <textarea
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g., Duplicate submission or insufficient item details"
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-[#0f2557]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejecting(null)}
                className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId === rejecting.id}
                onClick={handleConfirmReject}
                className="px-4 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded"
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
