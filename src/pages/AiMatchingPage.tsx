import { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Cpu,
  Lock,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { api } from '../api/client';
import { ClaimModal } from '../components/ClaimModal';
import { ItemMedia } from '../components/ItemMedia';
import type {
  ItemClaim,
  ItemReport,
  MatchStatus,
  SmartMatch,
  UserProfile,
} from '../types';

interface AiMatchingPageProps {
  user: UserProfile;
  reports: ItemReport[];
  matches: SmartMatch[];
  claims: ItemClaim[];
  onRefreshAll: () => Promise<void>;
}

export function AiMatchingPage({
  user,
  reports,
  matches,
  claims,
  onRefreshAll,
}: AiMatchingPageProps) {
  const [selectedReportId, setSelectedReportId] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'all' | MatchStatus>('all');
  const [minScore, setMinScore] = useState<number>(0);

  const [runningMode, setRunningMode] = useState<'algorithmic' | 'gemini' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);
  const [claimTarget, setClaimTarget] = useState<{
    found: ItemReport;
    lostId: string;
    matchId: string;
  } | null>(null);

  const reportById = new Map(reports.map((r) => [r.id, r]));

  const myActiveReports = reports.filter(
    (r) => r.userId === user.id && r.status !== 'resolved' && r.status !== 'archived'
  );
  const myLostReports = reports.filter(
    (r) => r.type === 'lost' && r.userId === user.id && r.status !== 'archived'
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
        } evaluated your active reports and updated ${res.newlyEvaluated.length} candidate match(es).`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Matching execution failed.');
    } finally {
      setRunningMode(null);
    }
  };

  // Users strictly see matches involving their own reports
  const filteredMatches = [...matches]
    .filter((m) => {
      const lost = reportById.get(m.lostReportId);
      const found = reportById.get(m.foundReportId);
      if (!lost || !found) return false;

      const isMine = lost.userId === user.id || found.userId === user.id;
      if (!isMine) return false;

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
              Review candidate matches for your own reports. Counterpart details stay masked
              until you submit proof of ownership and an administrator approves your claim.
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
            No matching pairs found for your reports yet.
          </p>
          <p className="text-xs text-slate-500">
            Click Run Matching Algorithm above after submitting a lost or found report.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredMatches.map((match) => {
            const lost = reportById.get(match.lostReportId)!;
            const found = reportById.get(match.foundReportId)!;
            const foundIsMasked = Boolean(found.isMasked) && found.userId !== user.id;
            const lostIsMasked = Boolean(lost.isMasked) && lost.userId !== user.id;
            const existingClaim = claims.find(
              (c) =>
                c.foundReportId === found.id &&
                c.claimantUserId === user.id
            );
            const canSubmitClaim =
              lost.userId === user.id &&
              match.status !== 'rejected' &&
              match.status !== 'resolved' &&
              (!existingClaim || existingClaim.status === 'rejected');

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
                        Match Status: {match.status}
                      </span>
                      {existingClaim && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span
                            className={`inline-flex items-center gap-1 font-semibold capitalize ${
                              existingClaim.status === 'approved'
                                ? 'text-emerald-700'
                                : existingClaim.status === 'rejected'
                                ? 'text-red-600'
                                : 'text-amber-700'
                            }`}
                          >
                            {existingClaim.status === 'pending' && <Clock className="w-3 h-3" />}
                            {existingClaim.status === 'approved' && (
                              <CheckCircle2 className="w-3 h-3" />
                            )}
                            {existingClaim.status === 'rejected' && <XCircle className="w-3 h-3" />}
                            Claim {existingClaim.status}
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
                      masked={lostIsMasked}
                      className="w-24 h-24 rounded shrink-0"
                    />
                    <div className="min-w-0 space-y-1">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-red-700">
                        {lost.userId === user.id ? 'Your Lost Report' : 'Lost Report'}
                      </p>
                      <h3 className="text-base font-semibold text-slate-900 truncate">
                        {lost.title}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {lost.category} · {lost.location} ·{' '}
                        <span className="font-mono tabular-nums">{lost.dateOccurred}</span>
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
                      masked={foundIsMasked}
                      className="w-24 h-24 rounded shrink-0"
                    />
                    <div className="min-w-0 space-y-1">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 flex items-center gap-1.5">
                        <span>{found.userId === user.id ? 'Your Found Report' : 'Found Custody Item'}</span>
                        {foundIsMasked && <Lock className="w-3 h-3 text-slate-500" />}
                      </p>
                      <h3 className="text-base font-semibold text-slate-900 truncate">
                        {found.title}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {found.category} · {found.building} ·{' '}
                        <span className="font-mono tabular-nums">{found.dateOccurred}</span>
                      </p>
                      <p className="text-xs text-slate-600 line-clamp-2 pt-1">
                        {foundIsMasked
                          ? 'Original finder description and uploaded photo are protected until an administrator verifies your ownership claim.'
                          : found.description}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Factor Breakdown & Ownership Claim Action */}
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
                        Matching Signals
                      </p>
                      <ul className="space-y-1 text-xs text-slate-600 list-disc pl-4">
                        {match.reasons.map((reason, idx) => (
                          <li key={idx}>{reason}</li>
                        ))}
                      </ul>
                    </div>

                    {existingClaim && existingClaim.status === 'approved' ? (
                      <div className="p-3.5 rounded bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 space-y-1">
                        <p className="font-semibold flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          Ownership Claim Approved
                          {existingClaim.reviewedBy ? ` by ${existingClaim.reviewedBy}` : ''}
                        </p>
                        {existingClaim.adminNotes && (
                          <p className="text-emerald-700">{existingClaim.adminNotes}</p>
                        )}
                      </div>
                    ) : existingClaim && existingClaim.status === 'pending' ? (
                      <div className="p-3.5 rounded bg-amber-50 border border-amber-200 text-xs text-amber-800 space-y-1">
                        <p className="font-semibold flex items-center gap-1.5">
                          <Clock className="w-4 h-4 shrink-0" />
                          Ownership Proof Submitted — Pending Administrator Review
                        </p>
                        <p className="text-amber-700">
                          Submitted proof: {existingClaim.proofColorBrand} ·{' '}
                          {existingClaim.proofIdentifyingMarks}
                        </p>
                      </div>
                    ) : match.status === 'confirmed' || match.status === 'resolved' ? (
                      <div className="p-3 rounded bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>
                          {match.status === 'resolved'
                            ? 'Recovery completed and marked resolved by administrator.'
                            : `Approved by administrator (${match.reviewedBy ?? 'Campus Security'}). Please visit the security desk for handover.`}
                        </span>
                      </div>
                    ) : canSubmitClaim ? (
                      <div className="pt-2 flex flex-wrap items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded p-3.5">
                        <div className="text-xs text-slate-600">
                          {existingClaim?.status === 'rejected' ? (
                            <span className="text-red-700 font-medium">
                              Previous claim was rejected
                              {existingClaim.adminNotes
                                ? ` (${existingClaim.adminNotes})`
                                : ''}
                              . You may submit stronger ownership details.
                            </span>
                          ) : (
                            <span>
                              Think this custody item belongs to you? Provide additional identifying
                              proof to verify ownership.
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setBannerMsg(null);
                            setClaimTarget({
                              found,
                              lostId: lost.id,
                              matchId: match.id,
                            });
                          }}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0f2557] hover:bg-[#173475] rounded transition-colors whitespace-nowrap"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                          Submit Ownership Claim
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

      {claimTarget && (
        <ClaimModal
          foundReport={claimTarget.found}
          myLostReports={myLostReports}
          defaultLostReportId={claimTarget.lostId}
          defaultMatchId={claimTarget.matchId}
          onClose={() => setClaimTarget(null)}
          onClaimSubmitted={async () => {
            await onRefreshAll();
            setBannerMsg(
              'Ownership claim and identifying proof submitted. You can track Pending / Approved / Rejected status on your dashboard.'
            );
          }}
        />
      )}
    </div>
  );
}
