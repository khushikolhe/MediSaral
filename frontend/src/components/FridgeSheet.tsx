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

  // Group medications by timing slot (using Day 1 + all unique slot assignments across days)
  const medsForSlot = (slotKey: string) => {
    return extracted.medications.filter((m) => m.timing_slots.includes(slotKey));
  };

  return (
    <div className="space-y-4">
      {!hideToolbar && (
        <div className="bento-card p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 no-print">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#EAF1FB] text-[#0E7490] flex items-center justify-center shrink-0">
              <Printer className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#181A1B]">
                One-Page A4 Fridge Sheet
              </h3>
              <p className="text-xs text-[#555961]">
                Designed for high-visibility home display on a refrigerator or bedside table. Prints cleanly onto 1 A4 sheet.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#0E7490] text-white text-xs sm:text-sm font-bold hover:bg-[#155E75] transition-colors"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            Print A4 Fridge Sheet
          </button>
        </div>
      )}

      {/* Printable A4 Sheet */}
      <div className="print-only-sheet bg-white border-2 border-slate-800 rounded-xl p-5 max-w-[210mm] mx-auto text-slate-900">
        {/* Header */}
        <div className="border-b-2 border-slate-800 pb-3 mb-3 flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-cyan-800">
              MediSaral Home Care Fridge Sheet
            </div>
            <h2 className="text-xl font-bold text-slate-950 mt-0.5">
              {extracted.patient_name || 'Patient'}{' '}
              {extracted.patient_age_sex ? `(${extracted.patient_age_sex})` : ''}
            </h2>
            {showEn && extracted.diagnosis_en && (
              <p className="text-xs text-slate-800 mt-0.5">{extracted.diagnosis_en}</p>
            )}
            {showHi && extracted.diagnosis_hi && (
              <p className="text-xs text-slate-800 font-hi">{extracted.diagnosis_hi}</p>
            )}
          </div>
          <div className="text-right text-xs">
            {extracted.discharge_date && (
              <div className="font-bold">Discharged: {extracted.discharge_date}</div>
            )}
            <div className="text-slate-600">Keep on fridge / medicine box</div>
          </div>
        </div>

        {/* Time-of-Day Medicine Table */}
        <div className="border border-slate-700 rounded-lg overflow-hidden mb-3">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100 border-b border-slate-700">
                <th className="p-2 font-bold w-32 border-r border-slate-300">Time / समय</th>
                <th className="p-2 font-bold border-r border-slate-300">
                  Medicines &amp; Meal Anchor / दवाइयां और भोजन का समय
                </th>
                <th className="p-2 font-bold w-28 text-center">Daily Check</th>
              </tr>
            </thead>
            <tbody>
              {SLOT_META.map(({ key, labelEn, labelHi, Icon }) => {
                const meds = medsForSlot(key);
                if (meds.length === 0) return null;
                return (
                  <tr key={key} className="border-b border-slate-300 last:border-b-0 align-top">
                    <td className="p-2 font-bold bg-slate-50 border-r border-slate-300">
                      <div className="flex items-center gap-1.5">
                        <Icon className="w-3.5 h-3.5 text-cyan-800 shrink-0" aria-hidden="true" />
                        <span>
                          {showEn && labelEn}
                          {showEn && showHi && <br />}
                          {showHi && <span className="font-hi">{labelHi}</span>}
                        </span>
                      </div>
                    </td>
                    <td className="p-2 border-r border-slate-300 space-y-1.5">
                      {meds.map((m) => (
                        <div key={`${key}-${m.id}`} className="leading-snug">
                          <span className="font-bold text-slate-950">{m.name}</span>{' '}
                          <span className="font-bold text-cyan-900">{m.dose_display}</span>
                          {m.meal_relation_en && (
                            <span className="ml-1.5 px-1.5 py-0.5 rounded bg-slate-100 border border-slate-300 font-semibold">
                              {showEn && m.meal_relation_en}
                              {showEn && showHi && ' / '}
                              {showHi && <span className="font-hi">{m.meal_relation_hi}</span>}
                            </span>
                          )}
                          <span className="ml-1.5 text-slate-700">
                            ({showHi && !showEn ? m.duration_text_hi : m.duration_text_en})
                          </span>
                          {m.special_note_en && (
                            <div className="text-[11px] text-slate-700">
                              Note: {showHi && !showEn ? m.special_note_hi : m.special_note_en}
                            </div>
                          )}
                        </div>
                      ))}
                    </td>
                    <td className="p-2 text-center align-middle">
                      <div className="inline-flex gap-1 text-[10px] font-mono-audit text-slate-600">
                        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
                          <span key={i} className="inline-block w-3.5 h-3.5 border border-slate-500 rounded-xs leading-3">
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
                <tr className="bg-amber-50/50 border-t border-slate-400 align-top">
                  <td className="p-2 font-bold border-r border-slate-300">
                    {showEn && 'As Needed (SOS)'}
                    {showEn && showHi && <br />}
                    {showHi && <span className="font-hi">ज़रूरत पड़ने पर</span>}
                  </td>
                  <td colSpan={2} className="p-2 space-y-1">
                    {timetable.sos_medications.map((sos) => (
                      <div key={sos.med_id}>
                        <span className="font-bold">{sos.name}</span>{' '}
                        <span className="font-bold text-cyan-900">{sos.dose_display}</span>
                        {sos.note_en && (
                          <span className="text-slate-700">
                            {' '}
                            — {showHi && !showEn ? sos.note_hi : sos.note_en}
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
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {warning_signs.length > 0 && (
            <div className="border-2 border-red-600 rounded-lg p-2.5 bg-red-50/40">
              <div className="text-xs font-bold text-red-800 flex items-center gap-1.5 mb-1">
                <AlertOctagon className="w-4 h-4 text-red-700" aria-hidden="true" />
                {showHi && !showEn
                  ? 'तुरंत अस्पताल जाएं यदि:'
                  : 'GO TO HOSPITAL IMMEDIATELY IF:'}
              </div>
              <ul className="list-disc pl-4 text-[11px] space-y-0.5 text-red-950">
                {warning_signs.map((w) => (
                  <li key={w.id}>
                    {showEn && <span>{w.text_en} </span>}
                    {showHi && <span className="font-hi">{w.text_hi}</span>}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="space-y-2">
            {follow_ups.length > 0 && (
              <div className="border border-cyan-700 rounded-lg p-2.5 bg-cyan-50/40">
                <div className="text-xs font-bold text-cyan-950 flex items-center gap-1.5 mb-1">
                  <CalendarClock className="w-4 h-4 text-cyan-800" aria-hidden="true" />
                  {showHi && !showEn ? 'अगली डॉक्टर जांच:' : 'NEXT DOCTOR VISIT:'}
                </div>
                {follow_ups.map((fu, i) => (
                  <div key={i} className="text-[11px] space-y-0.5">
                    <div className="font-bold">
                      {fu.clinic_or_doctor} — {fu.date_text}{' '}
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
              <div className="border border-slate-400 rounded-lg p-2.5">
                <div className="text-xs font-bold text-slate-900 mb-1">
                  {showHi && !showEn ? 'खान-पान:' : 'DIET REMINDERS:'}
                </div>
                <ul className="list-disc pl-4 text-[11px] space-y-0.5 text-slate-800">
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
