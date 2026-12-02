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

  return (
    <section
      aria-label="Clinical Faithfulness and Readability Audit"
      className={`rounded-xl border p-4 no-print ${
        passed
          ? 'bg-emerald-50/70 border-emerald-300 text-slate-900'
          : 'bg-red-50 border-red-400 text-red-950'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {passed ? (
            <CheckCircle2 className="w-6 h-6 text-emerald-700 shrink-0" aria-hidden="true" />
          ) : (
            <AlertTriangle className="w-6 h-6 text-red-700 shrink-0" aria-hidden="true" />
          )}
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-bold">
                {passed
                  ? 'Faithfulness Gate Passed — Zero Hallucinations'
                  : 'Faithfulness Gate Flagged Safety Issues'}
              </h3>
              <span className="font-mono-audit text-xs px-2 py-0.5 rounded bg-white border border-slate-300 text-slate-800">
                {modeUsed === 'hybrid_gemini' ? 'HYBRID GEMINI + VERIFIER' : 'DETERMINISTIC + VERIFIER'}
              </span>
            </div>
            <p className="text-sm text-slate-700 mt-0.5">
              English Grade Level:{' '}
              <strong className={readability.target_grade_met ? 'text-emerald-800' : 'text-red-700'}>
                FKGL {readability.fk_grade_en}
              </strong>{' '}
              (Target &le; 8.0) &bull; Flesch Ease: <strong>{readability.flesch_ease_en}</strong> &bull; Hindi Words:{' '}
              <strong>{readability.word_count_hi}</strong>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowDetails((v) => !v)}
          aria-expanded={showDetails}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-bold text-slate-800 hover:bg-slate-100"
        >
          <ShieldCheck className="w-4 h-4 text-cyan-700" aria-hidden="true" />
          Audit Metrics ({faithfulness.score}%)
          {showDetails ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
      </div>

      {/* Compact Metric Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mt-3">
        <div className="bg-white rounded-lg border border-slate-200 px-3 py-2">
          <div className="text-xs text-slate-600">Med Recall</div>
          <div className="text-sm font-bold text-slate-900">
            {Math.round(faithfulness.medication_recall * 100)}%
          </div>
        </div>
        <div className="bg-white rounded-lg border border-slate-200 px-3 py-2">
          <div className="text-xs text-slate-600">Dose Exact</div>
          <div className="text-sm font-bold text-slate-900">
            {Math.round(faithfulness.dose_accuracy * 100)}%
          </div>
        </div>
        <div className="bg-white rounded-lg border border-slate-200 px-3 py-2">
          <div className="text-xs text-slate-600">Frequency Exact</div>
          <div className="text-sm font-bold text-slate-900">
            {Math.round(faithfulness.frequency_accuracy * 100)}%
          </div>
        </div>
        <div className="bg-white rounded-lg border border-slate-200 px-3 py-2">
          <div className="text-xs text-slate-600">Follow-up Dates</div>
          <div className="text-sm font-bold text-slate-900">
            {Math.round(faithfulness.followup_accuracy * 100)}%
          </div>
        </div>
        <div className="bg-white rounded-lg border border-slate-200 px-3 py-2">
          <div className="text-xs text-slate-600">Hallucinations</div>
          <div
            className={`text-sm font-bold ${
              faithfulness.hallucination_count === 0 ? 'text-emerald-700' : 'text-red-700'
            }`}
          >
            {faithfulness.hallucination_count}
          </div>
        </div>
      </div>

      {showDetails && (
        <div className="mt-3 pt-3 border-t border-slate-200 text-xs space-y-2">
          <div className="flex flex-wrap gap-4 text-slate-700 font-mono-audit">
            <span>EN Faithfulness: {faithfulness.english_score}/100</span>
            <span>HI Faithfulness: {faithfulness.hindi_score}/100</span>
            <span>EN Avg Sentence: {readability.avg_sentence_len_en} words</span>
            <span>HI Akshara/Word: {readability.akshara_per_word_hi}</span>
          </div>
          {faithfulness.issues.length === 0 ? (
            <p className="text-emerald-800 font-medium">
              All extracted medications, doses, frequencies, durations, warnings, and follow-up dates matched verbatim source spans in both English and Hindi.
            </p>
          ) : (
            <ul className="space-y-1">
              {faithfulness.issues.map((issue, i) => (
                <li key={i} className="bg-white border border-red-200 rounded p-2 text-red-900">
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
