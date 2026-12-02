import React, { useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CalendarDays,
  ChevronDown,
  ChevronUp,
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
  onJumpToSection: (sectionId: string) => void;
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

function describeDonutArc(
  cx: number,
  cy: number,
  rOuter: number,
  rInner: number,
  startAngle: number,
  endAngle: number,
) {
  const sweep = endAngle - startAngle;
  if (sweep >= 359.99) {
    return [
      `M ${cx} ${cy - rOuter}`,
      `A ${rOuter} ${rOuter} 0 1 1 ${cx - 0.01} ${cy - rOuter}`,
      `L ${cx - 0.01} ${cy - rInner}`,
      `A ${rInner} ${rInner} 0 1 0 ${cx} ${cy - rInner} Z`,
    ].join(' ');
  }
  const outerStart = polarToCartesian(cx, cy, rOuter, endAngle);
  const outerEnd = polarToCartesian(cx, cy, rOuter, startAngle);
  const innerStart = polarToCartesian(cx, cy, rInner, startAngle);
  const innerEnd = polarToCartesian(cx, cy, rInner, endAngle);
  const largeArc = sweep <= 180 ? '0' : '1';
  return [
    `M ${outerStart.x} ${outerStart.y}`,
    `A ${rOuter} ${rOuter} 0 ${largeArc} 0 ${outerEnd.x} ${outerEnd.y}`,
    `L ${innerStart.x} ${innerStart.y}`,
    `A ${rInner} ${rInner} 0 ${largeArc} 1 ${innerEnd.x} ${innerEnd.y}`,
    'Z',
  ].join(' ');
}

export const BentoClinicalStats: React.FC<BentoClinicalStatsProps> = ({
  plan,
  loading,
  onNavigateTab,
  onJumpToSection,
}) => {
  const [showAuditDrawer, setShowAuditDrawer] = useState(false);

  if (!plan) {
    return (
      <aside aria-label="Verified Care Snapshot" className="space-y-4 no-print h-full">
        <div className="bento-card p-6 h-full flex flex-col justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-lg font-bold tracking-tight text-[#181A1B]">
              Verified Care Snapshot
            </h3>
            <p className="text-xs text-[#52565E]">
              {loading
                ? 'Reading your discharge summary and checking every medicine and follow-up date...'
                : 'Select a clinical case or upload a discharge summary to view your verified care snapshot.'}
            </p>
          </div>
          <div className="bento-subcard p-6 flex-1 flex items-center justify-center">
            <span className="text-xs font-semibold text-[#52565E]">
              {loading ? 'Verifying medicines, doses, and reading ease...' : 'Waiting for discharge summary'}
            </span>
          </div>
        </div>
      </aside>
    );
  }

  const {
    faithfulness,
    readability,
    mode_used,
    medications_plain,
    warning_signs,
    diet_guidance,
    activity_guidance,
    follow_ups,
  } = plan;

  const slices: PieSlice[] = [
    { label: 'Medicines', value: medications_plain.length, color: '#1B302C' },
    { label: 'Food & Diet', value: diet_guidance.length, color: '#4A77DF' },
    { label: 'Daily Care', value: activity_guidance.length, color: '#D97706' },
    { label: 'Follow-ups', value: follow_ups.length, color: '#6E9A84' },
    { label: 'Alerts', value: warning_signs.length, color: '#C98A95' },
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

  const readingClass = Math.max(1, Math.round(readability.fk_grade_en));

  return (
    <aside aria-label="Verified Care Snapshot" className="space-y-4 no-print h-full flex flex-col justify-between">
      {/* Card 1: Patient-Friendly Verified Care Snapshot */}
      <div className="bento-card p-5 sm:p-6 space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-lg font-bold tracking-tight text-[#181A1B]">
              Verified Care Snapshot
            </h3>
            <p className="text-xs text-[#52565E] mt-0.5">
              Every medicine, dose, and date is checked against the hospital summary
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full shrink-0 ${
              faithfulness.passed
                ? 'bg-[#E6F4EC] text-[#14532D]'
                : 'bg-red-50 text-red-700 border border-red-200'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                faithfulness.passed ? 'bg-[#059669]' : 'bg-red-600'
              }`}
              aria-hidden="true"
            />
            {faithfulness.passed ? 'Verified Match' : 'Needs Review'}
          </span>
        </div>

        {/* Nested Warm-Stone Summary Card */}
        <div className="bento-subcard p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#181A1B]">Your Care Summary</span>
            <button
              type="button"
              onClick={() => setShowAuditDrawer((v) => !v)}
              aria-expanded={showAuditDrawer}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0F6274] hover:underline"
            >
              Technical Audit
              {showAuditDrawer ? (
                <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-[104px_1fr] items-center gap-4">
            {/* Clean SVG Donut Visualization */}
            <div className="relative w-24 h-24 mx-auto sm:mx-0 shrink-0">
              <svg
                viewBox="0 0 100 100"
                className="w-full h-full"
                role="img"
                aria-label={`Care plan items: ${slices.map((s) => `${s.label} ${s.value}`).join(', ')}`}
              >
                {computedSlices.map((s) => (
                  <path
                    key={s.label}
                    d={describeDonutArc(50, 50, 46, 26, s.start, s.end)}
                    fill={s.color}
                  >
                    <title>{`${s.label}: ${s.value}`}</title>
                  </path>
                ))}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-lg font-bold leading-none text-[#181A1B] tabular-nums">
                  {totalItems}
                </span>
                <span className="text-[9px] font-bold uppercase tracking-wider text-[#52565E] mt-0.5">
                  Items
                </span>
              </div>
            </div>

            {/* Two Understandable Reassurance Stat Rows */}
            <div className="space-y-2">
              <div className="bg-white border border-[#EAE8E1] rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2">
                <div>
                  <span className="text-xl font-bold tabular-nums text-[#181A1B]">
                    {faithfulness.score}%
                  </span>
                  <span className="block text-[10px] font-medium text-[#52565E]">
                    Clinical Accuracy
                  </span>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                    faithfulness.passed
                      ? 'bg-[#E6F4EC] text-[#14532D]'
                      : 'bg-red-50 text-red-700'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      faithfulness.passed ? 'bg-[#059669]' : 'bg-red-600'
                    }`}
                    aria-hidden="true"
                  />
                  {faithfulness.passed ? 'Exact Match' : 'Check'}
                </span>
              </div>

              <div className="bg-white border border-[#EAE8E1] rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2">
                <div>
                  <span className="text-xl font-bold tabular-nums text-[#181A1B]">
                    Class {readingClass}
                  </span>
                  <span className="block text-[10px] font-medium text-[#52565E]">
                    Reading Ease (FKGL {readability.fk_grade_en})
                  </span>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                    readability.target_grade_met
                      ? 'bg-[#E6F4EC] text-[#14532D]'
                      : 'bg-[#FDF1E6] text-[#B45309]'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      readability.target_grade_met ? 'bg-[#059669]' : 'bg-amber-600'
                    }`}
                    aria-hidden="true"
                  />
                  {readability.target_grade_met ? 'Easy to Read' : 'Complex'}
                </span>
              </div>
            </div>
          </div>

          {/* Item Count Legend */}
          <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[#E5E3DD]">
            {slices.map((s) => (
              <span
                key={s.label}
                className="inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-white border border-[#EAE8E1] text-[#52565E]"
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: s.color }}
                  aria-hidden="true"
                />
                {s.label} <strong className="text-[#181A1B]">{s.value}</strong>
              </span>
            ))}
          </div>

          {/* Progressive Disclosure: Technical Audit Drawer */}
          {showAuditDrawer && (
            <div className="pt-2.5 border-t border-[#E5E3DD] space-y-2 text-[11px]">
              <div className="grid grid-cols-2 gap-1.5 font-mono-audit text-[#52565E]">
                <div className="bg-white rounded-lg px-2.5 py-1.5 border border-[#EAE8E1]">
                  Med Recall:{' '}
                  <strong className="text-[#181A1B]">
                    {Math.round(faithfulness.medication_recall * 100)}%
                  </strong>
                </div>
                <div className="bg-white rounded-lg px-2.5 py-1.5 border border-[#EAE8E1]">
                  Dose Exact:{' '}
                  <strong className="text-[#181A1B]">
                    {Math.round(faithfulness.dose_accuracy * 100)}%
                  </strong>
                </div>
                <div className="bg-white rounded-lg px-2.5 py-1.5 border border-[#EAE8E1]">
                  Frequency:{' '}
                  <strong className="text-[#181A1B]">
                    {Math.round(faithfulness.frequency_accuracy * 100)}%
                  </strong>
                </div>
                <div className="bg-white rounded-lg px-2.5 py-1.5 border border-[#EAE8E1]">
                  Follow-up:{' '}
                  <strong className="text-[#181A1B]">
                    {Math.round(faithfulness.followup_accuracy * 100)}%
                  </strong>
                </div>
                <div className="bg-white rounded-lg px-2.5 py-1.5 border border-[#EAE8E1]">
                  EN / HI:{' '}
                  <strong className="text-[#181A1B]">
                    {faithfulness.english_score} / {faithfulness.hindi_score}
                  </strong>
                </div>
                <div className="bg-white rounded-lg px-2.5 py-1.5 border border-[#EAE8E1]">
                  Engine:{' '}
                  <strong className="text-[#181A1B]">
                    {mode_used === 'hybrid_gemini' ? 'Hybrid' : 'Deterministic'}
                  </strong>
                </div>
              </div>
              {faithfulness.issues.length > 0 && (
                <div className="bg-red-50 border border-red-200 rounded-xl p-2 text-red-900">
                  {faithfulness.issues.map((issue, idx) => (
                    <div key={idx}>
                      <strong>[{issue.code}]</strong> {issue.message}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Dual Refined Verification Mini-Cards */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bento-subcard p-3 flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#EAF1FB] text-[#0F6274] flex items-center justify-center shrink-0">
              <HeartPulse className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#181A1B] truncate">Medicines Checked</div>
              <div className="flex items-center gap-1 text-[11px] font-semibold text-[#14532D]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#059669]" aria-hidden="true" />
                {medications_plain.length} Exact Dose
              </div>
            </div>
          </div>

          <div className="bento-subcard p-3 flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#E6F4EC] text-[#14532D] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#181A1B] truncate">Safety Guardrail</div>
              <div
                className={`flex items-center gap-1 text-[11px] font-semibold ${
                  faithfulness.hallucination_count === 0 ? 'text-[#14532D]' : 'text-red-700'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    faithfulness.hallucination_count === 0 ? 'bg-[#059669]' : 'bg-red-600'
                  }`}
                  aria-hidden="true"
                />
                {faithfulness.hallucination_count === 0
                  ? 'Zero Added Advice'
                  : `${faithfulness.hallucination_count} Flagged`}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Card 2: Clear Next Plans Quick Jump Tiles */}
      <div className="bento-card p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2 mb-3.5">
          <div>
            <h3 className="text-base font-bold tracking-tight text-[#181A1B]">
              Clear Next Plans
            </h3>
            <p className="text-xs text-[#52565E] mt-0.5">
              Jump directly to medicines, diet, follow-ups, or 7-day schedule
            </p>
          </div>
          {warning_signs.length > 0 && (
            <button
              type="button"
              onClick={() => {
                onNavigateTab('careplan');
                onJumpToSection('section-warnings');
              }}
              className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-red-50 text-red-800 border border-red-200 hover:bg-red-100 transition-colors shrink-0"
            >
              <AlertTriangle className="w-3 h-3 text-red-600" aria-hidden="true" />
              {warning_signs.length} Alerts
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4 gap-2.5">
          <button
            type="button"
            onClick={() => {
              onNavigateTab('careplan');
              onJumpToSection('section-medicines');
            }}
            className="bento-subcard p-3 text-left hover:bg-[#EFECE6] transition-colors flex flex-col justify-between gap-3 min-h-[92px]"
          >
            <div className="w-8 h-8 rounded-xl bg-[#E6F4EC] text-[#14532D] flex items-center justify-center">
              <Pill className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#181A1B]">Medicines</div>
              <div className="text-[11px] text-[#52565E]">{medications_plain.length} Rx</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              onNavigateTab('careplan');
              onJumpToSection('section-guidance');
            }}
            className="bento-subcard p-3 text-left hover:bg-[#EFECE6] transition-colors flex flex-col justify-between gap-3 min-h-[92px]"
          >
            <div className="w-8 h-8 rounded-xl bg-[#EAF1FB] text-[#1D4ED8] flex items-center justify-center">
              <Utensils className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#181A1B]">Diet &amp; Care</div>
              <div className="text-[11px] text-[#52565E]">
                {diet_guidance.length + activity_guidance.length} Tips
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              onNavigateTab('careplan');
              onJumpToSection('section-followup');
            }}
            className="bento-subcard p-3 text-left hover:bg-[#EFECE6] transition-colors flex flex-col justify-between gap-3 min-h-[92px]"
          >
            <div className="w-8 h-8 rounded-xl bg-[#EEF2FF] text-[#3730A3] flex items-center justify-center">
              <CalendarClock className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#181A1B]">Follow-up</div>
              <div className="text-[11px] text-[#52565E]">{follow_ups.length} Visit</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('timetable')}
            className="bento-subcard p-3 text-left hover:bg-[#EFECE6] transition-colors flex flex-col justify-between gap-3 min-h-[92px]"
          >
            <div className="w-8 h-8 rounded-xl bg-[#FDF1E6] text-[#B45309] flex items-center justify-center">
              <CalendarDays className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#181A1B]">Schedule</div>
              <div className="text-[11px] text-[#52565E]">7 Days</div>
            </div>
          </button>
        </div>
      </div>
    </aside>
  );
};
