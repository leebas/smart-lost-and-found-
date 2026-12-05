import { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Cpu,
  RefreshCw,
  Send,
} from 'lucide-react';
import { api } from '../api/client';
import { ItemMedia } from '../components/ItemMedia';
import type { ItemReport, MatchStatus, SmartMatch, UserProfile } from '../types';

interface AiMatchingPageProps {
  user: UserProfile;
  reports: ItemReport[];
  matches: SmartMatch[];
  onRefreshAll: () => Promise<void>;
}

export function AiMatchingPage({
  user,
  reports,
  matches,
  onRefreshAll,
}: AiMatchingPageProps) {
  const [selectedReportId, setSelectedReportId] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'all' | MatchStatus>('all');
  const [scopeFilter, setScopeFilter] = useState<'mine' | 'all'>('mine');
  const [minScore, setMinScore] = useState<number>(0);
  const [notesByMatch, setNotesByMatch] = useState<Record<string, string>>({});

  const [runningMode, setRunningMode] = useState<'algorithmic' | 'gemini' | null>(null);
  const [requestingId, setRequestingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);

  const reportById = new Map(reports.map((r) => [r.id, r]));

  const myActiveReports = reports.filter(
    (r) => r.userId === user.id && r.status !== 'resolved' && r.status !== 'archived'
  );

  const handleRunMatching = async (mode: 'algorithmic' | 'gemini') => {
    setError(null);
    setBannerMsg(null);
    setRunningMode(mode);
    try {
      const res = await api.runAiMatching(selectedReportId || undefined, mode);
      await onRefreshAll();
      setBannerMsg(
        `${
          mode === 'gemini' ? 'Semantic check' : 'Matching algorithm'
        } evaluated active records and updated ${res.newlyEvaluated.length} candidate match(es).`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Matching execution failed.');
    } finally {
      setRunningMode(null);
    }
  };

  const handleRequestConfirm = async (matchId: string) => {
    setError(null);
    setBannerMsg(null);
    setRequestingId(matchId);
    try {
      const note = notesByMatch[matchId] || '';
      await api.requestMatchConfirmation(matchId, note);
      await onRefreshAll();
      setBannerMsg(
        'Match confirmation request sent to Campus Administration for verification and handover.'
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not send confirmation request.'
      );
    } finally {
      setRequestingId(null);
    }
  };

  const filteredMatches = [...matches]
    .filter((m) => {
      const lost = reportById.get(m.lostReportId);
      const found = reportById.get(m.foundReportId);
      if (!lost || !found) return false;

      if (scopeFilter === 'mine') {
        const isMine = lost.userId === user.id || found.userId === user.id;
        if (!isMine) return false;
      }

      if (statusFilter !== 'all' && m.status !== statusFilter) return false;
      if (m.similarityScore < minScore) return false;
      if (
        selectedReportId &&
        m.lostReportId !== selectedReportId &&
        m.foundReportId !== selectedReportId
      ) {
        return false;
      }
      return true;
    })
    .sort((a, b) => b.similarityScore - a.similarityScore);

  return (
    <div className="space-y-6">
      {/* Controls */}
      <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              AI Matching Results
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Compare your reports against campus found/lost items and send match confirmation requests to an administrator.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={selectedReportId}
              onChange={(e) => setSelectedReportId(e.target.value)}
              aria-label="Select specific report to match"
              className="px-3 py-2 text-xs font-medium bg-white border border-slate-300 rounded text-slate-700 max-w-xs"
            >
              <option value="">All My Active Reports</option>
              {myActiveReports.map((r) => (
                <option key={r.id} value={r.id}>
                  [{r.type.toUpperCase()}] {r.title}
                </option>
              ))}
            </select>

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
              {runningMode === 'algorithmic' ? 'Calculating...' : 'Run Matching Algorithm'}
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
              {runningMode === 'gemini' ? 'Checking...' : 'Run Semantic Check'}
            </button>
          </div>
        </div>

        {/* Filter Toolbar */}
        <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded">
              {(
                [
                  { id: 'mine', label: 'My Report Matches' },
                  { id: 'all', label: 'All Available Matches' },
                ] as const
              ).map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => setScopeFilter(o.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap ${
                    scopeFilter === o.id
                      ? 'bg-white text-[#0f2557] border border-slate-200'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded">
              {(['all', 'potential', 'confirmed', 'resolved', 'rejected'] as const).map(
                (st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`px-2.5 py-1 text-xs font-medium rounded capitalize whitespace-nowrap ${
                      statusFilter === st
                        ? 'bg-white text-[#0f2557] border border-slate-200'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {st}
                  </button>
                )
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-600">
            <label htmlFor="min-score-range" className="font-medium whitespace-nowrap">
              Minimum Match: <span className="font-mono tabular-nums font-bold">{minScore}%</span>
            </label>
            <input
              id="min-score-range"
              type="range"
              min={0}
              max={95}
              step={5}
              value={minScore}
              onChange={(e) => setMinScore(Number(e.target.value))}
              className="w-28 accent-[#0f2557]"
            />
          </div>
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

      {/* Match Results */}
      {filteredMatches.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg p-10 text-center space-y-2">
          <p className="text-sm font-medium text-slate-700">
            No matching pairs found for your current filter.
          </p>
          <p className="text-xs text-slate-500">
            Click Run Matching Algorithm above or switch to All Available Matches.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredMatches.map((match) => {
            const lost = reportById.get(match.lostReportId)!;
            const found = reportById.get(match.foundReportId)!;
            const canRequest =
              match.status === 'potential' &&
              (lost.userId === user.id || found.userId === user.id || match.isDemo);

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
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 text-amber-700 font-medium">
                            <Clock className="w-3 h-3" />
                            Confirmation Requested
                          </span>
                        </>
                      )}
                    </div>
                    <p className="text-sm font-medium text-slate-900">{match.aiSummary}</p>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="text-2xl font-bold text-[#0f2557] font-mono tabular-nums">
                      {match.similarityScore}%
                    </p>
                    <p className="text-[11px] text-slate-500">Match Percentage</p>
                  </div>
                </div>

                {/* Comparison Columns */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="flex gap-4">
                    <ItemMedia
                      imageUrl={lost.imageUrl}
                      title={lost.title}
                      category={lost.category}
                      className="w-24 h-24 rounded shrink-0"
                    />
                    <div className="min-w-0 space-y-1">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-red-700">
                        Lost Report
                      </p>
                      <h3 className="text-base font-semibold text-slate-900 truncate">
                        {lost.title}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {lost.category} · {lost.location} · {lost.dateOccurred}
                      </p>
                      <p className="text-xs text-slate-600 line-clamp-2 pt-1">
                        {lost.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-4 lg:border-l lg:border-slate-200 lg:pl-6">
                    <ItemMedia
                      imageUrl={found.imageUrl}
                      title={found.title}
                      category={found.category}
                      className="w-24 h-24 rounded shrink-0"
                    />
                    <div className="min-w-0 space-y-1">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
                        Found Report
                      </p>
                      <h3 className="text-base font-semibold text-slate-900 truncate">
                        {found.title}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {found.category} · {found.location} · {found.dateOccurred}
                      </p>
                      <p className="text-xs text-slate-600 line-clamp-2 pt-1">
                        {found.description}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Factor Breakdown & User Confirmation Request */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-4 border-t border-slate-200">
                  <div className="lg:col-span-5 space-y-2.5">
                    <p className="text-xs font-semibold text-slate-800">
                      Factor Breakdown
                    </p>
                    {[
                      { label: 'Item Name & Brand', val: match.breakdown.nameScore },
                      { label: 'Description & Marks', val: match.breakdown.descriptionScore },
                      { label: 'Category Match', val: match.breakdown.categoryScore },
                      { label: 'Location Match', val: match.breakdown.locationScore },
                      { label: 'Date Difference', val: match.breakdown.dateScore },
                    ].map((dim) => (
                      <div key={dim.label} className="flex items-center gap-3 text-xs">
                        <span className="w-36 text-slate-600 shrink-0">{dim.label}</span>
                        <div className="flex-1 h-2 bg-slate-100 rounded-sm overflow-hidden">
                          <div
                            className="h-full bg-[#0f2557]"
                            style={{ width: `${dim.val}%` }}
                          />
                        </div>
                        <span className="w-10 text-right font-mono tabular-nums font-medium text-slate-800">
                          {dim.val}%
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="lg:col-span-7 flex flex-col justify-between space-y-4">
                    <div>
                      <p className="text-xs font-semibold text-slate-800 mb-2">
                        Matching Reasons
                      </p>
                      <ul className="space-y-1 text-xs text-slate-600 list-disc pl-4">
                        {match.reasons.map((reason, idx) => (
                          <li key={idx}>{reason}</li>
                        ))}
                      </ul>
                    </div>

                    {match.status === 'confirmed' || match.status === 'resolved' ? (
                      <div className="p-3 rounded bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>
                          {match.status === 'resolved'
                            ? 'Recovery completed and marked resolved by administrator.'
                            : `Approved by administrator (${match.reviewedBy ?? 'Campus Security'}). Please visit the security/custody desk for handover.`}
                        </span>
                      </div>
                    ) : match.userConfirmationRequested ? (
                      <div className="p-3 rounded bg-amber-50 border border-amber-200 text-xs text-amber-800">
                        Confirmation request submitted by <strong>{match.requestedBy}</strong> — awaiting administrator review.
                      </div>
                    ) : canRequest ? (
                      <div className="flex flex-col sm:flex-row gap-2 pt-2">
                        <input
                          type="text"
                          value={notesByMatch[match.id] || ''}
                          onChange={(e) =>
                            setNotesByMatch((prev) => ({
                              ...prev,
                              [match.id]: e.target.value,
                            }))
                          }
                          placeholder="Optional ownership proof note for admin..."
                          className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-[#0f2557]"
                        />
                        <button
                          type="button"
                          disabled={requestingId === match.id}
                          onClick={() => handleRequestConfirm(match.id)}
                          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0f2557] hover:bg-[#173475] disabled:opacity-60 rounded transition-colors whitespace-nowrap"
                        >
                          <Send className="w-3.5 h-3.5" />
                          {requestingId === match.id
                            ? 'Sending...'
                            : 'Request Match Confirmation'}
                        </button>
                      </div>
                    ) : null}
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
