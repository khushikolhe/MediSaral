import React, { useEffect, useState } from 'react';
import { CheckCircle2, Play, ShieldCheck, XCircle } from 'lucide-react';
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

  return (
    <div className="space-y-6">
      <section className="clinical-surface p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <h2 className="text-[1.75rem] sm:text-[2rem] font-bold tracking-[-0.02em] leading-tight text-[#102347]">
            Clinical accuracy and readability audit
          </h2>
          <p className="text-base text-[#4A5B75]">
            Executes the exact Faithfulness Gate and Readability Scorer shared with{' '}
            <code className="font-mono-span text-sm text-[#102347]">evaluate.py</code> across all
            discharge cases.
          </p>
        </div>

        <button
          type="button"
          onClick={runEval}
          disabled={loading}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#102347] text-white text-sm font-bold hover:bg-[#1E3A6E] disabled:opacity-50 transition-[background-color] duration-150"
        >
          <Play className="w-4 h-4" aria-hidden="true" />
          {loading ? 'Running evaluation...' : 'Re-run batch evaluation'}
        </button>
      </section>

      {error && (
        <div
          role="alert"
          className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-4 text-sm font-bold text-[#991B1B]"
        >
          {error}
        </div>
      )}

      {report && (
        <>
          {/* Flush 4-column metric bar */}
          <div className="clinical-surface overflow-hidden grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#DCE7F3] tabular-nums">
            <div className="p-6">
              <div className="text-sm text-[#4A5B75]">Faithfulness pass rate</div>
              <div className="text-3xl font-bold text-[#059669] mt-1">{passPct}%</div>
              <div className="text-sm text-[#4A5B75] mt-1">{report.total_cases} cases verified</div>
            </div>

            <div className="p-6">
              <div className="text-sm text-[#4A5B75]">Average faithfulness score</div>
              <div className="text-3xl font-bold text-[#102347] mt-1">
                {report.avg_faithfulness_score}%
              </div>
              <div className="text-sm text-[#4A5B75] mt-1">
                English {report.avg_english_score}% &middot; Hindi {report.avg_hindi_score}%
              </div>
            </div>

            <div className="p-6">
              <div className="text-sm text-[#4A5B75]">English reading level</div>
              <div className="text-3xl font-bold text-[#0891B2] mt-1">
                FKGL {report.avg_fk_grade_en}
              </div>
              <div className="text-sm text-[#4A5B75] mt-1">
                Target &le; 8.0 ({Math.round(report.readability_pass_rate * 100)}% pass)
              </div>
            </div>

            <div className="p-6">
              <div className="flex items-center justify-between">
                <span className="text-sm text-[#4A5B75]">Hallucinations detected</span>
                <ShieldCheck
                  className={`w-4 h-4 ${
                    report.total_hallucinations === 0 ? 'text-[#059669]' : 'text-[#DC2626]'
                  }`}
                  aria-hidden="true"
                />
              </div>
              <div
                className={`text-3xl font-bold mt-1 ${
                  report.total_hallucinations === 0 ? 'text-[#059669]' : 'text-[#DC2626]'
                }`}
              >
                {report.total_hallucinations}
              </div>
              <div className="text-sm text-[#4A5B75] mt-1">
                Med recall {Math.round(report.avg_medication_recall * 100)}% &middot; Dose{' '}
                {Math.round(report.avg_dose_accuracy * 100)}%
              </div>
            </div>
          </div>

          {/* Audit case table */}
          <div className="clinical-surface overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm tabular-nums">
              <thead>
                <tr className="bg-[#F2F8FD] border-b border-[#DCE7F3] text-[#102347]">
                  <th className="p-4 font-bold">Case ID</th>
                  <th className="p-4 font-bold">Clinical domain</th>
                  <th className="p-4 font-bold">Status</th>
                  <th className="p-4 font-bold">EN / HI score</th>
                  <th className="p-4 font-bold">Extracted items</th>
                  <th className="p-4 font-bold">EN FKGL</th>
                  <th className="p-4 font-bold">HI words</th>
                </tr>
              </thead>
              <tbody>
                {report.results.map((r) => (
                  <tr
                    key={r.id}
                    className="border-b border-[#EBF2F9] last:border-b-0 hover:bg-[#F8FBFF] transition-[background-color] duration-150"
                  >
                    <td className="p-4 font-mono-span text-[13px] font-bold text-[#102347]">
                      {r.id}
                    </td>
                    <td className="p-4">
                      <div className="font-bold text-[#102347]">{r.condition}</div>
                      <div className="text-sm text-[#4A5B75]">{r.title}</div>
                    </td>
                    <td className="p-4">
                      {r.faithfulness.passed ? (
                        <span className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#047857] bg-[#E6F4EC] px-2.5 py-0.5 rounded-full">
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          Pass
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] px-2.5 py-0.5 rounded-full">
                          <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          Fail
                        </span>
                      )}
                    </td>
                    <td className="p-4 text-[#102347] font-bold">
                      {r.faithfulness.english_score} / {r.faithfulness.hindi_score}
                    </td>
                    <td className="p-4 text-[#4A5B75]">
                      {r.med_count} meds &middot; {r.followup_count} follow-up
                    </td>
                    <td className="p-4 font-bold">
                      <span
                        className={
                          r.readability.target_grade_met ? 'text-[#059669]' : 'text-[#DC2626]'
                        }
                      >
                        {r.readability.fk_grade_en}
                      </span>
                    </td>
                    <td className="p-4 text-[#102347]">{r.readability.word_count_hi}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
};
