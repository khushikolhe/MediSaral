"""Shared pipeline orchestrator and batch evaluator for API and CLI."""

from __future__ import annotations

from typing import Any, Optional

from backend.app.pipeline.extractor import extract_summary
from backend.app.pipeline.readability import score_readability
from backend.app.pipeline.schemas import (
    BatchEvaluationResponse,
    CarePlanResponse,
    EvaluateItemResult,
)
from backend.app.pipeline.simplifier import simplify_summary
from backend.app.pipeline.timetable import build_seven_day_schedule
from backend.app.pipeline.verifier import verify_faithfulness


def generate_care_plan(
    summary_text: str,
    summary_id: Optional[str] = None,
    use_llm: bool = True,
) -> CarePlanResponse:
    """Run extraction -> simplification -> faithfulness gate -> readability -> timetable."""
    extracted, mode_used = extract_summary(summary_text, use_llm=use_llm)
    meds_plain, care_en, care_hi, audio_en, audio_hi = simplify_summary(extracted)
    faithfulness = verify_faithfulness(summary_text, extracted, care_en, care_hi)

    # Safety net: if hybrid_gemini ever failed faithfulness, fall back to deterministic
    if mode_used == "hybrid_gemini" and not faithfulness.passed:
        extracted, mode_used = extract_summary(summary_text, use_llm=False)
        meds_plain, care_en, care_hi, audio_en, audio_hi = simplify_summary(extracted)
        faithfulness = verify_faithfulness(summary_text, extracted, care_en, care_hi)

    readability = score_readability(care_en, care_hi)
    timetable = build_seven_day_schedule(extracted.medications)

    return CarePlanResponse(
        summary_id=summary_id,
        mode_used=mode_used,  # type: ignore[arg-type]
        source_text=summary_text,
        extracted=extracted,
        medications_plain=meds_plain,
        warning_signs=extracted.warning_signs,
        diet_guidance=extracted.diet_guidance,
        activity_guidance=extracted.activity_guidance,
        follow_ups=extracted.follow_ups,
        care_plan_text_en=care_en,
        care_plan_text_hi=care_hi,
        audio_script_en=audio_en,
        audio_script_hi=audio_hi,
        faithfulness=faithfulness,
        readability=readability,
        timetable=timetable,
    )


def evaluate_dataset(
    records: list[dict[str, Any]],
    use_llm: bool = False,
) -> BatchEvaluationResponse:
    """Evaluate a batch of discharge summary records using the shared verifier & readability scorer."""
    results: list[EvaluateItemResult] = []
    for rec in records:
        text = str(rec.get("summary_text") or "").strip()
        if not text:
            continue
        plan = generate_care_plan(
            summary_text=text,
            summary_id=str(rec.get("id") or ""),
            use_llm=use_llm,
        )
        results.append(
            EvaluateItemResult(
                id=str(rec.get("id") or ""),
                title=str(rec.get("title") or "Discharge Summary"),
                condition=str(rec.get("condition") or "General"),
                faithfulness=plan.faithfulness,
                readability=plan.readability,
                med_count=len(plan.extracted.medications),
                followup_count=len(plan.extracted.follow_ups),
            )
        )

    n = len(results)
    if n == 0:
        return BatchEvaluationResponse(
            total_cases=0,
            pass_rate=0.0,
            avg_faithfulness_score=0.0,
            avg_english_score=0.0,
            avg_hindi_score=0.0,
            avg_medication_recall=0.0,
            avg_dose_accuracy=0.0,
            avg_frequency_accuracy=0.0,
            avg_followup_accuracy=0.0,
            total_hallucinations=0,
            avg_fk_grade_en=0.0,
            readability_pass_rate=0.0,
            results=[],
        )

    return BatchEvaluationResponse(
        total_cases=n,
        pass_rate=round(sum(1 for r in results if r.faithfulness.passed) / n, 4),
        avg_faithfulness_score=round(sum(r.faithfulness.score for r in results) / n, 2),
        avg_english_score=round(sum(r.faithfulness.english_score for r in results) / n, 2),
        avg_hindi_score=round(sum(r.faithfulness.hindi_score for r in results) / n, 2),
        avg_medication_recall=round(sum(r.faithfulness.medication_recall for r in results) / n, 4),
        avg_dose_accuracy=round(sum(r.faithfulness.dose_accuracy for r in results) / n, 4),
        avg_frequency_accuracy=round(sum(r.faithfulness.frequency_accuracy for r in results) / n, 4),
        avg_followup_accuracy=round(sum(r.faithfulness.followup_accuracy for r in results) / n, 4),
        total_hallucinations=sum(r.faithfulness.hallucination_count for r in results),
        avg_fk_grade_en=round(sum(r.readability.fk_grade_en for r in results) / n, 2),
        readability_pass_rate=round(sum(1 for r in results if r.readability.target_grade_met) / n, 4),
        results=results,
    )
