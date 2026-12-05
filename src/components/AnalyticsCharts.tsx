import { useState } from 'react';
import type { ItemCategory, ItemReport, SmartMatch } from '../types';

interface TrendDatum {
  label: string;
  lost: number;
  found: number;
  matched: number;
}

export function IntakeTrendChart({ reports, matches }: { reports: ItemReport[]; matches: SmartMatch[] }) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const datesMap = new Map<string, TrendDatum>();
  const sorted = [...reports].sort((a, b) => a.dateOccurred.localeCompare(b.dateOccurred));

  for (const r of sorted) {
    const label = r.dateOccurred.slice(5);
    if (!datesMap.has(label)) {
      datesMap.set(label, { label, lost: 0, found: 0, matched: 0 });
    }
    const bucket = datesMap.get(label)!;
    if (r.type === 'lost') bucket.lost += 1;
    else bucket.found += 1;
    if (r.status === 'matched' || r.status === 'resolved') bucket.matched += 0.5;
  }

  const data: TrendDatum[] = Array.from(datesMap.values()).slice(-6).map((d) => ({
    ...d,
    matched: Math.round(d.matched),
  }));

  if (data.length === 0) {
    return (
      <div className="h-56 flex items-center justify-center text-sm text-slate-500 border border-dashed border-slate-300 rounded">
        No dated reports available to plot.
      </div>
    );
  }

  const maxVal = Math.max(3, ...data.flatMap((d) => [d.lost, d.found, d.matched]));
  const svgW = 560;
  const svgH = 210;
  const padL = 32;
  const padR = 16;
  const padT = 18;
  const padB = 34;
  const chartW = svgW - padL - padR;
  const chartH = svgH - padT - padB;
  const groupW = chartW / data.length;
  const barW = Math.min(20, groupW * 0.24);

  return (
    <div className="relative">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Report &amp; Match Frequency by Date</h3>
          <p className="text-xs text-slate-500">
            Count of lost reports, found reports, and paired matches ({matches.length} total matches)
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 bg-[#0f2557]" />
            Lost
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 bg-[#3b82f6]" />
            Found
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 bg-emerald-600" />
            Matched
          </span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${svgW} ${svgH}`}
        className="w-full h-56 overflow-visible"
        role="img"
        aria-label="Lost and found intake chart"
      >
        {[0, 0.5, 1].map((ratio, idx) => {
          const y = padT + chartH - ratio * chartH;
          const val = Math.round(ratio * maxVal);
          return (
            <g key={idx}>
              <line
                x1={padL}
                x2={svgW - padR}
                y1={y}
                y2={y}
                stroke="#e2e8f0"
                strokeDasharray={ratio === 0 ? undefined : '3 3'}
              />
              <text
                x={padL - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-400 text-[11px] font-mono tabular-nums"
              >
                {val}
              </text>
            </g>
          );
        })}

        {data.map((d, idx) => {
          const centerX = padL + idx * groupW + groupW / 2;
          const lostH = (d.lost / maxVal) * chartH;
          const foundH = (d.found / maxVal) * chartH;
          const matchedH = (d.matched / maxVal) * chartH;
          const isHovered = hoverIdx === idx;

          return (
            <g
              key={d.label}
              onMouseEnter={() => setHoverIdx(idx)}
              onMouseLeave={() => setHoverIdx(null)}
              className="cursor-pointer"
            >
              {isHovered && (
                <rect
                  x={padL + idx * groupW + 4}
                  y={padT}
                  width={groupW - 8}
                  height={chartH}
                  rx={4}
                  fill="#f1f5f9"
                />
              )}
              <rect
                x={centerX - barW * 1.65}
                y={padT + chartH - lostH}
                width={barW}
                height={Math.max(2, lostH)}
                rx={2}
                fill="#0f2557"
              />
              <rect
                x={centerX - barW * 0.5}
                y={padT + chartH - foundH}
                width={barW}
                height={Math.max(2, foundH)}
                rx={2}
                fill="#3b82f6"
              />
              <rect
                x={centerX + barW * 0.65}
                y={padT + chartH - matchedH}
                width={barW}
                height={Math.max(2, matchedH)}
                rx={2}
                fill="#059669"
              />
              <text
                x={centerX}
                y={svgH - 10}
                textAnchor="middle"
                className="fill-slate-500 text-[11px] font-mono tabular-nums"
              >
                {d.label}
              </text>
            </g>
          );
        })}
      </svg>

      {hoverIdx !== null && data[hoverIdx] && (
        <div className="mt-2 flex items-center justify-between px-3 py-2 bg-slate-50 border border-slate-200 rounded text-xs text-slate-700 font-mono tabular-nums">
          <span>Date: 2026-{data[hoverIdx].label}</span>
          <span>
            Lost: {data[hoverIdx].lost} · Found: {data[hoverIdx].found} · Matched: {data[hoverIdx].matched}
          </span>
        </div>
      )}
    </div>
  );
}

export function CategoryBreakdownChart({ reports }: { reports: ItemReport[] }) {
  const categories: ItemCategory[] = [
    'Electronics',
    'Bags & Luggage',
    'Keys & Wallets',
    'Documents & IDs',
    'Academic Gear',
    'Wearables & Jewelry',
    'Other',
  ];

  const rows = categories
    .map((cat) => {
      const items = reports.filter((r) => r.category === cat);
      return {
        category: cat,
        lost: items.filter((i) => i.type === 'lost').length,
        found: items.filter((i) => i.type === 'found').length,
        total: items.length,
      };
    })
    .filter((r) => r.total > 0)
    .sort((a, b) => b.total - a.total);

  const maxTotal = Math.max(1, ...rows.map((r) => r.total));

  if (rows.length === 0) {
    return (
      <div className="py-10 text-center text-sm text-slate-500">
        No category data available for the selected filter.
      </div>
    );
  }

  return (
    <div className="space-y-3.5">
      {rows.map((row) => (
        <div key={row.category} className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-800">{row.category}</span>
            <span className="font-mono tabular-nums text-slate-500">
              {row.lost} lost · {row.found} found ({row.total})
            </span>
          </div>
          <div className="h-2.5 w-full bg-slate-100 rounded-sm overflow-hidden flex">
            <div
              className="bg-[#0f2557]"
              style={{ width: `${(row.lost / maxTotal) * 100}%` }}
            />
            <div
              className="bg-[#3b82f6]"
              style={{ width: `${(row.found / maxTotal) * 100}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SimilarityDistributionChart({ matches }: { matches: SmartMatch[] }) {
  const buckets = [
    { label: '90–100%', min: 90, max: 100, color: 'bg-emerald-600' },
    { label: '75–89%', min: 75, max: 89, color: 'bg-[#1e3a8a]' },
    { label: '50–74%', min: 50, max: 74, color: 'bg-amber-500' },
    { label: '0–49%', min: 0, max: 49, color: 'bg-slate-400' },
  ];

  const counts = buckets.map((b) => ({
    ...b,
    count: matches.filter(
      (m) => m.similarityScore >= b.min && m.similarityScore <= b.max
    ).length,
  }));

  const maxCount = Math.max(1, ...counts.map((c) => c.count));

  return (
    <div className="space-y-3.5">
      {counts.map((b) => (
        <div key={b.label} className="flex items-center gap-3">
          <span className="w-16 text-xs font-mono tabular-nums text-slate-600 shrink-0">
            {b.label}
          </span>
          <div className="flex-1 h-3 bg-slate-100 rounded-sm overflow-hidden">
            <div
              className={`h-full ${b.color}`}
              style={{ width: `${(b.count / maxCount) * 100}%` }}
            />
          </div>
          <span className="w-8 text-right text-xs font-mono tabular-nums font-semibold text-slate-800">
            {b.count}
          </span>
        </div>
      ))}
    </div>
  );
}
