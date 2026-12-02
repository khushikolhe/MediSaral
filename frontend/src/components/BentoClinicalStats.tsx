import React from 'react';
import {
  CalendarDays,
  HeartPulse,
  Pill,
  ShieldCheck,
  Utensils,
} from 'lucide-react';
import type { CarePlanResponse } from '../types';

interface BentoClinicalStatsProps {
  plan: CarePlanResponse | null;
  loading: boolean;
  onNavigateTab: (tab: 'careplan' | 'fridge' | 'timetable' | 'eval') => void;
}

interface PieSlice {
  label: string;
  value: number;
  color: string;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArcSlice(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const sweep = endAngle - startAngle;
  if (sweep >= 359.99) {
    return `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx - 0.01} ${cy - r} Z`;
  }
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = sweep <= 180 ? '0' : '1';
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y} Z`;
}

export const BentoClinicalStats: React.FC<BentoClinicalStatsProps> = ({
  plan,
  loading,
  onNavigateTab,
}) => {
  if (!plan) {
    return (
      <div className="space-y-4 no-print">
        <div className="bento-card p-6 space-y-4">
          <div className="space-y-1">
            <h3 className="text-lg font-bold tracking-tight text-[#181A1B]">
              Clinical Faithfulness Overview
            </h3>
            <p className="text-xs text-[#555961]">
              {loading
                ? 'Extracting grounded medications, warnings, and reading grade...'
                : 'Generate a care plan to inspect span-grounded verification stats.'}
            </p>
          </div>
          <div className="bento-subcard p-4 h-36 flex items-center justify-center">
            <span className="text-xs font-medium text-[#555961]">
              {loading ? 'Verifying clinical slots...' : 'Awaiting discharge summary'}
            </span>
          </div>
        </div>
      </div>
    );
  }

  const { faithfulness, readability, medications_plain, warning_signs, diet_guidance, activity_guidance, follow_ups } = plan;

  const slices: PieSlice[] = [
    { label: 'Meds', value: medications_plain.length, color: '#1B302C' },
    { label: 'Diet', value: diet_guidance.length, color: '#4A77DF' },
    { label: 'Activity', value: activity_guidance.length, color: '#E38B29' },
    { label: 'Visits', value: follow_ups.length, color: '#94A78E' },
    { label: 'Alerts', value: warning_signs.length, color: '#D9A7AF' },
  ].filter((s) => s.value > 0);

  const totalItems = slices.reduce((acc, s) => acc + s.value, 0) || 1;
  let runningAngle = 0;
  const computedSlices = slices.map((slice) => {
    const angle = (slice.value / totalItems) * 360;
    const start = runningAngle;
    const end = runningAngle + angle;
    runningAngle = end;
    return { ...slice, start, end };
  });

  const careTipsCount = diet_guidance.length + activity_guidance.length;

  return (
    <aside aria-label="Clinical Verification Bento Summary" className="space-y-4 no-print">
      {/* Top Right Bento Card: Clinical Verification + Pie Chart */}
      <div className="bento-card p-5 sm:p-6">
        <div className="flex items-start justify-between gap-2 mb-4">
          <div>
            <h3 className="text-lg font-bold tracking-tight text-[#181A1B]">
              Verified Care Snapshot
            </h3>
            <p className="text-xs text-[#555961] mt-0.5">
              Span-grounded audit across English &amp; Hindi outputs
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full shrink-0 ${
              faithfulness.passed
                ? 'bg-[#E7F6EE] text-[#047857]'
                : 'bg-red-50 text-red-700 border border-red-200'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                faithfulness.passed ? 'bg-[#059669]' : 'bg-red-600'
              }`}
              aria-hidden="true"
            />
            {faithfulness.passed ? 'Gate Passed' : 'Review Needed'}
          </span>
        </div>

        {/* Nested "Your Care Plan Data" Subcard */}
        <div className="bento-subcard p-4">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-[#181A1B]">Your Care Plan Data</span>
            <span className="text-[11px] font-mono-audit text-[#555961]">
              {totalItems} verified items
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-[104px_1fr] items-center gap-4">
            {/* 5-Slice Clean SVG Pie Chart */}
            <div className="flex flex-col items-center">
              <svg
                viewBox="0 0 100 100"
                className="w-24 h-24 shrink-0"
                role="img"
                aria-label={`Care plan composition: ${slices
                  .map((s) => `${s.label} ${s.value}`)
                  .join(', ')}`}
              >
                {computedSlices.map((s) => (
                  <path
                    key={s.label}
                    d={describeArcSlice(50, 50, 46, s.start, s.end)}
                    fill={s.color}
                  >
                    <title>{`${s.label}: ${s.value}`}</title>
                  </path>
                ))}
              </svg>
            </div>

            {/* Stacked Numeric Rows (Dribbble 84 In Range / 12 Out of Range style) */}
            <div className="space-y-2">
              <div className="bg-white border border-[#ECEAE4] rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2">
                <span className="text-xl font-bold tabular-nums text-[#181A1B]">
                  {faithfulness.score}%
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                    faithfulness.passed
                      ? 'bg-[#E7F6EE] text-[#047857]'
                      : 'bg-red-50 text-red-700'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      faithfulness.passed ? 'bg-[#059669]' : 'bg-red-600'
                    }`}
                    aria-hidden="true"
                  />
                  Faithfulness
                </span>
              </div>

              <div className="bg-white border border-[#ECEAE4] rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2">
                <span className="text-xl font-bold tabular-nums text-[#181A1B]">
                  {readability.fk_grade_en}
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                    readability.target_grade_met
                      ? 'bg-[#E7F6EE] text-[#047857]'
                      : 'bg-[#FDF2E9] text-[#B45309]'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      readability.target_grade_met ? 'bg-[#059669]' : 'bg-amber-600'
                    }`}
                    aria-hidden="true"
                  />
                  {readability.target_grade_met ? 'Grade ≤ 8.0' : 'Grade > 8.0'}
                </span>
              </div>
            </div>
          </div>

          {/* Subtle Pie Legend */}
          <div className="flex flex-wrap gap-x-3 gap-y-1 mt-3 pt-2.5 border-t border-[#E6E4DF]">
            {slices.map((s) => (
              <span key={s.label} className="inline-flex items-center gap-1.5 text-[11px] text-[#555961]">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: s.color }}
                  aria-hidden="true"
                />
                {s.label} <strong className="text-[#181A1B]">{s.value}</strong>
              </span>
            ))}
          </div>
        </div>

        {/* Bottom Dual Mini-Cards (Autoimmunity / Heart Health style) */}
        <div className="grid grid-cols-2 gap-3 mt-3">
          <div className="bento-subcard p-3 flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#EAF1FB] text-[#0E7490] flex items-center justify-center shrink-0">
              <HeartPulse className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#181A1B] truncate">Med Recall</div>
              <div className="flex items-center gap-1 text-[11px] font-semibold text-[#047857]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#059669]" aria-hidden="true" />
                {Math.round(faithfulness.medication_recall * 100)}% Exact
              </div>
            </div>
          </div>

          <div className="bento-subcard p-3 flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#EAF1FB] text-[#0E7490] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#181A1B] truncate">Hallucinations</div>
              <div
                className={`flex items-center gap-1 text-[11px] font-semibold ${
                  faithfulness.hallucination_count === 0 ? 'text-[#047857]' : 'text-red-700'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    faithfulness.hallucination_count === 0 ? 'bg-[#059669]' : 'bg-red-600'
                  }`}
                  aria-hidden="true"
                />
                {faithfulness.hallucination_count === 0
                  ? 'Zero Added'
                  : `${faithfulness.hallucination_count} Flagged`}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Right Bento Card: "Clear Next Plans" 3-Tile Quick Navigation */}
      <div className="bento-card p-5 sm:p-6">
        <div className="mb-3.5">
          <h3 className="text-lg font-bold tracking-tight text-[#181A1B]">Clear Next Plans</h3>
          <p className="text-xs text-[#555961] mt-0.5">
            Actionable medicines, meal guidance, and 7-day routine
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={() => onNavigateTab('careplan')}
            className="bento-subcard p-3 text-left hover:bg-[#EFECE6] transition-colors flex flex-col justify-between gap-4 min-h-[104px]"
          >
            <div className="w-9 h-9 rounded-xl bg-[#DCF4E8] text-[#047857] flex items-center justify-center">
              <Pill className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-1 w-full">
              <span className="text-xs font-bold text-[#181A1B]">Pills</span>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white border border-[#E6E4DF] text-[#555961]">
                {medications_plain.length} Rx
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('careplan')}
            className="bento-subcard p-3 text-left hover:bg-[#EFECE6] transition-colors flex flex-col justify-between gap-4 min-h-[104px]"
          >
            <div className="w-9 h-9 rounded-xl bg-[#E8F0FC] text-[#2563EB] flex items-center justify-center">
              <Utensils className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-1 w-full">
              <span className="text-xs font-bold text-[#181A1B]">Food</span>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white border border-[#E6E4DF] text-[#555961]">
                {careTipsCount} Tips
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('timetable')}
            className="bento-subcard p-3 text-left hover:bg-[#EFECE6] transition-colors flex flex-col justify-between gap-4 min-h-[104px]"
          >
            <div className="w-9 h-9 rounded-xl bg-[#FDF0E4] text-[#C2410C] flex items-center justify-center">
              <CalendarDays className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-1 w-full">
              <span className="text-xs font-bold text-[#181A1B]">Schedule</span>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white border border-[#E6E4DF] text-[#555961]">
                7 Days
              </span>
            </div>
          </button>
        </div>
      </div>
    </aside>
  );
};
