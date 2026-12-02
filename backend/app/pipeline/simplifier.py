"""Class-8 English and Hindi (Devanagari) care plan generator from verified slots."""

from __future__ import annotations

from backend.app.pipeline.schemas import (
    ExtractedMedication,
    ExtractedSummary,
    SimplifiedMedication,
)


def _join_parts(parts: list[str], sep: str = ", ") -> str:
    return sep.join(p for p in parts if p)


def simplify_medication(med: ExtractedMedication) -> SimplifiedMedication:
    """Convert an ExtractedMedication into patient-friendly English and Hindi instructions."""
    when_en = _join_parts([med.frequency_en, med.meal_relation_en or ""])
    when_hi = _join_parts([med.frequency_hi, med.meal_relation_hi or ""])

    how_much_en = f"{med.dose_display} ({med.form})" if med.form and med.form not in med.dose_display.lower() else med.dose_display
    form_hi_map = {
        "tablet": "गोली",
        "capsule": "कैप्सूल",
        "syrup": "सिरप",
        "injection": "इंजेक्शन",
        "inhaler": "इन्हेलर",
        "inhaler puff": "इन्हेलर पफ",
        "drops": "बूंदें",
        "ointment": "मरहम",
        "gel": "जेल",
        "inhaler capsule": "इन्हेलर कैप्सूल",
    }
    form_hi = form_hi_map.get(med.form.lower(), med.form)
    how_much_hi = f"{med.dose_display} ({form_hi})" if form_hi else med.dose_display

    action_en = "Use" if "inhaler" in med.form.lower() else "Take"
    if med.form.lower() == "injection":
        action_en = "Inject"

    dur_en_clause = "" if med.duration_text_en.lower() in when_en.lower() else f" {med.duration_text_en}"
    en_sentences = [
        f"{action_en} {med.name} {med.dose_display} {when_en}{dur_en_clause}."
    ]
    if med.purpose_en:
        en_sentences.append(f"Use: {med.purpose_en}.")
    if med.special_note_en:
        en_sentences.append(f"Note: {med.special_note_en}.")

    action_hi = "लें"
    if "inhaler" in med.form.lower():
        action_hi = "पफ लें"
    elif med.form.lower() == "injection":
        action_hi = "लगाएं"

    dur_hi_clause = "" if med.duration_text_hi in when_hi else f", {med.duration_text_hi}"
    hi_parts = [f"{med.name} {med.dose_display} — {when_hi}{dur_hi_clause} {action_hi}।"]
    if med.purpose_hi:
        hi_parts.append(f"उपयोग: {med.purpose_hi}।")
    if med.special_note_hi:
        hi_parts.append(f"ध्यान दें: {med.special_note_hi}।")

    return SimplifiedMedication(
        id=med.id,
        name=med.name,
        dose_display=med.dose_display,
        when_en=when_en,
        when_hi=when_hi,
        how_much_en=how_much_en,
        how_much_hi=how_much_hi,
        how_long_en=med.duration_text_en,
        how_long_hi=med.duration_text_hi,
        purpose_en=med.purpose_en,
        purpose_hi=med.purpose_hi,
        special_note_en=med.special_note_en,
        special_note_hi=med.special_note_hi,
        plain_instruction_en=" ".join(en_sentences),
        plain_instruction_hi=" ".join(hi_parts),
        timing_slots=med.timing_slots,
        source_span=med.source_span,
    )


def build_care_plan_texts(
    extracted: ExtractedSummary,
    meds_plain: list[SimplifiedMedication],
) -> tuple[str, str, str, str]:
    """Build full plain-language English & Hindi care plans and audio scripts."""
    patient = extracted.patient_name or "Patient"

    # --- English Care Plan (short Class-8 sentences) ---
    en_lines: list[str] = [f"Care Plan for {patient}."]
    if extracted.diagnosis_en:
        en_lines.append(f"Reason for stay: {extracted.diagnosis_en}")

    en_lines.append("Your Medicines:")
    for idx, med in enumerate(meds_plain, start=1):
        en_lines.append(f"{idx}. {med.plain_instruction_en}")

    if extracted.diet_guidance:
        en_lines.append("Food and Drink:")
        for b in extracted.diet_guidance:
            en_lines.append(b.text_en)

    if extracted.activity_guidance:
        en_lines.append("Daily Care and Activity:")
        for b in extracted.activity_guidance:
            en_lines.append(b.text_en)

    if extracted.warning_signs:
        en_lines.append("Return to Hospital Right Away If:")
        for b in extracted.warning_signs:
            en_lines.append(b.text_en)

    if extracted.follow_ups:
        en_lines.append("Next Doctor Visit:")
        for fu in extracted.follow_ups:
            time_part = f" at {fu.time_text}" if fu.time_text else ""
            clean_instr_en = fu.instructions_en.strip().strip("()") if fu.instructions_en else ""
            if clean_instr_en and clean_instr_en[-1] not in ".!?":
                clean_instr_en += "."
            instr_part = f" {clean_instr_en[0].upper() + clean_instr_en[1:]}" if clean_instr_en else ""
            line = f"Visit {fu.clinic_or_doctor} on {fu.date_text}{time_part}.{instr_part}"
            en_lines.append(line.strip())

    care_plan_text_en = "\n".join(en_lines)

    # --- Hindi Care Plan (Devanagari + exact English medicine names & doses) ---
    hi_lines: list[str] = [f"{patient} के लिए देखभाल योजना।"]
    if extracted.diagnosis_hi:
        hi_lines.append(f"अस्पताल में भर्ती का कारण: {extracted.diagnosis_hi}")

    hi_lines.append("आपकी दवाइयां:")
    for idx, med in enumerate(meds_plain, start=1):
        hi_lines.append(f"{idx}. {med.plain_instruction_hi}")

    if extracted.diet_guidance:
        hi_lines.append("खान-पान की सलाह:")
        for b in extracted.diet_guidance:
            hi_lines.append(b.text_hi)

    if extracted.activity_guidance:
        hi_lines.append("दैनिक देखभाल और गतिविधियां:")
        for b in extracted.activity_guidance:
            hi_lines.append(b.text_hi)

    if extracted.warning_signs:
        hi_lines.append("खतरे के लक्षण (तुरंत अस्पताल जाएं यदि):")
        for b in extracted.warning_signs:
            hi_lines.append(b.text_hi)

    if extracted.follow_ups:
        hi_lines.append("अगली डॉक्टर जांच (फॉलो-अप):")
        for fu in extracted.follow_ups:
            time_part = f" को {fu.time_text} बजे" if fu.time_text else ""
            clean_instr_hi = fu.instructions_hi.strip().strip("()।.") if fu.instructions_hi else ""
            instr_part = f" {clean_instr_hi}।" if clean_instr_hi else ""
            hi_lines.append(f"{fu.clinic_or_doctor} में {fu.date_text}{time_part} दिखाएं।{instr_part}")

    care_plan_text_hi = "\n".join(hi_lines)

    # --- Spoken Audio Scripts ---
    audio_en_parts = [f"Hello {patient}. Here is your home care plan."]
    if extracted.diagnosis_en:
        audio_en_parts.append(f"You were treated for: {extracted.diagnosis_en}")
    if meds_plain:
        audio_en_parts.append("Please take your medicines carefully.")
        for med in meds_plain:
            audio_en_parts.append(med.plain_instruction_en)
    if extracted.warning_signs:
        audio_en_parts.append("Go to the hospital right away if you notice any warning signs:")
        for b in extracted.warning_signs:
            audio_en_parts.append(b.text_en)
    if extracted.follow_ups:
        for fu in extracted.follow_ups:
            time_part = f" at {fu.time_text}" if fu.time_text else ""
            audio_en_parts.append(f"Remember your follow-up at {fu.clinic_or_doctor} on {fu.date_text}{time_part}.")

    audio_hi_parts = [f"नमस्ते {patient}। यह आपकी घर की देखभाल योजना है।"]
    if extracted.diagnosis_hi:
        audio_hi_parts.append(f"आपका इलाज इस कारण हुआ: {extracted.diagnosis_hi}")
    if meds_plain:
        audio_hi_parts.append("कृपया अपनी दवाइयां समय पर लें।")
        for med in meds_plain:
            audio_hi_parts.append(med.plain_instruction_hi)
    if extracted.warning_signs:
        audio_hi_parts.append("यदि इनमें से कोई भी खतरे का लक्षण दिखे तो तुरंत अस्पताल जाएं:")
        for b in extracted.warning_signs:
            audio_hi_parts.append(b.text_hi)
    if extracted.follow_ups:
        for fu in extracted.follow_ups:
            time_part = f" {fu.time_text} बजे" if fu.time_text else ""
            audio_hi_parts.append(f"अपना फॉलो-अप याद रखें: {fu.clinic_or_doctor}, तारीख {fu.date_text}{time_part}।")

    return (
        care_plan_text_en,
        care_plan_text_hi,
        " ".join(audio_en_parts),
        " ".join(audio_hi_parts),
    )


def simplify_summary(extracted: ExtractedSummary) -> tuple[list[SimplifiedMedication], str, str, str, str]:
    """Generate simplified medications, bilingual care plans, and narration scripts."""
    meds_plain = [simplify_medication(m) for m in extracted.medications]
    care_en, care_hi, audio_en, audio_hi = build_care_plan_texts(extracted, meds_plain)
    return meds_plain, care_en, care_hi, audio_en, audio_hi
