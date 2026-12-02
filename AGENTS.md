# AGENTS.md — MediSaral (HC-02)

Guidance for coding agents working in the **MediSaral** repository for **Problem Statement HC-02: Discharge Summary to Patient-Understandable Care Plan**.

## 1. Mission & Non-Negotiable Constraints

1. **Clinical Faithfulness Above Fluency**:
   - Never drop, alter, or invent any medication, dose, unit, route, frequency (`OD`, `BD`, `TDS`, `QID`, `HS`, `SOS`, `AC`, `PC`, `BBF`), duration, taper step, or follow-up date/time.
   - Assume the source discharge summary is clinically complete and correct. **Do not infer or add outside medical advice** (e.g., unstated dietary rules or drug side effects).
2. **Span Grounding (Provenance)**:
   - Every extracted medication, follow-up item, warning sign, diet item, and activity item must anchor to an exact `source_span` substring from the input summary.
   - Any optional LLM output (`GEMINI_API_KEY`) that lacks valid source grounding or fails the faithfulness check must be rejected or flagged.
3. **Target Readability & Language Parity**:
   - **English**: Plain language at roughly **Class 8 reading level** (Flesch-Kincaid Grade Level `<= 8.0`). Short, active-voice sentences.
   - **Hindi (Devanagari)**: Same faithfulness guarantees applied to the Hindi output. Preserve recognizable medicine names + numeric doses/units unambiguously (e.g., `Metformin 500 mg`) alongside Devanagari instructions so patients can match medicine strips safely.
4. **Offline-Safe Hybrid Architecture**:
   - The pipeline uses a **deterministic-first** engine (regex + table parsing + `data/glossary.json` + `data/drug_reference.json`) with optional Gemini refinement (`google-genai` when `GEMINI_API_KEY` is set).
   - Every endpoint, UI flow, and `evaluate.py` must work reliably with **zero external API keys**.

---

## 2. Repository Structure & Planned Layout

- `data/`
  - `glossary.json` — Clinical abbreviations (`frequencies`, `meal_timings`, `dose_forms`, `clinical_terms`) mapped to Class-8 English and Hindi. *(Exists)*
  - `drug_reference.json` — Generic names, common Indian brand names, dose forms, and plain-language purpose hints. *(Exists)*
  - `samples.json` — 5 synthetic discharge summaries across Diabetes, Post-Op Recovery, Cardiac, Respiratory, and Maternity. *(Exists)*
- `backend/app/`
  - `adapters/dataset_loader.py` — Schema-flexible loader for JSON, JSONL, and CSV datasets (including future drop-in of the official 2,000-summary dataset). *(Exists)*
  - `pipeline/schemas.py` — Canonical Pydantic v2 models (`ExtractedMedication`, `CarePlanResponse`, `FaithfulnessReport`, `ReadabilityReport`, `SevenDaySchedule`, etc.). *(Exists)*
  - `pipeline/extractor.py` — Deterministic + optional Gemini span-grounded clinical extractor. *(Planned)*
  - `pipeline/simplifier.py` — Class-8 English & Hindi care plan generator from verified slots. *(Planned)*
  - `pipeline/verifier.py` — Dual-language Faithfulness Gate enforcing hard penalties for dropped/altered/invented items. *(Planned)*
  - `pipeline/readability.py` — English FKGL / Flesch Reading Ease and Hindi readability metrics. *(Planned)*
  - `pipeline/timetable.py` — 7-day medicine schedule builder handling tapers, durations, meal timing, and SOS meds. *(Planned)*
  - `pipeline/audio.py` — English & Hindi narration script + TTS audio generator (`edge-tts` / `gTTS` with browser fallback). *(Planned)*
  - `main.py` — FastAPI server (`/api/health`, `/api/samples`, `/api/generate`, `/api/upload`, `/api/audio`, `/api/evaluate`). *(Planned)*
- `evaluate.py` — Root CLI evaluation harness sharing the exact `verifier.py` and `readability.py` logic used by the API. *(Planned)*
- `frontend/` — React + Vite + Tailwind CSS UI (`InputWorkbench`, `CarePlanView`, `AuditBanner`, `FridgeSheet`, `TimetableView`, `AudioPlayerBar`, `JudgeEvalDashboard`). *(Planned)*

---

## 3. Coding & Design Conventions

### Backend (Python 3.14+ / FastAPI / Pydantic v2)
- Keep functions small, modular, and strongly typed with Pydantic models from `backend/app/pipeline/schemas.py`.
- **Single Source of Truth for Evaluation**: `evaluate.py` and `POST /api/evaluate` must call the exact same verifier and readability functions—never duplicate scoring logic.
- Distinguish multiple dosages of the same drug in one summary (e.g., `Paracetamol 650 mg TDS` vs `Paracetamol 500 mg SOS`) by keying on `(drug_name, dose, frequency)` rather than drug name alone.
- Never hardcode API keys or secrets; read `GEMINI_API_KEY` from environment variables only.

### Frontend (React + Vite + Tailwind CSS)
- **Typography**: `Atkinson Hyperlegible` for English, `Noto Sans Devanagari` for Hindi, `JetBrains Mono` for provenance/audit tags.
- **Color System**:
  - Primary Calm Cyan: `#0891B2`
  - Health Green (verified/safe): `#059669`
  - Alert Red (`#DC2626`): Reserve strictly for "Return to Hospital Immediately" red-flag warnings and faithfulness failures.
  - Minimum WCAG AA `4.5:1` contrast, visible keyboard focus rings, responsive across `375px` to `1440px`.
- **Icons & Styling**: Use crisp SVG icons (e.g., Lucide) — **never use emojis as UI icons**. Avoid heavy gradients or motion-heavy animations.
- **One-Page Fridge Sheet**: Use dedicated `@media print` CSS so the Fridge Sheet prints cleanly onto a single A4 page with large legible text and clear Morning / Afternoon / Evening / Night / Meal anchors.

---

## 4. Verification Commands

Run these checks after implementing or modifying code:

```powershell
# Backend unit & faithfulness tests
pytest backend/tests -v

# Batch evaluation harness CLI
python evaluate.py --input data/samples.json --out reports/eval_report.json

# Backend API dev server (from backend/)
uvicorn app.main:app --reload

# Frontend build & dev server (from frontend/)
npm run build
npm run dev
```

Every change to extraction, simplification, translation, or scoring must pass both positive recall checks (all 5 sample conditions) and negative/adversarial faithfulness checks (detecting dropped meds, altered doses/frequencies, missing follow-up dates, and ungrounded additions in both English and Hindi).
