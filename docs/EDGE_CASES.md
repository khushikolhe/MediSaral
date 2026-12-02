# Edge Cases & Safe Failure Handling — CarePlain (MediSaral)

**Document Version:** 1.0 (Hackathon Prototype)  
**Aligned With:** [Product Requirements Document (`docs/PRD.md`)](./PRD.md), [User Flows (`docs/USER_FLOWS.md`)](./USER_FLOWS.md), & [Use Cases (`docs/USE_CASES.md`)](./USE_CASES.md)

---

## 1. Safety Philosophy & Escalation Policy

In clinical discharge simplification, **a silent wrong guess is far more dangerous than a visible warning**. CarePlain follows four strict rules whenever an edge case occurs:

1. **Never fill gaps with medical guesses:** Missing dosages, durations, or dates stay `null` and are flagged clearly.
2. **Never silently resolve contradictions:** Conflicting instructions are surfaced side by side for human/doctor confirmation.
3. **Never ship unverified output:** If verification fails after automated retries, clean printable/audio outputs are blocked or visibly locked.
4. **Preserve numbers, drug names, and meaning across languages:** Translation checks verify parity with the verified English plan and intermediate JSON.

---

## 2. Edge Case Matrix (Quick Reference)

| ID | Edge Case | Risk Level | Detection Mechanism | Safe System Behaviour |
| :--- | :--- | :--- | :--- | :--- |
| **EC-01** | Unreadable or Corrupted Document | High | File parser error, empty text, encrypted PDF check | Reject upload cleanly; ask for clearer scan or text paste. |
| **EC-02** | OCR Errors & Garbled Text | Critical | Low OCR confidence score, broken table rows, malformed dose units | Flag low-confidence spans in Review View; block auto-guessing of numbers/drug names. |
| **EC-03** | Missing Dosage, Frequency, or Duration | Critical | Pydantic `null` field check on `medications[]` | Store `null`; display `"Not specified — Confirm with Doctor"` badge. |
| **EC-04** | Ambiguous or Unrecognized Medicine Names | High | Drug reference table miss or fuzzy/multiple matches | Preserve exact raw string; flag as `"Unverified Medicine Name"` without auto-correcting. |
| **EC-05** | Conflicting Instructions in Same Summary | Critical | Cross-check across prose & tables for duplicate drugs/contradictions | Halt auto-merge; display both conflicting instructions with a red conflict alert. |
| **EC-06** | Missing or Vague Follow-Up Dates | Medium–High | `follow_up[]` `date_or_timeframe` is `null` or vague (`"SOS"`) | Keep exact wording or `null`; prompt caregiver to call hospital for appointment date. |
| **EC-07** | Translation Mismatches & Number Distortion | Critical | Back-translation / entity-parity check on regional output | Auto-retry with locked entities; if still mismatched, block regional export. |
| **EC-08** | Verification Failure After Retries | Critical | Entity diff mismatch or hallucination persists past max retries | **Block** Fridge Sheet PDF & TTS audio; show **Verification Failed** banner + audit diff. |
| **EC-09** | Readability Score Above Class 8 (`> 8.0`) | Low–Medium | `textstat` Flesch-Kincaid Grade calculation | Retry phrasing simplification while locking entities; show advisory if drug names cause score `> 8.0`. |
| **EC-10** | Fridge Sheet Overflow Beyond 1 Page | Medium | PDF layout height / page-count check | Reflow to compact grid at $\ge 11\text{pt}$ font; never truncate text; warn if 2 pages needed. |

---

## 3. Detailed Edge Cases & Safe Behaviours

### EC-01: Unreadable or Corrupted Documents
- **Scenario:** The user uploads a password-protected PDF, a corrupted `.pdf`/`.json` file, a completely blank page, a heavily blurred phone photo, or an unsupported format (e.g., `.docx` when unsupported).
- **Clinical Risk:** Attempting to run an LLM on empty or binary-corrupted text can trigger hallucinations or produce a blank care plan that misleads the caregiver.
- **Detection:**
  - File MIME/extension validation fails.
  - PDF reader raises an encryption or corruption exception.
  - Extracted character count is zero or consists only of non-printable/random symbols.
- **Safe System Behaviour:**
  - **Stop the pipeline before Stage 2** (do not invoke the LLM).
  - Do not generate any care plan, Fridge Sheet, or audio file.
  - Prompt the user with actionable next steps (e.g., *"We could not read this file. Please upload a clearer, well-lit photo, unlock the PDF, or paste the discharge text directly."*).

---

### EC-02: OCR Errors & Garbled Text
- **Scenario:** A scanned discharge summary has faded ink, crooked table columns, or handwriting overlay, causing OCR to misread `500 mg` as `50 mg`, `1 tab` as `7 tab`, or shift a medicine's frequency into the next row.
- **Clinical Risk:** Wrong dosage or frequency (10x overdose/underdose) is life-threatening.
- **Detection:**
  - OCR engine returns low character/word confidence below threshold on medication lines or numbers.
  - Regex/schema sanity checks detect impossible units, broken table alignment, or nonsensical tokens (e.g., `5OO mg` with letter `O`, `BDd`, `1x/d?`).
- **Safe System Behaviour:**
  - **Never silently "guess" a blurred digit or drug name.**
  - Mark affected fields with an `OCR Low-Confidence` warning badge in the Information Review view alongside a crop/snippet of the source text.
  - If critical numeric values (`dose_amount`, `frequency`) fail confidence checks, block clean Fridge Sheet export until the caregiver or clinician verifies or corrects the pasted text.

---

### EC-03: Missing Dosage, Frequency, or Duration
- **Scenario:** The discharge summary states `"Tab Atorvastatin HS"` (missing strength like `10 mg` or `20 mg` and duration) or `"Inj Insulin — continue"` (missing units and timing).
- **Clinical Risk:** Inventing a standard adult dose (e.g., assuming `10 mg`) or duration (`30 days`) can harm the patient.
- **Detection:** Pydantic intermediate schema check finds `dose_amount: null`, `dose_unit: null`, `frequency_code: null`, or `duration: null` in `medications[]`.
- **Safe System Behaviour:**
  - Keep the missing field strictly as `null` in JSON.
  - Render an explicit placeholder in the Care Plan and Fridge Sheet: **`Not specified in summary — Ask your doctor/pharmacist`** (and translated equivalent in the regional language).
  - In the 7-Day Timetable (stretch feature), omit automatic daily checkboxes for missing-frequency items and list them under `"Confirm Schedule with Doctor"`.
  - Verification passes *only* because the omission matches the source `null` (0 invented values).

---

### EC-04: Ambiguous or Unrecognized Medicine Names
- **Scenario:** The summary contains an unfamiliar abbreviation (`Tab PCM`, `Cap Omez-D` vs `Omez`, or a typo like `Metformn` / `Amoxcilin`) or an unclear brand name not found in the provided drug reference table.
- **Clinical Risk:** Auto-mapping an ambiguous name to the wrong medication (e.g., confusing similar-sounding drugs) can cause severe adverse drug events.
- **Detection:**
  - Deterministic drug reference table returns no exact match or returns multiple conflicting candidate matches.
  - Abbreviation is absent from the authoritative glossary.
- **Safe System Behaviour:**
  - **Preserve the exact source spelling** verbatim (do not silently substitute a different drug).
  - Flag the entry as **`Unrecognized / Ambiguous Name — Verify with Pharmacy Strip or Doctor`**.
  - Do not attach external drug descriptions or assumed food rules from unverified matches.

---

### EC-05: Conflicting Instructions in the Same Summary
- **Scenario:** The narrative hospital course states `"Stopped Tab Aspirin 75 mg due to gastritis"`, while the discharge medication table still lists `"Tab Aspirin 75 mg OD"`; or two sections list different doses (`Metformin 500 mg` vs `Metformin 1000 mg`) or contradictory diet advice (`"Low salt diet"` vs `"Normal diet"`).
- **Clinical Risk:** Picking one instruction arbitrarily could cause the patient to take a stopped medication or the wrong dose.
- **Detection:**
  - Post-extraction consistency check detects the same generic/brand drug appearing multiple times with different doses, frequencies, or an explicit `"stop"` / `"withhold"` note.
  - Contradictory rules detected in `diet_and_activity[]`.
- **Safe System Behaviour:**
  - **Do not merge or discard either statement.**
  - Display a prominent red **Conflict Alert** in the Information Review view and Care Plan, quoting both source lines side by side (e.g., *"Conflict detected for Aspirin 75 mg: Table lists 'Once daily', but notes say 'Stopped'. Do NOT start or stop without calling your doctor."*).
  - Flag the Fridge Sheet entry as **`CONFLICT — CONFIRM WITH DOCTOR`** so the patient does not rely on an unsafe auto-resolution.

---

### EC-06: Missing or Vague Follow-Up Dates
- **Scenario:** The discharge summary says `"Follow up in OPD"` (no date or timeframe), `"Review after 1 week"` (relative timeframe without exact calendar date), or `"Review SOS"` (only if needed), with missing doctor/department or pre-visit test details.
- **Clinical Risk:** Patients may miss critical post-discharge checks or assume a date that the hospital never scheduled.
- **Detection:** `follow_up[]` is empty, `date_or_timeframe` is `null`, or `date_or_timeframe` contains relative/conditional wording instead of a calendar date.
- **Safe System Behaviour:**
  - **Never calculate or invent a specific calendar date** unless an explicit discharge date and exact rule allow unambiguous framing—and even then, preserve the exact source wording (e.g., `"After 1 week (exact date not listed — call OPD to book)"`).
  - If `follow_up[]` is completely missing or `date_or_timeframe` is `null`, show: **`Follow-up date not listed in summary — Please contact the hospital clinic to confirm your next visit.`**

---

### EC-07: Translation Mismatches & Numeric/Entity Distortion
- **Scenario:** During Hindi/Marathi translation, the model drops a red flag, translates `"Twice a day"` as `"Once a day"`, converts `"500 mg"` to `"50 mg"`, omits `"Before breakfast"`, or alters a follow-up date (`12/05/2026` to `12/06/2026`).
- **Clinical Risk:** Regional-language patients rely entirely on the translated output; any drift breaks **Multilingual Parity** and causes medication errors.
- **Detection:**
  - Locked-entity validator checks that every English drug name, numeric dosage, unit, duration, and date from the intermediate JSON appears intact in the regional output.
  - Back-translation / entity-verification script checks frequency, food timing, and red-flag count parity between English and regional outputs.
- **Safe System Behaviour:**
  - Automatically retry translation (up to max retries) with explicit error feedback highlighting the dropped/altered entity.
  - If parity still fails after retries: **block** the regional Fridge Sheet download and regional TTS audio, display a **Translation Verification Failed** warning, and show only the verified English version (if English passed) with a clear notice.

---

### EC-08: Verification Failure After Retries (Hallucination or Omission)
- **Scenario:** Even after self-correction retries, the generated English care plan omits 1 of 8 medicines, alters a duration (`5 days` -> `7 days`), or inserts ungrounded advice (e.g., adding `"Take Tab Pan 40 on an empty stomach"` or `"Avoid spicy food"` when not in the source).
- **Clinical Risk:** Violates the core *Zero Hallucination, Zero Omission* guarantee.
- **Detection:** Stage 4 entity diff (`evaluate.py` logic) reports `< 100%` recall/precision or detects ungrounded clinical instructions not traceable to Stage 2 JSON.
- **Safe System Behaviour:**
  - **Block** final patient-facing Fridge Sheet PDF export and TTS audio generation.
  - Display a high-visibility red **Verification Failed — Do Not Use Without Clinical Review** banner.
  - Show the exact failed items in the Side-by-Side Audit View (e.g., *"Missing from output: Tab Clopidogrel 75 mg"* or *"Ungrounded addition detected: 'empty stomach'"*) so an engineer or clinician can inspect the failure safely.

---

### EC-09: Readability Score Above Class 8 Threshold (`FK Grade > 8.0`)
- **Scenario:** The English care plan scores Flesch-Kincaid Grade `9.4` because the discharge summary lists long multi-syllable drug names (e.g., *Amoxicillin-Clavulanate*, *Hydrochlorothiazide*) or complex medical symptom phrases.
- **Clinical Risk:** Over-simplifying a drug name to lower the readability score could make the medicine unrecognizable, while leaving prose overly dense hurts patient comprehension.
- **Detection:** `textstat` returns `flesch_kincaid_grade > 8.0`.
- **Safe System Behaviour:**
  - Trigger a readability-only rewrite pass that shortens sentences and simplifies non-clinical connecting words while **keeping all locked drug names, dosages, and dates untouched**.
  - Re-run UC-06 clinical verification immediately after simplification to ensure zero data loss.
  - If drug names alone keep the score slightly above `8.0`, preserve clinical accuracy first, display the exact grade on the Verification Banner with a **Readability Advisory**, and never alter medicine names to game the score.

---

### EC-10: Fridge Sheet Overflow Beyond Single Page
- **Scenario:** A complex cardiac or multi-morbidity patient has 10+ medications, multiple red flags, and detailed diet rules that do not fit on a single A4 portrait page at standard spacing.
- **Clinical Risk:** Truncating medicines or shrinking font below legible size ($\ge 11\text{pt}$) makes the Fridge Sheet unreadable or drops life-critical instructions.
- **Detection:** PDF renderer detects page count `> 1` or CSS overflow clipping.
- **Safe System Behaviour:**
  - **Never clip, hide, or silently drop any medication, warning sign, or follow-up.**
  - **Never shrink body text below legible minimum ($\ge 11\text{pt}$).**
  - First, apply a compact two-column medicine grid or condensed table padding to fit 1 page cleanly.
  - If content still exceeds 1 A4 page at $\ge 11\text{pt}$, inform the user (`Summary too long for 1 page at legible font size — exported as a safe 2-page Fridge Sheet`) rather than sacrificing completeness or readability.
