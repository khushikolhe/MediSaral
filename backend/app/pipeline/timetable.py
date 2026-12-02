"""7-day medicine timetable builder handling tapers, durations, meal anchors, and SOS meds."""

from __future__ import annotations

from backend.app.pipeline.schemas import (
    DaySchedule,
    ExtractedMedication,
    SevenDaySchedule,
    TimetableEntry,
)

TIMETABLE_SLOTS = ["Morning", "Afternoon", "Evening", "Night"]


def _to_entry(med: ExtractedMedication) -> TimetableEntry:
    return TimetableEntry(
        med_id=med.id,
        name=med.name,
        dose_display=med.dose_display,
        meal_en=med.meal_relation_en,
        meal_hi=med.meal_relation_hi,
        note_en=med.special_note_en,
        note_hi=med.special_note_hi,
    )


def build_seven_day_schedule(medications: list[ExtractedMedication]) -> SevenDaySchedule:
    """Build a 7-day Morning/Afternoon/Evening/Night schedule plus SOS list."""
    sos_meds: list[TimetableEntry] = []
    regular_meds: list[ExtractedMedication] = []

    for med in medications:
        if med.frequency_code.upper() in {"SOS", "PRN"} or "As Needed" in med.timing_slots:
            sos_meds.append(_to_entry(med))
        else:
            regular_meds.append(med)

    days: list[DaySchedule] = []
    for day_num in range(1, 8):
        slots: dict[str, list[TimetableEntry]] = {slot: [] for slot in TIMETABLE_SLOTS}
        for med in regular_meds:
            if day_num < med.start_day:
                continue
            if med.end_day is not None and day_num > med.end_day:
                continue
            entry = _to_entry(med)
            for slot in med.timing_slots:
                if slot in slots:
                    slots[slot].append(entry)

        days.append(
            DaySchedule(
                day_number=day_num,
                label_en=f"Day {day_num}",
                label_hi=f"दिन {day_num}",
                slots=slots,
            )
        )

    return SevenDaySchedule(days=days, sos_medications=sos_meds)
