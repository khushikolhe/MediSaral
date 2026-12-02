import React, { useEffect, useState } from 'react';
import { BarChart3, CheckCircle2, Play, ShieldCheck, XCircle } from 'lucide-react';
import { runBatchEvaluation } from '../api';
import type { BatchEvaluationResponse } from '../types';

export const JudgeEvalDashboard: React.FC = () => {
  const [report, setReport] = useState<BatchEvaluationResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runEval = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await runBatchEvaluation();
      setReport(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Evaluation failed');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void runEval();
  }, []);

  const passPct = report ? Math.round(report.pass_rate * 100) : 0;
  const ringCircumference = 2 * Math.PI * 24;
  const ringOffset = ringCircumference * (1 - passPct / 100);

  return (
    <div className="space-y-5">
      {/* Header Bento Card */}
      <div className="bento-card p-5 sm:p-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#EAF1FB] text-[#0E7490] flex items-center justify-center shrink-0">
            <BarChart3 className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-[#181A1B]">Judge Evaluation Dashboard</h3>
            <p className="text-xs text-[#555961] mt-0.5">
              Runs the exact shared Faithfulness Gate &amp; Readability Scorer used by{' '}
              <code className="font-mono-audit bg-[#F7F6F3] px-1.5 py-0.5 rounded">evaluate.py</code> across all dataset cases.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={runEval}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#0E7490] text-white text-xs sm:text-sm font-bold hover:bg-[#155E75] disabled:opacity-50 transition-colors"
        >
          <Play className="w-3.5 h-3.5" aria-hidden="true" />
          {loading ? 'Evaluating...' : 'Re-Run Batch Eval'}
        </button>
      </div>

      {error && (
        <div role="alert" className="bg-red-50 border border-red-300 rounded-2xl p-4 text-sm text-red-800">
          {error}
        </div>
      )}

      {report && (
        <>
          {/* 4 Bento KPI Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bento-card p-5 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-[#555961]">Faithfulness Pass Rate</div>
                <div className="text-3xl font-bold tabular-nums text-[#047857] mt-1">
                  {passPct}%
                </div>
                <div className="text-xs text-[#555961] mt-1">
                  {report.total_cases} cases evaluated
                </div>
              </div>
              <svg viewBox="0 0 60 60" className="w-14 h-14 -rotate-90 shrink-0" aria-hidden="true">
                <circle cx="30" cy="30" r="24" fill="none" stroke="#ECEAE4" strokeWidth="6" />
                <circle
                  cx="30"
                  cy="30"
                  r="24"
                  fill="none"
                  stroke="#059669"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                />
              </svg>
            </div>

            <div className="bento-card p-5 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#555961]">Avg Faithfulness</span>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#E7F6EE] text-[#047857]">
                  Dual Lang
                </span>
              </div>
              <div className="text-3xl font-bold tabular-nums text-[#181A1B] mt-1">
                {report.avg_faithfulness_score}%
              </div>
              <div className="text-xs text-[#555961] mt-1 font-mono-audit">
                EN {report.avg_english_score} &bull; HI {report.avg_hindi_score}
              </div>
            </div>

            <div className="bento-card p-5 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#555961]">English Reading Level</span>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#EAF1FB] text-[#0E7490]">
                  Target &le; 8.0
                </span>
              </div>
              <div className="text-3xl font-bold tabular-nums text-[#0E7490] mt-1">
                FKGL {report.avg_fk_grade_en}
              </div>
              <div className="text-xs text-[#555961] mt-1">
                {Math.round(report.readability_pass_rate * 100)}% cases meet Class-8 target
              </div>
            </div>

            <div className="bento-card p-5 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#555961]">Total Hallucinations</span>
                <ShieldCheck
                  className={`w-4 h-4 ${
                    report.total_hallucinations === 0 ? 'text-[#059669]' : 'text-red-600'
                  }`}
                  aria-hidden="true"
                />
              </div>
              <div
                className={`text-3xl font-bold tabular-nums mt-1 ${
                  report.total_hallucinations === 0 ? 'text-[#047857]' : 'text-red-700'
                }`}
              >
                {report.total_hallucinations}
              </div>
              <div className="text-xs text-[#555961] mt-1">
                Med Recall {Math.round(report.avg_medication_recall * 100)}% &bull; Dose{' '}
                {Math.round(report.avg_dose_accuracy * 100)}%
              </div>
            </div>
          </div>

          {/* Asymmetric Bento Analytics Row: Readability Chart + Case Breakdown Table */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left 4 cols: Case FKGL vs Class-8 Threshold Visual */}
            <div className="lg:col-span-4 bento-card p-5 space-y-4">
              <div>
                <h4 className="text-base font-bold text-[#181A1B]">
                  Readability Grade by Case
                </h4>
                <p className="text-xs text-[#555961]">
                  Flesch-Kincaid Grade Level (lower is simpler; target &le; 8.0)
                </p>
              </div>

              <div className="bento-subcard p-4 space-y-3">
                {report.results.map((r) => {
                  const pct = Math.min(100, Math.round((r.readability.fk_grade_en / 12) * 100));
                  return (
                    <div key={r.id} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-[#181A1B] truncate">{r.condition}</span>
                        <span
                          className={`font-mono-audit font-bold ${
                            r.readability.target_grade_met ? 'text-[#047857]' : 'text-red-700'
                          }`}
                        >
                          {r.readability.fk_grade_en}
                        </span>
                      </div>
                      <div className="relative h-2.5 rounded-full bg-white border border-[#E6E4DF] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            r.readability.target_grade_met ? 'bg-[#059669]' : 'bg-red-600'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                        {/* Grade 8.0 target marker (8/12 = 66.7%) */}
                        <div
                          className="absolute top-0 bottom-0 w-0.5 bg-[#0E7490]"
                          style={{ left: '66.7%' }}
                          title="Grade 8.0 Target"
                        />
                      </div>
                    </div>
                  );
                })}
                <div className="pt-2 border-t border-[#E6E4DF] flex items-center justify-between text-[11px] text-[#555961]">
                  <span>0.0 (Simplest)</span>
                  <span className="font-bold text-[#0E7490]">| Grade 8.0 Limit</span>
                  <span>12.0</span>
                </div>
              </div>
            </div>

            {/* Right 8 cols: Detailed Case Table */}
            <div className="lg:col-span-8 bento-card overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-[#F7F6F3] border-b border-[#E6E4DF] text-[11px] font-bold uppercase tracking-wider text-[#555961]">
                    <th className="p-3.5">Case ID</th>
                    <th className="p-3.5">Condition</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5">EN / HI Score</th>
                    <th className="p-3.5">Meds / F/U</th>
                    <th className="p-3.5">EN FKGL</th>
                    <th className="p-3.5">HI Words</th>
                  </tr>
                </thead>
                <tbody>
                  {report.results.map((r) => (
                    <tr
                      key={r.id}
                      className="border-b border-[#ECEAE4] last:border-b-0 hover:bg-[#FAF9F6] transition-colors"
                    >
                      <td className="p-3.5 font-mono-audit text-xs font-semibold text-[#181A1B]">
                        {r.id}
                      </td>
                      <td className="p-3.5">
                        <div className="font-bold text-[#181A1B]">{r.condition}</div>
                        <div className="text-xs text-[#555961]">{r.title}</div>
                      </td>
                      <td className="p-3.5">
                        {r.faithfulness.passed ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#047857] bg-[#E7F6EE] px-2.5 py-0.5 rounded-full">
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            PASS
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-red-800 bg-red-50 border border-red-200 px-2.5 py-0.5 rounded-full">
                            <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                            FAIL
                          </span>
                        )}
                      </td>
                      <td className="p-3.5 font-mono-audit text-xs text-[#181A1B]">
                        {r.faithfulness.english_score} / {r.faithfulness.hindi_score}
                      </td>
                      <td className="p-3.5 font-mono-audit text-xs text-[#555961]">
                        {r.med_count} meds &bull; {r.followup_count} F/U
                      </td>
                      <td className="p-3.5 font-mono-audit text-xs">
                        <span
                          className={
                            r.readability.target_grade_met
                              ? 'text-[#047857] font-bold'
                              : 'text-red-700 font-bold'
                          }
                        >
                          {r.readability.fk_grade_en}
                        </span>
                      </td>
                      <td className="p-3.5 font-mono-audit text-xs text-[#181A1B]">
                        {r.readability.word_count_hi}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
