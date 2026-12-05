import { useState, type FormEvent } from 'react';
import { ShieldCheck, X } from 'lucide-react';
import { api } from '../api/client';
import type { ItemReport } from '../types';

interface ClaimModalProps {
  foundReport: ItemReport | null;
  myLostReports: ItemReport[];
  defaultLostReportId?: string;
  defaultMatchId?: string;
  onClose: () => void;
  onClaimSubmitted: () => Promise<void>;
}

export function ClaimModal({
  foundReport,
  myLostReports,
  defaultLostReportId = '',
  defaultMatchId = '',
  onClose,
  onClaimSubmitted,
}: ClaimModalProps) {
  const [lostReportId, setLostReportId] = useState(defaultLostReportId);
  const [proofColorBrand, setProofColorBrand] = useState('');
  const [proofIdentifyingMarks, setProofIdentifyingMarks] = useState('');
  const [proofDescription, setProofDescription] = useState('');
  const [proofLocationDetails, setProofLocationDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!foundReport) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await api.createClaim({
        foundReportId: foundReport.id,
        ...(lostReportId ? { lostReportId } : {}),
        ...(defaultMatchId ? { matchId: defaultMatchId } : {}),
        proofColorBrand,
        proofIdentifyingMarks,
        proofDescription,
        ...(proofLocationDetails.trim()
          ? { proofLocationDetails: proofLocationDetails.trim() }
          : {}),
      });
      await onClaimSubmitted();
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to submit ownership claim.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="claim-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-lg w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-[#0f2557]" />
            <div>
              <h3 id="claim-modal-title" className="text-base font-bold text-slate-900">
                Submit Ownership Claim
              </h3>
              <p className="text-xs text-slate-500">
                {foundReport.category} · {foundReport.building} · Found{' '}
                <span className="font-mono tabular-nums">{foundReport.dateOccurred}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close claim dialog"
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="p-3.5 rounded bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed">
            To prevent false claims, the found item&apos;s photo, exact room, and full
            description remain hidden. Enter specific identifying details from memory so a
            campus administrator can verify ownership.
          </div>

          {error && (
            <div
              role="alert"
              className="p-3 rounded bg-red-50 border border-red-200 text-xs font-medium text-red-700"
            >
              {error}
            </div>
          )}

          {myLostReports.length > 0 && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Link Your Lost Item Report (Optional)
              </label>
              <select
                value={lostReportId}
                onChange={(e) => setLostReportId(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded bg-white focus:outline-none focus:ring-2 focus:ring-[#0f2557]"
              >
                <option value="">No linked lost report</option>
                {myLostReports.map((rep) => (
                  <option key={rep.id} value={rep.id}>
                    {rep.title} ({rep.dateOccurred})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Exact Color, Brand &amp; Model *
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={proofColorBrand}
              onChange={(e) => setProofColorBrand(e.target.value)}
              placeholder="e.g., Matte Black Samsung Galaxy A54 / Navy Wildcraft"
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-[#0f2557]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Unique Identifying Marks, Stickers, or Serial Clues *
            </label>
            <input
              type="text"
              required
              minLength={3}
              value={proofIdentifyingMarks}
              onChange={(e) => setProofIdentifyingMarks(e.target.value)}
              placeholder="e.g., Scratch near left hinge, blue college sticker, lockscreen wallpaper"
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-[#0f2557]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Contents &amp; Additional Ownership Proof *
            </label>
            <textarea
              required
              minLength={8}
              rows={3}
              value={proofDescription}
              onChange={(e) => setProofDescription(e.target.value)}
              placeholder="Describe inside contents, case details, accessories, or any detail only the owner would know..."
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-[#0f2557]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Where &amp; When You Believe It Was Lost (Optional)
            </label>
            <input
              type="text"
              value={proofLocationDetails}
              onChange={(e) => setProofLocationDetails(e.target.value)}
              placeholder="e.g., Left on study table near the west window around 3 PM"
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-[#0f2557]"
            />
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#0f2557] hover:bg-[#173475] disabled:opacity-60 rounded"
            >
              {submitting ? 'Submitting Proof...' : 'Submit Claim for Verification'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
