import React from 'react';
import { AlertCircle, Coffee, Moon, Sun, Sunset } from 'lucide-react';
import type { LanguageMode, SevenDaySchedule } from '../types';

interface TimetableViewProps {
  timetable: SevenDaySchedule;
  langMode: LanguageMode;
}

const SLOTS = [
  { key: 'Morning', hi: 'सुबह', Icon: Sun, color: 'text-[#B45309]' },
  { key: 'Afternoon', hi: 'दोपहर', Icon: Coffee, color: 'text-[#0891B2]' },
  { key: 'Evening', hi: 'शाम', Icon: Sunset, color: 'text-[#C2410C]' },
  { key: 'Night', hi: 'रात', Icon: Moon, color: 'text-[#3730A3]' },
] as const;

export const TimetableView: React.FC<TimetableViewProps> = ({ timetable, langMode }) => {
  const showEn = langMode === 'en' || langMode === 'bilingual';
  const showHi = langMode === 'hi' || langMode === 'bilingual';

  return (
    <div className="space-y-6">
      <section className="clinical-surface p-6 sm:p-8 space-y-5">
        <div className="space-y-1">
          <h2 className="text-[1.75rem] sm:text-[2rem] font-bold tracking-[-0.02em] leading-tight text-[#102347]">
            {showHi && !showEn ? '7 दिनों की दवाई समय-सारणी' : 'Seven-day medicine schedule'}
          </h2>
          <p className="text-base text-[#4A5B75]">
            Exact daily doses across Days 1 to 7 so tapering steps and short courses stop on the right day.
          </p>
        </div>

        <div className="overflow-x-auto rounded-lg border border-[#DCE7F3] print-break-inside-avoid">
          <table className="w-full min-w-[780px] border-collapse text-[13px] tabular-nums">
            <thead>
              <tr className="bg-[#F2F8FD] border-b border-[#DCE7F3] text-[#102347]">
                <th className="p-3.5 text-left font-bold border-r border-[#DCE7F3] w-36">
                  Time of day
                </th>
                {timetable.days.map((day) => (
                  <th
                    key={day.day_number}
                    className="p-3.5 text-left font-bold border-r border-[#DCE7F3] last:border-r-0"
                  >
                    {showEn && <div>{day.label_en}</div>}
                    {showHi && <div className="font-hi text-[#0891B2]">{day.label_hi}</div>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="bg-white">
              {SLOTS.map(({ key, hi, Icon, color }) => (
                <tr key={key} className="border-b border-[#DCE7F3] last:border-b-0 align-top">
                  <td className="p-3.5 font-bold bg-[#F8FBFF] border-r border-[#DCE7F3] text-[#102347]">
                    <div className="flex items-center gap-2">
                      <Icon className={`w-4 h-4 shrink-0 ${color}`} aria-hidden="true" />
                      <div>
                        {showEn && <div>{key}</div>}
                        {showHi && (
                          <div className="font-hi text-[#4A5B75] font-normal">{hi}</div>
                        )}
                      </div>
                    </div>
                  </td>
                  {timetable.days.map((day) => {
                    const entries = day.slots[key] || [];
                    return (
                      <td
                        key={`${key}-${day.day_number}`}
                        className="p-2.5 border-r border-[#DCE7F3] last:border-r-0"
                      >
                        {entries.length === 0 ? (
                          <span className="text-[#94A3B8]">None</span>
                        ) : (
                          <div className="divide-y divide-[#EBF2F9]">
                            {entries.map((e) => (
                              <div
                                key={`${day.day_number}-${key}-${e.med_id}`}
                                className="py-1.5 first:pt-0 last:pb-0"
                              >
                                <div className="font-bold text-[#102347] leading-snug">
                                  {e.name}
                                </div>
                                <div className="font-bold text-[#0891B2]">{e.dose_display}</div>
                                {(e.meal_en || e.meal_hi) && (
                                  <div className="text-[#4A5B75] mt-0.5">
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
      </section>

      {timetable.sos_medications.length > 0 && (
        <section className="clinical-surface p-6 border-l-4 border-l-[#D97706] bg-[#FFFDF7] space-y-4">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 text-[#B45309] shrink-0" aria-hidden="true" />
            <h3 className="text-base font-bold text-[#102347]">
              {showHi && !showEn
                ? 'केवल ज़रूरत पड़ने पर (SOS दवाइयां)'
                : 'As-needed medicines (take only when needed)'}
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {timetable.sos_medications.map((sos) => (
              <div
                key={sos.med_id}
                className="border-t border-[#FDE68A] pt-3 text-sm space-y-1"
              >
                <div className="font-bold text-[#102347]">
                  {sos.name}{' '}
                  <span className="text-[#0891B2] tabular-nums ml-1">{sos.dose_display}</span>
                </div>
                {showEn && sos.note_en && <p className="text-[#4A5B75]">{sos.note_en}</p>}
                {showHi && sos.note_hi && <p className="text-[#4A5B75] font-hi">{sos.note_hi}</p>}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
