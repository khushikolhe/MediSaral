import React from 'react';
import { CalendarDays, AlertCircle, Sun, Coffee, Sunset, Moon } from 'lucide-react';
import type { LanguageMode, SevenDaySchedule } from '../types';

interface TimetableViewProps {
  timetable: SevenDaySchedule;
  langMode: LanguageMode;
}

const SLOTS = [
  { key: 'Morning', hi: 'सुबह', Icon: Sun, iconBg: 'bg-[#FDF0E4] text-[#C2410C]' },
  { key: 'Afternoon', hi: 'दोपहर', Icon: Coffee, iconBg: 'bg-[#EAF1FB] text-[#0E7490]' },
  { key: 'Evening', hi: 'शाम', Icon: Sunset, iconBg: 'bg-[#FDF0E4] text-[#B45309]' },
  { key: 'Night', hi: 'रात', Icon: Moon, iconBg: 'bg-[#EEF2FF] text-[#4338CA]' },
] as const;

export const TimetableView: React.FC<TimetableViewProps> = ({ timetable, langMode }) => {
  const showEn = langMode === 'en' || langMode === 'bilingual';
  const showHi = langMode === 'hi' || langMode === 'bilingual';

  return (
    <div className="space-y-4">
      <div className="bento-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#FDF0E4] text-[#C2410C] flex items-center justify-center shrink-0">
              <CalendarDays className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-[#181A1B]">
                7-Day Medicine Schedule (Tapers &amp; Course Durations)
              </h3>
              <p className="text-xs text-[#555961] mt-0.5">
                Shows exact doses across Days 1–7 so tapering medicines and short antibiotic courses stop on the right day.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto rounded-2xl border border-[#E6E4DF]">
          <table className="w-full min-w-[760px] border-collapse text-xs">
            <thead>
              <tr className="bg-[#F7F6F3] border-b border-[#E6E4DF] text-[#181A1B]">
                <th className="p-3 text-left font-bold border-r border-[#E6E4DF] w-32">
                  Slot / समय
                </th>
                {timetable.days.map((day) => (
                  <th
                    key={day.day_number}
                    className="p-3 text-left font-bold border-r border-[#E6E4DF] last:border-r-0"
                  >
                    {showEn && <div>{day.label_en}</div>}
                    {showHi && <div className="font-hi text-[#0E7490]">{day.label_hi}</div>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="bg-white">
              {SLOTS.map(({ key, hi, Icon, iconBg }) => (
                <tr key={key} className="border-b border-[#ECEAE4] last:border-b-0 align-top">
                  <td className="p-3 font-bold bg-[#FAF9F6] border-r border-[#E6E4DF] text-[#181A1B]">
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-7 h-7 rounded-lg inline-flex items-center justify-center shrink-0 ${iconBg}`}
                      >
                        <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                      </span>
                      <div>
                        {showEn && <div>{key}</div>}
                        {showHi && <div className="font-hi text-[#555961] font-semibold">{hi}</div>}
                      </div>
                    </div>
                  </td>
                  {timetable.days.map((day) => {
                    const entries = day.slots[key] || [];
                    return (
                      <td
                        key={`${key}-${day.day_number}`}
                        className="p-2 border-r border-[#ECEAE4] last:border-r-0"
                      >
                        {entries.length === 0 ? (
                          <span className="text-[#9CA3AF]">&mdash;</span>
                        ) : (
                          <div className="space-y-1.5">
                            {entries.map((e) => (
                              <div
                                key={`${day.day_number}-${key}-${e.med_id}`}
                                className="rounded-xl bg-[#F7F6F3] border border-[#E6E4DF] p-2"
                              >
                                <div className="font-bold text-[#181A1B] leading-tight">
                                  {e.name}
                                </div>
                                <div className="text-[11px] font-bold text-[#0E7490] mt-0.5">
                                  {e.dose_display}
                                </div>
                                {(e.meal_en || e.meal_hi) && (
                                  <div className="text-[10px] text-[#555961] mt-0.5">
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
        <div className="bento-card p-5 border-amber-300 bg-[#FFFBEB]/70">
          <h4 className="text-sm font-bold text-[#181A1B] flex items-center gap-2 mb-3">
            <span className="w-8 h-8 rounded-xl bg-[#FDF0E4] text-[#B45309] inline-flex items-center justify-center">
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
                className="bg-white border border-amber-200 rounded-2xl p-3.5 text-xs space-y-1"
              >
                <div className="font-bold text-[#181A1B]">
                  {sos.name} &mdash; <span className="text-[#0E7490]">{sos.dose_display}</span>
                </div>
                {showEn && sos.note_en && <p className="text-[#555961]">{sos.note_en}</p>}
                {showHi && sos.note_hi && <p className="text-[#555961] font-hi">{sos.note_hi}</p>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
