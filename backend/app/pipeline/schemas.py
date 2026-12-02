"""Canonical Pydantic schemas for MediSaral HC-02 pipeline."""

from __future__ import annotations

from typing import Literal, Optional
from pydantic import BaseModel, Field


class ExtractedMedication(BaseModel):
    id: str
    name: str
    generic_name: str
    brand_hint: Optional[str] = None
    dose: str
    unit: str
    dose_display: str
    form: str = "tablet"
    frequency_code: str
    frequency_en: str
    frequency_hi: str
    timing_slots: list[str] = Field(default_factory=list)
    meal_relation_code: Optional[str] = None
    meal_relation_en: Optional[str] = None
    meal_relation_hi: Optional[str] = None
    duration_days: Optional[int] = None
    duration_text_en: str = "as directed"
    duration_text_hi: str = "डॉक्टर के निर्देश अनुसार"
    start_day: int = 1
    end_day: Optional[int] = None
    purpose_en: Optional[str] = None
    purpose_hi: Optional[str] = None
    special_note_en: Optional[str] = None
    special_note_hi: Optional[str] = None
    source_span: str


class FollowUpItem(BaseModel):
    clinic_or_doctor: str
    date_text: str
    time_text: Optional[str] = None
    instructions_en: Optional[str] = None
    instructions_hi: Optional[str] = None
    source_span: str


class GroundedBullet(BaseModel):
    id: str
    text_en: str
    text_hi: str
    source_span: str


class SimplifiedMedication(BaseModel):
    id: str
    name: str
    dose_display: str
    when_en: str
    when_hi: str
    how_much_en: str
    how_much_hi: str
    how_long_en: str
    how_long_hi: str
    purpose_en: Optional[str] = None
    purpose_hi: Optional[str] = None
    special_note_en: Optional[str] = None
    special_note_hi: Optional[str] = None
    plain_instruction_en: str
    plain_instruction_hi: str
    timing_slots: list[str] = Field(default_factory=list)
    source_span: str


class FaithfulnessIssue(BaseModel):
    severity: Literal["hard_penalty", "warning"]
    code: str
    language: Literal["en", "hi", "both"]
    message: str
    expected: Optional[str] = None
    found: Optional[str] = None


class FaithfulnessReport(BaseModel):
    passed: bool
    score: float
    english_score: float
    hindi_score: float
    medication_recall: float
    dose_accuracy: float
    frequency_accuracy: float
    followup_accuracy: float
    hallucination_count: int
    hard_penalty_count: int
    issues: list[FaithfulnessIssue] = Field(default_factory=list)


class ReadabilityReport(BaseModel):
    fk_grade_en: float
    flesch_ease_en: float
    avg_sentence_len_en: float
    word_count_en: int
    target_grade_met: bool
    avg_sentence_len_hi: float
    akshara_per_word_hi: float
    word_count_hi: int


class TimetableEntry(BaseModel):
    med_id: str
    name: str
    dose_display: str
    meal_en: Optional[str] = None
    meal_hi: Optional[str] = None
    note_en: Optional[str] = None
    note_hi: Optional[str] = None


class DaySchedule(BaseModel):
    day_number: int
    label_en: str
    label_hi: str
    slots: dict[str, list[TimetableEntry]] = Field(default_factory=dict)


class SevenDaySchedule(BaseModel):
    days: list[DaySchedule] = Field(default_factory=list)
    sos_medications: list[TimetableEntry] = Field(default_factory=list)


class ExtractedSummary(BaseModel):
    patient_name: Optional[str] = None
    patient_age_sex: Optional[str] = None
    discharge_date: Optional[str] = None
    diagnosis_raw: Optional[str] = None
    diagnosis_en: Optional[str] = None
    diagnosis_hi: Optional[str] = None
    medications: list[ExtractedMedication] = Field(default_factory=list)
    warning_signs: list[GroundedBullet] = Field(default_factory=list)
    diet_guidance: list[GroundedBullet] = Field(default_factory=list)
    activity_guidance: list[GroundedBullet] = Field(default_factory=list)
    follow_ups: list[FollowUpItem] = Field(default_factory=list)


class CarePlanResponse(BaseModel):
    summary_id: Optional[str] = None
    mode_used: Literal["deterministic", "hybrid_gemini"] = "deterministic"
    source_text: str
    extracted: ExtractedSummary
    medications_plain: list[SimplifiedMedication] = Field(default_factory=list)
    warning_signs: list[GroundedBullet] = Field(default_factory=list)
    diet_guidance: list[GroundedBullet] = Field(default_factory=list)
    activity_guidance: list[GroundedBullet] = Field(default_factory=list)
    follow_ups: list[FollowUpItem] = Field(default_factory=list)
    care_plan_text_en: str
    care_plan_text_hi: str
    audio_script_en: str
    audio_script_hi: str
    faithfulness: FaithfulnessReport
    readability: ReadabilityReport
    timetable: SevenDaySchedule


class GenerateRequest(BaseModel):
    summary_text: str = Field(..., min_length=10)
    summary_id: Optional[str] = None
    use_llm: bool = True


class AudioRequest(BaseModel):
    text: str = Field(..., min_length=1)
    language: Literal["en", "hi"] = "en"


class EvaluateItemResult(BaseModel):
    id: str
    title: str
    condition: str
    faithfulness: FaithfulnessReport
    readability: ReadabilityReport
    med_count: int
    followup_count: int


class BatchEvaluationResponse(BaseModel):
    total_cases: int
    pass_rate: float
    avg_faithfulness_score: float
    avg_english_score: float
    avg_hindi_score: float
    avg_medication_recall: float
    avg_dose_accuracy: float
    avg_frequency_accuracy: float
    avg_followup_accuracy: float
    total_hallucinations: int
    avg_fk_grade_en: float
    readability_pass_rate: float
    results: list[EvaluateItemResult] = Field(default_factory=list)
