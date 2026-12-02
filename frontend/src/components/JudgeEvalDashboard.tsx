import React, { useEffect, useState } from 'react';
import { BarChart3, CheckCircle2, Play, XCircle } from 'lucide-react';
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

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-cyan-700" aria-hidden="true" />
            Judge Evaluation Dashboard
          </h3>
          <p className="text-xs text-slate-600 mt-0.5">
            Runs the exact shared Faithfulness Gate &amp; Readability Scorer used by{' '}
            <code className="font-mono-audit">evaluate.py</code> across all dataset cases.
          </p>
        </div>

        <button
          type="button"
          onClick={runEval}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-700 text-white text-sm font-bold hover:bg-cyan-800 disabled:opacity-50"
        >
          <Play className="w-4 h-4" aria-hidden="true" />
          {loading ? 'Evaluating...' : 'Re-Run Batch Eval'}
        </button>
      </div>

      {error && (
        <div role="alert" className="bg-red-50 border border-red-300 rounded-xl p-4 text-sm text-red-800">
          {error}
        </div>
      )}

      {report && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-600">Faithfulness Pass Rate</div>
              <div className="text-2xl font-bold text-emerald-700 mt-1">
                {Math.round(report.pass_rate * 100)}%
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                {report.total_cases} cases evaluated
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-600">Avg Faithfulness Score</div>
              <div className="text-2xl font-bold text-slate-900 mt-1">
                {report.avg_faithfulness_score}
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                EN {report.avg_english_score} &bull; HI {report.avg_hindi_score}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-600">Avg English Reading Level</div>
              <div className="text-2xl font-bold text-cyan-800 mt-1">
                FKGL {report.avg_fk_grade_en}
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                Target &le; 8.0 ({Math.round(report.readability_pass_rate * 100)}% pass)
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-600">Total Hallucinations</div>
              <div
                className={`text-2xl font-bold mt-1 ${
                  report.total_hallucinations === 0 ? 'text-emerald-700' : 'text-red-700'
                }`}
              >
                {report.total_hallucinations}
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                Med Recall {Math.round(report.avg_medication_recall * 100)}% &bull; Dose{' '}
                {Math.round(report.avg_dose_accuracy * 100)}%
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-200 text-xs uppercase tracking-wide text-slate-700">
                  <th className="p-3">Case ID</th>
                  <th className="p-3">Condition</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">EN / HI Score</th>
                  <th className="p-3">Meds / F/U</th>
                  <th className="p-3">EN FKGL</th>
                  <th className="p-3">HI Words</th>
                </tr>
              </thead>
              <tbody>
                {report.results.map((r) => (
                  <tr key={r.id} className="border-b border-slate-100 last:border-b-0">
                    <td className="p-3 font-mono-audit text-xs font-semibold text-slate-800">
                      {r.id}
                    </td>
                    <td className="p-3">
                      <div className="font-semibold text-slate-900">{r.condition}</div>
                      <div className="text-xs text-slate-500">{r.title}</div>
                    </td>
                    <td className="p-3">
                      {r.faithfulness.passed ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          PASS
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-red-800 bg-red-50 border border-red-200 px-2 py-0.5 rounded-full">
                          <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          FAIL
                        </span>
                      )}
                    </td>
                    <td className="p-3 font-mono-audit text-xs">
                      {r.faithfulness.english_score} / {r.faithfulness.hindi_score}
                    </td>
                    <td className="p-3 font-mono-audit text-xs">
                      {r.med_count} meds &bull; {r.followup_count} F/U
                    </td>
                    <td className="p-3 font-mono-audit text-xs">
                      <span
                        className={
                          r.readability.target_grade_met
                            ? 'text-emerald-800 font-bold'
                            : 'text-red-700 font-bold'
                        }
                      >
                        {r.readability.fk_grade_en}
                      </span>
                    </td>
                    <td className="p-3 font-mono-audit text-xs">{r.readability.word_count_hi}</td>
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
