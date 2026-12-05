import { useState, type ChangeEvent, type FormEvent } from 'react';
import { CheckCircle2, Cpu, Upload } from 'lucide-react';
import { api } from '../api/client';
import type { AppRoute } from '../components/AppShell';
import type {
  CategoryRecord,
  ItemCategory,
  ItemReport,
  ReportType,
  UserProfile,
} from '../types';

interface ReportFormPageProps {
  mode: ReportType;
  user: UserProfile;
  categories?: CategoryRecord[];
  onReportCreated: (report: ItemReport) => void;
  onMatchesGenerated: () => Promise<void>;
  onNavigate: (route: AppRoute) => void;
}

const DEFAULT_CATEGORIES: ItemCategory[] = [
  'Electronics',
  'Bags & Luggage',
  'Keys & Wallets',
  'Documents & IDs',
  'Wearables & Jewelry',
  'Academic Gear',
  'Other',
];

const SAMPLE_PHOTOS = [
  {
    label: 'Silver Laptop',
    url: '/src/assets/images/item_laptop_silver_1795164042509.jpg',
  },
  {
    label: 'Navy Backpack',
    url: '/src/assets/images/item_backpack_navy_1795164042668.jpg',
  },
  {
    label: 'Black Headphones',
    url: '/src/assets/images/item_headphones_black_1795164042554.jpg',
  },
  {
    label: 'Leather Wallet',
    url: '/src/assets/images/item_wallet_leather_1795164043012.jpg',
  },
];

export function ReportFormPage({
  mode,
  user,
  categories,
  onReportCreated,
  onMatchesGenerated,
  onNavigate,
}: ReportFormPageProps) {
  const categoryOptions =
    categories && categories.some((c) => c.active)
      ? categories.filter((c) => c.active).map((c) => c.name)
      : DEFAULT_CATEGORIES;
  const isLost = mode === 'lost';
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ItemCategory>('Electronics');
  const [dateOccurred, setDateOccurred] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [building, setBuilding] = useState('Central Library');
  const [location, setLocation] = useState('');
  const [colorBrand, setColorBrand] = useState('');
  const [identifyingMarks, setIdentifyingMarks] = useState('');
  const [description, setDescription] = useState('');
  const [contactPreference, setContactPreference] = useState(user.email);
  const [imageUrl, setImageUrl] = useState('');
  const [autoRunMatch, setAutoRunMatch] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdReport, setCreatedReport] = useState<ItemReport | null>(null);
  const [matchStatusNote, setMatchStatusNote] = useState<string | null>(null);

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setError('Image size must be under 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setMatchStatusNote(null);
    setSubmitting(true);

    try {
      const { report } = await api.createReport({
        type: mode,
        title,
        category,
        dateOccurred,
        building,
        location: location ? `${building} · ${location}` : building,
        colorBrand,
        identifyingMarks,
        description,
        contactPreference,
        imageUrl: imageUrl || undefined,
      });

      onReportCreated(report);
      setCreatedReport(report);

      if (autoRunMatch) {
        try {
          const matchRes = await api.runAiMatching(report.id, 'algorithmic');
          await onMatchesGenerated();
          setMatchStatusNote(
            `Similarity matching algorithm evaluated active records and found ${matchRes.newlyEvaluated.length} candidate match(es) above threshold.`
          );
        } catch (aiErr) {
          setMatchStatusNote(
            `Report saved, but matching encountered an issue: ${
              aiErr instanceof Error ? aiErr.message : 'Unavailable'
            }`
          );
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save report.');
    } finally {
      setSubmitting(false);
    }
  };

  if (createdReport) {
    return (
      <div className="max-w-2xl mx-auto bg-white border border-slate-200 rounded-lg p-8 space-y-6">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h2 className="text-xl font-bold text-slate-900">
              {isLost ? 'Lost Item Report Saved' : 'Found Item Report Saved'}
            </h2>
            <p className="text-sm text-slate-600">
              Record <span className="font-mono text-xs">{createdReport.id}</span> has been
              saved to the database as a live <strong>User Record</strong>.
            </p>
          </div>
        </div>

        <div className="p-4 bg-slate-50 border border-slate-200 rounded space-y-1.5 text-sm">
          <p className="font-semibold text-slate-900">{createdReport.title}</p>
          <p className="text-xs text-slate-500">
            {createdReport.category} · {createdReport.location} · {createdReport.dateOccurred}
          </p>
          {matchStatusNote && (
            <p className="pt-2 text-xs font-medium text-[#0f2557]">{matchStatusNote}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('ai-matching')}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0f2557] hover:bg-[#173475] rounded transition-colors"
          >
            <Cpu className="w-4 h-4" />
            View Match Results
          </button>
          <button
            type="button"
            onClick={() => onNavigate('my-reports')}
            className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded transition-colors"
          >
            Go to My Reports
          </button>
          <button
            type="button"
            onClick={() => {
              setCreatedReport(null);
              setTitle('');
              setDescription('');
              setIdentifyingMarks('');
              setLocation('');
              setColorBrand('');
              setImageUrl('');
            }}
            className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
          >
            Submit Another Report
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <div>
        <h2 className="text-xl font-bold text-slate-900">
          {isLost ? 'Report Lost Item' : 'Report Found Item'}
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          {isLost
            ? 'Private Submission: Your lost item description, identifying marks, and uploaded image are stored privately and visible only to you and campus administrators.'
            : 'Enter found item custody details. Specific descriptions and uploaded photos stay masked from claimants until an administrator verifies ownership.'}
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="p-3.5 rounded bg-red-50 border border-red-200 text-xs font-medium text-red-700"
        >
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8 space-y-5"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Item Name / Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                isLost
                  ? 'e.g., College Student ID Card / Dell Laptop'
                  : 'e.g., Brown Leather Wallet found in Canteen'
              }
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-[#0f2557]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Category *
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ItemCategory)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded bg-white focus:outline-none focus:ring-2 focus:ring-[#0f2557]"
            >
              {categoryOptions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {isLost ? 'Date Lost *' : 'Date Found *'}
            </label>
            <input
              type="date"
              required
              value={dateOccurred}
              onChange={(e) => setDateOccurred(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded font-mono focus:outline-none focus:ring-2 focus:ring-[#0f2557]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Building / Block *
            </label>
            <select
              value={building}
              onChange={(e) => setBuilding(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded bg-white focus:outline-none focus:ring-2 focus:ring-[#0f2557]"
            >
              <option>Central Library</option>
              <option>Engineering Complex</option>
              <option>Innovation Hub</option>
              <option>Student Union</option>
              <option>Science Pavilion</option>
              <option>North Transit Plaza</option>
              <option>Athletics Center</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Specific Room / Location *
            </label>
            <input
              type="text"
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g., 2nd Floor Study Table / Room 304"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-[#0f2557]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Color &amp; Brand
            </label>
            <input
              type="text"
              value={colorBrand}
              onChange={(e) => setColorBrand(e.target.value)}
              placeholder="e.g., Dark Blue / Wildcraft"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-[#0f2557]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Identifying Marks
            </label>
            <input
              type="text"
              value={identifyingMarks}
              onChange={(e) => setIdentifyingMarks(e.target.value)}
              placeholder="e.g., Roll no. 22CS104, red keychain tag"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-[#0f2557]"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Detailed Description *
            </label>
            <textarea
              required
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe size, materials, included accessories, contents, or custody location..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-[#0f2557]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Contact Email / Phone
            </label>
            <input
              type="text"
              value={contactPreference}
              onChange={(e) => setContactPreference(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-[#0f2557]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Item Image (Optional)
            </label>
            <div className="flex items-center gap-3">
              <label className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-300 hover:bg-slate-100 rounded cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                Upload File
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
              {imageUrl && (
                <button
                  type="button"
                  onClick={() => setImageUrl('')}
                  className="text-xs text-red-600 hover:underline"
                >
                  Remove photo
                </button>
              )}
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {SAMPLE_PHOTOS.map((preset) => (
                <button
                  key={preset.url}
                  type="button"
                  onClick={() => setImageUrl(preset.url)}
                  className={`px-2 py-1 text-[11px] rounded border ${
                    imageUrl === preset.url
                      ? 'border-[#0f2557] bg-slate-100 text-[#0f2557] font-semibold'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={autoRunMatch}
              onChange={(e) => setAutoRunMatch(e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 text-[#0f2557] focus:ring-[#0f2557]"
            />
            <span>Run similarity matching algorithm upon submission</span>
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2.5 text-xs font-semibold text-white bg-[#0f2557] hover:bg-[#173475] disabled:opacity-60 rounded transition-colors whitespace-nowrap"
          >
            {submitting
              ? 'Saving & Matching...'
              : isLost
              ? 'Submit Lost Item Report'
              : 'Submit Found Item Report'}
          </button>
        </div>
      </form>
    </div>
  );
}
