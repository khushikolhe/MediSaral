# MediSaral

> **Simplifying hospital discharge summaries into clear, trustworthy care plans.**  
> **Problem Statement:** HC-02 — Discharge Summary to Patient-Understandable Care Plan  
> **Project Status:** Design & Documentation Complete · Implementation In Progress

---

## Table of Contents

- [About the Project](#about-the-project)
- [Problem Statement](#problem-statement)
- [Key Features](#key-features)
- [How It Works](#how-it-works)
- [Safety and Reliability](#safety-and-reliability)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Evaluation and Testing](#evaluation-and-testing)
- [Development Roadmap](#development-roadmap)
- [Getting Started](#getting-started)
- [License](#license)

---

## About the Project

**MediSaral** is an AI-assisted healthcare prototype designed to translate dense, jargon-heavy hospital discharge summaries into structured, easy-to-read care plans for patients and family caregivers.

Built around a **deterministic-first** architecture (*Zero Hallucination, Zero Omission*), MediSaral separates clinical fact extraction from plain-language rewriting. Every medication, dosage, frequency, duration, warning sign, and follow-up date from the original summary is preserved verbatim before generating simplified instructions in English (target Class 8 reading level) and a regional Indian language, alongside a printable one-page recovery sheet.

---

## Problem Statement

When patients are discharged from hospitals in India, they often receive multi-page clinical summaries filled with:

- Medical abbreviations and Latin shorthand (such as `OD`, `BD`, `TDS`, `HS`, `SOS`, `NPO`)
- Complex dosage tables and unstructured clinical prose
- English-only instructions that many patients and caregivers cannot comfortably read

Misinterpreting these instructions leads to missed or incorrect medication doses, unnoticed warning symptoms, missed follow-up visits, adverse drug events, and avoidable hospital readmissions. **MediSaral** bridges this comprehension gap without altering clinical accuracy.

---

## Key Features

> **Note:** The features below are defined in [`docs/PRD.md`](./docs/PRD.md) and the design specifications in [`docs/`](./docs). Application code is currently in development.

### Core Planned Features
- **📄 Discharge Summary Upload:** Accepts raw text paste, `.txt`/`.json` files, `.pdf` or image uploads (`.png`, `.jpg`/`.jpeg`), and sample test cases.
- **🔍 Medical Information Extraction:** Parses prose and dosage tables into a strict intermediate JSON schema (`medications[]`, `red_flags[]`, `diet_and_activity[]`, `follow_up[]`) and expands abbreviations deterministically using a medical glossary and drug reference table.
- **📋 Plain-Language Care Plan Generation:** Organizes instructions into a uniform, low-literacy-friendly structure:
  1. **Your Medicines** (What, How Much, When, How Long)
  2. **Return to Hospital Immediately If You See** (Red-flag alert box)
  3. **Food & Daily Activity** (Source-grounded Do / Do Not rules)
  4. **Next Doctor Visits** (Exact dates, departments, and pre-visit tests)
- **🌐 Multilingual Support:** Produces bilingual care plans in English and a regional Indian language (e.g., Hindi or Marathi) while keeping drug names recognizable with transliteration (e.g., `Metformin (मेटफॉर्मिन) - 500 mg - 1 गोली`).
- **🛡️ Medical Instruction Verification:** Independently checks generated English and translated outputs against the extracted JSON to verify 100% preservation of medicines, dosages, frequencies, durations, and dates—blocking or flagging unverified exports on failure.
- **📊 Readability Assessment:** Scores English output using the Flesch-Kincaid Grade Level (target `<= 8.0`, Class 8 reading level) and displays the score on a Verification Banner.
- **🖨️ Printable One-Page Care Plan ("Fridge Sheet"):** Generates a single-page A4 printable layout (`>= 11pt` body font, high-contrast borders, Morning/Afternoon/Night visual cues) designed to be pinned on a wall or refrigerator.

### Planned Enhancements (Stretch Goals)
- **🔊 Spoken Audio Care Plan:** Text-to-Speech (`.mp3`/`.wav`) playback in the regional language for patients with low literacy or visual strain.
- **📅 7-Day Medicine Timetable:** Printable Day 1–7 × Morning/Afternoon/Evening/Night checkbox grid for tracking daily doses (with `SOS`/`PRN` medicines separated safely).

---

## How It Works

MediSaral follows an **Extract → Normalize → Generate → Verify** pipeline (detailed in [`docs/USER_FLOWS.md`](./docs/USER_FLOWS.md)):

1. **Upload Summary:** The patient or caregiver uploads a discharge summary (PDF, image, `.txt`/`.json`, pasted text, or sample case) and selects a target regional language.
2. **Extract & Normalize:** Text (via direct parsing or OCR for scanned files) is extracted into a strict JSON schema. Medical abbreviations and drug names are normalized deterministically using reference tables.
3. **Information Review:** Unclear, missing (`null`), ambiguous, low-confidence OCR, or conflicting details are flagged clearly for caregiver/clinician review.
4. **Generate & Translate:** Using only the verified JSON, MediSaral generates a plain-language English care plan and translates it into the selected regional language with locked clinical numbers, drug names, and dates.
5. **Verify & Score:** Automated checks compare the generated plans against the intermediate JSON and compute the Flesch-Kincaid readability score. Self-correction retries run on mismatches; persistent failures block clean export.
6. **View & Print:** Once verified, the user views the Care Plan, Side-by-Side Audit View, and Verification Banner, and can print or download the one-page Fridge Sheet.

---

## Safety and Reliability

Clinical safety is MediSaral's highest priority ([`docs/EDGE_CASES.md`](./docs/EDGE_CASES.md)):

- **Exact Preservation:** Medicine names, dosages, frequencies, durations, warning signs, and follow-up dates must survive extraction, simplification, and translation unchanged.
- **Zero Invention:** Missing fields are marked `null` and flagged as *"Not specified — confirm with your doctor/pharmacist"*. MediSaral never invents diagnoses, OTC recommendations, or unstated food timing rules.
- **Conflict & Ambiguity Flagging:** Contradictory instructions (e.g., a drug marked stopped in notes but listed in a medication table) are never silently resolved—both statements are surfaced side by side with a warning.
- **Meaning-Preserving Translation:** Locked clinical entities and parity verification ensure regional translations match the original English care plan.
- **Fail-Safe Verification Gate:** If verification fails after automated retries, the output is flagged as unverified and blocked from clean printable/audio export.
- **Stateless Privacy:** Summaries are designed to be processed in-memory without retaining patient data across sessions.

> **Medical Disclaimer:** MediSaral is an informational prototype intended to assist patients and caregivers in understanding hospital discharge documents. It is **not** a medical device and does **not** replace professional medical advice, clinical judgment, diagnosis, or treatment. Always confirm unclear or flagged instructions with a qualified doctor or pharmacist.

---

## Technology Stack

**Current Implementation Status:** No application code or dependency manifests have been added to the repository yet. Final technology selections are **To be decided** during implementation.

The following candidate stack is proposed in [`docs/PRD.md`](./docs/PRD.md):

| Layer | Candidate / Planned Option | Status |
| :--- | :--- | :--- |
| **Backend & Schema Validation** | Python 3.11+, Pydantic, FastAPI or Streamlit | Proposed in PRD (To be decided) |
| **Document & OCR Extraction** | Embedded PDF parser + OCR / Vision extraction | Proposed in PRD (To be decided) |
| **LLM & Readability** | Gemini / OpenAI / Llama-3 (`temperature = 0.0`, JSON mode), `textstat` | Proposed in PRD (To be decided) |
| **Frontend UI** | To be decided (Web UI with Side-by-Side Audit View) | To be decided |
| **Printable Fridge Sheet** | HTML/CSS (`@media print`) / WeasyPrint PDF | Proposed in PRD (To be decided) |
| **Audio TTS (Stretch)** | `edge-tts`, `gTTS`, IndicTTS, or Bhashini | Proposed in PRD (To be decided) |
| **Evaluation** | Custom wrapper around `evaluate.py` | Proposed in PRD (To be added) |

---

## Project Structure

Actual current repository structure:

```text
MediSaral/
├── README.md               # Project overview and documentation guide (this file)
└── docs/
    ├── PRD.md              # Product Requirements Document (source of truth)
    ├── USER_FLOWS.md       # Patient/caregiver journey, system pipeline, decision points & failure paths
    ├── USE_CASES.md        # Detailed use cases (UC-01 to UC-10) with actors & expected outcomes
    └── EDGE_CASES.md       # Safety rules & fallback behaviours (EC-01 to EC-10)
```

---

## Evaluation and Testing

As defined in [`docs/PRD.md`](./docs/PRD.md), MediSaral will be evaluated against the following targets once implementation and benchmark assets are added:

| Metric | Target | Planned Measurement Method |
| :--- | :--- | :--- |
| **Clinical Faithfulness** | 100% recall & precision on medications, doses, frequencies, and follow-up dates; 0 invented instructions | Automated `evaluate.py` entity extraction & cross-check across 50 gold-standard examples |
| **Readability** | Flesch-Kincaid Grade Level `<= 8.0` (English) | Built-in `textstat` Flesch-Kincaid scorer |
| **Multilingual Parity** | Identical faithfulness across English and target Indian language | Back-translation / entity-verification parity check |
| **Fridge Sheet Usability** | Single-page A4 printable layout (`>= 11pt` font, zero truncation) | Visual & page-count overflow check |
| **Latency** | `< 10` seconds end-to-end per discharge summary | End-to-end pipeline timer |

*(Benchmark scripts, gold-standard examples, and automated unit/integration tests are not yet present in the repository.)*

---

## Development Roadmap

| Phase | Scope | Status |
| :--- | :--- | :--- |
| **Phase 0: Planning & Design** | PRD (`PRD.md`), User Flows (`USER_FLOWS.md`), Use Cases (`USE_CASES.md`), Edge Cases (`EDGE_CASES.md`) | ✅ Completed |
| **Phase 1: Data & Extraction** | Glossary/drug table ingestion, Pydantic JSON schema, document/OCR extraction, deterministic abbreviation mapper | ⏳ In Progress / Planned |
| **Phase 2: Generation & Evaluation** | Class 8 English simplification, regional language translation, independent verification gate, `evaluate.py` benchmarking | 📋 Planned |
| **Phase 3: Fridge Sheet & UI** | Single-page A4 printable template, Side-by-Side Audit View, Verification Banner | 📋 Planned |
| **Phase 4: Stretch & Demo** | 7-day medicine timetable, regional TTS audio playback, Cardiac/Maternity/Diabetes demo cases | 📋 Planned |

---

## Getting Started

**Development is currently in progress.** This repository presently contains the product requirements and system design documentation only—application source code, dependency files, and runtime setup scripts have not yet been added.

To explore the project design in the meantime:
1. Start with [`docs/PRD.md`](./docs/PRD.md) for product goals, functional requirements, and constraints.
2. Review [`docs/USER_FLOWS.md`](./docs/USER_FLOWS.md) and [`docs/USE_CASES.md`](./docs/USE_CASES.md) for system workflows and user interactions.
3. Check [`docs/EDGE_CASES.md`](./docs/EDGE_CASES.md) for clinical safety rules and failure handling.

Setup and local run instructions will be added here once the initial implementation is committed.

---

## License

No `LICENSE` file is currently present in this repository. Licensing terms are **To be decided**.

