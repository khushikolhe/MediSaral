# MediSaral (HC-02)

**Discharge Summary to Patient-Understandable Care Plan** — converting dense clinical discharge notes into a verified, zero-hallucination, plain-language care plan in **English (Class-8 reading level)** and **Hindi (Devanagari)**, with a one-page printable A4 **Fridge Sheet**, **7-day medicine timetable**, and **spoken audio**.

---

## Problem & Core Safety Principles

Patients often leave hospitals with multi-page discharge summaries packed with clinical abbreviations (`OD`, `BD`, `TDS`, `HS`, `SOS`, `AC`, `PC`), dosage tables, and follow-up dates they struggle to read—leading to missed doses, confusion, and avoidable readmissions.

MediSaral is designed around strict clinical safety guarantees:

1. **Clinical Faithfulness Above Fluency**: Every medication, dose, unit, frequency, duration, taper step, and follow-up date from the source summary must appear intact in both English and Hindi outputs. Nothing may be inferred or invented beyond the source summary.
2. **Span Grounding (Provenance)**: Every extracted medication, warning sign, diet instruction, activity rule, and follow-up item anchors to an exact `source_span` substring from the original discharge note.
3. **Readability & Language Parity**:
   - **English**: Plain, active-voice instructions targeting **Class-8 reading level** (`Flesch-Kincaid Grade Level <= 8.0`).
   - **Hindi (Devanagari)**: Preserves recognizable English medicine names and numeric doses alongside Devanagari instructions so families can safely match medicine strips.
4. **Offline-Safe Hybrid Engine**: Deterministic parsing (`regex` + dosage table parsing + clinical glossary + drug reference table) runs with zero external API keys, with optional **Gemini API** (`GEMINI_API_KEY`) refinement and image OCR when configured.

---

## Pipeline Architecture

```text
Discharge Summary (Paste / .txt / .pdf / Sample)
   │
   ▼
1. Hybrid Extractor (Deterministic Parser + Glossary + Drug Table + Optional Gemini)
   │
   ▼
2. Canonical Grounding (Pydantic v2 Schemas + Exact Source-Span Provenance)
   │
   ▼
3. Simplifier & Translator (Class-8 English + Hindi Devanagari)
   │
   ▼
4. Dual-Language Faithfulness Gate & Readability Scorer
   │
   ├──► Structured Care Plan (EN / HI / Bilingual + Provenance Badges)
   ├──► One-Page Printable A4 "Fridge Sheet"
   ├──► 7-Day Medicine Timetable (handles tapers & course durations)
   ├──► Spoken Audio Narration (English & Hindi)
   └──► Batch Evaluation Harness (evaluate.py)
```

---

## Repository Status & Structure

### Currently Implemented
- `data/glossary.json` — Clinical abbreviations (`frequencies`, `meal_timings`, `dose_forms`, `clinical_terms`) mapped to Class-8 English and Hindi.
- `data/drug_reference.json` — Common generic and Indian brand names, dose forms, and plain-language purpose hints.
- `data/samples.json` — 5 synthetic discharge summaries covering **Diabetes**, **Post-Op Recovery**, **Cardiac**, **Respiratory**, and **Maternity**.
- `backend/app/adapters/dataset_loader.py` — Schema-flexible loader supporting JSON, JSONL, and CSV datasets (including future drop-in of the official 2,000-summary pack).
- `backend/app/pipeline/schemas.py` — Canonical Pydantic v2 models (`ExtractedMedication`, `CarePlanResponse`, `FaithfulnessReport`, `ReadabilityReport`, `SevenDaySchedule`, etc.).
- `AGENTS.md` — Coding conventions, safety constraints, and verification commands for the project.

### Planned / Next Modules
- `backend/app/pipeline/` — `extractor.py`, `simplifier.py`, `verifier.py`, `readability.py`, `timetable.py`, `audio.py`
- `backend/app/main.py` — FastAPI REST endpoints (`/api/health`, `/api/samples`, `/api/generate`, `/api/upload`, `/api/audio`, `/api/evaluate`)
- `evaluate.py` — Root batch CLI evaluation harness sharing the exact `verifier.py` and `readability.py` logic
- `frontend/` — React + Vite + Tailwind CSS UI featuring `Atkinson Hyperlegible` & `Noto Sans Devanagari` typography, one-page `@media print` A4 Fridge Sheet, 7-day timetable grid, audio player, and Judge Evaluation Dashboard

---

## Target Commands (Once Pipeline & UI Are Built)

```powershell
# Run backend unit & faithfulness tests
pytest backend/tests -v

# Run batch evaluation harness
python evaluate.py --input data/samples.json --out reports/eval_report.json

# Start FastAPI backend (from backend/)
uvicorn app.main:app --reload

# Start React frontend (from frontend/)
npm install
npm run dev
```

---

## Optional Environment Configuration

- `GEMINI_API_KEY` *(optional)*: Enables Gemini-assisted refinement and image OCR. All core extraction, simplification, verification, readability scoring, and evaluation work offline without it.
