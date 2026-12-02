import React, { useState } from 'react';
import {
  Activity,
  AlertOctagon,
  CalendarClock,
  Clock,
  FileSearch,
  Pill,
  Utensils,
} from 'lucide-react';
import type { CarePlanResponse, LanguageMode } from '../types';

interface CarePlanViewProps {
  plan: CarePlanResponse;
  langMode: LanguageMode;
}

export const CarePlanView: React.FC<CarePlanViewProps> = ({ plan, langMode }) => {
  const [showProvenance, setShowProvenance] = useState(true);
  const showEn = langMode === 'en' || langMode === 'bilingual';
  const showHi = langMode === 'hi' || langMode === 'bilingual';
  const {
    extracted,
    medications_plain,
    warning_signs,
    diet_guidance,
    activity_guidance,
    follow_ups,
    readability,
    faithfulness,
  } = plan;

  return (
    <div className="space-y-5">
      {/* Asymmetric Row 1: Patient Diagnosis Bento Card + Floating Readability Sparkline Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left 8 cols: Patient & Diagnosis */}
        <div className="lg:col-span-8 bento-card p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#181A1B]">
                  {extracted.patient_name || 'Patient Care Plan'}
                </h2>
                {extracted.patient_age_sex && (
                  <span className="text-xs font-bold bg-[#F7F6F3] border border-[#E6E4DF] text-[#555961] px-3 py-0.5 rounded-full">
                    {extracted.patient_age_sex}
                  </span>
                )}
                {extracted.discharge_date && (
                  <span className="text-xs font-bold bg-[#EAF1FB] text-[#0E7490] px-3 py-0.5 rounded-full">
                    Discharged: {extracted.discharge_date}
                  </span>
                )}
              </div>

              {showEn && extracted.diagnosis_en && (
                <p className="text-base text-[#181A1B] leading-relaxed">
                  <strong className="text-[#0E7490]">Why you were in the hospital:</strong>{' '}
                  {extracted.diagnosis_en}
                </p>
              )}
              {showHi && extracted.diagnosis_hi && (
                <p className="text-base text-[#181A1B] font-hi leading-relaxed bento-subcard px-3.5 py-2.5">
                  <strong className="text-[#0E7490]">अस्पताल में भर्ती का कारण:</strong>{' '}
                  {extracted.diagnosis_hi}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowProvenance((v) => !v)}
              aria-pressed={showProvenance}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors shrink-0 ${
                showProvenance
                  ? 'bg-[#E7F6EE] border-[#9DC3AE] text-[#14532D]'
                  : 'bg-[#F7F6F3] border-[#E6E4DF] text-[#555961]'
              }`}
            >
              <FileSearch className="w-3.5 h-3.5" aria-hidden="true" />
              {showProvenance ? 'Provenance Spans: ON' : 'Provenance Spans: OFF'}
            </button>
          </div>
        </div>

        {/* Right 4 cols: Dribbble-inspired Readability Highlight Card */}
        <div className="lg:col-span-4 bento-card p-5 flex flex-col justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-[#181A1B]">Plain-Language Trust</h3>
            <p className="text-xs text-[#555961]">Class-8 readability &amp; dual-language parity</p>
          </div>

          <div className="bento-subcard p-3 space-y-2.5">
            {/* Elevated Metric Card (Dribbble Vitamin D card inspiration) */}
            <div className="bg-white border border-[#E6E4DF] rounded-2xl p-3.5 shadow-[0_6px_18px_-6px_rgba(24,26,27,0.08)] flex items-end justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-[#181A1B]">Reading Level</div>
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#047857] mt-0.5">
                  <span className="w-2 h-1.5 rounded-full bg-[#059669]" aria-hidden="true" />
                  {readability.target_grade_met ? 'Optimal' : 'Check Grade'}
                </div>
                <div className="mt-2 flex items-baseline gap-1">
                  <span className="text-2xl font-bold tabular-nums text-[#181A1B]">
                    {readability.fk_grade_en}
                  </span>
                  <span className="text-[11px] font-semibold text-[#555961]">FKGL</span>
                </div>
              </div>

              {/* Clean SVG Sparkline with vertical threshold dashed line */}
              <div className="w-28 h-14 shrink-0">
                <svg
                  viewBox="0 0 112 56"
                  className="w-full h-full overflow-visible"
                  role="img"
                  aria-label={`Readability metrics: FKGL ${readability.fk_grade_en}, Flesch Ease ${readability.flesch_ease_en}, Faithfulness ${faithfulness.score}%`}
                >
                  <defs>
                    <linearGradient id="readabilitySparkFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#059669" stopOpacity="0.22" />
                      <stop offset="100%" stopColor="#059669" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <line
                    x1="96"
                    y1="4"
                    x2="96"
                    y2="52"
                    stroke="#0891B2"
                    strokeWidth="1.5"
                    strokeDasharray="3 3"
                  />
                  <path
                    d="M 6 38 L 36 30 L 66 22 L 96 26 L 96 52 L 6 52 Z"
                    fill="url(#readabilitySparkFill)"
                  />
                  <path
                    d="M 6 38 L 36 30 L 66 22 L 96 26"
                    fill="none"
                    stroke="#059669"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <circle cx="6" cy="38" r="2.5" fill="#059669" />
                  <circle cx="36" cy="30" r="2.5" fill="#059669" />
                  <circle cx="66" cy="22" r="2.5" fill="#059669" />
                  <circle cx="96" cy="26" r="3" fill="#FFFFFF" stroke="#059669" strokeWidth="2" />
                </svg>
              </div>
            </div>

            {/* Clean unobscured trust chips */}
            <div className="flex flex-wrap gap-1.5">
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-white border border-[#E6E4DF] text-[#555961]">
                &bull; Flesch Ease {readability.flesch_ease_en}
              </span>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-white border border-[#E6E4DF] text-[#555961]">
                &bull; Span Grounded
              </span>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-white border border-[#E6E4DF] text-[#555961]">
                &bull; Hindi Parity
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Emergency Red Flags (Strictly Red #DC2626 per AGENTS.md) */}
      {warning_signs.length > 0 && (
        <section
          aria-label="Emergency Warning Signs"
          className="bg-red-50/80 border-2 border-red-600 rounded-3xl p-5 sm:p-6 space-y-3"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-red-100 text-red-700 flex items-center justify-center shrink-0">
              <AlertOctagon className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 className="text-lg font-bold text-red-900">
              {showEn && showHi
                ? 'Return to Hospital Immediately If / तुरंत अस्पताल जाएं यदि'
                : showHi
                ? 'खतरे के लक्षण — तुरंत अस्पताल जाएं यदि:'
                : 'Return to Hospital Immediately If:'}
            </h3>
          </div>
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {warning_signs.map((w) => (
              <li
                key={w.id}
                className="bg-white border border-red-200 rounded-2xl p-3.5 space-y-1"
              >
                {showEn && <p className="text-sm font-bold text-red-950">{w.text_en}</p>}
                {showHi && <p className="text-sm font-bold text-red-950 font-hi">{w.text_hi}</p>}
                {showProvenance && (
                  <code className="block font-mono-audit text-[11px] text-[#555961] pt-1">
                    Source: {w.source_span}
                  </code>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Medications Bento Section */}
      <section aria-label="Medications" className="space-y-3">
        <div className="flex items-center justify-between gap-2 px-1">
          <h3 className="text-lg font-bold text-[#181A1B] flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl bg-[#DCF4E8] text-[#047857] inline-flex items-center justify-center">
              <Pill className="w-4 h-4" aria-hidden="true" />
            </span>
            {showEn && showHi
              ? 'Your Medicines / आपकी दवाइयां'
              : showHi
              ? 'आपकी दवाइयां'
              : 'Your Medicines'}
          </h3>
          <span className="text-xs font-bold px-3 py-1 rounded-full bg-white border border-[#E6E4DF] text-[#555961]">
            {medications_plain.length} prescriptions verified
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {medications_plain.map((med) => (
            <article
              key={med.id}
              className="bento-card bento-card-interactive p-5 flex flex-col justify-between gap-3.5"
            >
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-[#DCF4E8] text-[#047857] flex items-center justify-center shrink-0">
                      <Pill className="w-4 h-4" aria-hidden="true" />
                    </div>
                    <h4 className="text-base font-bold text-[#181A1B]">{med.name}</h4>
                  </div>
                  <span className="text-xs font-bold px-3 py-1 rounded-full bg-[#F7F6F3] text-[#0E7490] border border-[#E6E4DF]">
                    {med.dose_display}
                  </span>
                </div>

                {showEn && (
                  <p className="text-sm text-[#181A1B] leading-relaxed">
                    {med.plain_instruction_en}
                  </p>
                )}
                {showHi && (
                  <p className="text-sm text-[#181A1B] font-hi leading-relaxed bento-subcard p-3">
                    {med.plain_instruction_hi}
                  </p>
                )}

                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {med.timing_slots.map((slot) => (
                    <span
                      key={slot}
                      className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#E7F6EE] text-[#047857]"
                    >
                      <Clock className="w-3 h-3" aria-hidden="true" />
                      {slot}
                    </span>
                  ))}
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#F7F6F3] border border-[#E6E4DF] text-[#555961]">
                    {showHi && !showEn ? med.how_long_hi : med.how_long_en}
                  </span>
                </div>
              </div>

              {showProvenance && (
                <div className="pt-2.5 border-t border-[#ECEAE4]">
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-[#555961] mb-1">
                    Source Span
                  </span>
                  <code className="block font-mono-audit text-xs text-[#555961] bg-[#F7F6F3] rounded-xl px-2.5 py-1.5 border border-[#ECEAE4] break-words">
                    {med.source_span}
                  </code>
                </div>
              )}
            </article>
          ))}
        </div>
      </section>

      {/* Bottom 3-Column Bento Row: Diet | Daily Care | Follow-Up */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {diet_guidance.length > 0 && (
          <section className="lg:col-span-4 bento-card p-5 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#E8F0FC] text-[#2563EB] flex items-center justify-center shrink-0">
                <Utensils className="w-4 h-4" aria-hidden="true" />
              </div>
              <h3 className="text-base font-bold text-[#181A1B]">
                {showEn && showHi
                  ? 'Food & Drink / खान-पान'
                  : showHi
                  ? 'खान-पान की सलाह'
                  : 'Food & Drink'}
              </h3>
            </div>
            <ul className="space-y-2.5">
              {diet_guidance.map((d) => (
                <li key={d.id} className="bento-subcard p-3 space-y-1">
                  {showEn && <p className="text-sm text-[#181A1B]">{d.text_en}</p>}
                  {showHi && <p className="text-sm text-[#181A1B] font-hi">{d.text_hi}</p>}
                  {showProvenance && (
                    <code className="block font-mono-audit text-[11px] text-[#555961] pt-0.5">
                      Source: {d.source_span}
                    </code>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        {activity_guidance.length > 0 && (
          <section className="lg:col-span-4 bento-card p-5 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#FDF0E4] text-[#C2410C] flex items-center justify-center shrink-0">
                <Activity className="w-4 h-4" aria-hidden="true" />
              </div>
              <h3 className="text-base font-bold text-[#181A1B]">
                {showEn && showHi
                  ? 'Daily Care & Activity / दैनिक देखभाल'
                  : showHi
                  ? 'दैनिक देखभाल और गतिविधियां'
                  : 'Daily Care & Activity'}
              </h3>
            </div>
            <ul className="space-y-2.5">
              {activity_guidance.map((a) => (
                <li key={a.id} className="bento-subcard p-3 space-y-1">
                  {showEn && <p className="text-sm text-[#181A1B]">{a.text_en}</p>}
                  {showHi && <p className="text-sm text-[#181A1B] font-hi">{a.text_hi}</p>}
                  {showProvenance && (
                    <code className="block font-mono-audit text-[11px] text-[#555961] pt-0.5">
                      Source: {a.source_span}
                    </code>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        {follow_ups.length > 0 && (
          <section className="lg:col-span-4 bento-card p-5 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#EAF1FB] text-[#0E7490] flex items-center justify-center shrink-0">
                <CalendarClock className="w-4 h-4" aria-hidden="true" />
              </div>
              <h3 className="text-base font-bold text-[#181A1B]">
                {showEn && showHi
                  ? 'Next Doctor Visit / अगली डॉक्टर जांच'
                  : showHi
                  ? 'अगली डॉक्टर जांच (फॉलो-अप)'
                  : 'Next Doctor Visit'}
              </h3>
            </div>
            <div className="space-y-2.5">
              {follow_ups.map((fu, idx) => (
                <div key={idx} className="bento-subcard p-3.5 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-sm text-[#181A1B]">{fu.clinic_or_doctor}</span>
                    <span className="text-xs font-bold px-3 py-1 rounded-full bg-[#0E7490] text-white">
                      {fu.date_text}
                      {fu.time_text ? ` • ${fu.time_text}` : ''}
                    </span>
                  </div>
                  {showEn && fu.instructions_en && (
                    <p className="text-sm text-[#181A1B]">{fu.instructions_en}</p>
                  )}
                  {showHi && fu.instructions_hi && (
                    <p className="text-sm text-[#181A1B] font-hi">{fu.instructions_hi}</p>
                  )}
                  {showProvenance && (
                    <code className="block font-mono-audit text-[11px] text-[#555961] pt-0.5">
                      Source: {fu.source_span}
                    </code>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
