import React, { useState } from 'react';
import {
  Activity,
  AlertOctagon,
  CalendarClock,
  CalendarDays,
  Coffee,
  Droplets,
  FileSearch,
  Info,
  Moon,
  Pill,
  Printer,
  Sun,
  Sunset,
  Syringe,
  Utensils,
  Wind,
} from 'lucide-react';
import type { CarePlanResponse, ExtractedMedication, LanguageMode } from '../types';

interface CarePlanViewProps {
  plan: CarePlanResponse;
  langMode: LanguageMode;
  onOpenTimetable?: () => void;
  onOpenFridgeSheet?: () => void;
}

function getFormIcon(form?: string) {
  const f = (form || '').toLowerCase();
  if (f.includes('inj')) return Syringe;
  if (f.includes('inhal')) return Wind;
  if (f.includes('syrup') || f.includes('drop')) return Droplets;
  return Pill;
}

function getSlotMeta(slot: string) {
  const s = slot.toLowerCase();
  if (s.includes('morn')) return { Icon: Sun, hi: 'सुबह', color: 'text-[#B45309]' };
  if (s.includes('after')) return { Icon: Coffee, hi: 'दोपहर', color: 'text-[#0891B2]' };
  if (s.includes('even')) return { Icon: Sunset, hi: 'शाम', color: 'text-[#C2410C]' };
  return { Icon: Moon, hi: 'रात', color: 'text-[#3730A3]' };
}

export const CarePlanView: React.FC<CarePlanViewProps> = ({
  plan,
  langMode,
  onOpenTimetable,
  onOpenFridgeSheet,
}) => {
  const [showProvenance, setShowProvenance] = useState(false);
  const showEn = langMode === 'en' || langMode === 'bilingual';
  const showHi = langMode === 'hi' || langMode === 'bilingual';

  const {
    extracted,
    medications_plain,
    warning_signs,
    diet_guidance,
    activity_guidance,
    follow_ups,
  } = plan;

  const medMetaById = new Map<string, ExtractedMedication>(
    extracted.medications.map((m) => [m.id, m]),
  );

  return (
    <div className="space-y-10">
      {/* Section 1: Diagnosis / Reason for Hospital Stay */}
      <section
        aria-label="Why you were in the hospital"
        className="clinical-surface p-6 sm:p-8 print-break-inside-avoid"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-3 max-w-3xl">
            <h2 className="text-[1.75rem] sm:text-[2rem] font-bold tracking-[-0.02em] leading-tight text-[#102347]">
              {showHi && !showEn
                ? 'अस्पताल में भर्ती होने का कारण'
                : 'Why you were in the hospital'}
            </h2>
            {extracted.discharge_date && (
              <p className="text-sm text-[#4A5B75] tabular-nums">
                Discharge date: <strong className="text-[#102347]">{extracted.discharge_date}</strong>
              </p>
            )}
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={showProvenance}
            onClick={() => setShowProvenance((v) => !v)}
            className={`no-print inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold border transition-[background-color,border-color,color] duration-150 ${
              showProvenance
                ? 'bg-[#102347] border-[#102347] text-white'
                : 'bg-[#F6FAFE] border-[#DCE7F3] text-[#102347] hover:border-[#0891B2]'
            }`}
          >
            <FileSearch className="w-4 h-4" aria-hidden="true" />
            {showProvenance ? 'Hide hospital source lines' : 'Show hospital source lines'}
          </button>
        </div>

        <div className="mt-5 space-y-3 max-w-4xl">
          {showEn && extracted.diagnosis_en && (
            <p className="text-base text-[#102347] leading-relaxed">{extracted.diagnosis_en}</p>
          )}
          {showHi && extracted.diagnosis_hi && (
            <p className="text-base text-[#102347] font-hi leading-relaxed bg-[#F4F9FE] border-l-2 border-[#0891B2] px-4 py-3 rounded-r-md">
              {extracted.diagnosis_hi}
            </p>
          )}
        </div>
      </section>

      {/* Section 2: Daily Medicines */}
      <section id="section-medicines" aria-label="Your medicines" className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-[1.75rem] sm:text-[2rem] font-bold tracking-[-0.02em] leading-tight text-[#102347]">
              {showEn && showHi
                ? 'Your medicines and daily schedule'
                : showHi
                ? 'आपकी दवाइयां और समय'
                : 'Your medicines and daily schedule'}
            </h2>
            <p className="text-base text-[#4A5B75]">
              Match each medicine strip name and dose carefully before taking it.
            </p>
          </div>

          <div className="flex items-center gap-3 no-print text-sm font-bold">
            {onOpenTimetable && (
              <button
                type="button"
                onClick={onOpenTimetable}
                className="inline-flex items-center gap-1.5 text-[#0891B2] hover:text-[#102347] transition-[color] duration-150"
              >
                <CalendarDays className="w-4 h-4" aria-hidden="true" />
                7-day timetable
              </button>
            )}
            {onOpenTimetable && onOpenFridgeSheet && (
              <span className="text-[#DCE7F3]" aria-hidden="true">
                |
              </span>
            )}
            {onOpenFridgeSheet && (
              <button
                type="button"
                onClick={onOpenFridgeSheet}
                className="inline-flex items-center gap-1.5 text-[#102347] hover:text-[#0891B2] transition-[color] duration-150"
              >
                <Printer className="w-4 h-4" aria-hidden="true" />
                Print A4 chart
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {medications_plain.map((med) => {
            const meta = medMetaById.get(med.id);
            const FormIcon = getFormIcon(meta?.form);
            return (
              <article
                key={med.id}
                className="clinical-surface p-6 flex flex-col justify-between gap-5 print-break-inside-avoid transition-[border-color] duration-150 hover:border-[#B6D0EB]"
              >
                <div className="space-y-4">
                  {/* Top row: Medicine name + exact dose */}
                  <div className="flex items-start justify-between gap-4 pb-3.5 border-b border-[#EBF2F9]">
                    <div className="flex items-start gap-3 min-w-0">
                      <span className="w-9 h-9 rounded-lg bg-[#EBF4FC] text-[#0891B2] flex items-center justify-center shrink-0 mt-0.5">
                        <FormIcon className="w-5 h-5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-base font-bold text-[#102347] leading-snug">
                          {med.name}
                        </h3>
                        {(med.purpose_en || med.purpose_hi) && (
                          <p className="text-sm text-[#4A5B75] mt-0.5">
                            {showEn && med.purpose_en}
                            {showEn && showHi && med.purpose_en && med.purpose_hi ? ' / ' : ''}
                            {showHi && med.purpose_hi && (
                              <span className="font-hi">{med.purpose_hi}</span>
                            )}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-base font-bold text-[#102347] tabular-nums">
                        {med.dose_display}
                      </div>
                      <div className="text-sm text-[#4A5B75]">
                        {showHi && !showEn ? med.how_long_hi : med.how_long_en}
                      </div>
                    </div>
                  </div>

                  {/* Plain language instructions */}
                  <div className="space-y-3">
                    {showEn && (
                      <p className="text-base text-[#102347] leading-relaxed">
                        {med.plain_instruction_en}
                      </p>
                    )}

                    {showHi && (
                      <p className="text-base text-[#102347] font-hi leading-relaxed bg-[#F4F9FE] border-l-2 border-[#0891B2] px-3.5 py-2.5 rounded-r-md">
                        {med.plain_instruction_hi}
                      </p>
                    )}
                  </div>

                  {/* Clean structured timing & meal anchor row (no badge soup) */}
                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[#EBF2F9] text-sm">
                    <div>
                      <dt className="text-[#4A5B75]">Time of day</dt>
                      <dd className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 font-bold text-[#102347]">
                        {med.timing_slots.length > 0 ? (
                          med.timing_slots.map((slot) => {
                            const { Icon: SlotIcon, hi, color } = getSlotMeta(slot);
                            return (
                              <span key={slot} className="inline-flex items-center gap-1.5">
                                <SlotIcon className={`w-4 h-4 ${color}`} aria-hidden="true" />
                                {showHi && !showEn ? hi : slot}
                              </span>
                            );
                          })
                        ) : (
                          <span>As directed</span>
                        )}
                      </dd>
                    </div>

                    {(meta?.meal_relation_en || meta?.meal_relation_hi) && (
                      <div>
                        <dt className="text-[#4A5B75]">Meal relation</dt>
                        <dd className="mt-1 font-bold text-[#102347]">
                          {showEn && meta.meal_relation_en}
                          {showEn && showHi && meta.meal_relation_en && meta.meal_relation_hi
                            ? ' / '
                            : ''}
                          {showHi && meta.meal_relation_hi && (
                            <span className="font-hi">{meta.meal_relation_hi}</span>
                          )}
                        </dd>
                      </div>
                    )}
                  </dl>

                  {(med.special_note_en || med.special_note_hi) && (
                    <div className="flex items-start gap-2.5 bg-[#FFFBEB] border-l-2 border-[#D97706] px-3.5 py-2.5 rounded-r-md text-sm text-[#78350F]">
                      <Info className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" aria-hidden="true" />
                      <div>
                        {showEn && med.special_note_en && <span>{med.special_note_en}</span>}
                        {showEn && showHi && med.special_note_en && med.special_note_hi ? ' / ' : ''}
                        {showHi && med.special_note_hi && (
                          <span className="font-hi">{med.special_note_hi}</span>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {showProvenance && (
                  <div className="pt-3 border-t border-[#DCE7F3]">
                    <div className="text-sm font-bold text-[#4A5B75] mb-1">
                      Original hospital line
                    </div>
                    <code className="block font-mono-span text-[13px] text-[#102347] bg-[#F6FAFE] rounded px-3 py-2 border border-[#DCE7F3] break-words">
                      {med.source_span}
                    </code>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>

      {/* Section 3: Healix Flush 3-Column Home Care & Follow-Up Strip */}
      <section aria-label="Home care and next doctor visit" className="space-y-5">
        <h2 className="text-[1.75rem] sm:text-[2rem] font-bold tracking-[-0.02em] leading-tight text-[#102347]">
          {showHi && !showEn ? 'घर पर देखभाल और अगली जांच' : 'Home care and next doctor visit'}
        </h2>

        <div className="clinical-surface overflow-hidden grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-[#DCE7F3]">
          {/* Food & Drink */}
          <div id="section-guidance" className="p-6 sm:p-7 space-y-4 print-break-inside-avoid">
            <div className="flex items-center gap-2.5">
              <Utensils className="w-5 h-5 text-[#0891B2]" aria-hidden="true" />
              <h3 className="text-base font-bold text-[#102347]">
                {showHi && !showEn ? 'खान-पान की सलाह' : 'Food and drink'}
              </h3>
            </div>
            {diet_guidance.length > 0 ? (
              <ul className="divide-y divide-[#EBF2F9]">
                {diet_guidance.map((d) => (
                  <li key={d.id} className="py-3 first:pt-0 last:pb-0 space-y-1.5">
                    {showEn && <p className="text-base text-[#102347] leading-relaxed">{d.text_en}</p>}
                    {showHi && (
                      <p className="text-base text-[#4A5B75] font-hi leading-relaxed">
                        {d.text_hi}
                      </p>
                    )}
                    {showProvenance && (
                      <code className="block font-mono-span text-[13px] text-[#4A5B75] pt-1">
                        Source: {d.source_span}
                      </code>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-base text-[#4A5B75]">
                Follow your normal balanced home diet unless advised otherwise.
              </p>
            )}
          </div>

          {/* Daily Care & Activity */}
          <div className="p-6 sm:p-7 space-y-4 print-break-inside-avoid">
            <div className="flex items-center gap-2.5">
              <Activity className="w-5 h-5 text-[#059669]" aria-hidden="true" />
              <h3 className="text-base font-bold text-[#102347]">
                {showHi && !showEn ? 'दैनिक देखभाल' : 'Daily care and activity'}
              </h3>
            </div>
            {activity_guidance.length > 0 ? (
              <ul className="divide-y divide-[#EBF2F9]">
                {activity_guidance.map((a) => (
                  <li key={a.id} className="py-3 first:pt-0 last:pb-0 space-y-1.5">
                    {showEn && <p className="text-base text-[#102347] leading-relaxed">{a.text_en}</p>}
                    {showHi && (
                      <p className="text-base text-[#4A5B75] font-hi leading-relaxed">
                        {a.text_hi}
                      </p>
                    )}
                    {showProvenance && (
                      <code className="block font-mono-span text-[13px] text-[#4A5B75] pt-1">
                        Source: {a.source_span}
                      </code>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-base text-[#4A5B75]">
                Rest well and return slowly to light daily routines.
              </p>
            )}
          </div>

          {/* Next Doctor Visit */}
          <div id="section-followup" className="p-6 sm:p-7 space-y-4 print-break-inside-avoid">
            <div className="flex items-center gap-2.5">
              <CalendarClock className="w-5 h-5 text-[#102347]" aria-hidden="true" />
              <h3 className="text-base font-bold text-[#102347]">
                {showHi && !showEn ? 'अगली डॉक्टर जांच' : 'Next doctor visit'}
              </h3>
            </div>
            {follow_ups.length > 0 ? (
              <div className="divide-y divide-[#EBF2F9]">
                {follow_ups.map((fu, idx) => (
                  <div key={idx} className="py-3 first:pt-0 last:pb-0 space-y-1.5">
                    <div className="text-base font-bold text-[#0891B2] tabular-nums">
                      {fu.date_text}
                      {fu.time_text ? ` at ${fu.time_text}` : ''}
                    </div>
                    <div className="text-base font-bold text-[#102347]">{fu.clinic_or_doctor}</div>
                    {showEn && fu.instructions_en && (
                      <p className="text-base text-[#4A5B75] leading-relaxed">
                        {fu.instructions_en}
                      </p>
                    )}
                    {showHi && fu.instructions_hi && (
                      <p className="text-base text-[#102347] font-hi leading-relaxed">
                        {fu.instructions_hi}
                      </p>
                    )}
                    {showProvenance && (
                      <code className="block font-mono-span text-[13px] text-[#4A5B75] pt-1">
                        Source: {fu.source_span}
                      </code>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-base text-[#4A5B75]">
                No follow-up date was listed in this discharge summary.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Section 4: Emergency Warning Signs */}
      {warning_signs.length > 0 && (
        <section
          id="section-warnings"
          aria-label="Warning signs requiring immediate medical attention"
          className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] border-l-4 border-l-[#DC2626] p-6 sm:p-8 space-y-5 print-break-inside-avoid"
        >
          <div className="flex items-start gap-3">
            <AlertOctagon className="w-6 h-6 text-[#DC2626] shrink-0 mt-1" aria-hidden="true" />
            <div className="space-y-1">
              <h2 className="text-[1.75rem] sm:text-[2rem] font-bold tracking-[-0.02em] leading-tight text-[#991B1B]">
                {showHi && !showEn
                  ? 'तुरंत अस्पताल जाएं यदि ये लक्षण दिखें'
                  : 'Go to the hospital right away if you notice'}
              </h2>
              <p className="text-base text-[#7F1D1D]">
                Do not wait for your scheduled follow-up appointment if any warning sign appears.
              </p>
            </div>
          </div>

          <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 pt-2 border-t border-[#FECACA]">
            {warning_signs.map((w) => (
              <li key={w.id} className="flex items-start gap-3">
                <span
                  className="w-2 h-2 rounded-full bg-[#DC2626] shrink-0 mt-2.5"
                  aria-hidden="true"
                />
                <div className="space-y-1">
                  {showEn && (
                    <p className="text-base font-bold text-[#102347] leading-snug">{w.text_en}</p>
                  )}
                  {showHi && (
                    <p className="text-base text-[#7F1D1D] font-hi leading-snug">{w.text_hi}</p>
                  )}
                  {showProvenance && (
                    <code className="block font-mono-span text-[13px] text-[#7F1D1D] pt-1">
                      Source: {w.source_span}
                    </code>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
};
