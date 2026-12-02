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

  return (
    <div className="space-y-5">
      {/* Header Card */}
      <div className="healix-card p-5 sm:p-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#EAF2FD] text-[#257CE2] flex items-center justify-center shrink-0">
            <BarChart3 className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-xl sm:text-2xl text-[#102347]">
              Clinical Accuracy &amp; Readability Audit
            </h2>
            <p className="text-xs text-[#4B5B76] mt-0.5">
              Runs the shared Faithfulness Gate &amp; Readability Scorer used by{' '}
              <code className="font-mono-audit bg-[#F6FAFE] px-1.5 py-0.5 rounded border border-[#DCE7F3]">
                evaluate.py
              </code>{' '}
              across all dataset cases.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={runEval}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-[3px] bg-[#102347] text-white text-xs sm:text-sm font-bold hover:bg-[#1E3A6E] disabled:opacity-50 transition-colors"
        >
          <Play className="w-3.5 h-3.5" aria-hidden="true" />
          {loading ? 'Evaluating...' : 'Re-Run Batch Eval'}
        </button>
      </div>

      {error && (
        <div role="alert" className="bg-red-50 border border-red-300 rounded-md p-4 text-sm text-red-800">
          {error}
        </div>
      )}

      {report && (
        <>
          {/* 4 Metric Cards */}
          <div className="healix-card overflow-hidden grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#DCE7F3]">
            <div className="p-5">
              <div className="text-xs font-semibold text-[#4B5B76]">Faithfulness Pass Rate</div>
              <div className="font-display text-3xl text-[#059669] mt-1">{passPct}%</div>
              <div className="text-xs text-[#4B5B76] mt-1">{report.total_cases} cases evaluated</div>
            </div>

            <div className="p-5">
              <div className="text-xs font-semibold text-[#4B5B76]">Avg Faithfulness Score</div>
              <div className="font-display text-3xl text-[#102347] mt-1">
                {report.avg_faithfulness_score}%
              </div>
              <div className="text-xs text-[#4B5B76] mt-1 font-mono-audit">
                EN {report.avg_english_score} &bull; HI {report.avg_hindi_score}
              </div>
            </div>

            <div className="p-5">
              <div className="text-xs font-semibold text-[#4B5B76]">English Reading Level</div>
              <div className="font-display text-3xl text-[#257CE2] mt-1">
                FKGL {report.avg_fk_grade_en}
              </div>
              <div className="text-xs text-[#4B5B76] mt-1">
                Target &le; 8.0 ({Math.round(report.readability_pass_rate * 100)}% pass)
              </div>
            </div>

            <div className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#4B5B76]">Total Hallucinations</span>
                <ShieldCheck
                  className={`w-4 h-4 ${
                    report.total_hallucinations === 0 ? 'text-[#059669]' : 'text-[#DC2626]'
                  }`}
                  aria-hidden="true"
                />
              </div>
              <div
                className={`font-display text-3xl mt-1 ${
                  report.total_hallucinations === 0 ? 'text-[#059669]' : 'text-[#DC2626]'
                }`}
              >
                {report.total_hallucinations}
              </div>
              <div className="text-xs text-[#4B5B76] mt-1">
                Med Recall {Math.round(report.avg_medication_recall * 100)}% &bull; Dose{' '}
                {Math.round(report.avg_dose_accuracy * 100)}%
              </div>
            </div>
          </div>

          {/* Case Table */}
          <div className="healix-card overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#F2F7FD] border-b border-[#DCE7F3] text-[11px] font-bold uppercase tracking-wider text-[#4B5B76]">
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
                    className="border-b border-[#DCE7F3] last:border-b-0 hover:bg-[#F8FBFF] transition-colors"
                  >
                    <td className="p-3.5 font-mono-audit text-xs font-semibold text-[#102347]">
                      {r.id}
                    </td>
                    <td className="p-3.5">
                      <div className="font-bold text-[#102347]">{r.condition}</div>
                      <div className="text-xs text-[#4B5B76]">{r.title}</div>
                    </td>
                    <td className="p-3.5">
                      {r.faithfulness.passed ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#047857] bg-[#E6F4EC] px-2.5 py-0.5 rounded-full">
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
                    <td className="p-3.5 font-mono-audit text-xs text-[#102347]">
                      {r.faithfulness.english_score} / {r.faithfulness.hindi_score}
                    </td>
                    <td className="p-3.5 font-mono-audit text-xs text-[#4B5B76]">
                      {r.med_count} meds &bull; {r.followup_count} F/U
                    </td>
                    <td className="p-3.5 font-mono-audit text-xs">
                      <span
                        className={
                          r.readability.target_grade_met
                            ? 'text-[#047857] font-bold'
                            : 'text-[#DC2626] font-bold'
                        }
                      >
                        {r.readability.fk_grade_en}
                      </span>
                    </td>
                    <td className="p-3.5 font-mono-audit text-xs text-[#102347]">
                      {r.readability.word_count_hi}
                    </td>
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
