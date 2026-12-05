import { ArrowRight, CheckCircle2, Cpu, Database, FileSearch, Shield } from 'lucide-react';
import type { PublicSummary, UserProfile } from '../types';
import type { AppRoute } from '../components/AppShell';

interface LandingPageProps {
  summary: PublicSummary | null;
  user: UserProfile | null;
  onNavigate: (route: AppRoute) => void;
}

export function LandingPage({ summary, user, onNavigate }: LandingPageProps) {
  const handleEnterPortal = () => {
    if (!user) {
      onNavigate('auth');
      return;
    }
    onNavigate(user.role === 'admin' ? 'admin-overview' : 'dashboard');
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="text-base font-bold tracking-tight text-[#0f2557] whitespace-nowrap shrink-0"
          >
            Smart Lost &amp; Found System
          </button>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a
              href="#overview"
              className="hover:text-[#0f2557] whitespace-nowrap shrink-0"
            >
              System Overview
            </a>
            <a
              href="#algorithm"
              className="hover:text-[#0f2557] whitespace-nowrap shrink-0"
            >
              Matching Algorithm
            </a>
            <a
              href="#database-stats"
              className="hover:text-[#0f2557] whitespace-nowrap shrink-0"
            >
              Database Summary
            </a>
            <button
              type="button"
              onClick={handleEnterPortal}
              className="hover:text-[#0f2557] whitespace-nowrap shrink-0"
            >
              Portal Login
            </button>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={handleEnterPortal}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#0f2557] hover:bg-[#173475] rounded transition-colors whitespace-nowrap shrink-0"
            >
              {user ? 'Open Dashboard' : 'Login / Register'}
            </button>
          </div>
        </div>
      </header>

      {/* Academic Hero Section */}
      <section className="bg-[#0f2557] text-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-14 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-5">
              <p className="text-xs font-medium text-slate-300 tracking-wide uppercase">
                Final-Year Engineering Project · Automated Item Recovery
              </p>

              <h1
                className="font-bold tracking-tight text-white leading-tight"
                style={{ fontSize: 'clamp(1.85rem, 3.5vw, 2.75rem)', textWrap: 'balance' }}
              >
                Smart Lost and Found Matching System Using Artificial Intelligence
              </h1>

              <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-xl">
                A college lost-and-found portal that records lost and found items such as
                student ID cards, books, wallets, keys, bags, and mobile phones, compares
                details to calculate match percentages, and helps staff return items to
                their owners.
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleEnterPortal}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#0f2557] bg-white hover:bg-slate-100 rounded transition-colors whitespace-nowrap"
                >
                  {user ? 'Go to Dashboard' : 'Sign In to System'}
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate(user ? 'java-source' : 'auth')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white border border-white/30 hover:bg-white/10 rounded transition-colors whitespace-nowrap"
                >
                  {user ? 'Java Source Code' : 'View Matching System'}
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[260px] rounded-lg overflow-hidden border border-white/20 bg-[#091738]">
                <img
                  src="/src/assets/images/hero_campus_hub_1795164043435.jpg"
                  alt="Campus lost and found intake desk"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* Live Database Metrics (strictly from persisted records) */}
          <div
            id="database-stats"
            className="mt-12 pt-8 border-t border-white/15 grid grid-cols-2 lg:grid-cols-4 gap-6"
          >
            <div>
              <p className="text-xs text-slate-300">Lost Item Reports</p>
              <p className="mt-1 text-2xl font-bold text-white font-mono tabular-nums">
                {summary ? summary.totalLost : '—'}
              </p>
              <p className="mt-1 text-xs text-slate-300">
                {summary ? `${summary.demoCount} sample · ${summary.userRecordCount} user` : 'Database count'}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-300">Found Item Reports</p>
              <p className="mt-1 text-2xl font-bold text-white font-mono tabular-nums">
                {summary ? summary.totalFound : '—'}
              </p>
              <p className="mt-1 text-xs text-slate-300">Stored custody entries</p>
            </div>
            <div>
              <p className="text-xs text-slate-300">Confirmed Matches</p>
              <p className="mt-1 text-2xl font-bold text-white font-mono tabular-nums">
                {summary ? summary.successfulMatches : '—'}
              </p>
              <p className="mt-1 text-xs text-slate-300">Verified pairs</p>
            </div>
            <div>
              <p className="text-xs text-slate-300">Pending Reports</p>
              <p className="mt-1 text-2xl font-bold text-white font-mono tabular-nums">
                {summary ? summary.pendingReports : '—'}
              </p>
              <p className="mt-1 text-xs text-slate-300">Awaiting match or review</p>
            </div>
          </div>
        </div>
      </section>

      {/* System Modules */}
      <section id="overview" className="max-w-7xl mx-auto px-4 sm:px-8 py-14 w-full">
        <div className="max-w-2xl mb-8">
          <p className="text-xs font-semibold text-[#0f2557] uppercase tracking-wider">
            System Modules
          </p>
          <h2 className="mt-1.5 text-2xl font-bold text-slate-900">
            Core Engineering Components
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-6 space-y-2.5">
            <div className="flex items-center gap-2.5">
              <Cpu className="w-5 h-5 text-[#0f2557]" />
              <h3 className="font-semibold text-base text-slate-900">
                1. Weighted Similarity Algorithm
              </h3>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              Compares every lost report against active found items using word overlap,
              edit distance, and text similarity to find likely matches.
            </p>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-lg p-6 space-y-2.5">
            <div className="flex items-center gap-2.5">
              <FileSearch className="w-5 h-5 text-[#0f2557]" />
              <h3 className="font-semibold text-base text-slate-900">
                2. Lost &amp; Found Item Forms
              </h3>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              Collects item name, category, color/brand, identifying marks, building,
              date, and optional item photos with full edit and delete support.
            </p>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-lg p-6 space-y-2.5">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-[#0f2557]" />
              <h3 className="font-semibold text-base text-slate-900">
                3. Clear Match Percentage Breakdown
              </h3>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              Shows exact scores for Item Name (28%), Description (30%), Category (16%),
              Location (16%), and Date (10%) with clear reasons for each match.
            </p>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-lg p-6 space-y-2.5">
            <div className="flex items-center gap-2.5">
              <Shield className="w-5 h-5 text-[#0f2557]" />
              <h3 className="font-semibold text-base text-slate-900">
                4. Admin Verification &amp; Notifications
              </h3>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              Supports student and admin roles, sends match notifications to owners,
              and separates sample demo items from real user reports.
            </p>
          </div>
        </div>
      </section>

      {/* Algorithm Weights Table */}
      <section id="algorithm" className="bg-slate-100 border-y border-slate-200 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#0f2557] uppercase tracking-wider">
                <Database className="w-4 h-4" />
                Technical Methodology
              </div>
              <h2 className="text-2xl font-bold text-slate-900">
                How Match Percentages Are Calculated
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                When a lost or found report is submitted, the backend normalizes text
                inputs, removes common stop words, and computes a weighted similarity
                score between 0% and 100%.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleEnterPortal}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0f2557] hover:bg-[#173475] rounded transition-colors"
                >
                  Open Application Workspace
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg overflow-hidden">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase tracking-wider">
                    <th className="py-3 px-4">Evaluation Parameter</th>
                    <th className="py-3 px-4">Weight</th>
                    <th className="py-3 px-4">Computation Method</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-slate-700">
                  <tr>
                    <td className="py-3 px-4 font-semibold text-slate-900">Item Name &amp; Brand</td>
                    <td className="py-3 px-4 font-mono tabular-nums font-semibold">28%</td>
                    <td className="py-3 px-4">Jaccard token overlap + Levenshtein fuzzy edit check</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-semibold text-slate-900">Description &amp; Marks</td>
                    <td className="py-3 px-4 font-mono tabular-nums font-semibold">30%</td>
                    <td className="py-3 px-4">Cosine term-frequency vector similarity</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-semibold text-slate-900">Category Match</td>
                    <td className="py-3 px-4 font-mono tabular-nums font-semibold">16%</td>
                    <td className="py-3 px-4">Exact category match (100%) vs. related category</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-semibold text-slate-900">Location Proximity</td>
                    <td className="py-3 px-4 font-mono tabular-nums font-semibold">16%</td>
                    <td className="py-3 px-4">Building match + room/area token overlap</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-semibold text-slate-900">Date Chronology</td>
                    <td className="py-3 px-4 font-mono tabular-nums font-semibold">10%</td>
                    <td className="py-3 px-4">Day delta between lost date and found date</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white py-6 px-4 sm:px-8 mt-auto border-t border-slate-200">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <span>
            <strong className="text-slate-800">Smart Lost &amp; Found Matching System</strong> · Final-Year Engineering Project
          </span>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={handleEnterPortal}
              className="hover:text-slate-900"
            >
              Login / Register
            </button>
            <a href="#overview" className="hover:text-slate-900">
              Modules
            </a>
            <a href="#algorithm" className="hover:text-slate-900">
              Algorithm
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
