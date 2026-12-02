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
  const { extracted, medications_plain, warning_signs, diet_guidance, activity_guidance, follow_ups } = plan;

  return (
    <div className="space-y-6">
      {/* Patient & Diagnosis Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-bold text-slate-900">
              {extracted.patient_name || 'Patient Care Plan'}
            </h2>
            {extracted.patient_age_sex && (
              <span className="text-xs font-semibold bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-full">
                {extracted.patient_age_sex}
              </span>
            )}
            {extracted.discharge_date && (
              <span className="text-xs font-semibold bg-cyan-50 text-cyan-900 border border-cyan-200 px-2.5 py-0.5 rounded-full">
                Discharged: {extracted.discharge_date}
              </span>
            )}
          </div>
          {showEn && extracted.diagnosis_en && (
            <p className="text-base text-slate-800">
              <strong className="text-cyan-900">Why you were in the hospital:</strong>{' '}
              {extracted.diagnosis_en}
            </p>
          )}
          {showHi && extracted.diagnosis_hi && (
            <p className="text-base text-slate-800 font-hi">
              <strong className="text-cyan-900">अस्पताल में भर्ती का कारण:</strong>{' '}
              {extracted.diagnosis_hi}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => setShowProvenance((v) => !v)}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border ${
            showProvenance
              ? 'bg-cyan-50 border-cyan-300 text-cyan-900'
              : 'bg-slate-50 border-slate-300 text-slate-700'
          }`}
        >
          <FileSearch className="w-4 h-4" aria-hidden="true" />
          {showProvenance ? 'Provenance Spans: ON' : 'Provenance Spans: OFF'}
        </button>
      </div>

      {/* Medications Section */}
      <section aria-label="Medications" className="space-y-3">
        <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
          <Pill className="w-5 h-5 text-cyan-700" aria-hidden="true" />
          {showEn && showHi
            ? 'Your Medicines / आपकी दवाइयां'
            : showHi
            ? 'आपकी दवाइयां'
            : 'Your Medicines'}
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {medications_plain.map((med) => (
            <article
              key={med.id}
              className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h4 className="text-base font-bold text-slate-900">{med.name}</h4>
                  <span className="text-xs font-bold px-2.5 py-1 rounded-md bg-cyan-50 text-cyan-900 border border-cyan-200">
                    {med.dose_display}
                  </span>
                </div>

                {showEn && (
                  <p className="text-sm text-slate-800 leading-relaxed">
                    {med.plain_instruction_en}
                  </p>
                )}
                {showHi && (
                  <p className="text-sm text-slate-800 font-hi leading-relaxed bg-slate-50 rounded-lg p-2.5 border border-slate-200">
                    {med.plain_instruction_hi}
                  </p>
                )}

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {med.timing_slots.map((slot) => (
                    <span
                      key={slot}
                      className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200"
                    >
                      <Clock className="w-3 h-3" aria-hidden="true" />
                      {slot}
                    </span>
                  ))}
                  <span className="text-xs font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                    {showHi && !showEn ? med.how_long_hi : med.how_long_en}
                  </span>
                </div>
              </div>

              {showProvenance && (
                <div className="pt-2 border-t border-slate-100">
                  <span className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-0.5">
                    Source Span
                  </span>
                  <code className="block font-mono-audit text-xs text-slate-700 bg-slate-50 rounded px-2 py-1 border border-slate-200 break-words">
                    {med.source_span}
                  </code>
                </div>
              )}
            </article>
          ))}
        </div>
      </section>

      {/* Emergency Red Flags (Strictly Red #DC2626) */}
      {warning_signs.length > 0 && (
        <section
          aria-label="Emergency Warning Signs"
          className="bg-red-50/70 border-2 border-red-600 rounded-xl p-5 space-y-3"
        >
          <h3 className="text-lg font-bold text-red-800 flex items-center gap-2">
            <AlertOctagon className="w-5 h-5 text-red-700" aria-hidden="true" />
            {showEn && showHi
              ? 'Return to Hospital Immediately If / तुरंत अस्पताल जाएं यदि'
              : showHi
              ? 'खतरे के लक्षण — तुरंत अस्पताल जाएं यदि:'
              : 'Return to Hospital Immediately If:'}
          </h3>
          <ul className="space-y-2.5">
            {warning_signs.map((w) => (
              <li key={w.id} className="bg-white border border-red-200 rounded-lg p-3 space-y-1">
                {showEn && <p className="text-sm font-semibold text-red-950">{w.text_en}</p>}
                {showHi && <p className="text-sm font-semibold text-red-950 font-hi">{w.text_hi}</p>}
                {showProvenance && (
                  <code className="block font-mono-audit text-xs text-slate-600 pt-1">
                    Source: {w.source_span}
                  </code>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Diet & Activity Guidance */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {diet_guidance.length > 0 && (
          <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Utensils className="w-5 h-5 text-cyan-700" aria-hidden="true" />
              {showEn && showHi
                ? 'Food & Drink / खान-पान'
                : showHi
                ? 'खान-पान की सलाह'
                : 'Food & Drink'}
            </h3>
            <ul className="space-y-2.5">
              {diet_guidance.map((d) => (
                <li key={d.id} className="border-l-4 border-cyan-600 pl-3 py-0.5 space-y-1">
                  {showEn && <p className="text-sm text-slate-800">{d.text_en}</p>}
                  {showHi && <p className="text-sm text-slate-800 font-hi">{d.text_hi}</p>}
                  {showProvenance && (
                    <code className="block font-mono-audit text-xs text-slate-500">
                      Source: {d.source_span}
                    </code>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        {activity_guidance.length > 0 && (
          <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Activity className="w-5 h-5 text-emerald-700" aria-hidden="true" />
              {showEn && showHi
                ? 'Daily Care & Activity / दैनिक देखभाल'
                : showHi
                ? 'दैनिक देखभाल और गतिविधियां'
                : 'Daily Care & Activity'}
            </h3>
            <ul className="space-y-2.5">
              {activity_guidance.map((a) => (
                <li key={a.id} className="border-l-4 border-emerald-600 pl-3 py-0.5 space-y-1">
                  {showEn && <p className="text-sm text-slate-800">{a.text_en}</p>}
                  {showHi && <p className="text-sm text-slate-800 font-hi">{a.text_hi}</p>}
                  {showProvenance && (
                    <code className="block font-mono-audit text-xs text-slate-500">
                      Source: {a.source_span}
                    </code>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      {/* Follow-up Visits */}
      {follow_ups.length > 0 && (
        <section className="bg-white border border-cyan-300 rounded-xl p-5 space-y-3">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <CalendarClock className="w-5 h-5 text-cyan-700" aria-hidden="true" />
            {showEn && showHi
              ? 'Next Doctor Visit / अगली डॉक्टर जांच'
              : showHi
              ? 'अगली डॉक्टर जांच (फॉलो-अप)'
              : 'Next Doctor Visit'}
          </h3>
          <div className="space-y-2.5">
            {follow_ups.map((fu, idx) => (
              <div
                key={idx}
                className="bg-cyan-50/50 border border-cyan-200 rounded-lg p-3.5 space-y-1"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-slate-900">{fu.clinic_or_doctor}</span>
                  <span className="text-sm font-bold px-3 py-1 rounded-md bg-cyan-700 text-white">
                    {fu.date_text}
                    {fu.time_text ? ` • ${fu.time_text}` : ''}
                  </span>
                </div>
                {showEn && fu.instructions_en && (
                  <p className="text-sm text-slate-800">{fu.instructions_en}</p>
                )}
                {showHi && fu.instructions_hi && (
                  <p className="text-sm text-slate-800 font-hi">{fu.instructions_hi}</p>
                )}
                {showProvenance && (
                  <code className="block font-mono-audit text-xs text-slate-600 pt-1">
                    Source: {fu.source_span}
                  </code>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
