import React from 'react';
import { AlertTriangle } from 'lucide-react';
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
  return (
    <section
      role="alert"
      aria-label="Clinical Faithfulness Safety Alert"
      className="rounded-3xl border-2 border-[#DC2626] bg-red-50 p-5 text-red-950 space-y-3 no-print"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-2xl bg-red-100 text-[#DC2626] flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-base font-bold text-red-950">
              Safety Review Needed — Verification Flagged Differences
            </h3>
            <p className="text-xs sm:text-sm text-red-900 mt-0.5">
              Accuracy Score: <strong>{faithfulness.score}%</strong> &bull; FKGL{' '}
              <strong>{readability.fk_grade_en}</strong> &bull; Mode:{' '}
              <span className="font-mono-audit text-xs">
                {modeUsed === 'hybrid_gemini' ? 'HYBRID' : 'DETERMINISTIC'}
              </span>
            </p>
          </div>
        </div>
      </div>

      {faithfulness.issues.length > 0 && (
        <ul className="space-y-1.5 text-xs">
          {faithfulness.issues.map((issue, i) => (
            <li key={i} className="bg-white border border-red-200 rounded-xl p-2.5 text-red-900">
              <strong>[{issue.code}]</strong> ({issue.language}): {issue.message}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};
