# Use Cases — CarePlain (MediSaral)

**Document Version:** 1.0 (Hackathon Prototype)  
**Aligned With:** [Product Requirements Document (`docs/PRD.md`)](./PRD.md) & [User Flows (`docs/USER_FLOWS.md`)](./USER_FLOWS.md)

---

## 1. Actors & System Scope

- **Caregiver / Patient (Primary End User):** Uploads or pastes a hospital discharge summary, reviews flagged items, reads the plain-language care plan, prints the 1-page Fridge Sheet, and optionally uses the 7-day timetable or regional audio playback.
- **Clinician / Evaluator (Audit User):** Inspects the side-by-side audit view, verification banner, readability score, and batch `evaluate.py` metrics to confirm zero hallucination and zero omission.
- **CarePlain System:** Stateless, in-memory pipeline performing extraction, deterministic normalization, generation, translation, verification, readability scoring, and artefact rendering.

---

## 2. Use Case Index

| Use Case ID | Title | Priority / PRD Mapping | Primary Actor |
| :--- | :--- | :--- | :--- |
| **UC-01** | Upload or Input Discharge Summary | Must-Have (`FR-1.1`, `FR-1.2`) | Caregiver / Patient |
| **UC-02** | Extract & Normalize Clinical Information | Must-Have (`M1`, `M2`, `FR-2.1`, `FR-2.2`) | CarePlain System |
| **UC-03** | Review Extracted Information & Side-by-Side Audit | Should-Have (`S1`, Safety Gate) | Caregiver / Clinician |
| **UC-04** | Generate Plain-Language Care Plan (English) | Must-Have (`M3`, `FR-3` / `6.3`) | CarePlain System |
| **UC-05** | Translate Care Plan to Regional Language | Must-Have (`M4`, `FR-4.1`, `FR-4.2`) | CarePlain System |
| **UC-06** | Verify Clinical Faithfulness & Safety Gate | Must-Have (`M5`, `FR-4.3`) | CarePlain System |
| **UC-07** | Score & Enforce Readability (Class 8 Target) | Must-Have (`M5`, `FR-4.3`) | CarePlain System |
| **UC-08** | Generate One-Page Printable "Fridge Sheet" | Must-Have (`M6`, `FR-5.1`, `FR-5.2`) | Caregiver / Patient |
| **UC-09** | Generate 7-Day Medicine Timetable *(Optional)* | Stretch (`C2`, `FR-6.1`) | Caregiver / Patient |
| **UC-10** | Generate Spoken Audio Care Plan *(Optional)* | Stretch (`C1`, `FR-6.2`) | Patient / Caregiver |

---

## 3. Detailed Use Cases

### UC-01: Upload or Input Discharge Summary
- **Actors:** Caregiver, Patient, or Evaluator; CarePlain System
- **Preconditions:** User has access to the CarePlain web interface and a discharge summary (PDF, image/photo, `.txt`/`.json` file, raw copied text, or a built-in sample case).
- **Main Flow:**
  1. User selects an input mode: upload file (`.pdf`, `.png`, `.jpg`, `.txt`, `.json`), paste raw text, or pick a sample test case.
  2. User selects the target regional Indian language (e.g., Hindi or Marathi).
  3. User clicks **Generate Care Plan**.
  4. System validates file format, size, and non-empty content in memory (without saving personal health data to disk).
- **Alternate / Failure Paths:**
  - *Unsupported file, empty input, or corrupted/encrypted PDF:* System rejects the input with a clear message instructing the user to upload a supported file or paste the summary text.
- **Expected Outcome:** Raw document text (or validated image/PDF stream) is accepted into memory and passed to UC-02.

---

### UC-02: Extract & Normalize Clinical Information
- **Actors:** CarePlain System
- **Preconditions:** Valid input received from UC-01.
- **Main Flow:**
  1. If the input is a PDF or image, the system extracts embedded text or runs OCR to capture paragraphs and dosage tables, recording OCR confidence.
  2. System invokes the LLM in strict JSON schema mode (`temperature = 0.0`) to extract `medications[]`, `red_flags[]`, `diet_and_activity[]`, and `follow_up[]`.
  3. Any attribute not explicitly present in the source (e.g., missing duration or food timing) is recorded as `null`.
  4. System applies deterministic overrides from the medical abbreviation glossary (e.g., `OD`, `BD`, `TDS`, `HS`, `SOS`, `NPO`) and drug reference table (mapping generic/brand names and dosage forms).
  5. System validates the output against the Pydantic schema.
- **Alternate / Failure Paths:**
  - *OCR produces unreadable text or low confidence on numbers/drug names:* System halts or attaches an explicit OCR warning flag (see `EC-01`, `EC-02`).
  - *Schema validation fails:* System retries extraction once; if still invalid, aborts safely without generating patient instructions.
- **Safety Rules:** Never invent missing fields; deterministic glossary definitions strictly override LLM assumptions.
- **Expected Outcome:** A validated, normalized intermediate JSON object representing 100% of the source clinical facts, with missing attributes marked `null`.

---

### UC-03: Review Extracted Information & Side-by-Side Audit
- **Actors:** Caregiver, Clinician / Evaluator; CarePlain System
- **Preconditions:** Normalized JSON generated in UC-02.
- **Main Flow:**
  1. System displays the extracted structured items alongside the original discharge summary text, highlighting matched entities.
  2. System surfaces any flagged items (`null` dosages/dates, ambiguous medicine names, low-confidence OCR spans, or conflicting instructions).
  3. Caregiver or evaluator reviews the extracted schedule and warning flags.
  4. User acknowledges any warnings (knowing unverified/missing fields require doctor confirmation) and proceeds to care plan view/export.
- **Alternate / Failure Paths:**
  - *Conflicting or missing critical data found:* System keeps the field marked as missing/conflicting and instructs the caregiver to confirm with the doctor/pharmacist before taking the dose. CarePlain never lets the AI auto-fill the gap.
- **Expected Outcome:** User has full visibility into what was extracted from the source, what was flagged, and how each instruction traces back to the hospital document.

---

### UC-04: Generate Plain-Language Care Plan (English)
- **Actors:** CarePlain System
- **Preconditions:** Validated intermediate JSON from UC-02.
- **Main Flow:**
  1. System passes *only* the validated JSON (not unverified assumptions) to the plain-language generator with strict grounding rules.
  2. System generates the English care plan organized into the four mandatory sections:
     - **Your Medicines** (table: What, How Much, When, How Long)
     - **Return to Hospital Immediately If You See** (high-visibility alert box)
     - **Food & Daily Activity** (bulleted "Do" and "Do Not" rules)
     - **Next Doctor Visits** (exact dates, departments, pre-visit tests)
  3. System translates medical abbreviations into everyday timing cues (e.g., `Twice a day — Morning and Night`) while keeping exact dosages (`500 mg`, `1 tablet`) and durations (`5 days`).
- **Alternate / Failure Paths:**
  - *Source lacks a section (e.g., no diet instructions):* System states `"No specific food or activity instructions were listed in your discharge summary"` rather than inventing generic health tips.
- **Safety Rules:** Strictly forbid external medical advice (e.g., no unstated "take on an empty stomach", no OTC suggestions).
- **Expected Outcome:** A structured English care plan containing every fact from the intermediate JSON and zero invented instructions.

---

### UC-05: Translate Care Plan to Regional Language
- **Actors:** CarePlain System
- **Preconditions:** English care plan generated in UC-04 (or verified JSON available); target regional language selected (e.g., Hindi or Marathi).
- **Main Flow:**
  1. System locks clinical numbers (`500 mg`, `1`, `5 days`), follow-up dates, and English drug names prior to translation.
  2. System translates section headings, timing cues, red-flag symptoms, diet/activity bullets, and visit details into simple, natural regional language.
  3. System formats medicine names with both original English spelling and regional script transliteration (e.g., `Metformin (मेटफॉर्मिन) - 500 mg - 1 गोली`) so patients can match pills to pharmacy packaging.
  4. System preserves the identical 4-section layout as the English care plan.
- **Alternate / Failure Paths:**
  - *Translation drops or alters a number, drug name, or date:* Caught by UC-06 parity verification and retried with locked-entity constraints.
- **Expected Outcome:** A regional-language care plan whose clinical facts and meaning match the English version 1:1.

---

### UC-06: Verify Clinical Faithfulness & Safety Gate
- **Actors:** CarePlain System (and Evaluator via batch `evaluate.py` / UI Audit)
- **Preconditions:** Generated English care plan (UC-04) and regional translation (UC-05).
- **Main Flow:**
  1. System runs an automated entity-extraction and diff check comparing the English care plan against the UC-02 intermediate JSON (`medications`, `dosages`, `frequencies`, `durations`, `red_flags`, `follow_up` dates).
  2. System checks for ungrounded additions (hallucinated drugs, doses, or instructions not present in the JSON).
  3. System performs a multilingual parity check (back-translation / entity-verification) on the regional output to confirm zero distortion of numbers, drug names, dates, or warning signs.
  4. If all checks pass (100% recall and precision), system displays a green **Verification Banner** (e.g., `12/12 Medications & Dates Verified`) and unlocks export features.
- **Alternate / Failure Paths:**
  - *Mismatch or hallucination found (retries remaining):* System feeds the exact mismatch error back to the generator/translator and auto-retries.
  - *Verification still fails after max retries:* System **blocks** clean Fridge Sheet PDF and TTS audio export, displays a high-visibility **Verification Failed** banner detailing the mismatched items, and restricts output to an audit-only warning view.
- **Expected Outcome:** Only 100% verified care plans receive the verified badge and clean export access; unverified outputs are flagged or blocked.

---

### UC-07: Score & Enforce Readability (Class 8 Target)
- **Actors:** CarePlain System, Evaluator
- **Preconditions:** Generated English care plan from UC-04.
- **Main Flow:**
  1. System computes the **Flesch-Kincaid Grade Level** on the English care plan using `textstat`.
  2. System compares the score against the target threshold (`<= 8.0`).
  3. If `<= 8.0`, system displays the readability badge on the Verification Banner (e.g., `Grade 6.8 — Target <= 8.0`).
- **Alternate / Failure Paths:**
  - *Grade > 8.0:* System triggers a simplification pass instructing the generator to shorten sentences and use simpler words *while keeping all clinical entities locked*, then re-runs UC-06 verification and UC-07 scoring.
  - *Grade remains slightly > 8.0 solely due to unavoidable multi-syllable drug names:* System keeps clinical terms intact (never simplifying away exact drug names) and displays the exact score with a readability advisory.
- **Expected Outcome:** Verified English care plan achieves Class 8 reading level ($\le 8.0$) without sacrificing clinical accuracy.

---

### UC-08: Generate One-Page Printable "Fridge Sheet"
- **Actors:** Caregiver, Patient; CarePlain System
- **Preconditions:** Care plan passed UC-06 clinical verification (and UC-07 readability check).
- **Main Flow:**
  1. User selects the language version (English or Regional, or bilingual toggle if configured) and clicks **Download / Print Fridge Sheet**.
  2. System populates the A4 portrait HTML/CSS template with all 4 core sections, high-contrast borders, $\ge 11\text{pt}$ body font, and visual time-of-day icons (`Morning`, `Afternoon`, `Night`).
  3. System renders a single-page printable PDF (via WeasyPrint or browser print-to-PDF) and verifies zero text truncation.
- **Alternate / Failure Paths:**
  - *UC-06 verification failed:* Fridge Sheet export is blocked (or watermarked as unverified/disabled) to prevent unsafe home use.
  - *Content exceeds 1 page:* System switches to compact multi-column medicine formatting while maintaining $\ge 11\text{pt}$ text; if still exceeding 1 page, it alerts the user rather than clipping any medicine or red flag (see `EC-10`).
- **Expected Outcome:** A crisp, wall/refrigerator-ready 1-page A4 PDF containing 100% of verified patient instructions.

---

### UC-09: Generate 7-Day Medicine Timetable *(Optional Stretch)*
- **Actors:** Caregiver, Patient; CarePlain System
- **Preconditions:** Verified `medications[]` list from UC-02 / UC-06.
- **Main Flow:**
  1. User selects **7-Day Medicine Timetable**.
  2. System maps each scheduled medication into a grid with rows for each medicine (name + dose) and columns for **Day 1 to Day 7**, subdivided into **Morning / Afternoon / Evening / Night** checkboxes.
  3. For medicines marked `SOS` / `PRN` (`Only when needed`), system places them in a separate *"As Needed Only"* section instead of fixed daily checkboxes so patients do not take them routinely by mistake.
  4. User views or prints the timetable.
- **Alternate / Failure Paths:**
  - *Medicine has `null` frequency or duration < 7 days:* System marks only the prescribed number of days (e.g., checkboxes for Days 1–5, greyed out for Days 6–7) or flags `"Frequency missing — confirm with doctor"` instead of guessing slots.
- **Expected Outcome:** An error-safe 7-day visual tracker aligned strictly with prescribed frequencies and durations.

---

### UC-10: Generate Spoken Audio Care Plan *(Optional Stretch)*
- **Actors:** Patient (low literacy or visual impairment), Caregiver; CarePlain System
- **Preconditions:** Verified care plan text from UC-06 in English and/or regional language; TTS engine (`gTTS` / `edge-tts` / `IndicTTS`) available.
- **Main Flow:**
  1. User clicks **Listen to Care Plan** and chooses English or the regional language.
  2. System converts the verified care plan text into a speech-friendly script (reading out drug names, exact numbers, timing cues, warning signs, and follow-up dates clearly).
  3. System generates an `.mp3` or `.wav` audio file in memory and streams it to the UI audio player.
- **Alternate / Failure Paths:**
  - *Clinical verification failed:* Audio generation is disabled so unverified instructions are never spoken to the patient.
  - *TTS service unavailable or times out:* System displays a non-blocking notice (`Audio unavailable right now`) while keeping the written care plan and Fridge Sheet accessible.
- **Expected Outcome:** Clear, accurate spoken instructions in the patient's preferred language matching the verified text word for word.
