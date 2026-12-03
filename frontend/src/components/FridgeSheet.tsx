import React from 'react';
import { AlertOctagon, CalendarClock, Coffee, Moon, Printer, Sun, Sunset } from 'lucide-react';
import type { CarePlanResponse, LanguageMode } from '../types';

interface FridgeSheetProps {
  plan: CarePlanResponse;
  langMode: LanguageMode;
  hideToolbar?: boolean;
}

const SLOT_META = [
  { key: 'Morning', labelEn: 'Morning', labelHi: 'सुबह', Icon: Sun },
  { key: 'Afternoon', labelEn: 'Afternoon', labelHi: 'दोपहर', Icon: Coffee },
  { key: 'Evening', labelEn: 'Evening', labelHi: 'शाम', Icon: Sunset },
  { key: 'Night', labelEn: 'Night (Bedtime)', labelHi: 'रात', Icon: Moon },
] as const;

export const FridgeSheet: React.FC<FridgeSheetProps> = ({
  plan,
  langMode,
  hideToolbar = false,
}) => {
  const showEn = langMode === 'en' || langMode === 'bilingual';
  const showHi = langMode === 'hi' || langMode === 'bilingual';
  const { extracted, timetable, warning_signs, follow_ups, diet_guidance } = plan;

  const medsForSlot = (slotKey: string) => {
    return extracted.medications.filter((m) => m.timing_slots.includes(slotKey));
  };

  return (
    <div className="space-y-6">
      {!hideToolbar && (
        <div className="clinical-surface p-6 flex flex-wrap items-center justify-between gap-4 no-print">
          <div className="space-y-1">
            <h2 className="text-[1.75rem] sm:text-[2rem] font-bold tracking-[-0.02em] leading-tight text-[#102347]">
              One-page A4 fridge sheet
            </h2>
            <p className="text-base text-[#4A5B75]">
              High-contrast kitchen or bedside chart formatted to print cleanly onto a single A4 page.
            </p>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#102347] text-white text-sm font-bold hover:bg-[#1E3A6E] transition-[background-color] duration-150"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            Print A4 sheet
          </button>
        </div>
      )}

      {/* Printable A4 Sheet */}
      <div className="print-only-sheet bg-white border-2 border-[#102347] rounded-xl p-6 max-w-[210mm] mx-auto text-[#0A0A0A]">
        {/* Header */}
        <div className="border-b-2 border-[#102347] pb-3.5 mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="text-sm font-bold text-[#0891B2]">MediSaral home care chart</div>
            <h3 className="text-2xl font-bold text-[#102347] mt-0.5">
              {extracted.patient_name || 'Patient'}{' '}
              {extracted.patient_age_sex ? `(${extracted.patient_age_sex})` : ''}
            </h3>
            {showEn && extracted.diagnosis_en && (
              <p className="text-sm text-[#102347] mt-1">{extracted.diagnosis_en}</p>
            )}
            {showHi && extracted.diagnosis_hi && (
              <p className="text-sm text-[#102347] font-hi mt-0.5">{extracted.diagnosis_hi}</p>
            )}
          </div>
          <div className="text-right text-sm tabular-nums">
            {extracted.discharge_date && (
              <div className="font-bold text-[#102347]">Discharged: {extracted.discharge_date}</div>
            )}
            <div className="text-[#4A5B75]">Keep on fridge or medicine box</div>
          </div>
        </div>

        {/* Time-of-Day Medicine Table */}
        <div className="border border-[#102347] rounded-lg overflow-hidden mb-4">
          <table className="w-full text-left border-collapse text-[13px]">
            <thead>
              <tr className="bg-[#F2F8FD] border-b border-[#102347]">
                <th className="p-2.5 font-bold w-32 border-r border-[#CBD5E1]">Time / समय</th>
                <th className="p-2.5 font-bold border-r border-[#CBD5E1]">
                  Medicines and meal timing / दवाइयां और भोजन का समय
                </th>
                <th className="p-2.5 font-bold w-32 text-center">Daily check</th>
              </tr>
            </thead>
            <tbody>
              {SLOT_META.map(({ key, labelEn, labelHi, Icon }) => {
                const meds = medsForSlot(key);
                if (meds.length === 0) return null;
                return (
                  <tr key={key} className="border-b border-[#CBD5E1] last:border-b-0 align-top">
                    <td className="p-2.5 font-bold bg-[#F8FBFF] border-r border-[#CBD5E1]">
                      <div className="flex items-center gap-1.5">
                        <Icon className="w-4 h-4 text-[#0891B2] shrink-0" aria-hidden="true" />
                        <span>
                          {showEn && labelEn}
                          {showEn && showHi && <br />}
                          {showHi && <span className="font-hi">{labelHi}</span>}
                        </span>
                      </div>
                    </td>
                    <td className="p-2.5 border-r border-[#CBD5E1] space-y-2">
                      {meds.map((m) => (
                        <div key={`${key}-${m.id}`} className="leading-snug">
                          <span className="font-bold text-[#102347]">{m.name}</span>{' '}
                          <span className="font-bold text-[#0891B2] tabular-nums">
                            {m.dose_display}
                          </span>
                          {m.meal_relation_en && (
                            <span className="ml-2 font-bold text-[#102347]">
                              ({showEn && m.meal_relation_en}
                              {showEn && showHi && ' / '}
                              {showHi && <span className="font-hi">{m.meal_relation_hi}</span>})
                            </span>
                          )}
                          <span className="ml-1.5 text-[#4A5B75]">
                            &middot; {showHi && !showEn ? m.duration_text_hi : m.duration_text_en}
                          </span>
                          {m.special_note_en && (
                            <div className="text-[12px] text-[#4A5B75] mt-0.5">
                              Note: {showHi && !showEn ? m.special_note_hi : m.special_note_en}
                            </div>
                          )}
                        </div>
                      ))}
                    </td>
                    <td className="p-2.5 text-center align-middle">
                      <div className="inline-flex gap-1 text-[11px] font-bold text-[#4A5B75] tabular-nums">
                        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
                          <span
                            key={i}
                            className="inline-flex items-center justify-center w-4 h-4 border border-[#64748B] rounded-[2px]"
                          >
                            {d}
                          </span>
                        ))}
                      </div>
                    </td>
                  </tr>
                );
              })}

              {/* SOS / As Needed Row */}
              {timetable.sos_medications.length > 0 && (
                <tr className="bg-[#FFFBEB] border-t border-[#94A3B8] align-top">
                  <td className="p-2.5 font-bold border-r border-[#CBD5E1]">
                    {showEn && 'As needed (SOS)'}
                    {showEn && showHi && <br />}
                    {showHi && <span className="font-hi">ज़रूरत पड़ने पर</span>}
                  </td>
                  <td colSpan={2} className="p-2.5 space-y-1">
                    {timetable.sos_medications.map((sos) => (
                      <div key={sos.med_id}>
                        <span className="font-bold text-[#102347]">{sos.name}</span>{' '}
                        <span className="font-bold text-[#0891B2] tabular-nums">
                          {sos.dose_display}
                        </span>
                        {sos.note_en && (
                          <span className="text-[#4A5B75]">
                            : {showHi && !showEn ? sos.note_hi : sos.note_en}
                          </span>
                        )}
                      </div>
                    ))}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Bottom 2-column Emergency + Follow-up & Diet */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {warning_signs.length > 0 && (
            <div className="border-2 border-[#DC2626] rounded-lg p-3 bg-[#FEF2F2]">
              <div className="text-sm font-bold text-[#991B1B] flex items-center gap-1.5 mb-1.5">
                <AlertOctagon className="w-4 h-4 text-[#DC2626]" aria-hidden="true" />
                {showHi && !showEn
                  ? 'तुरंत अस्पताल जाएं यदि:'
                  : 'Go to hospital immediately if:'}
              </div>
              <ul className="list-disc pl-4 text-[12px] space-y-1 text-[#7F1D1D]">
                {warning_signs.map((w) => (
                  <li key={w.id}>
                    {showEn && <span>{w.text_en} </span>}
                    {showHi && <span className="font-hi">{w.text_hi}</span>}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="space-y-3">
            {follow_ups.length > 0 && (
              <div className="border border-[#0891B2] rounded-lg p-3 bg-[#F4F9FE]">
                <div className="text-sm font-bold text-[#102347] flex items-center gap-1.5 mb-1">
                  <CalendarClock className="w-4 h-4 text-[#0891B2]" aria-hidden="true" />
                  {showHi && !showEn ? 'अगली डॉक्टर जांच:' : 'Next doctor visit:'}
                </div>
                {follow_ups.map((fu, i) => (
                  <div key={i} className="text-[12px] space-y-0.5 tabular-nums">
                    <div className="font-bold text-[#102347]">
                      {fu.clinic_or_doctor} &middot; {fu.date_text}{' '}
                      {fu.time_text ? `(${fu.time_text})` : ''}
                    </div>
                    {showEn && fu.instructions_en && <div>{fu.instructions_en}</div>}
                    {showHi && fu.instructions_hi && (
                      <div className="font-hi">{fu.instructions_hi}</div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {diet_guidance.length > 0 && (
              <div className="border border-[#CBD5E1] rounded-lg p-3">
                <div className="text-sm font-bold text-[#102347] mb-1">
                  {showHi && !showEn ? 'खान-पान:' : 'Diet reminders:'}
                </div>
                <ul className="list-disc pl-4 text-[12px] space-y-0.5 text-[#334155]">
                  {diet_guidance.slice(0, 2).map((d) => (
                    <li key={d.id}>
                      {showEn && <span>{d.text_en} </span>}
                      {showHi && <span className="font-hi">{d.text_hi}</span>}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
