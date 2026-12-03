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
      aria-label="Clinical faithfulness safety alert"
      className="rounded-xl border border-[#DC2626] border-l-4 bg-[#FEF2F2] p-5 text-[#7F1D1D] space-y-3 no-print"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-[#DC2626] shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-1">
          <h3 className="text-base font-bold text-[#7F1D1D]">
            Safety review needed: verification flagged differences
          </h3>
          <p className="text-sm text-[#991B1B] tabular-nums">
            Accuracy score: <strong>{faithfulness.score}%</strong> &middot; Reading grade:{' '}
            <strong>FKGL {readability.fk_grade_en}</strong> &middot; Engine:{' '}
            <strong>{modeUsed === 'hybrid_gemini' ? 'Hybrid Gemini' : 'Deterministic'}</strong>
          </p>
        </div>
      </div>

      {faithfulness.issues.length > 0 && (
        <ul className="divide-y divide-red-200 border-t border-red-200 pt-2 text-sm">
          {faithfulness.issues.map((issue, i) => (
            <li key={i} className="py-2 text-[#7F1D1D]">
              <strong className="font-mono-span text-xs mr-1.5">[{issue.code}]</strong>
              <span className="text-[#991B1B] mr-1.5">({issue.language})</span>
              {issue.message}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};
