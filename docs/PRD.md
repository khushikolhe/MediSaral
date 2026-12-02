# Product Requirements Document (PRD)

**Project Name:** CarePlain (Working Title)  
**Problem Statement ID:** HC-02 — Discharge Summary to Patient-Understandable Care Plan  
**Document Version:** 1.0 (Hackathon Prototype)  
**Target Audience:** Hackathon Judges, Clinical Evaluators, Engineering Team  
**Related Design Docs:** [User Flows](./USER_FLOWS.md) | [Use Cases](./USE_CASES.md) | [Edge Cases](./EDGE_CASES.md)

---

## 1. Executive Summary & Problem Statement

### 1.1 Problem Context
When patients are discharged from hospitals in India, they receive dense, two-page clinical summaries packed with medical jargon, Latin abbreviations (BD, TDS, SOS, NPO), and complex dosage tables. Patients and caregivers frequently misinterpret these instructions, leading to medication non-adherence, adverse drug events, and avoidable hospital readmissions. Language barriers compound this risk when patients cannot read English.

### 1.2 Product Vision
Build a deterministic-first, AI-assisted translation and simplification pipeline that converts raw clinical discharge summaries into 100% clinically faithful, Class 8 reading-level care plans in English and a regional Indian language (e.g., Hindi or Marathi), complete with a printable one-page "Fridge Sheet" and optional audio/timetable outputs.

### 1.3 Core Design Principle
**Zero Hallucination, Zero Omission:** Faithfulness strictly overrides prose fluency. Every medication, dosage, frequency, duration, warning sign, and follow-up date in the source summary must survive extraction and translation intact, with zero inferred medical advice.

---

## 2. Goals & Success Metrics

| Metric Category | Target / Acceptance Criteria | Measurement Method |
| :--- | :--- | :--- |
| **Clinical Faithfulness** | 100% recall & precision on medications, doses, frequencies, and follow-up dates; 0 invented instructions | Automated `evaluate.py` extraction & cross-check script |
| **Readability** | Flesch-Kincaid Grade Level $\le 8.0$ (Class 8 reading level) on English output | Built-in readability scorer (`textstat` / Flesch-Kincaid) |
| **Multilingual Parity** | Identical faithfulness score across English and target Indian language (e.g., Hindi) | Back-translation / entity-verification check on regional output |
| **Usability / Artefact** | Single-page printable PDF/HTML "Fridge Sheet" optimized for low-literacy visual scanning | Visual layout check (1-page constraint, high contrast, icon-assisted) |
| **Latency** | $< 10$ seconds end-to-end processing per discharge summary | End-to-end pipeline timer |

---

## 3. Target Users & Personas

- **Primary User — The Caregiver (Family Member):** Often a spouse, adult child, or relative managing medications at home. Needs scannable schedules ("Morning / Afternoon / Night" rather than "TDS"), clear red-flag symptoms, and regional language support.
- **Secondary User — The Patient:** May have low health literacy, visual strain, or inability to read English. Benefits from large fonts, visual meal-time icons, a 7-day checklist, and spoken audio instructions.
- **Evaluator / Clinician (Hackathon Judge):** Audits the output against the source summary using `evaluate.py` and the 50 gold-standard examples to verify zero data loss or hallucination.

---

## 4. Scope & Prioritization (MoSCoW)

### Must-Have (MVP — Core Deliverables)
- **M1. Structured Clinical Entity Extraction:** Parse raw discharge text/tables (including extracted PDF/image OCR text) into a strict intermediate JSON schema before simplification.
- **M2. Deterministic Glossary & Drug Lookup:** Expand medical abbreviations (OD, BD, HS, STAT, PRN) and map brand/generic names using the provided glossary and drug reference table.
- **M3. Plain-Language Simplification (English):** Generate Class 8 reading-level instructions anchored strictly to the intermediate JSON (constrained prompting + few-shot alignment with the 50 gold-standard examples).
- **M4. Bilingual Translation (English + 1 Indian Language):** Translate the structured care plan into Hindi (or Marathi/Tamil) while locking medical numbers, dosages, drug names, and dates against distortion.
- **M5. Automated Verification & Readability Gate:** Run an internal pre-flight check mirroring `evaluate.py` + Flesch-Kincaid grade calculation, displaying both scores in the UI and blocking/flagging unverified outputs if checks fail after retries.
- **M6. One-Page "Fridge Sheet" Generator:** Export a clean, single-page printable PDF/HTML layout designed to be pinned on a wall or refrigerator.

### Should-Have (Prototype Polish)
- **S1. Side-by-Side Audit View & Information Review:** Web UI showing the original discharge summary alongside extracted entities and plain-language output with highlighted entity matches and explicit flags for missing (`null`), ambiguous, low-confidence OCR, or conflicting items (for caregivers and judges to verify faithfulness instantly).
- **S2. Gold-Standard Benchmarking:** Batch evaluation script running against the provided gold-standard set to report aggregate accuracy.

### Could-Have (Stretch Goals)
- **C1. Spoken Audio Care Plan:** Text-to-Speech (TTS) audio file (`.mp3`/`.wav`) reading the regional language care plan aloud for non-literate patients.
- **C2. 7-Day Medicine Timetable:** Auto-generated visual grid (Days 1–7 × Morning/Afternoon/Evening/Night) with checkboxes for tracking daily doses.

### Won't-Have (Out of Scope / Explicit Constraints)
- Inferring missing diagnoses, suggesting OTC drugs, or adding general health advice not present in the source document.
- Integrating with external hospital EHR databases or patient history beyond the uploaded summary.

---

## 5. System Architecture & Processing Pipeline

To prevent LLMs from accidentally dropping or altering numbers during free-form rewriting, the prototype uses an **Extract $\rightarrow$ Normalize $\rightarrow$ Generate $\rightarrow$ Verify** architecture (detailed in [USER_FLOWS.md](./USER_FLOWS.md)):

```text
[Raw Discharge Summary: PDF / Image / Text / JSON / Sample]
         │
         ▼
0. DOCUMENT INGESTION & OCR (If PDF/Image)
   └─ Extracts text/tables + checks readability & OCR confidence (Rejects corrupt/blank files)
         │
         ▼
1. STRUCTURED EXTRACTION (LLM + Schema Validation)
   └─ Extracts Meds, Doses, Frequencies, Durations, Red Flags, Diet/Activity, Follow-ups into strict JSON
         │
         ▼
2. DETERMINISTIC NORMALIZATION & INFORMATION REVIEW
   ├─ Maps abbreviations (e.g., "BD" -> "Twice a day") & Drug Table (Generic + Brand + Form)
   └─ Flags null fields, ambiguous names, low-confidence OCR spans, & conflicting instructions
         │
         ▼
3. PLAIN-LANGUAGE GENERATION & TRANSLATION
   ├─ Generates English Care Plan (Class 8 target, structured bullets/tables)
   └─ Translates to Target Indian Language (preserving locked entities & numbers)
         │
         ▼
4. FAITHFULNESS & READABILITY GUARDRAIL (Self-Correction Loop)
   ├─ Runs entity diff against Step 1 JSON & multilingual parity check (auto-retry on mismatch)
   ├─ Blocks clean patient export & flags diff if verification still fails after max retries
   └─ Computes Flesch-Kincaid Grade Level (preserving clinical accuracy over readability)
         │
         ▼
5. ARTEFACT RENDERING
   ├─ Interactive Web View + Information Review & Audit Badges
   ├─ 1-Page Printable "Fridge Sheet" (PDF) [Gated on Verification]
   └─ [Stretch] 7-Day Timetable & Regional TTS Audio [Gated on Verification]
```

---

## 6. Functional Requirements

### 6.1 Input Ingestion
- **FR-1.1:** Accept discharge summaries via raw text paste, `.txt`/`.json` upload, `.pdf` or image (`.png`, `.jpg`/`.jpeg`) upload, or selection from sample test cases in the dataset.
- **FR-1.2:** Handle both unstructured prose paragraphs and tabular dosage schedules.
- **FR-1.3:** For PDF and image uploads, extract embedded text or run OCR while checking readability and confidence; safely reject corrupted, encrypted, blank, or unreadable files before extraction and flag low-confidence OCR spans for review.

### 6.2 Structured Intermediate Representation (JSON Schema)
- **FR-2.1:** All extracted data must populate a validated schema before any patient-facing text is written:
  - `medications[]`: `{ generic_name, brand_name, dose_amount, dose_unit, form, frequency_code, frequency_plain, timing_relation_to_food, duration, special_instructions }`
  - `red_flags[]`: Exact symptoms requiring immediate hospital return.
  - `diet_and_activity[]`: Specific restrictions and allowances from source.
  - `follow_up[]`: `{ date_or_timeframe, department_or_doctor, purpose, tests_needed }`
- **FR-2.2:** Any field not present in the source must be explicitly marked `null`—never guessed.
- **FR-2.3:** Flag missing (`null`) clinical fields, unrecognized/ambiguous medicine names, and conflicting instructions across sections (e.g., prose vs. table) for explicit caregiver/clinician confirmation without silently auto-resolving them.

### 6.3 Output Sections (Mandatory Care Plan Structure)
Every generated care plan (both English and Indian language) must follow a uniform, low-literacy-friendly hierarchy:
1. **Your Medicines (What, How Much, When, How Long):** Rendered as a clean table with simple timing cues (e.g., Morning after breakfast, Night before sleep) alongside exact dosages (`500 mg`, `1 tablet`).
2. **Return to Hospital Immediately If You See:** High-visibility alert box listing exact warning signs.
3. **Food & Daily Activity:** Short, bulleted "Do" and "Do Not" rules derived strictly from the discharge notes.
4. **Next Doctor Visits:** Highlighted box with exact dates, departments, and required pre-visit tests.

### 6.4 Bilingual Output & Guardrails
- **FR-4.1:** Support English + Hindi (or team's chosen regional language).
- **FR-4.2:** Keep drug names transliterated/recognizable alongside regional descriptions (e.g., `Metformin (मेटफॉर्मिन) - 500 mg - 1 गोली`) so patients can match pills to packaging at Indian pharmacies.
- **FR-4.3:** Display a Verification Banner on the UI showing:
  - Readability Score (e.g., `Grade 6.8 — Target <= 8.0`)
  - Faithfulness Check (`12/12 Medications & Dates Verified`)
- **FR-4.4:** If faithfulness verification or regional translation parity fails after automated self-correction retries, block clean patient-facing export (Fridge Sheet PDF and TTS audio) and display a prominent **Verification Failed** banner with the audit diff. If unavoidable drug names keep the Flesch-Kincaid score above `8.0`, preserve exact clinical terms and display a Readability Advisory.

### 6.5 One-Page "Fridge Sheet"
- **FR-5.1:** Generate a dedicated single-page print layout (A4 portrait, CSS `@media print` / WeasyPrint PDF).
- **FR-5.2:** Must fit all 4 core sections onto 1 page without truncation, using $\ge 11\text{pt}$ body font, high-contrast borders, and visual time-of-day indicators (Morning / Afternoon / Night).
- **FR-5.3:** Never clip instructions or shrink below $\ge 11\text{pt}$ body font on long summaries; apply compact grid/table layout first, and warn the user with a safe 2-page continuation if content still exceeds 1 A4 page.

### 6.6 Stretch Features
- **FR-6.1 (7-Day Timetable):** Render a printable 7-day grid listing each prescribed medicine with daily checkboxes (Day 1 to Day 7) split by Morning, Afternoon, and Night slots. Place `SOS`/`PRN` ("As Needed") and missing-frequency items in a separate confirmation/as-needed section, and restrict checkboxes to prescribed durations when `< 7` days.
- **FR-6.2 (Audio Summary):** Provide a one-click audio player generating spoken instructions in the regional language using TTS (e.g., `gTTS` / `Edge-TTS` / `IndicTTS` / `Bhashini`), gated on passing clinical verification.

---

## 7. Non-Functional Requirements & Constraints

- **Strict Grounding:** System prompts must explicitly forbid external medical knowledge injection. If the source says `"Tab Pan 40 OD x 5 days"`, the output cannot add `"Take on an empty stomach"` unless that instruction exists in the source text or explicitly defined drug reference rules.
- **Deterministic Overrides:** Abbreviation expansion must prioritize the provided hackathon medical abbreviation glossary over LLM priors.
- **Fail-Safe Flagging & Blocking:** Missing or ambiguous items must be visibly flagged rather than inferred, and unverified outputs must be flagged or blocked from clean export.
- **Privacy / Statelessness:** Process summaries in-memory without retaining patient data across sessions.

---

## 8. Suggested Tech Stack (Rapid Hackathon Build)

- **Backend & Pipeline:** Python 3.11+, Pydantic (for strict JSON schema enforcement), FastAPI or Streamlit.
- **Document & OCR Extraction:** Embedded PDF text/table extraction (e.g., `PyMuPDF` / `pdfplumber`) and OCR for scanned PDFs/images (e.g., `Tesseract` / `PaddleOCR` / Vision extraction with confidence checks).
- **LLM & NLP:** Gemini / OpenAI / Llama-3 (with Structured Outputs / JSON mode, `temperature = 0.0` for maximum determinism), `textstat` (for Flesch-Kincaid readability scoring).
- **PDF / Fridge Sheet Generation:** HTML/CSS template rendered via WeasyPrint or browser print-to-PDF.
- **Audio (Stretch):** `edge-tts` or `gTTS` (supports clear Indian English and Hindi/Marathi voices with zero setup overhead).
- **Evaluation:** Custom wrapper around `evaluate.py` to test batch accuracy across the 50 gold-standard samples.

---

## 9. Hackathon Execution Milestones

| Phase | Focus Area | Deliverable |
| :--- | :--- | :--- |
| **Phase 1: Data & Extraction** | Parse provided glossary, drug table, and 50 gold-standard examples; build Pydantic extraction schema | Working JSON extractor + deterministic abbreviation mapper |
| **Phase 2: Generation & Eval** | Build plain-language prompt (calibrated to Class 8) + Hindi translation; run `evaluate.py` on gold-standard set | $\ge 99\%$ entity recall, FK Grade $\le 8.0$ |
| **Phase 3: Fridge Sheet & UI** | Build single-page A4 printable template + side-by-side comparison web app | Exportable 1-page PDF + live demo UI |
| **Phase 4: Stretch & Pitch** | Add 7-day medicine tracker grid + regional TTS audio playback; prepare demo cases (Cardiac, Maternity, Diabetes) | Complete end-to-end prototype ready for judging |
