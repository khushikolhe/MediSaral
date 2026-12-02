import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, ChevronDown, ChevronUp, ShieldCheck } from 'lucide-react';
import type { FaithfulnessReport, ReadabilityReport } from '../types';

interface AuditBannerProps {
  faithfulness: FaithfulnessReport;
  readability: ReadabilityReport;
  modeUsed: 'deterministic' | 'hybrid_gemini';
}

export const AuditBanner: React.FC<AuditBannerProps> = ({
  faithfulness,
  readability,
  modeUsed,
}) => {
  const [showDetails, setShowDetails] = useState(false);
  const passed = faithfulness.passed;

  const metrics = [
    { label: 'Med Recall', value: `${Math.round(faithfulness.medication_recall * 100)}%`, ok: faithfulness.medication_recall >= 1 },
    { label: 'Dose Exact', value: `${Math.round(faithfulness.dose_accuracy * 100)}%`, ok: faithfulness.dose_accuracy >= 1 },
    { label: 'Frequency Exact', value: `${Math.round(faithfulness.frequency_accuracy * 100)}%`, ok: faithfulness.frequency_accuracy >= 1 },
    { label: 'Follow-up Dates', value: `${Math.round(faithfulness.followup_accuracy * 100)}%`, ok: faithfulness.followup_accuracy >= 1 },
    {
      label: 'Hallucinations',
      value: `${faithfulness.hallucination_count}`,
      ok: faithfulness.hallucination_count === 0,
      isHallucination: true,
    },
  ];

  return (
    <section
      aria-label="Clinical Faithfulness and Readability Audit"
      className={`rounded-3xl border p-5 no-print ${
        passed
          ? 'bento-card'
          : 'bg-red-50 border-2 border-red-600 text-red-950 shadow-sm'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3">
          {passed ? (
            <div className="w-10 h-10 rounded-2xl bg-[#E7F6EE] text-[#047857] flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
            </div>
          ) : (
            <div className="w-10 h-10 rounded-2xl bg-red-100 text-red-700 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" aria-hidden="true" />
            </div>
          )}

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-bold text-[#181A1B]">
                {passed
                  ? 'Faithfulness Gate Passed — Zero Hallucinations'
                  : 'Faithfulness Gate Flagged Safety Issues'}
              </h3>
              <span className="font-mono-audit text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#F7F6F3] border border-[#E6E4DF] text-[#555961]">
                {modeUsed === 'hybrid_gemini' ? 'HYBRID GEMINI + VERIFIER' : 'DETERMINISTIC + VERIFIER'}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[#555961] mt-0.5">
              English Grade Level:{' '}
              <strong className={readability.target_grade_met ? 'text-[#047857]' : 'text-red-700'}>
                FKGL {readability.fk_grade_en}
              </strong>{' '}
              (Target &le; 8.0) &bull; Flesch Ease:{' '}
              <strong className="text-[#181A1B]">{readability.flesch_ease_en}</strong> &bull; Hindi Words:{' '}
              <strong className="text-[#181A1B]">{readability.word_count_hi}</strong>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowDetails((v) => !v)}
          aria-expanded={showDetails}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#F7F6F3] border border-[#E6E4DF] text-xs font-bold text-[#181A1B] hover:bg-[#EFECE6] transition-colors"
        >
          <ShieldCheck className="w-4 h-4 text-[#0E7490]" aria-hidden="true" />
          Audit Metrics ({faithfulness.score}%)
          {showDetails ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
      </div>

      {/* Compact Bento Metric Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 mt-4">
        {metrics.map((m) => (
          <div
            key={m.label}
            className="bento-subcard px-3.5 py-2.5 flex items-center justify-between gap-2"
          >
            <div>
              <div className="text-[11px] font-medium text-[#555961]">{m.label}</div>
              <div
                className={`text-base font-bold tabular-nums mt-0.5 ${
                  m.isHallucination
                    ? m.ok
                      ? 'text-[#047857]'
                      : 'text-red-700'
                    : 'text-[#181A1B]'
                }`}
              >
                {m.value}
              </div>
            </div>
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                m.ok ? 'bg-[#059669]' : 'bg-red-600'
              }`}
              aria-hidden="true"
            />
          </div>
        ))}
      </div>

      {showDetails && (
        <div className="mt-4 pt-3.5 border-t border-[#E6E4DF] text-xs space-y-2.5">
          <div className="flex flex-wrap gap-3 text-[#555961] font-mono-audit">
            <span className="px-2.5 py-1 rounded-full bg-[#F7F6F3] border border-[#E6E4DF]">
              EN Faithfulness: <strong className="text-[#181A1B]">{faithfulness.english_score}/100</strong>
            </span>
            <span className="px-2.5 py-1 rounded-full bg-[#F7F6F3] border border-[#E6E4DF]">
              HI Faithfulness: <strong className="text-[#181A1B]">{faithfulness.hindi_score}/100</strong>
            </span>
            <span className="px-2.5 py-1 rounded-full bg-[#F7F6F3] border border-[#E6E4DF]">
              EN Avg Sentence: <strong className="text-[#181A1B]">{readability.avg_sentence_len_en} words</strong>
            </span>
            <span className="px-2.5 py-1 rounded-full bg-[#F7F6F3] border border-[#E6E4DF]">
              HI Akshara/Word: <strong className="text-[#181A1B]">{readability.akshara_per_word_hi}</strong>
            </span>
          </div>
          {faithfulness.issues.length === 0 ? (
            <p className="text-[#047857] font-semibold">
              All extracted medications, doses, frequencies, durations, warnings, and follow-up dates matched verbatim source spans in both English and Hindi.
            </p>
          ) : (
            <ul className="space-y-1.5">
              {faithfulness.issues.map((issue, i) => (
                <li key={i} className="bg-white border border-red-200 rounded-xl p-2.5 text-red-900">
                  <strong>[{issue.code}]</strong> ({issue.language}): {issue.message}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
};
