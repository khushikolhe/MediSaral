export type LanguageMode = 'en' | 'hi' | 'bilingual';

export interface SampleCase {
  id: string;
  condition: string;
  title: string;
  patient_label: string;
  summary_text: string;
}

export interface ExtractedMedication {
  id: string;
  name: string;
  generic_name: string;
  brand_hint?: string | null;
  dose: string;
  unit: string;
  dose_display: string;
  form: string;
  frequency_code: string;
  frequency_en: string;
  frequency_hi: string;
  timing_slots: string[];
  meal_relation_code?: string | null;
  meal_relation_en?: string | null;
  meal_relation_hi?: string | null;
  duration_days?: number | null;
  duration_text_en: string;
  duration_text_hi: string;
  start_day: number;
  end_day?: number | null;
  purpose_en?: string | null;
  purpose_hi?: string | null;
  special_note_en?: string | null;
  special_note_hi?: string | null;
  source_span: string;
}

export interface FollowUpItem {
  clinic_or_doctor: string;
  date_text: string;
  time_text?: string | null;
  instructions_en?: string | null;
  instructions_hi?: string | null;
  source_span: string;
}

export interface GroundedBullet {
  id: string;
  text_en: string;
  text_hi: string;
  source_span: string;
}

export interface SimplifiedMedication {
  id: string;
  name: string;
  dose_display: string;
  when_en: string;
  when_hi: string;
  how_much_en: string;
  how_much_hi: string;
  how_long_en: string;
  how_long_hi: string;
  purpose_en?: string | null;
  purpose_hi?: string | null;
  special_note_en?: string | null;
  special_note_hi?: string | null;
  plain_instruction_en: string;
  plain_instruction_hi: string;
  timing_slots: string[];
  source_span: string;
}

export interface FaithfulnessIssue {
  severity: 'hard_penalty' | 'warning';
  code: string;
  language: 'en' | 'hi' | 'both';
  message: string;
  expected?: string | null;
  found?: string | null;
}

export interface FaithfulnessReport {
  passed: boolean;
  score: number;
  english_score: number;
  hindi_score: number;
  medication_recall: number;
  dose_accuracy: number;
  frequency_accuracy: number;
  followup_accuracy: number;
  hallucination_count: number;
  hard_penalty_count: number;
  issues: FaithfulnessIssue[];
}

export interface ReadabilityReport {
  fk_grade_en: number;
  flesch_ease_en: number;
  avg_sentence_len_en: number;
  word_count_en: number;
  target_grade_met: boolean;
  avg_sentence_len_hi: number;
  akshara_per_word_hi: number;
  word_count_hi: number;
}

export interface TimetableEntry {
  med_id: string;
  name: string;
  dose_display: string;
  meal_en?: string | null;
  meal_hi?: string | null;
  note_en?: string | null;
  note_hi?: string | null;
}

export interface DaySchedule {
  day_number: number;
  label_en: string;
  label_hi: string;
  slots: Record<string, TimetableEntry[]>;
}

export interface SevenDaySchedule {
  days: DaySchedule[];
  sos_medications: TimetableEntry[];
}

export interface ExtractedSummary {
  patient_name?: string | null;
  patient_age_sex?: string | null;
  discharge_date?: string | null;
  diagnosis_raw?: string | null;
  diagnosis_en?: string | null;
  diagnosis_hi?: string | null;
  medications: ExtractedMedication[];
  warning_signs: GroundedBullet[];
  diet_guidance: GroundedBullet[];
  activity_guidance: GroundedBullet[];
  follow_ups: FollowUpItem[];
}

export interface CarePlanResponse {
  summary_id?: string | null;
  mode_used: 'deterministic' | 'hybrid_gemini';
  source_text: string;
  extracted: ExtractedSummary;
  medications_plain: SimplifiedMedication[];
  warning_signs: GroundedBullet[];
  diet_guidance: GroundedBullet[];
  activity_guidance: GroundedBullet[];
  follow_ups: FollowUpItem[];
  care_plan_text_en: string;
  care_plan_text_hi: string;
  audio_script_en: string;
  audio_script_hi: string;
  faithfulness: FaithfulnessReport;
  readability: ReadabilityReport;
  timetable: SevenDaySchedule;
}

export interface EvaluateItemResult {
  id: string;
  title: string;
  condition: string;
  faithfulness: FaithfulnessReport;
  readability: ReadabilityReport;
  med_count: number;
  followup_count: number;
}

export interface BatchEvaluationResponse {
  total_cases: number;
  pass_rate: number;
  avg_faithfulness_score: number;
  avg_english_score: number;
  avg_hindi_score: number;
  avg_medication_recall: number;
  avg_dose_accuracy: number;
  avg_frequency_accuracy: number;
  avg_followup_accuracy: number;
  total_hallucinations: number;
  avg_fk_grade_en: number;
  readability_pass_rate: number;
  results: EvaluateItemResult[];
}
