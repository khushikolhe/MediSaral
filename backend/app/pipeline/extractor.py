"""Span-grounded clinical extractor (deterministic-first with optional Gemini fallback)."""

from __future__ import annotations

import json
import os
import re
from typing import Any, Optional

from backend.app.adapters.dataset_loader import load_drug_reference, load_glossary
from backend.app.pipeline.schemas import (
    ExtractedMedication,
    ExtractedSummary,
    FollowUpItem,
    GroundedBullet,
)
from backend.app.pipeline.translator import (
    duration_to_en_hi,
    expand_clinical_terms_en,
    normalize_ws,
    translate_clinical_text_hi,
)

# Frequency aliases mapped to canonical glossary codes
_FREQ_SYNONYMS: list[tuple[str, str]] = [
    (r"\b(?:OD|QD)\b", "OD"),
    (r"\bonce\s+(?:a\s+day|daily)\b", "OD"),
    (r"\b(?:BD|BID)\b", "BD"),
    (r"\btwice\s+(?:a\s+day|daily)\b", "BD"),
    (r"\b(?:TDS|TID)\b", "TDS"),
    (r"\bthree\s+times\s+(?:a\s+day|daily)\b", "TDS"),
    (r"\bQID\b", "QID"),
    (r"\bfour\s+times\s+(?:a\s+day|daily)\b", "QID"),
    (r"\bHS\b", "HS"),
    (r"\bat\s+(?:bedtime|night)\b", "HS"),
    (r"\b(?:SOS|PRN)\b", "SOS"),
    (r"\b(?:when|if|as)\s+needed\b", "SOS"),
    (r"\bSTAT\b", "STAT"),
    (r"\bQ6H\b", "Q6H"),
    (r"\bevery\s+6\s+hours\b", "Q6H"),
    (r"\bQ8H\b", "Q8H"),
    (r"\bevery\s+8\s+hours\b", "Q8H"),
    (r"\bQ12H\b", "Q12H"),
    (r"\bevery\s+12\s+hours\b", "Q12H"),
]

_MEAL_SYNONYMS: list[tuple[str, str]] = [
    (r"\bEMPTY\s+STOMACH\b", "EMPTY STOMACH"),
    (r"\bBBF\b|\bbefore\s+breakfast\b", "BBF"),
    (r"\bABF\b|\bafter\s+breakfast\b", "ABF"),
    (r"\bBDN\b|\bbefore\s+dinner\b", "BDN"),
    (r"\bADN\b|\bafter\s+dinner\b", "ADN"),
    (r"\bAC\b|\bbefore\s+(?:food|meals?)\b", "AC"),
    (r"\bPC\b|\bafter\s+(?:food|meals?)\b", "PC"),
]

_DOSE_FORM_REGEX = re.compile(
    r"^(?:(Tab\.?|Cap\.?|Syp\.?|Inj\.?|Inh\.?|Drops|Oint\.?|Gel|MDI|Rotacap)\s+)",
    re.IGNORECASE,
)

_DOSE_REGEX = re.compile(
    r"(?P<dose>\d+(?:\.\d+)?(?:\s*/\s*\d+(?:\.\d+)?)?)\s*"
    r"(?P<unit>mg|mcg|g|gm|ml|IU|units?|drops?|puffs?|tsp|tbsp|%)"
    r"(?:\s+(?P<extra_qty>\d+)\s*(?P<extra_unit>puffs?|drops?))?",
    re.IGNORECASE,
)

_DURATION_REGEX = re.compile(
    r"(?:x|for)\s+(?P<num>\d+)\s*(?P<unit>days?|d|weeks?|wks?|months?|mos?)",
    re.IGNORECASE,
)

_DIET_KEYWORDS = (
    "diet",
    "meal",
    "meals",
    "eat",
    "food",
    "drink",
    "water",
    "fluids",
    "sugar",
    "salt",
    "oil",
    "fat",
    "sweets",
    "fruit",
    "rice",
    "dal",
    "milk",
    "tea",
    "protein",
    "iron",
    "breastfeeding",
    "smoking",
    "tobacco",
    "alcohol",
)


def _match_drug_reference(name_text: str) -> dict[str, Any] | None:
    """Match a drug name or brand against data/drug_reference.json."""
    lower = name_text.lower()
    for entry in load_drug_reference():
        generic = entry["generic"]
        if generic.lower() in lower:
            return entry
        for brand in entry.get("brands", []):
            if re.search(rf"\b{re.escape(brand.lower())}\b", lower):
                return entry
    return None


def _extract_frequency(text: str, glossary: dict[str, Any]) -> tuple[str, str, str, list[str]]:
    freqs = glossary.get("frequencies", {})
    for pattern, code in _FREQ_SYNONYMS:
        if re.search(pattern, text, re.IGNORECASE):
            info = freqs.get(code, {})
            return (
                code,
                info.get("en", code),
                info.get("hi", code),
                list(info.get("slots", ["Morning"])),
            )
    return ("OD", freqs["OD"]["en"], freqs["OD"]["hi"], list(freqs["OD"]["slots"]))


def _extract_meal_relation(
    text: str, glossary: dict[str, Any]
) -> tuple[Optional[str], Optional[str], Optional[str]]:
    meals = glossary.get("meal_timings", {})
    for pattern, code in _MEAL_SYNONYMS:
        if re.search(pattern, text, re.IGNORECASE):
            info = meals.get(code, {})
            return code, info.get("en"), info.get("hi")
    return None, None, None


def _extract_duration_days(text: str) -> Optional[int]:
    m = _DURATION_REGEX.search(text)
    if not m:
        return None
    num = int(m.group("num"))
    unit = m.group("unit").lower()
    if unit.startswith("w"):
        return num * 7
    if unit.startswith("m"):
        return num * 30
    return num


def _clean_medication_line_prefix(line: str) -> str:
    """Strip list numbering/bullets without altering content used in parsing."""
    return re.sub(r"^\s*(?:\d+[.)]|[-*•])\s+", "", line).strip()


def _extract_parenthetical_notes(text: str, brand_hint: Optional[str]) -> list[str]:
    notes: list[str] = []
    for m in re.finditer(r"\(([^)]+)\)", text):
        content = m.group(1).strip()
        if brand_hint and content.lower() == brand_hint.lower():
            continue
        notes.append(content)
    return notes


def _looks_like_med_line(line: str) -> bool:
    stripped = _clean_medication_line_prefix(line)
    if not stripped:
        return False
    if _DOSE_FORM_REGEX.match(stripped):
        return True
    has_dose = bool(_DOSE_REGEX.search(stripped))
    has_freq = any(re.search(p, stripped, re.IGNORECASE) for p, _ in _FREQ_SYNONYMS)
    return has_dose and has_freq


def _parse_medication_line(
    raw_line: str, med_index: int, glossary: dict[str, Any]
) -> list[ExtractedMedication]:
    """Parse one medication line (including multi-step tapers) into ExtractedMedication objects."""
    source_span = raw_line.strip()
    body = _clean_medication_line_prefix(source_span)

    # Handle tabular pipe-separated rows cleanly by joining cells
    if "|" in body:
        body = " ".join(part.strip() for part in body.split("|") if part.strip())

    dose_forms = glossary.get("dose_forms", {})
    form = "tablet"
    form_match = _DOSE_FORM_REGEX.match(body)
    if form_match:
        raw_form = form_match.group(1).upper()
        form_info = dose_forms.get(raw_form) or dose_forms.get(raw_form.rstrip("."))
        if form_info:
            form = form_info["en"]
        body_wo_form = body[form_match.end():].strip()
    else:
        body_wo_form = body

    # Locate the first dose match to separate drug name/brand from dosing schedule
    first_dose = _DOSE_REGEX.search(body_wo_form)
    if first_dose:
        drug_part = body_wo_form[: first_dose.start()].strip(" -:,")
        schedule_part = body_wo_form[first_dose.start():].strip()
    else:
        drug_part = body_wo_form
        schedule_part = ""

    # Extract optional brand in parentheses e.g. "Metformin (Glycomet)"
    brand_hint: Optional[str] = None
    brand_match = re.search(r"\(([^)]+)\)", drug_part)
    if brand_match:
        brand_hint = brand_match.group(1).strip()
        generic_candidate = re.sub(r"\s*\([^)]+\)", "", drug_part).strip()
    else:
        generic_candidate = drug_part.strip()

    ref = _match_drug_reference(drug_part)
    generic_name = ref["generic"] if ref else generic_candidate
    if not brand_hint and ref and generic_candidate.lower() != ref["generic"].lower():
        brand_hint = generic_candidate
    if ref and form == "tablet" and ref.get("form"):
        form = ref["form"].lower()

    display_name = f"{generic_name} ({brand_hint})" if brand_hint and brand_hint.lower() not in generic_name.lower() else (drug_part or generic_name)
    purpose_en = ref.get("purpose_en") if ref else None
    purpose_hi = ref.get("purpose_hi") if ref else None

    # Split taper steps on "then" / "followed by" if the following part has dosing info
    step_parts = re.split(r"\s+\b(?:then|followed\s+by)\b\s+", schedule_part, flags=re.IGNORECASE)
    if len(step_parts) > 1 and not any(_DOSE_REGEX.search(p) for p in step_parts[1:]):
        step_parts = [schedule_part]

    results: list[ExtractedMedication] = []
    current_day = 1
    for step_idx, step in enumerate(step_parts):
        dose_m = _DOSE_REGEX.search(step)
        if dose_m:
            dose_val = dose_m.group("dose").strip()
            unit_val = dose_m.group("unit").strip()
            extra_qty = dose_m.group("extra_qty")
            extra_unit = dose_m.group("extra_unit")
            dose_display = f"{dose_val} {unit_val}"
            if extra_qty and extra_unit:
                dose_display = f"{dose_display} ({extra_qty} {extra_unit})"
        else:
            dose_val = "as directed"
            unit_val = ""
            dose_display = "as directed"

        freq_code, freq_en, freq_hi, slots = _extract_frequency(step or schedule_part, glossary)
        meal_code, meal_en, meal_hi = _extract_meal_relation(step or schedule_part, glossary)
        duration_days = _extract_duration_days(step)

        dur_en, dur_hi = duration_to_en_hi(duration_days, step)
        if len(step_parts) > 1 and duration_days is not None:
            end_day = current_day + duration_days - 1
            start_day = current_day
            dur_en = f"for {duration_days} days (Days {start_day} to {end_day})"
            dur_hi = f"{duration_days} दिनों तक (दिन {start_day} से {end_day})"
            current_day = end_day + 1
        else:
            start_day = 1
            end_day = duration_days

        notes = _extract_parenthetical_notes(step, brand_hint)
        special_note_en = expand_clinical_terms_en("; ".join(notes)) if notes else None
        if special_note_en:
            special_note_en = special_note_en.rstrip(".")
        special_note_hi = "; ".join(translate_clinical_text_hi(n) for n in notes) if notes else None

        suffix = chr(97 + step_idx) if len(step_parts) > 1 else ""
        med_id = f"med-{med_index}{suffix}"

        results.append(
            ExtractedMedication(
                id=med_id,
                name=display_name,
                generic_name=generic_name,
                brand_hint=brand_hint,
                dose=dose_val,
                unit=unit_val,
                dose_display=dose_display,
                form=form,
                frequency_code=freq_code,
                frequency_en=freq_en,
                frequency_hi=freq_hi,
                timing_slots=slots,
                meal_relation_code=meal_code,
                meal_relation_en=meal_en,
                meal_relation_hi=meal_hi,
                duration_days=duration_days,
                duration_text_en=dur_en,
                duration_text_hi=dur_hi,
                start_day=start_day,
                end_day=end_day,
                purpose_en=purpose_en,
                purpose_hi=purpose_hi,
                special_note_en=special_note_en,
                special_note_hi=special_note_hi,
                source_span=source_span,
            )
        )
    return results


def _classify_section_header(line: str) -> Optional[str]:
    clean = re.sub(r"[:\-\s]+$", "", line.strip()).upper()
    if not clean or len(clean) > 80:
        return None
    if any(k in clean for k in ("DISCHARGE MEDICATION", "MEDICATIONS", "TREATMENT ADVISED", "RX")):
        return "medications"
    if "DIET" in clean or "ACTIVITY" in clean or "LIFESTYLE" in clean:
        return "diet_activity"
    if "WARNING" in clean or "RED FLAG" in clean or "RETURN TO" in clean or "EMERGENCY" in clean:
        return "warnings"
    if "FOLLOW-UP" in clean or "FOLLOW UP" in clean or "NEXT VISIT" in clean:
        return "followup"
    return None


def _parse_followup_line(raw_line: str) -> FollowUpItem:
    source_span = raw_line.strip()
    body = _clean_medication_line_prefix(source_span)

    date_m = re.search(
        r"\b(\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|\d{1,2}\s+[A-Za-z]{3,9}\s+\d{2,4})\b",
        body,
    )
    date_text = date_m.group(1) if date_m else "As advised"

    time_m = re.search(r"\b(\d{1,2}:\d{2}\s*(?:AM|PM|am|pm)?)\b", body)
    time_text = time_m.group(1).upper() if time_m else None

    # Clinic or doctor appears before " on <date>" or " for "
    clinic_part = body
    if date_m:
        clinic_part = body[: date_m.start()].strip()
    clinic_part = re.sub(r"\s+\bon\s*$", "", clinic_part, flags=re.IGNORECASE).strip(" ,:-")
    # Also extract trailing purpose/instructions after date/time
    tail_start = time_m.end() if time_m else (date_m.end() if date_m else 0)
    tail = body[tail_start:].strip(" ,:-")

    # Separate "for ..." in clinic_part if it appeared before "on <date>"
    pre_for_match = re.search(r"\b(for\s+.+)$", clinic_part, flags=re.IGNORECASE)
    if pre_for_match:
        pre_instr = pre_for_match.group(1).strip()
        clinic_part = clinic_part[: pre_for_match.start()].strip()
        tail = f"{pre_instr} {tail}".strip()

    clinic_or_doctor = clinic_part or "Hospital Outpatient Clinic"
    instructions_en = expand_clinical_terms_en(tail) if tail else None
    instructions_hi = translate_clinical_text_hi(tail) if tail else None

    return FollowUpItem(
        clinic_or_doctor=clinic_or_doctor,
        date_text=date_text,
        time_text=time_text,
        instructions_en=instructions_en,
        instructions_hi=instructions_hi,
        source_span=source_span,
    )


def _is_diet_bullet(text: str) -> bool:
    lower = text.lower()
    # Explicitly handle mixed bullets like "Walk 20 minutes daily after dinner; never skip meals..."
    if re.match(r"^(?:walk|rest|practice|keep\b.*(?:wound|dressing)|short\s+walks|do\s+not\s+stop|check\s+(?:fbs|bp|sugar))", lower):
        return False
    return any(re.search(rf"\b{re.escape(kw)}\b", lower) for kw in _DIET_KEYWORDS)


def extract_deterministic(source_text: str) -> ExtractedSummary:
    """Deterministically parse discharge summary into span-grounded canonical fields."""
    glossary = load_glossary()
    lines = source_text.splitlines()

    patient_name: Optional[str] = None
    patient_age_sex: Optional[str] = None
    discharge_date: Optional[str] = None
    diagnosis_raw: Optional[str] = None

    medications: list[ExtractedMedication] = []
    warning_signs: list[GroundedBullet] = []
    diet_guidance: list[GroundedBullet] = []
    activity_guidance: list[GroundedBullet] = []
    follow_ups: list[FollowUpItem] = []

    current_section: Optional[str] = None
    med_counter = 0
    warn_counter = 0
    diet_counter = 0
    act_counter = 0

    for raw_line in lines:
        stripped = raw_line.strip()
        if not stripped:
            continue

        # Header fields (usually before sections, or anywhere with Label:)
        if not current_section:
            p_m = re.search(r"Patient(?:\s+Name)?\s*:\s*([^|\n]+)", stripped, re.IGNORECASE)
            if p_m and not patient_name:
                p_val = p_m.group(1).strip()
                age_m = re.search(r"\(([^)]+)\)", p_val)
                if age_m:
                    patient_age_sex = age_m.group(1).strip()
                    patient_name = p_val[: age_m.start()].strip()
                else:
                    patient_name = p_val

            d_m = re.search(r"Discharge\s+Date\s*:\s*([^|\n]+)", stripped, re.IGNORECASE)
            if d_m and not discharge_date:
                discharge_date = d_m.group(1).strip()

            diag_m = re.search(r"Diagnosis\s*:\s*(.+)$", stripped, re.IGNORECASE)
            if diag_m and not diagnosis_raw:
                diagnosis_raw = diag_m.group(1).strip()
                continue

        header_kind = _classify_section_header(stripped)
        if header_kind:
            current_section = header_kind
            continue

        # Skip tabular column headers inside medication sections
        if current_section == "medications" and re.search(
            r"\b(?:drug|medication)\b.*\b(?:dose|frequency)\b", stripped, re.IGNORECASE
        ):
            continue

        if current_section == "medications" or (current_section is None and _looks_like_med_line(stripped)):
            if _looks_like_med_line(stripped):
                med_counter += 1
                medications.extend(_parse_medication_line(raw_line, med_counter, glossary))
                continue

        if current_section == "diet_activity":
            cleaned = _clean_medication_line_prefix(stripped)
            if not cleaned:
                continue
            bullet_en = expand_clinical_terms_en(cleaned)
            bullet_hi = translate_clinical_text_hi(cleaned)
            if _is_diet_bullet(cleaned):
                diet_counter += 1
                diet_guidance.append(
                    GroundedBullet(
                        id=f"diet-{diet_counter}",
                        text_en=bullet_en,
                        text_hi=bullet_hi,
                        source_span=stripped,
                    )
                )
            else:
                act_counter += 1
                activity_guidance.append(
                    GroundedBullet(
                        id=f"act-{act_counter}",
                        text_en=bullet_en,
                        text_hi=bullet_hi,
                        source_span=stripped,
                    )
                )
            continue

        if current_section == "warnings":
            cleaned = _clean_medication_line_prefix(stripped)
            if not cleaned:
                continue
            warn_counter += 1
            warning_signs.append(
                GroundedBullet(
                    id=f"warn-{warn_counter}",
                    text_en=expand_clinical_terms_en(cleaned),
                    text_hi=translate_clinical_text_hi(cleaned),
                    source_span=stripped,
                )
            )
            continue

        if current_section == "followup":
            cleaned = _clean_medication_line_prefix(stripped)
            if not cleaned:
                continue
            follow_ups.append(_parse_followup_line(raw_line))
            continue

    diagnosis_en = expand_clinical_terms_en(diagnosis_raw) if diagnosis_raw else None
    diagnosis_hi = translate_clinical_text_hi(diagnosis_raw) if diagnosis_raw else None

    return ExtractedSummary(
        patient_name=patient_name,
        patient_age_sex=patient_age_sex,
        discharge_date=discharge_date,
        diagnosis_raw=diagnosis_raw,
        diagnosis_en=diagnosis_en,
        diagnosis_hi=diagnosis_hi,
        medications=medications,
        warning_signs=warning_signs,
        diet_guidance=diet_guidance,
        activity_guidance=activity_guidance,
        follow_ups=follow_ups,
    )


def _span_is_grounded(span: str, source_text: str) -> bool:
    if not span:
        return False
    if span in source_text:
        return True
    return normalize_ws(span).lower() in normalize_ws(source_text).lower()


def _extract_with_gemini_supplement(source_text: str, base: ExtractedSummary) -> tuple[ExtractedSummary, bool]:
    """Optional Gemini extraction for unstructured notes; strictly verifies source_span grounding."""
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        return base, False

    try:
        from google import genai
        from google.genai import types
    except Exception:
        return base, False

    prompt = (
        "Extract clinical discharge details from the text below into strict JSON. "
        "CRITICAL RULES: "
        "1) Never invent or infer any medication, dose, frequency, duration, warning, diet, activity, or follow-up. "
        "2) Every extracted item MUST include an exact verbatim substring `source_span` copied from the input text. "
        "Return JSON with keys: diagnosis_en, diagnosis_hi, medications (list of {name, dose, unit, frequency_code, meal_relation_code, duration_days, special_note_en, special_note_hi, source_span}), "
        "warning_signs (list of {text_en, text_hi, source_span}), diet_guidance, activity_guidance, follow_ups (list of {clinic_or_doctor, date_text, time_text, instructions_en, instructions_hi, source_span}).\n\n"
        f"INPUT TEXT:\n{source_text}"
    )

    try:
        client = genai.Client(api_key=api_key)
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                temperature=0.0,
            ),
        )
        payload = json.loads(response.text or "{}")
    except Exception:
        return base, False

    glossary = load_glossary()
    merged = base.model_copy(deep=True)

    if not merged.diagnosis_en and payload.get("diagnosis_en"):
        merged.diagnosis_en = str(payload["diagnosis_en"])
    if not merged.diagnosis_hi and payload.get("diagnosis_hi"):
        merged.diagnosis_hi = str(payload["diagnosis_hi"])

    # Only add Gemini medications if deterministic extraction missed any line with a verified source_span
    existing_spans = {normalize_ws(m.source_span).lower() for m in merged.medications}
    for item in payload.get("medications", []):
        span = str(item.get("source_span") or "").strip()
        if not _span_is_grounded(span, source_text):
            continue
        if normalize_ws(span).lower() in existing_spans:
            continue
        parsed_list = _parse_medication_line(span, len(merged.medications) + 1, glossary)
        if parsed_list:
            merged.medications.extend(parsed_list)
            existing_spans.add(normalize_ws(span).lower())

    def _merge_bullets(target: list[GroundedBullet], incoming: list[dict[str, Any]], prefix: str) -> None:
        seen = {normalize_ws(b.source_span).lower() for b in target}
        for b in incoming:
            span = str(b.get("source_span") or "").strip()
            if not _span_is_grounded(span, source_text):
                continue
            if normalize_ws(span).lower() in seen:
                continue
            target.append(
                GroundedBullet(
                    id=f"{prefix}-{len(target) + 1}",
                    text_en=str(b.get("text_en") or expand_clinical_terms_en(span)),
                    text_hi=str(b.get("text_hi") or translate_clinical_text_hi(span)),
                    source_span=span,
                )
            )
            seen.add(normalize_ws(span).lower())

    _merge_bullets(merged.warning_signs, payload.get("warning_signs", []), "warn")
    _merge_bullets(merged.diet_guidance, payload.get("diet_guidance", []), "diet")
    _merge_bullets(merged.activity_guidance, payload.get("activity_guidance", []), "act")

    existing_fu = {normalize_ws(f.source_span).lower() for f in merged.follow_ups}
    for fu in payload.get("follow_ups", []):
        span = str(fu.get("source_span") or "").strip()
        if not _span_is_grounded(span, source_text):
            continue
        if normalize_ws(span).lower() in existing_fu:
            continue
        merged.follow_ups.append(
            FollowUpItem(
                clinic_or_doctor=str(fu.get("clinic_or_doctor") or "Clinic"),
                date_text=str(fu.get("date_text") or "As advised"),
                time_text=fu.get("time_text"),
                instructions_en=fu.get("instructions_en"),
                instructions_hi=fu.get("instructions_hi"),
                source_span=span,
            )
        )
        existing_fu.add(normalize_ws(span).lower())

    return merged, True


def extract_summary(source_text: str, use_llm: bool = True) -> tuple[ExtractedSummary, str]:
    """Extract structured summary using deterministic parser + optional Gemini grounding."""
    base = extract_deterministic(source_text)
    if use_llm and os.getenv("GEMINI_API_KEY", "").strip():
        # Run Gemini supplement when deterministic missed meds or sections, or to enrich unstructured notes
        needs_supplement = not base.medications or not base.follow_ups or not base.warning_signs
        if needs_supplement:
            merged, used = _extract_with_gemini_supplement(source_text, base)
            if used:
                return merged, "hybrid_gemini"
    return base, "deterministic"
