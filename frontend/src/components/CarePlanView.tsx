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
  if (s.includes('morn')) return { Icon: Sun, hi: 'सुबह', bg: 'bg-[#FFF5E8] text-[#B45309]' };
  if (s.includes('after')) return { Icon: Coffee, hi: 'दोपहर', bg: 'bg-[#EAF2FD] text-[#1D4ED8]' };
  if (s.includes('even')) return { Icon: Sunset, hi: 'शाम', bg: 'bg-[#FFF5E8] text-[#B45309]' };
  return { Icon: Moon, hi: 'रात', bg: 'bg-[#EEF2FF] text-[#3730A3]' };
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
    <div className="space-y-10 sm:space-y-12">
      {/* Fold 1: Reason for Hospital Stay */}
      <section
        aria-label="Why You Were in the Hospital"
        className="healix-card p-6 sm:p-8 flex flex-wrap items-start justify-between gap-5 print-break-inside-avoid"
      >
        <div className="space-y-3 max-w-4xl">
          {extracted.discharge_date && (
            <span className="inline-block healix-pill px-3.5 py-1 text-xs font-semibold text-[#4B5B76]">
              Discharged on {extracted.discharge_date}
            </span>
          )}

          <h2 className="font-display text-2xl sm:text-3xl text-[#102347]">
            Why you were in the <span className="text-[#257CE2]">hospital</span>
          </h2>

          {showEn && extracted.diagnosis_en && (
            <p className="text-base sm:text-lg text-[#102347] leading-relaxed">
              {extracted.diagnosis_en}
            </p>
          )}
          {showHi && extracted.diagnosis_hi && (
            <p className="text-base sm:text-lg text-[#102347] font-hi leading-relaxed bg-[#F4F8FD] border border-[#DCE7F3] rounded-md px-4 py-3">
              {extracted.diagnosis_hi}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => setShowProvenance((v) => !v)}
          aria-pressed={showProvenance}
          className={`no-print inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-bold border transition-colors shrink-0 ${
            showProvenance
              ? 'bg-[#102347] border-[#102347] text-white'
              : 'bg-[#F6FAFE] border-[#DCE7F3] text-[#4B5B76] hover:text-[#102347]'
          }`}
        >
          <FileSearch className="w-4 h-4" aria-hidden="true" />
          {showProvenance ? 'Original Lines: ON' : 'View Original Lines'}
        </button>
      </section>

      {/* Fold 2: Medicines & Daily Dosage Schedule */}
      <section id="section-medicines" aria-label="Your Medicines" className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3 px-1">
          <div className="space-y-1">
            <span className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[#257CE2]">
              2. Daily Medicines
            </span>
            <h3 className="font-display text-2xl sm:text-3xl text-[#102347]">
              {showEn && showHi
                ? 'Your Medicines & Daily Schedule / आपकी दवाइयां'
                : showHi
                ? 'आपकी दवाइयां और समय'
                : 'Your Medicines & Daily Schedule'}
            </h3>
            <p className="text-sm text-[#4B5B76]">
              Follow the exact dose and meal timing shown inside each medicine card below.
            </p>
          </div>

          <div className="flex items-center gap-2.5 no-print">
            {onOpenTimetable && (
              <button
                type="button"
                onClick={onOpenTimetable}
                className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold px-4 py-2 rounded-full bg-white border border-[#DCE7F3] text-[#102347] hover:border-[#257CE2] transition-colors"
              >
                <CalendarDays className="w-4 h-4 text-[#257CE2]" aria-hidden="true" />
                7-Day Schedule
              </button>
            )}
            {onOpenFridgeSheet && (
              <button
                type="button"
                onClick={onOpenFridgeSheet}
                className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold px-4 py-2 rounded-full bg-white border border-[#DCE7F3] text-[#102347] hover:border-[#257CE2] transition-colors"
              >
                <Printer className="w-4 h-4 text-[#257CE2]" aria-hidden="true" />
                Print Chart
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
          {medications_plain.map((med) => {
            const meta = medMetaById.get(med.id);
            const FormIcon = getFormIcon(meta?.form);
            return (
              <article
                key={med.id}
                className="healix-card healix-card-hover p-6 sm:p-7 flex flex-col justify-between gap-4 print-break-inside-avoid"
              >
                <div className="space-y-3.5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-full bg-[#EAF2FD] text-[#257CE2] flex items-center justify-center shrink-0">
                        <FormIcon className="w-5 h-5" aria-hidden="true" />
                      </div>
                      <div>
                        <h4 className="text-lg font-bold text-[#102347] leading-snug">
                          {med.name}
                        </h4>
                        {(med.purpose_en || med.purpose_hi) && (
                          <p className="text-xs sm:text-sm text-[#4B5B76] mt-0.5">
                            {showEn && med.purpose_en}
                            {showEn && showHi && med.purpose_en && med.purpose_hi ? ' • ' : ''}
                            {showHi && med.purpose_hi && (
                              <span className="font-hi">{med.purpose_hi}</span>
                            )}
                          </p>
                        )}
                      </div>
                    </div>

                    <span className="text-xs sm:text-sm font-bold px-3.5 py-1 rounded-full bg-[#102347] text-white shrink-0">
                      {med.dose_display}
                    </span>
                  </div>

                  {showEn && (
                    <p className="text-[15px] sm:text-base text-[#102347] leading-relaxed">
                      {med.plain_instruction_en}
                    </p>
                  )}

                  {showHi && (
                    <p className="text-[15px] sm:text-base text-[#102347] font-hi leading-relaxed bg-[#F4F8FD] border border-[#DCE7F3] rounded-md px-4 py-3">
                      {med.plain_instruction_hi}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {med.timing_slots.map((slot) => {
                      const { Icon: SlotIcon, hi, bg } = getSlotMeta(slot);
                      return (
                        <span
                          key={slot}
                          className={`inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold px-3 py-1 rounded-full ${bg}`}
                        >
                          <SlotIcon className="w-3.5 h-3.5" aria-hidden="true" />
                          {showHi && !showEn ? hi : slot}
                        </span>
                      );
                    })}

                    {(meta?.meal_relation_en || meta?.meal_relation_hi) && (
                      <span className="text-xs sm:text-sm font-semibold px-3 py-1 rounded-full bg-[#F6FAFE] border border-[#DCE7F3] text-[#102347]">
                        {showEn && meta.meal_relation_en}
                        {showEn && showHi && meta.meal_relation_en && meta.meal_relation_hi
                          ? ' / '
                          : ''}
                        {showHi && meta.meal_relation_hi && (
                          <span className="font-hi">{meta.meal_relation_hi}</span>
                        )}
                      </span>
                    )}

                    <span className="text-xs sm:text-sm font-semibold px-3 py-1 rounded-full bg-white border border-[#DCE7F3] text-[#4B5B76]">
                      {showHi && !showEn ? med.how_long_hi : med.how_long_en}
                    </span>
                  </div>

                  {(med.special_note_en || med.special_note_hi) && (
                    <div className="flex items-start gap-2.5 rounded-md bg-[#FFF9EC] border border-amber-200 px-3.5 py-2.5 text-xs sm:text-sm text-[#78350F]">
                      <Info className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" aria-hidden="true" />
                      <div>
                        {showEn && med.special_note_en && <span>{med.special_note_en}</span>}
                        {showEn && showHi && med.special_note_en && med.special_note_hi ? ' • ' : ''}
                        {showHi && med.special_note_hi && (
                          <span className="font-hi">{med.special_note_hi}</span>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {showProvenance && (
                  <div className="pt-3 border-t border-[#DCE7F3]">
                    <span className="block text-[11px] font-bold uppercase tracking-wider text-[#4B5B76] mb-1">
                      Original Hospital Line
                    </span>
                    <code className="block font-mono-audit text-xs text-[#4B5B76] bg-[#F6FAFE] rounded px-3 py-2 border border-[#DCE7F3] break-words">
                      {med.source_span}
                    </code>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>

      {/* Fold 3: 3-Column Care Guidance (Diet | Daily Care | Next Doctor Visit) */}
      <section aria-label="Home Care and Follow-Up" className="space-y-4">
        <div className="px-1">
          <span className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[#257CE2]">
            3. Home Care &amp; Doctor Visit
          </span>
        </div>

        <div className="healix-card overflow-hidden grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-[#DCE7F3]">
          {/* Food & Diet */}
          <div
            id="section-guidance"
            className="p-6 sm:p-7 space-y-4 print-break-inside-avoid"
          >
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-full bg-[#EAF2FD] text-[#257CE2] flex items-center justify-center shrink-0">
                <Utensils className="w-5 h-5" aria-hidden="true" />
              </span>
              <h3 className="font-display text-2xl text-[#102347]">
                {showHi && !showEn ? 'खान-पान की सलाह' : 'Food & Drink'}
              </h3>
            </div>
            {diet_guidance.length > 0 ? (
              <ul className="space-y-3">
                {diet_guidance.map((d) => (
                  <li key={d.id} className="bg-[#F6FAFE] border border-[#DCE7F3] rounded-md p-4 space-y-1.5">
                    {showEn && (
                      <p className="text-[15px] text-[#102347] leading-relaxed">{d.text_en}</p>
                    )}
                    {showHi && (
                      <p className="text-[15px] text-[#102347] font-hi leading-relaxed">
                        {d.text_hi}
                      </p>
                    )}
                    {showProvenance && (
                      <code className="block font-mono-audit text-xs text-[#4B5B76] pt-1">
                        Source: {d.source_span}
                      </code>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-[#4B5B76]">
                Follow your normal balanced home diet unless advised otherwise.
              </p>
            )}
          </div>

          {/* Daily Care & Activity */}
          <div className="p-6 sm:p-7 space-y-4 print-break-inside-avoid">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-full bg-[#E6F4EC] text-[#059669] flex items-center justify-center shrink-0">
                <Activity className="w-5 h-5" aria-hidden="true" />
              </span>
              <h3 className="font-display text-2xl text-[#102347]">
                {showHi && !showEn ? 'दैनिक देखभाल' : 'Daily Care & Activity'}
              </h3>
            </div>
            {activity_guidance.length > 0 ? (
              <ul className="space-y-3">
                {activity_guidance.map((a) => (
                  <li key={a.id} className="bg-[#F6FAFE] border border-[#DCE7F3] rounded-md p-4 space-y-1.5">
                    {showEn && (
                      <p className="text-[15px] text-[#102347] leading-relaxed">{a.text_en}</p>
                    )}
                    {showHi && (
                      <p className="text-[15px] text-[#102347] font-hi leading-relaxed">
                        {a.text_hi}
                      </p>
                    )}
                    {showProvenance && (
                      <code className="block font-mono-audit text-xs text-[#4B5B76] pt-1">
                        Source: {a.source_span}
                      </code>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-[#4B5B76]">
                Rest well and gradually return to light daily routines.
              </p>
            )}
          </div>

          {/* Follow-Up Visit */}
          <div
            id="section-followup"
            className="p-6 sm:p-7 space-y-4 print-break-inside-avoid"
          >
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-full bg-[#102347] text-white flex items-center justify-center shrink-0">
                <CalendarClock className="w-5 h-5" aria-hidden="true" />
              </span>
              <h3 className="font-display text-2xl text-[#102347]">
                {showHi && !showEn ? 'अगली डॉक्टर जांच' : 'Next Doctor Visit'}
              </h3>
            </div>
            {follow_ups.length > 0 ? (
              <div className="space-y-3">
                {follow_ups.map((fu, idx) => (
                  <div
                    key={idx}
                    className="bg-[#EFF6FD] border border-[#C6DAF2] rounded-md p-4 space-y-2.5"
                  >
                    <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold px-3.5 py-1 rounded-full bg-[#102347] text-white">
                      {fu.date_text}
                      {fu.time_text ? ` • ${fu.time_text}` : ''}
                    </span>
                    <div className="text-base font-bold text-[#102347]">{fu.clinic_or_doctor}</div>
                    {showEn && fu.instructions_en && (
                      <p className="text-sm text-[#4B5B76] leading-relaxed">
                        {fu.instructions_en}
                      </p>
                    )}
                    {showHi && fu.instructions_hi && (
                      <p className="text-sm text-[#102347] font-hi leading-relaxed">
                        {fu.instructions_hi}
                      </p>
                    )}
                    {showProvenance && (
                      <code className="block font-mono-audit text-xs text-[#4B5B76] pt-1">
                        Source: {fu.source_span}
                      </code>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[#4B5B76]">
                No follow-up date was listed in this discharge summary.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Fold 4: Warning Signs Requiring Medical Attention */}
      {warning_signs.length > 0 && (
        <section
          id="section-warnings"
          aria-label="Warning Signs Requiring Medical Attention"
          className="healix-card border-red-200 border-l-4 border-l-[#DC2626] p-6 sm:p-8 space-y-5 print-break-inside-avoid"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-full bg-[#FEF2F2] text-[#DC2626] flex items-center justify-center shrink-0">
                <AlertOctagon className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <span className="block text-xs font-bold uppercase tracking-wider text-[#DC2626]">
                  4. Emergency Warning Signs
                </span>
                <h3 className="font-display text-2xl text-[#991B1B]">
                  {showEn && showHi
                    ? 'When to Go to the Hospital Right Away / तुरंत अस्पताल जाएं यदि'
                    : showHi
                    ? 'खतरे के लक्षण — तुरंत अस्पताल जाएं यदि:'
                    : 'When to Go to the Hospital Right Away'}
                </h3>
              </div>
            </div>
            <span className="text-xs font-bold px-3.5 py-1 rounded-full bg-[#FEF2F2] text-[#991B1B] border border-red-200">
              Seek Immediate Help
            </span>
          </div>

          <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {warning_signs.map((w) => (
              <li
                key={w.id}
                className="rounded-md bg-[#FFF9F9] border border-red-200 p-4 flex items-start gap-3"
              >
                <span
                  className="w-2.5 h-2.5 rounded-full bg-[#DC2626] shrink-0 mt-2"
                  aria-hidden="true"
                />
                <div className="space-y-1.5">
                  {showEn && (
                    <p className="text-[15px] sm:text-base font-bold text-[#102347] leading-snug">
                      {w.text_en}
                    </p>
                  )}
                  {showHi && (
                    <p className="text-[15px] sm:text-base font-semibold text-[#102347] font-hi leading-snug">
                      {w.text_hi}
                    </p>
                  )}
                  {showProvenance && (
                    <code className="block font-mono-audit text-xs text-[#4B5B76] pt-1">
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
