import React from 'react';
import { CalendarDays, AlertCircle, Sun, Coffee, Sunset, Moon } from 'lucide-react';
import type { LanguageMode, SevenDaySchedule } from '../types';

interface TimetableViewProps {
  timetable: SevenDaySchedule;
  langMode: LanguageMode;
}

const SLOTS = [
  { key: 'Morning', hi: 'सुबह', Icon: Sun, iconBg: 'bg-[#FFF5E8] text-[#B45309]' },
  { key: 'Afternoon', hi: 'दोपहर', Icon: Coffee, iconBg: 'bg-[#EAF2FD] text-[#257CE2]' },
  { key: 'Evening', hi: 'शाम', Icon: Sunset, iconBg: 'bg-[#FFF5E8] text-[#B45309]' },
  { key: 'Night', hi: 'रात', Icon: Moon, iconBg: 'bg-[#EEF2FF] text-[#3730A3]' },
] as const;

export const TimetableView: React.FC<TimetableViewProps> = ({ timetable, langMode }) => {
  const showEn = langMode === 'en' || langMode === 'bilingual';
  const showHi = langMode === 'hi' || langMode === 'bilingual';

  return (
    <div className="space-y-5">
      <div className="healix-card p-5 sm:p-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#EAF2FD] text-[#257CE2] flex items-center justify-center shrink-0">
            <CalendarDays className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h3 className="font-display text-xl text-[#102347]">
              7-Day Medicine Schedule
            </h3>
            <p className="text-xs text-[#4B5B76] mt-0.5">
              Shows exact doses across Days 1–7 so tapering medicines and short antibiotic courses stop on the right day.
            </p>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto rounded-md border border-[#DCE7F3] print-break-inside-avoid">
          <table className="w-full min-w-[760px] border-collapse text-xs">
            <thead>
              <tr className="bg-[#F2F7FD] border-b border-[#DCE7F3] text-[#102347]">
                <th className="p-3 text-left font-bold border-r border-[#DCE7F3] w-32">
                  Slot / समय
                </th>
                {timetable.days.map((day) => (
                  <th
                    key={day.day_number}
                    className="p-3 text-left font-bold border-r border-[#DCE7F3] last:border-r-0"
                  >
                    {showEn && <div>{day.label_en}</div>}
                    {showHi && <div className="font-hi text-[#257CE2]">{day.label_hi}</div>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="bg-white">
              {SLOTS.map(({ key, hi, Icon, iconBg }) => (
                <tr key={key} className="border-b border-[#DCE7F3] last:border-b-0 align-top">
                  <td className="p-3 font-bold bg-[#F8FBFF] border-r border-[#DCE7F3] text-[#102347]">
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-7 h-7 rounded-full inline-flex items-center justify-center shrink-0 ${iconBg}`}
                      >
                        <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                      </span>
                      <div>
                        {showEn && <div>{key}</div>}
                        {showHi && <div className="font-hi text-[#4B5B76] font-semibold">{hi}</div>}
                      </div>
                    </div>
                  </td>
                  {timetable.days.map((day) => {
                    const entries = day.slots[key] || [];
                    return (
                      <td
                        key={`${key}-${day.day_number}`}
                        className="p-2 border-r border-[#DCE7F3] last:border-r-0"
                      >
                        {entries.length === 0 ? (
                          <span className="text-[#94A3B8]">&mdash;</span>
                        ) : (
                          <div className="space-y-1.5">
                            {entries.map((e) => (
                              <div
                                key={`${day.day_number}-${key}-${e.med_id}`}
                                className="rounded-md bg-[#F6FAFE] border border-[#DCE7F3] p-2"
                              >
                                <div className="font-bold text-[#102347] leading-tight">
                                  {e.name}
                                </div>
                                <div className="text-[11px] font-bold text-[#257CE2] mt-0.5">
                                  {e.dose_display}
                                </div>
                                {(e.meal_en || e.meal_hi) && (
                                  <div className="text-[10px] text-[#4B5B76] mt-0.5">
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
        <div className="healix-card p-5 border-amber-300 bg-[#FFFDF6]">
          <h4 className="text-sm font-bold text-[#102347] flex items-center gap-2 mb-3">
            <span className="w-8 h-8 rounded-full bg-[#FFF5E8] text-[#B45309] inline-flex items-center justify-center">
              <AlertCircle className="w-4 h-4" aria-hidden="true" />
            </span>
            {showHi && !showEn
              ? 'केवल ज़रूरत पड़ने पर (SOS दवाइयां)'
              : 'As-Needed Medicines (SOS — Take Only When Needed)'}
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {timetable.sos_medications.map((sos) => (
              <div
                key={sos.med_id}
                className="bg-white border border-amber-200 rounded-md p-3.5 text-xs space-y-1"
              >
                <div className="font-bold text-[#102347]">
                  {sos.name} &mdash; <span className="text-[#257CE2]">{sos.dose_display}</span>
                </div>
                {showEn && sos.note_en && <p className="text-[#4B5B76]">{sos.note_en}</p>}
                {showHi && sos.note_hi && <p className="text-[#4B5B76] font-hi">{sos.note_hi}</p>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
