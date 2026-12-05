import { useState } from 'react';
import {
  CheckCircle2,
  Cpu,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { api } from '../api/client';
import { ItemMedia } from '../components/ItemMedia';
import type { ItemReport, MatchStatus, SmartMatch } from '../types';

interface AdminMatchVerificationPageProps {
  reports: ItemReport[];
  matches: SmartMatch[];
  onRefreshAll: () => Promise<void>;
}

export function AdminMatchVerificationPage({
  reports,
  matches,
  onRefreshAll,
}: AdminMatchVerificationPageProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | 'requests' | MatchStatus>('all');
  const [runningMode, setRunningMode] = useState<'algorithmic' | 'gemini' | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);

  const reportById = new Map(reports.map((r) => [r.id, r]));

  const handleRunMatching = async (mode: 'algorithmic' | 'gemini') => {
    setError(null);
    setBannerMsg(null);
    setRunningMode(mode);
    try {
      const res = await api.runAiMatching(undefined, mode);
      await onRefreshAll();
      setBannerMsg(
        `${
          mode === 'gemini' ? 'Gemini AI verification' : 'Similarity algorithm'
        } evaluated active inventory and updated ${res.newlyEvaluated.length} match(es).`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Matching run failed.');
    } finally {
      setRunningMode(null);
    }
  };

  const handleMatchAction = async (matchId: string, status: MatchStatus) => {
    setError(null);
    setBannerMsg(null);
    setUpdatingId(matchId);
    try {
      await api.updateMatchStatus(matchId, status);
      await onRefreshAll();
      setBannerMsg(`Match ${matchId} updated to ${status.toUpperCase()}.`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not update match status.'
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const requestCount = matches.filter(
    (m) => m.status === 'potential' && m.userConfirmationRequested
  ).length;

  const filteredMatches = [...matches]
    .filter((m) => {
      if (statusFilter === 'requests') {
        return m.status === 'potential' && Boolean(m.userConfirmationRequested);
      }
      if (statusFilter !== 'all' && m.status !== statusFilter) return false;
      return reportById.has(m.lostReportId) && reportById.has(m.foundReportId);
    })
    .sort((a, b) => {
      if (a.userConfirmationRequested && !b.userConfirmationRequested) return -1;
      if (!a.userConfirmationRequested && b.userConfirmationRequested) return 1;
      return b.similarityScore - a.similarityScore;
    });

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Match Verification &amp; Approval
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Review AI-generated matches and user confirmation requests. Approve valid matches, reject false positives, or mark recovered handovers resolved.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={runningMode !== null}
              onClick={() => handleRunMatching('algorithmic')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0f2557] hover:bg-[#173475] disabled:opacity-60 rounded transition-colors whitespace-nowrap"
            >
              {runningMode === 'algorithmic' ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Cpu className="w-3.5 h-3.5" />
              )}
              Run System-Wide Matching
            </button>

            <button
              type="button"
              disabled={runningMode !== null}
              onClick={() => handleRunMatching('gemini')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#0f2557] bg-slate-100 border border-slate-300 hover:bg-slate-200 disabled:opacity-60 rounded transition-colors whitespace-nowrap"
            >
              {runningMode === 'gemini' ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Cpu className="w-3.5 h-3.5" />
              )}
              Run Semantic AI Check
            </button>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded">
            {(
              [
                { id: 'all', label: 'All Matches' },
                { id: 'requests', label: `User Requests (${requestCount})` },
                { id: 'potential', label: 'Potential' },
                { id: 'confirmed', label: 'Approved' },
                { id: 'resolved', label: 'Recovered' },
                { id: 'rejected', label: 'Rejected' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap ${
                  statusFilter === tab.id
                    ? 'bg-white text-[#0f2557] border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <span className="text-xs font-mono text-slate-500">
            Showing {filteredMatches.length} of {matches.length} matches
          </span>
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
      {bannerMsg && (
        <div className="p-3.5 rounded bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800">
          {bannerMsg}
        </div>
      )}

      {filteredMatches.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg p-10 text-center text-sm text-slate-600">
          No match pairs match this filter.
        </div>
      ) : (
        <div className="space-y-4">
          {filteredMatches.map((match) => {
            const lost = reportById.get(match.lostReportId)!;
            const found = reportById.get(match.foundReportId)!;

            return (
              <article
                key={match.id}
                className="bg-white border border-slate-200 rounded-lg p-6 space-y-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono">{match.id}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`font-semibold capitalize ${
                          match.status === 'resolved' || match.status === 'confirmed'
                            ? 'text-emerald-700'
                            : match.status === 'rejected'
                            ? 'text-red-600'
                            : 'text-[#0f2557]'
                        }`}
                      >
                        Status: {match.status}
                      </span>
                      {match.userConfirmationRequested && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-amber-50 border border-amber-200 text-amber-800 rounded font-semibold">
                          <UserCheck className="w-3 h-3" />
                          User Confirmation Requested
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-medium text-slate-900">{match.aiSummary}</p>
                    {match.userConfirmationRequested && match.userConfirmationNote && (
                      <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded px-3 py-1.5 mt-1">
                        <strong>Request from {match.requestedBy}:</strong>{' '}
                        {match.userConfirmationNote}
                      </p>
                    )}
                  </div>

                  <div className="text-right shrink-0">
                    <p className="text-2xl font-bold text-[#0f2557] font-mono tabular-nums">
                      {match.similarityScore}%
                    </p>
                    <p className="text-[11px] text-slate-500">Match Score</p>
                  </div>
                </div>

                {/* Comparison Columns */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="flex gap-4">
                    <ItemMedia
                      imageUrl={lost.imageUrl}
                      title={lost.title}
                      category={lost.category}
                      className="w-20 h-20 rounded shrink-0"
                    />
                    <div className="min-w-0 space-y-1">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-red-700">
                        Lost · {lost.reporterName} ({lost.reporterEmail})
                      </p>
                      <h3 className="text-sm font-semibold text-slate-900 truncate">
                        {lost.title}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {lost.category} · {lost.location} · {lost.dateOccurred}
                      </p>
                      <p className="text-xs text-slate-600 line-clamp-2">
                        {lost.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-4 lg:border-l lg:border-slate-200 lg:pl-6">
                    <ItemMedia
                      imageUrl={found.imageUrl}
                      title={found.title}
                      category={found.category}
                      className="w-20 h-20 rounded shrink-0"
                    />
                    <div className="min-w-0 space-y-1">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
                        Found · {found.reporterName} ({found.reporterEmail})
                      </p>
                      <h3 className="text-sm font-semibold text-slate-900 truncate">
                        {found.title}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {found.category} · {found.location} · {found.dateOccurred}
                      </p>
                      <p className="text-xs text-slate-600 line-clamp-2">
                        {found.description}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Admin Decision Controls */}
                <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-slate-500">
                    Breakdown: Name {match.breakdown.nameScore}% · Desc{' '}
                    {match.breakdown.descriptionScore}% · Cat{' '}
                    {match.breakdown.categoryScore}% · Loc{' '}
                    {match.breakdown.locationScore}% · Date {match.breakdown.dateScore}%
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {match.status === 'potential' && (
                      <>
                        <button
                          type="button"
                          disabled={updatingId === match.id}
                          onClick={() => handleMatchAction(match.id, 'confirmed')}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0f2557] hover:bg-[#173475] rounded transition-colors"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                          Approve Match
                        </button>
                        <button
                          type="button"
                          disabled={updatingId === match.id}
                          onClick={() => handleMatchAction(match.id, 'rejected')}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-red-700 bg-white border border-red-200 hover:bg-red-50 rounded transition-colors"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Reject Match
                        </button>
                      </>
                    )}
                    {match.status === 'confirmed' && (
                      <button
                        type="button"
                        disabled={updatingId === match.id}
                        onClick={() => handleMatchAction(match.id, 'resolved')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded transition-colors"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Update Recovered Status (Resolved)
                      </button>
                    )}
                    {match.reviewedBy && (
                      <span className="text-[11px] text-slate-400">
                        Reviewed by {match.reviewedBy}
                      </span>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
