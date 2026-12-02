# CarePlain (MediSaral)

> **Problem Statement ID:** HC-02 — Discharge Summary to Patient-Understandable Care Plan  
> **Status:** Design & Specification Phase (Documentation Complete — Implementation Pending)

**CarePlain** is a deterministic-first, AI-assisted clinical simplification and translation system that converts dense hospital discharge summaries into **100% clinically faithful, Class 8 reading-level care plans** in English and an Indian regional language (e.g., Hindi or Marathi), complete with a printable one-page **"Fridge Sheet"** and optional timetable/audio outputs.

---

## Core Design Principle

**Zero Hallucination, Zero Omission:** Clinical faithfulness strictly overrides prose fluency.

1. **Never invent or infer medical instructions:** Missing fields (dosage, duration, food timing, follow-up date) are recorded as `null` and explicitly flagged—never guessed.
2. **Preserve clinical entities verbatim:** Medicine names (generic and brand), dosages, frequencies, durations, warning signs, and follow-up dates must remain exact across extraction, simplification, and translation.
3. **Flag missing, ambiguous, or conflicting data:** Incomplete fields, unrecognized drug names, low-confidence OCR text, and contradictory instructions are highlighted for caregiver/clinician confirmation.
4. **Block or flag unverified output:** If automated faithfulness or translation parity checks fail after retries, clean patient-facing exports (Fridge Sheet PDF and TTS audio) are blocked and a **Verification Failed** alert with the audit diff is shown.
5. **Meaning-preserving translation:** Regional outputs lock numbers, units, dates, and English drug names alongside regional script transliteration (e.g., `Metformin (मेटफॉर्मिन) - 500 mg - 1 गोली`) so patients can match pills to pharmacy packaging.

---

## Key Capabilities & Scope

### Core Deliverables (MVP)
- **Multi-Format Ingestion:** Supports raw text paste, `.txt`/`.json`, `.pdf`, image uploads (`.png`, `.jpg`/`.jpeg`) with OCR confidence checking, and built-in sample cases.
- **Structured Clinical Extraction & Deterministic Normalization:** Parses prose and tables into a strict intermediate JSON schema (`medications[]`, `red_flags[]`, `diet_and_activity[]`, `follow_up[]`) at `temperature = 0.0`, then expands abbreviations (`OD`, `BD`, `TDS`, `HS`, `SOS`, `NPO`) and drug names using authoritative reference tables.
- **Plain-Language Care Plan (4 Uniform Sections):**
  1. *Your Medicines* (What, How Much, When, How Long)
  2. *Return to Hospital Immediately If You See* (Red-flag alert box)
  3. *Food & Daily Activity* (Source-grounded Do / Do Not rules)
  4. *Next Doctor Visits* (Exact dates, departments, and pre-visit tests)
- **Bilingual Output & Readability Gate:** Produces English (target Flesch-Kincaid Grade Level $\le 8.0$) and regional Indian language outputs with a live Verification Banner.
- **One-Page "Fridge Sheet":** Single-page A4 portrait printable PDF ($\ge 11\text{pt}$ body font, high-contrast layout, Morning/Afternoon/Night visual cues) without text clipping.

### Polish & Stretch Features
- **Side-by-Side Audit View & Information Review:** Highlights matched entities between the source summary and generated care plan while surfacing `null`/conflicting flags.
- **Gold-Standard Benchmarking:** Batch evaluation via `evaluate.py` across 50 gold-standard examples.
- **7-Day Medicine Timetable *(Stretch)*:** Printable Day 1–7 × Morning/Afternoon/Evening/Night checkbox grid (with `SOS`/`PRN` items separated safely).
- **Spoken Audio Care Plan *(Stretch)*:** Regional-language TTS playback (`.mp3`/`.wav`) for non-literate or visually impaired patients, gated on passing verification.

---

## System Pipeline

```text
[Raw Discharge Summary: PDF / Image / Text / JSON / Sample]
         │
         ▼
0. Document Ingestion & OCR (Text extraction + readability/confidence gate)
         │
         ▼
1. Structured Extraction (LLM JSON mode, temp = 0.0 + Pydantic validation)
         │
         ▼
2. Deterministic Normalization & Information Review
   (Glossary overrides + Drug table + Missing/Conflict/Ambiguity flagging)
         │
         ▼
3. Plain-Language Generation & Regional Translation (Locked clinical entities)
         │
         ▼
4. Automated Verification & Readability Gate (Self-correction retry loop)
   ├─ Entity diff against JSON & multilingual parity check (Blocks export on failure)
   └─ Flesch-Kincaid Grade Level check (Target <= 8.0)
         │
         ▼
5. Artefact Rendering
   (Audit Web View, 1-Page Fridge Sheet PDF, [Stretch] 7-Day Timetable & TTS Audio)
```

---

## Target Success Metrics

| Metric | Target | Verification Method |
| :--- | :--- | :--- |
| **Clinical Faithfulness** | 100% recall & precision on meds, doses, frequencies, & dates; 0 invented advice | `evaluate.py` + automated entity diff |
| **Readability** | Flesch-Kincaid Grade Level $\le 8.0$ (English) | `textstat` readability scorer |
| **Multilingual Parity** | Identical clinical faithfulness across English & regional language | Back-translation / entity-parity check |
| **Fridge Sheet Usability** | Single-page A4 printable layout, $\ge 11\text{pt}$ font, no truncation | Print layout & overflow check |
| **Latency** | $< 10$ seconds end-to-end per discharge summary | Pipeline timer |

---

## Planned Tech Stack

- **Backend & Schema:** Python 3.11+, Pydantic, FastAPI or Streamlit (stateless, in-memory processing)
- **PDF & OCR Extraction:** `PyMuPDF` / `pdfplumber` + OCR (`Tesseract` / `PaddleOCR` / Vision extraction)
- **LLM & Readability:** Gemini / OpenAI / Llama-3 (Structured Outputs / JSON mode, `temperature = 0.0`), `textstat`
- **PDF Generation:** HTML/CSS (`@media print`) rendered via WeasyPrint or browser print-to-PDF
- **Audio (Stretch):** `edge-tts` or `gTTS`
- **Evaluation:** `evaluate.py` batch benchmark wrapper

---

## Documentation Index

All requirements and design specifications live in `docs/`:

| Document | Description |
| :--- | :--- |
| [Product Requirements Document (`docs/PRD.md`)](./docs/PRD.md) | Problem context, goals/metrics, personas, MoSCoW scope, architecture, functional/non-functional requirements, and hackathon milestones. |
| [User Flows (`docs/USER_FLOWS.md`)](./docs/USER_FLOWS.md) | End-to-end patient/caregiver journey, 6-stage system workflow, Mermaid diagrams, decision points, and failure paths. |
| [Use Cases (`docs/USE_CASES.md`)](./docs/USE_CASES.md) | Detailed use cases (`UC-01` to `UC-10`) covering upload, extraction, review, generation, translation, verification, readability, Fridge Sheet, timetable, and audio. |
| [Edge Cases (`docs/EDGE_CASES.md`)](./docs/EDGE_CASES.md) | Safe handling rules (`EC-01` to `EC-10`) for unreadable files, OCR errors, missing dosages, ambiguous drugs, conflicting instructions, translation drift, and verification failures. |

---

## Planned Execution Milestones

1. **Phase 1 — Data & Extraction:** Parse glossary, drug reference table, and 50 gold-standard examples; build Pydantic extractor and deterministic abbreviation mapper.
2. **Phase 2 — Generation & Evaluation:** Build Class 8 English simplification + regional translation; benchmark $\ge 99\%$ entity recall and FK Grade $\le 8.0$.
3. **Phase 3 — Fridge Sheet & UI:** Build single-page A4 printable template and Side-by-Side Audit View with Verification Banner.
4. **Phase 4 — Stretch & Pitch:** Add 7-day medicine timetable, regional TTS audio playback, and demo cases (Cardiac, Maternity, Diabetes).
