import React from 'react';
import { CalendarDays, Clock, AlertCircle } from 'lucide-react';
import type { LanguageMode, SevenDaySchedule } from '../types';

interface TimetableViewProps {
  timetable: SevenDaySchedule;
  langMode: LanguageMode;
}

const SLOTS = [
  { key: 'Morning', hi: 'सुबह' },
  { key: 'Afternoon', hi: 'दोपहर' },
  { key: 'Evening', hi: 'शाम' },
  { key: 'Night', hi: 'रात' },
];

export const TimetableView: React.FC<TimetableViewProps> = ({ timetable, langMode }) => {
  const showEn = langMode === 'en' || langMode === 'bilingual';
  const showHi = langMode === 'hi' || langMode === 'bilingual';

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-4">
        <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <CalendarDays className="w-5 h-5 text-cyan-700" aria-hidden="true" />
          7-Day Medicine Schedule (Handles Tapers &amp; Course Durations)
        </h3>
        <p className="text-xs text-slate-600 mt-0.5">
          Shows exact doses across Days 1–7 so tapering medicines and short antibiotic courses stop on the right day.
        </p>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100 border-b border-slate-300 text-slate-800">
                <th className="p-2.5 text-left font-bold border-r border-slate-200 w-28">
                  Slot / समय
                </th>
                {timetable.days.map((day) => (
                  <th
                    key={day.day_number}
                    className="p-2.5 text-left font-bold border-r border-slate-200 last:border-r-0"
                  >
                    {showEn && <div>{day.label_en}</div>}
                    {showHi && <div className="font-hi text-cyan-900">{day.label_hi}</div>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {SLOTS.map((slot) => (
                <tr key={slot.key} className="border-b border-slate-200 last:border-b-0 align-top">
                  <td className="p-2.5 font-bold bg-slate-50 border-r border-slate-200 text-slate-900">
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-cyan-700 shrink-0" aria-hidden="true" />
                      <div>
                        {showEn && <div>{slot.key}</div>}
                        {showHi && <div className="font-hi text-slate-600">{slot.hi}</div>}
                      </div>
                    </div>
                  </td>
                  {timetable.days.map((day) => {
                    const entries = day.slots[slot.key] || [];
                    return (
                      <td
                        key={`${slot.key}-${day.day_number}`}
                        className="p-2 border-r border-slate-200 last:border-r-0"
                      >
                        {entries.length === 0 ? (
                          <span className="text-slate-400">&mdash;</span>
                        ) : (
                          <div className="space-y-1.5">
                            {entries.map((e) => (
                              <div
                                key={`${day.day_number}-${slot.key}-${e.med_id}`}
                                className="rounded-md bg-cyan-50/70 border border-cyan-200 p-1.5"
                              >
                                <div className="font-bold text-slate-900 leading-tight">
                                  {e.name}
                                </div>
                                <div className="text-[11px] font-semibold text-cyan-900">
                                  {e.dose_display}
                                </div>
                                {(e.meal_en || e.meal_hi) && (
                                  <div className="text-[10px] text-slate-700 mt-0.5">
                                    {showHi && !showEn ? e.meal_hi : e.meal_en}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {timetable.sos_medications.length > 0 && (
        <div className="bg-amber-50/60 border border-amber-300 rounded-xl p-4">
          <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2 mb-2">
            <AlertCircle className="w-4 h-4 text-amber-700" aria-hidden="true" />
            {showHi && !showEn
              ? 'केवल ज़रूरत पड़ने पर (SOS दवाइयां)'
              : 'As-Needed Medicines (SOS — Take Only When Needed)'}
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {timetable.sos_medications.map((sos) => (
              <div
                key={sos.med_id}
                className="bg-white border border-amber-200 rounded-lg p-3 text-xs space-y-1"
              >
                <div className="font-bold text-slate-900">
                  {sos.name} &mdash; <span className="text-cyan-900">{sos.dose_display}</span>
                </div>
                {showEn && sos.note_en && <p className="text-slate-700">{sos.note_en}</p>}
                {showHi && sos.note_hi && <p className="text-slate-700 font-hi">{sos.note_hi}</p>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
