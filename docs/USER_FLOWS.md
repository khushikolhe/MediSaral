# User Flows & System Workflows — CarePlain (MediSaral)

**Document Version:** 1.0 (Hackathon Prototype)  
**Aligned With:** [Product Requirements Document (`docs/PRD.md`)](./PRD.md)  
**Core Design Principle:** *Zero Hallucination, Zero Omission* — Faithfulness strictly overrides prose fluency.

---

## 1. Purpose & Critical Safety Rules

This document describes how a patient, caregiver, or evaluator moves through **CarePlain** from submitting a hospital discharge summary to receiving a verified, plain-language care plan. It also details the internal system workflow, decision points, and failure paths.

Every flow in this document enforces five non-negotiable safety rules:

1. **Never invent or infer medical instructions:** If a field (such as dosage, duration, food timing, or follow-up date) is missing from the source summary, it is stored as `null` and clearly flagged—never guessed.
2. **Exact preservation of clinical entities:** Medicine names (generic and brand), dosages, frequencies, durations, warning signs, and follow-up dates must remain exact across extraction, simplification, and translation.
3. **Flag missing or ambiguous information:** Any incomplete, conflicting, or low-confidence item triggers a visible warning for the caregiver/clinician.
4. **Block or flag unverified output:** If automated verification detects missing items, altered numbers, or invented advice after retries, the system flags or blocks final patient-ready export (such as the Fridge Sheet PDF).
5. **Meaning-preserving translation:** Regional language output (e.g., Hindi or Marathi) must carry the exact clinical meaning of the English plan, keeping locked drug names (with transliteration) and numbers intact.

---

## 2. Actors

| Actor | Role | Primary Goal |
| :--- | :--- | :--- |
| **Caregiver (Family Member)** | Primary user managing home care | Get a clear, easy-to-scan medication schedule, warning signs, and follow-up plan in English or a regional language. |
| **Patient** | End recipient of care | Understand daily medicines and when to return to the hospital using large-font visuals, icons, and optional spoken audio. |
| **Clinician / Evaluator** | Hackathon judge or medical reviewer | Audit the generated care plan side-by-side against the original discharge summary to verify 100% faithfulness and Class 8 readability. |
| **CarePlain System** | Automated processing pipeline | Extract, normalize, simplify, translate, verify, and render artefacts in-memory without retaining patient data. |

---

## 3. End-to-End Patient & Caregiver Journey

### 3.1 Journey Overview Diagram

```mermaid
flowchart TD
    A["Start: Patient or Caregiver has Hospital Discharge Summary"] --> B["Choose Input Method\n(PDF / Image Upload, Text Paste, .txt/.json, or Sample Case)"]
    B --> C["Select Target Regional Language\n(e.g., Hindi or Marathi)"]
    C --> D{"Input Readable\n& Valid?"}
    D -- "No (Corrupt, Blank, Encrypted)" --> E["Show Safe Upload Error\n(Ask for clearer scan or raw text paste)"]
    D -- "Yes" --> F["Stage 1-2: Extract Text/OCR,\nParse JSON Schema & Normalize Abbreviations"]
    F --> G{"Any Missing, Ambiguous,\nor Conflicting Data?"}
    G -- "Yes" --> H["Information Review Screen\n(Highlight flagged/null fields with doctor confirmation prompt)"]
    G -- "No" --> I["Information Review Screen\n(Display clean extracted summary & source highlights)"]
    H --> J["Caregiver/Clinician Reviews & Confirms"]
    I --> J
    J --> K["Stage 3: Generate English Care Plan (Class 8)\n& Translate to Regional Language"]
    K --> L["Stage 4: Automated Verification\n(Entity Diff, Translation Parity & Readability Check)"]
    L --> M{"Verification\nPassed?"}
    M -- "No (Retry <= Max Attempts)" --> K
    M -- "No (Max Retries Exhausted)" --> N["BLOCK Printable Export / Show Hard Verification Warning\n(Display Side-by-Side Diff for Manual Check)"]
    M -- "Yes" --> O["Display Verified Care Plan\n(Green Verification Banner + Readability Score)"]
    O --> P["Download / Print 1-Page Fridge Sheet (PDF)"]
    O --> Q["Optional: View/Print 7-Day Timetable"]
    O --> R["Optional: Play or Download Regional Audio (.mp3/.wav)"]
```

### 3.2 Step-by-Step Patient & Caregiver Experience

1. **Upload or Paste Summary:** The caregiver opens the CarePlain web interface (stateless, in-memory session) and submits the discharge summary via PDF/image upload, `.txt`/`.json` upload, raw text paste, or by picking a built-in sample case. They choose their preferred regional language (e.g., Hindi).
2. **Wait for Processing (< 10 seconds target):** CarePlain extracts text (running OCR if the upload is a scanned PDF or photo), structures the medical facts into JSON, and expands abbreviations (such as `BD` to `Twice a day`).
3. **Review Extracted Information:** The caregiver sees a structured preview alongside the original text. If any medicine is missing a dosage or contains conflicting instructions, CarePlain highlights it with a clear alert (for example: *"Dosage not specified in discharge summary — please confirm with your doctor or pharmacist"*).
4. **Receive Verified Bilingual Care Plan:** Once generated and verified, the screen displays:
   - A **Verification Banner** (e.g., `12/12 Medications & Dates Verified` and `Readability: Grade 6.8 — Target <= 8.0`).
   - Four uniform sections in both English and the selected regional language: **Your Medicines**, **Return to Hospital Immediately If You See**, **Food & Daily Activity**, and **Next Doctor Visits**.
   - Recognizable medicine labels such as `Metformin (मेटफॉर्मिन) - 500 mg - 1 गोली` so the caregiver can match pills to pharmacy strips.
5. **Print or Listen:**
   - **1-Page Fridge Sheet:** Click to download or print a single-page A4 PDF with large text ($\ge 11\text{pt}$) and Morning/Afternoon/Night icons to pin on a wall or refrigerator.
   - **7-Day Timetable (Optional Stretch):** Print a 7-day medicine checkbox chart (Day 1–Day 7).
   - **Audio Care Plan (Optional Stretch):** Click play to listen to the regional-language instructions read aloud for patients with visual strain or low literacy.

---

## 4. Detailed System Workflow (`Extract → Normalize → Generate → Verify`)

CarePlain separates **fact extraction** from **plain-language writing** so the LLM never alters clinical numbers or invents instructions during rewriting.

```mermaid
flowchart TD
    S0["Raw Input: PDF / Image / Text / JSON / Sample"] --> S1A{"File Type?"}
    S1A -- "Text / .txt / .json / Sample" --> S1B["Load Raw Text Directly"]
    S1A -- "Digital PDF" --> S1C["Extract Embedded Text"]
    S1A -- "Scanned PDF / Image" --> S1D["Run OCR Engine + Confidence Check"]
    S1C --> S1E{"Text Extracted\n& Readable?"}
    S1D --> S1E
    S1B --> S1E
    S1E -- "No" --> ERR1["Abort Pipeline: Return Unreadable Document Error"]
    S1E -- "Yes (Low OCR Confidence Warning if partial)" --> S2["1. STRUCTURED EXTRACTION\n(LLM JSON Mode, temp=0.0 + Pydantic Schema)"]

    S2 --> S2V{"Schema Valid?"}
    S2V -- "No" --> ERR2["Retry Schema Parse / Flag Malformed Input"]
    S2V -- "Yes" --> S3["2. DETERMINISTIC NORMALIZATION\n(Glossary Override + Drug Reference Table)"]

    S3 --> S4["3. INFORMATION REVIEW & CONFLICT CHECK\n(Detect null fields, ambiguity, conflicting doses)"]
    S4 --> S4F{"Critical Unresolved\nAmbiguity or Conflict?"}
    S4F -- "Yes" --> S4W["Attach Explicit Warning Badges & Confirmation Prompts\n(Do NOT guess or fill missing values)"]
    S4F -- "No" --> S5
    S4W --> S5["4. PLAIN-LANGUAGE GENERATION & TRANSLATION\n(English Class 8 + Regional Language with Locked Entities)"]

    S5 --> S6["5. VERIFICATION & READABILITY GATE\n(Entity Diff + Back-Translation Parity + FK Grade)"]
    S6 --> S6C{"Entity Recall = 100%\n& Zero Hallucination?"}
    S6C -- "No & Retries < Max" --> S5R["Feed Exact Diff Errors to Generator\nAuto-Retry (Self-Correction Loop)"] --> S5
    S6C -- "No & Retries Exhausted" --> BLK["BLOCK Fridge Sheet / Mark Output UNVERIFIED\nShow Failed Fields in Audit View"]
    S6C -- "Yes" --> S6R{"FK Grade <= 8.0?"}
    S6R -- "No & Retries < Max" --> S5S["Simplify Sentence Structure Only\n(Keep Clinical Entities Locked)"] --> S5
    S6R -- "No (Drug Terms Force > 8.0)" --> WARN_FK["Pass Clinical Check + Show Readability Advisory"]
    S6R -- "Yes" --> OK["6. ARTEFACT RENDERING\nWeb Audit View + 1-Page Fridge Sheet PDF + Optional Timetable/TTS"]
    WARN_FK --> OK
```

### Stage 1: Input Ingestion & PDF/Image Extraction
- **Accepted Inputs:** Raw pasted text, `.txt` / `.json` files, built-in sample cases (per PRD FR-1.1), plus `.pdf`, `.png`, `.jpg`/`.jpeg` uploads for real-world hospital printouts or phone photos.
- **Extraction Logic:**
  - Plain text and `.txt`/`.json` inputs go directly to Stage 2.
  - Digital PDFs use direct text and table extraction.
  - Scanned PDFs and images run through an OCR extractor that preserves table layout (drug columns, doses, durations) and outputs per-block confidence scores.
- **Decision Point (Readability & Format Gate):** If the file is password-protected, corrupted, empty, or produces unreadable gibberish (e.g., severe blur or non-text image), the pipeline **stops immediately** and asks the user to upload a clearer image or paste the text manually.

### Stage 2: Structured Extraction & Deterministic Normalization
- **Structured Extraction (`LLM + Pydantic`, `temperature = 0.0`):**
  - Parses unstructured prose and dosage tables into the strict intermediate JSON schema:
    - `medications[]`: `{ generic_name, brand_name, dose_amount, dose_unit, form, frequency_code, frequency_plain, timing_relation_to_food, duration, special_instructions }`
    - `red_flags[]`: Exact warning symptoms requiring immediate hospital return.
    - `diet_and_activity[]`: Specific restrictions and allowances from the source.
    - `follow_up[]`: `{ date_or_timeframe, department_or_doctor, purpose, tests_needed }`
  - Any field absent from the source **must be set to `null`** (never inferred).
- **Deterministic Normalization:**
  - Expands medical abbreviations using the authoritative reference glossary (e.g., `OD` -> `Once a day`, `BD` -> `Twice a day`, `TDS` -> `Three times a day`, `HS` -> `At bedtime`, `SOS`/`PRN` -> `Only when needed`, `NPO` -> `Nothing by mouth`). Glossary rules strictly override LLM priors.
  - Matches brand and generic names against the drug reference table without adding unstated instructions (e.g., does *not* add "take on an empty stomach" unless present in the source or explicitly defined in approved reference rules).

### Stage 3: Information Review & Completeness Gate
- **Automated Audit Preparation:** Maps every extracted JSON entity back to its exact span in the raw source text for the Side-by-Side Audit View.
- **Flagging Logic:**
  - Scans for `null` required fields (e.g., medicine listed with no `dose_amount`, `frequency_code`, or `duration`, or follow-up with no `date_or_timeframe`).
  - Scans for conflicting instructions (e.g., two different doses for the same medicine in prose vs. table) and ambiguous abbreviations/OCR tokens.
- **User Review:** Displays the structured preview with clear warning badges so the caregiver or clinician knows exactly what was found and what needs confirmation from the discharging doctor before generation or printing.

### Stage 4: Plain-Language Generation & Translation
- **English Care Plan Generation:**
  - Anchored strictly to the validated intermediate JSON (constrained prompting + few-shot alignment).
  - Enforces the 4 mandatory sections: **Your Medicines**, **Return to Hospital Immediately If You See**, **Food & Daily Activity**, and **Next Doctor Visits**.
  - Targets simple sentences and everyday timing cues (`Morning after breakfast`, `Night before sleep`) only when food timing is explicitly in the JSON; otherwise uses neutral timing (`Morning`, `Night`).
- **Regional Translation (e.g., Hindi / Marathi):**
  - Translates patient-facing prose while **locking** numeric dosages, units (`mg`, `ml`), durations (`5 days`), and follow-up dates.
  - Preserves recognizable English drug names alongside regional script transliteration (e.g., `Metformin (मेटफॉर्मिन) - 500 mg - 1 गोली`).

### Stage 5: Automated Verification, Self-Correction & Readability Scoring
This stage runs internal checks mirroring `evaluate.py`:
1. **English Faithfulness Diff:** Extracts all medications, doses, frequencies, durations, red flags, and follow-up dates from the generated English text and compares them 1:1 against the Stage 2 JSON.
2. **Hallucination Check:** Flags any newly introduced medicine, dose, food rule, OTC suggestion, or advice not grounded in the Stage 2 JSON.
3. **Multilingual Parity Check:** Runs entity extraction and/or back-translation verification on the regional language output to confirm numbers, drug names, frequencies, durations, and dates match the English output and intermediate JSON identically.
4. **Readability Gate (`textstat`):** Computes the Flesch-Kincaid Grade Level on the English care plan (target $\le 8.0$).
- **Self-Correction Loop:** If any faithfulness check fails (or FK Grade $> 8.0$ due to complex phrasing), the system sends the exact diff error back to the generator and retries (up to a configured maximum, e.g., 2 retries) with `temperature = 0.0`.
- **Hard Failure Path:** If faithfulness verification still fails after max retries, the system **blocks** clean PDF export (or locks the Fridge Sheet behind an explicit unverified watermark/banner) and alerts the user that verification failed.

### Stage 6: Artefact Rendering
- **Interactive Web Audit View:** Shows the original discharge summary alongside the plain-language care plan, entity match highlights, verification banner, and FK grade badge.
- **One-Page "Fridge Sheet" (PDF/HTML):** Renders all 4 core sections onto a single A4 portrait page ($\ge 11\text{pt}$ body font, high-contrast borders, Morning/Afternoon/Night icons).
- **Optional Stretch Outputs:**
  - **7-Day Medicine Timetable:** Printable grid (Days 1–7 × Morning/Afternoon/Evening/Night) with checkboxes.
  - **Spoken Audio Summary:** Regional-language TTS (`.mp3`/`.wav`) reading the verified care plan aloud. *(Blocked if clinical verification failed.)*

---

## 5. Key Decision Points & Failure Paths Summary

| Decision Point | Condition for Pass | Failure / Alternate Path | Safe User Outcome |
| :--- | :--- | :--- | :--- |
| **DP-1: File & OCR Readability** | File opens cleanly; extracted text is non-empty and meets minimum OCR confidence. | File corrupted, encrypted, unsupported, blank, or low-confidence OCR. | Stop pipeline; ask user to re-upload a clearer photo/PDF or paste text directly. Partial low-confidence segments trigger a manual review warning. |
| **DP-2: Schema Extraction** | Output conforms strictly to Pydantic JSON schema; missing items marked `null`. | Malformed JSON or unparseable discharge layout. | Auto-retry schema extraction once; if still invalid, show safe error and raw text fallback. |
| **DP-3: Completeness & Conflict Check** | All medicines have dose, frequency, duration; no conflicting instructions. | `null` clinical fields, ambiguous drug names, or contradictory instructions detected. | Do **not** guess values. Display explicit warning badge (`Missing — Confirm with Doctor`) and show both conflicting statements side by side. |
| **DP-4: English Faithfulness Verification** | 100% recall & precision on meds, doses, frequencies, durations, dates; 0 invented advice. | Missing entity, altered number, or ungrounded instruction detected. | Trigger self-correction retry with exact diff feedback. If still failing after max retries, **block** Fridge Sheet download and show **Verification Failed** banner. |
| **DP-5: Translation Parity** | Regional output preserves all locked drug names, numbers, dates, and meaning. | Number distortion, dropped warning sign, or semantic drift detected. | Auto-retry translation with locked-entity constraints. If still failing, **block** regional export and keep verified English version marked separately. |
| **DP-6: Readability Score (`textstat`)** | English Flesch-Kincaid Grade Level $\le 8.0$. | Grade $> 8.0$. | Retry sentence simplification (without altering medical facts). If drug names alone keep score $> 8.0$, display exact grade and advisory while preserving clinical accuracy. |
| **DP-7: Fridge Sheet 1-Page Fit** | All 4 core sections fit on 1 A4 portrait page at $\ge 11\text{pt}$ font. | Long medication list overflows 1 page. | Apply compact 2-column or condensed table layout without shrinking below safe legibility or truncating any instruction; if still over 1 page, warn user and offer safe 2-page continuation rather than dropping text. |
