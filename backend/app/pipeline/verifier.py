"""Dual-language Faithfulness Gate enforcing clinical fidelity and span provenance."""

from __future__ import annotations

import re
from typing import Literal

from backend.app.adapters.dataset_loader import load_drug_reference, load_glossary
from backend.app.pipeline.extractor import extract_deterministic
from backend.app.pipeline.schemas import (
    ExtractedMedication,
    ExtractedSummary,
    FaithfulnessIssue,
    FaithfulnessReport,
)
from backend.app.pipeline.translator import normalize_ws


def _med_key(med: ExtractedMedication) -> tuple[str, str, str, str]:
    return (
        med.generic_name.strip().lower(),
        med.dose.strip().lower(),
        med.unit.strip().lower(),
        med.frequency_code.strip().upper(),
    )


def _span_exists(span: str, source_text: str) -> bool:
    if not span:
        return False
    if span in source_text:
        return True
    return normalize_ws(span).lower() in normalize_ws(source_text).lower()


def _find_med_lines(text: str, med: ExtractedMedication) -> list[str]:
    """Return lines/sentences in output text that mention this medication's generic or brand name."""
    candidates: list[str] = []
    generic_l = med.generic_name.lower()
    brand_l = med.brand_hint.lower() if med.brand_hint else ""
    for line in text.splitlines():
        l_low = line.lower()
        if generic_l in l_low or (brand_l and brand_l in l_low):
            candidates.append(line)
    return candidates


def _dose_matches_line(line: str, med: ExtractedMedication) -> bool:
    if not med.dose:
        return True
    # Match exact dose + unit (with optional whitespace), e.g., "500 mg", "12 IU", "200 mcg"
    dose_esc = re.escape(med.dose.strip())
    if med.unit:
        unit_esc = re.escape(med.unit.strip())
        pattern = rf"\b{dose_esc}\s*{unit_esc}\b"
    else:
        pattern = rf"\b{dose_esc}\b"
    if not re.search(pattern, line, re.IGNORECASE):
        return False
    # If dose_display mentions puffs (e.g., "200 mcg (2 puffs)"), verify puff count too
    puff_m = re.search(r"(\d+)\s*puffs?", med.dose_display, re.IGNORECASE)
    if puff_m:
        if not re.search(rf"\b{puff_m.group(1)}\s*puffs?\b", line, re.IGNORECASE):
            return False
    return True


def _frequency_matches_en(line: str, med: ExtractedMedication) -> bool:
    l_low = line.lower()
    if med.frequency_en.lower() in l_low:
        return True
    if re.search(rf"\b{re.escape(med.frequency_code)}\b", line, re.IGNORECASE):
        return True
    # Check core frequency keywords from glossary
    code = med.frequency_code.upper()
    aliases = {
        "OD": ("once a day", "once daily"),
        "QD": ("once a day", "once daily"),
        "BD": ("twice a day", "twice daily"),
        "BID": ("twice a day", "twice daily"),
        "TDS": ("three times a day", "three times daily"),
        "TID": ("three times a day", "three times daily"),
        "QID": ("four times a day", "four times daily"),
        "HS": ("bedtime", "at night"),
        "SOS": ("when needed", "as needed", "if needed"),
        "PRN": ("when needed", "as needed", "if needed"),
    }.get(code, ())
    return any(a in l_low for a in aliases)


def _frequency_matches_hi(line: str, med: ExtractedMedication) -> bool:
    if med.frequency_hi in line:
        return True
    code = med.frequency_code.upper()
    aliases = {
        "OD": ("दिन में एक बार",),
        "QD": ("दिन में एक बार",),
        "BD": ("दिन में दो बार",),
        "BID": ("दिन में दो बार",),
        "TDS": ("दिन में तीन बार",),
        "TID": ("दिन में तीन बार",),
        "QID": ("दिन में चार बार",),
        "HS": ("सोने से पहले", "रात को"),
        "SOS": ("ज़रूरत पड़ने पर",),
        "PRN": ("ज़रूरत पड़ने पर",),
    }.get(code, ())
    return any(a in line for a in aliases)


def _extract_dose_tokens(text: str) -> set[str]:
    tokens: set[str] = set()
    for m in re.finditer(r"\b(\d+(?:\.\d+)?)\s*(mg|mcg|iu|ml|gm|g)\b", text, re.IGNORECASE):
        tokens.add(f"{m.group(1).lower()} {m.group(2).lower()}")
    return tokens


def _find_known_drugs_in_text(text: str) -> set[str]:
    found: set[str] = set()
    low = text.lower()
    for entry in load_drug_reference():
        generic = entry["generic"]
        if re.search(rf"\b{re.escape(generic.lower())}\b", low):
            found.add(generic.lower())
            continue
        for brand in entry.get("brands", []):
            if re.search(rf"\b{re.escape(brand.lower())}\b", low):
                found.add(generic.lower())
                break
    return found


def verify_faithfulness(
    source_text: str,
    extracted: ExtractedSummary,
    care_plan_text_en: str,
    care_plan_text_hi: str,
) -> FaithfulnessReport:
    """Verify clinical fidelity, provenance, and absence of hallucinations across EN & HI."""
    issues: list[FaithfulnessIssue] = []

    def add_issue(
        severity: Literal["hard_penalty", "warning"],
        code: str,
        language: Literal["en", "hi", "both"],
        message: str,
        expected: str | None = None,
        found: str | None = None,
    ) -> None:
        issues.append(
            FaithfulnessIssue(
                severity=severity,
                code=code,
                language=language,
                message=message,
                expected=expected,
                found=found,
            )
        )

    # 1. Check span grounding for all extracted objects
    for med in extracted.medications:
        if not _span_exists(med.source_span, source_text):
            add_issue(
                "hard_penalty",
                "UNGROUNDED_MED_SPAN",
                "both",
                f"Medication '{med.name}' lacks an exact source_span in the discharge summary.",
                expected="Exact substring in source_text",
                found=med.source_span,
            )
    for fu in extracted.follow_ups:
        if not _span_exists(fu.source_span, source_text):
            add_issue(
                "hard_penalty",
                "UNGROUNDED_FOLLOWUP_SPAN",
                "both",
                f"Follow-up '{fu.clinic_or_doctor}' lacks an exact source_span in source_text.",
                expected="Exact substring in source_text",
                found=fu.source_span,
            )
    for group_name, bullets in (
        ("warning sign", extracted.warning_signs),
        ("diet item", extracted.diet_guidance),
        ("activity item", extracted.activity_guidance),
    ):
        for b in bullets:
            if not _span_exists(b.source_span, source_text):
                add_issue(
                    "hard_penalty",
                    "UNGROUNDED_BULLET_SPAN",
                    "both",
                    f"Extracted {group_name} is not grounded to source_text.",
                    expected="Exact substring in source_text",
                    found=b.source_span,
                )

    # 2. Cross-check against deterministic source reference so dropped meds/follow-ups are caught
    ref_summary = extract_deterministic(source_text)
    ref_meds = ref_summary.medications or extracted.medications
    extracted_keys = {_med_key(m) for m in extracted.medications}

    for ref_med in ref_meds:
        if _med_key(ref_med) not in extracted_keys:
            add_issue(
                "hard_penalty",
                "DROPPED_OR_ALTERED_EXTRACTION",
                "both",
                f"Source medication '{ref_med.name} {ref_med.dose_display} {ref_med.frequency_code}' was dropped or altered during extraction.",
                expected=f"{ref_med.name} {ref_med.dose_display} {ref_med.frequency_code}",
            )

    # 3. Verify English & Hindi medication recall, dose accuracy, frequency accuracy, duration
    total_meds = len(ref_meds)
    meds_recalled_both = 0
    doses_exact_both = 0
    freqs_exact_both = 0

    has_devanagari = bool(re.search(r"[\u0900-\u097F]", care_plan_text_hi))
    if not has_devanagari:
        add_issue(
            "hard_penalty",
            "MISSING_HINDI_SCRIPT",
            "hi",
            "Hindi care plan does not contain Devanagari text.",
        )

    for med in ref_meds:
        en_lines = _find_med_lines(care_plan_text_en, med)
        hi_lines = _find_med_lines(care_plan_text_hi, med)

        en_present = bool(en_lines)
        hi_present = bool(hi_lines)
        if not en_present:
            add_issue(
                "hard_penalty",
                "DROPPED_MED_EN",
                "en",
                f"Medication '{med.name}' is missing from the English care plan.",
                expected=med.name,
            )
        if not hi_present:
            add_issue(
                "hard_penalty",
                "DROPPED_MED_HI",
                "hi",
                f"Medication '{med.name}' is missing from the Hindi care plan.",
                expected=med.name,
            )
        if en_present and hi_present:
            meds_recalled_both += 1

        en_dose_ok = any(_dose_matches_line(l, med) for l in en_lines)
        hi_dose_ok = any(_dose_matches_line(l, med) for l in hi_lines)
        if en_present and not en_dose_ok:
            add_issue(
                "hard_penalty",
                "ALTERED_DOSE_EN",
                "en",
                f"Exact dose '{med.dose_display}' for '{med.name}' was dropped or altered in English output.",
                expected=med.dose_display,
                found=" | ".join(en_lines),
            )
        if hi_present and not hi_dose_ok:
            add_issue(
                "hard_penalty",
                "ALTERED_DOSE_HI",
                "hi",
                f"Exact dose '{med.dose_display}' for '{med.name}' was dropped or altered in Hindi output.",
                expected=med.dose_display,
                found=" | ".join(hi_lines),
            )
        if en_dose_ok and hi_dose_ok:
            doses_exact_both += 1

        # Match frequency on lines that also match the dose (prevents Paracetamol 650 TDS vs 500 SOS confusion)
        en_matching_dose_lines = [l for l in en_lines if _dose_matches_line(l, med)] or en_lines
        hi_matching_dose_lines = [l for l in hi_lines if _dose_matches_line(l, med)] or hi_lines

        en_freq_ok = any(_frequency_matches_en(l, med) for l in en_matching_dose_lines)
        hi_freq_ok = any(_frequency_matches_hi(l, med) for l in hi_matching_dose_lines)
        if en_present and not en_freq_ok:
            add_issue(
                "hard_penalty",
                "ALTERED_FREQ_EN",
                "en",
                f"Frequency '{med.frequency_code}' ({med.frequency_en}) for '{med.name} {med.dose_display}' missing or altered in English output.",
                expected=f"{med.frequency_code} ({med.frequency_en})",
            )
        if hi_present and not hi_freq_ok:
            add_issue(
                "hard_penalty",
                "ALTERED_FREQ_HI",
                "hi",
                f"Frequency '{med.frequency_code}' ({med.frequency_hi}) for '{med.name} {med.dose_display}' missing or altered in Hindi output.",
                expected=f"{med.frequency_code} ({med.frequency_hi})",
            )
        if en_freq_ok and hi_freq_ok:
            freqs_exact_both += 1

        # Duration verification
        if med.duration_days is not None:
            dur_pat = rf"\b{med.duration_days}\b"
            if en_present and not any(re.search(dur_pat, l) for l in en_matching_dose_lines):
                add_issue(
                    "hard_penalty",
                    "MISSING_DURATION_EN",
                    "en",
                    f"Duration '{med.duration_days} days' for '{med.name}' missing in English output.",
                    expected=f"{med.duration_days} days",
                )
            if hi_present and not any(re.search(dur_pat, l) for l in hi_matching_dose_lines):
                add_issue(
                    "hard_penalty",
                    "MISSING_DURATION_HI",
                    "hi",
                    f"Duration '{med.duration_days} days' for '{med.name}' missing in Hindi output.",
                    expected=f"{med.duration_days} days",
                )

    # 4. Follow-up date & time accuracy
    ref_followups = ref_summary.follow_ups or extracted.follow_ups
    total_fu = len(ref_followups)
    fu_ok_both = 0
    for fu in ref_followups:
        en_ok = fu.date_text in care_plan_text_en
        hi_ok = fu.date_text in care_plan_text_hi
        if not en_ok:
            add_issue(
                "hard_penalty",
                "MISSING_FOLLOWUP_DATE_EN",
                "en",
                f"Follow-up date '{fu.date_text}' is missing from English care plan.",
                expected=fu.date_text,
            )
        if not hi_ok:
            add_issue(
                "hard_penalty",
                "MISSING_FOLLOWUP_DATE_HI",
                "hi",
                f"Follow-up date '{fu.date_text}' is missing from Hindi care plan.",
                expected=fu.date_text,
            )
        if fu.time_text:
            if fu.time_text.lower() not in care_plan_text_en.lower():
                en_ok = False
                add_issue(
                    "hard_penalty",
                    "MISSING_FOLLOWUP_TIME_EN",
                    "en",
                    f"Follow-up time '{fu.time_text}' is missing from English care plan.",
                    expected=fu.time_text,
                )
            if fu.time_text.lower() not in care_plan_text_hi.lower():
                hi_ok = False
                add_issue(
                    "hard_penalty",
                    "MISSING_FOLLOWUP_TIME_HI",
                    "hi",
                    f"Follow-up time '{fu.time_text}' is missing from Hindi care plan.",
                    expected=fu.time_text,
                )
        if en_ok and hi_ok:
            fu_ok_both += 1

    # 5. Hallucination detection: ungrounded doses or ungrounded reference drugs in outputs
    source_doses = _extract_dose_tokens(source_text)
    for lang, out_text in (("en", care_plan_text_en), ("hi", care_plan_text_hi)):
        out_doses = _extract_dose_tokens(out_text)
        extra_doses = out_doses - source_doses
        for d in sorted(extra_doses):
            add_issue(
                "hard_penalty",
                "INVENTED_DOSE",
                lang,
                f"Output contains dose '{d}' not present in source discharge summary.",
                expected="Only source-grounded doses",
                found=d,
            )

    source_drugs = _find_known_drugs_in_text(source_text)
    for lang, out_text in (("en", care_plan_text_en), ("hi", care_plan_text_hi)):
        out_drugs = _find_known_drugs_in_text(out_text)
        extra_drugs = out_drugs - source_drugs
        for drug in sorted(extra_drugs):
            add_issue(
                "hard_penalty",
                "INVENTED_MEDICATION",
                lang,
                f"Output mentions medication '{drug}' not present in source discharge summary.",
                expected="Only source-grounded medications",
                found=drug,
            )

    # 6. Check warning sign count preservation
    if len(ref_summary.warning_signs) > len(extracted.warning_signs):
        add_issue(
            "hard_penalty",
            "DROPPED_WARNING_SIGNS",
            "both",
            "One or more source warning signs were dropped during extraction.",
            expected=str(len(ref_summary.warning_signs)),
            found=str(len(extracted.warning_signs)),
        )

    # Compute metrics
    med_recall = round(meds_recalled_both / total_meds, 4) if total_meds else 1.0
    dose_acc = round(doses_exact_both / total_meds, 4) if total_meds else 1.0
    freq_acc = round(freqs_exact_both / total_meds, 4) if total_meds else 1.0
    fu_acc = round(fu_ok_both / total_fu, 4) if total_fu else 1.0

    hard_penalties = [i for i in issues if i.severity == "hard_penalty"]
    hallucination_codes = {"UNGROUNDED_MED_SPAN", "UNGROUNDED_FOLLOWUP_SPAN", "UNGROUNDED_BULLET_SPAN", "INVENTED_DOSE", "INVENTED_MEDICATION"}
    hallucination_count = sum(1 for i in hard_penalties if i.code in hallucination_codes)

    en_hard = sum(1 for i in hard_penalties if i.language in ("en", "both"))
    hi_hard = sum(1 for i in hard_penalties if i.language in ("hi", "both"))
    en_warn = sum(1 for i in issues if i.severity == "warning" and i.language in ("en", "both"))
    hi_warn = sum(1 for i in issues if i.severity == "warning" and i.language in ("hi", "both"))

    english_score = max(0.0, round(100.0 - en_hard * 20.0 - en_warn * 5.0, 2))
    hindi_score = max(0.0, round(100.0 - hi_hard * 20.0 - hi_warn * 5.0, 2))
    overall_score = round((english_score + hindi_score) / 2.0, 2)

    passed = len(hard_penalties) == 0 and hallucination_count == 0 and overall_score >= 90.0

    return FaithfulnessReport(
        passed=passed,
        score=overall_score,
        english_score=english_score,
        hindi_score=hindi_score,
        medication_recall=med_recall,
        dose_accuracy=dose_acc,
        frequency_accuracy=freq_acc,
        followup_accuracy=fu_acc,
        hallucination_count=hallucination_count,
        hard_penalty_count=len(hard_penalties),
        issues=issues,
    )
