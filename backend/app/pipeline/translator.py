"""Clinical abbreviation expansion, Class-8 English simplification, and Hindi (Devanagari) translation helpers."""

from __future__ import annotations

import re
from typing import Optional

from backend.app.adapters.dataset_loader import load_glossary


# Ordered longest-first English plain-language simplifications for dense clinical phrases.
_EN_SIMPLIFICATIONS: list[tuple[str, str]] = [
    (r"\bSymptomatic cholelithiasis\b", "Gallbladder stones causing pain"),
    (r"\bLaparoscopic Cholecystectomy\b", "keyhole gallbladder removal surgery"),
    (r"\bAcute exacerbation of COPD\b", "Sudden flare-up of long-term lung breathing trouble (COPD)"),
    (r"\bUncontrolled T2DM\b", "High blood sugar (type 2 diabetes)"),
    (r"\bmild dehydration\b", "mild loss of body water"),
    (r"\bPrimigravida\b", "First-time mother"),
    (r"\bEmergency LSCS\b", "emergency C-section delivery"),
    (r"\bs/p\b", "after"),
    (r"\bpersistently\b", "that stays"),
    (r"\binability to keep fluids down\b", "you cannot keep water or liquids down"),
    (r"\binability to speak full sentences\b", "you cannot speak full sentences"),
    (r"\bstrenuous exercise\b", "hard exercise"),
    (r"\bchest pain, heaviness, tightness\b", "chest pain, heaviness, or tightness"),
    (r"\bunusual bleeding\b", "any unusual bleeding"),
    (r"\babdominal pain\b", "belly pain"),
    (r"\bsurgical stitches\b", "your surgery stitches"),
    (r"\bsurgical dressing\b", "your surgery bandage"),
    (r"\bcardiac\b", "heart"),
    (r"\bcardiologist\b", "heart doctor"),
    (r"\brepeatedly\b", "many times"),
    (r"\bpursed-lip breathing exercises\b", "slow breathing out through puckered lips"),
    (r"\bpace yourself during daily chores\b", "take breaks and do daily tasks slowly"),
    (r"\bblurred vision\b", "blurry eyesight"),
    (r"\bfoul-smelling vaginal discharge\b", "bad-smelling fluid from the birth canal"),
    (r"\bvaginal bleeding\b", "bleeding from the birth canal"),
    (r"\bunconsciousness\b", "passing out or not waking up"),
    (r"\bconfusion/drowsiness\b", "feeling confused or very sleepy"),
    (r"\bwheezing\b", "whistling breathing"),
    (r"\bsudden breathlessness\b", "sudden trouble breathing"),
    (r"\bbreathlessness\b", "trouble breathing"),
    (r"\bmaintain log\b", "write the numbers in a notebook"),
    (r"\bexcess\b", "too much"),
    (r"\blow-salt\b", "low salt"),
    (r"\blow-oil\b", "low oil"),
    (r"\blow-fat\b", "low fat"),
    (r"\blow-sugar\b", "low sugar"),
    (r"\bhigh-fiber\b", "high fiber"),
    (r"\bnon-spicy\b", "mild (not spicy)"),
    (r"\bprotein-rich\b", "protein-rich"),
    (r"\biron-rich\b", "iron-rich"),
    (r"\bheart-healthy\b", "heart-healthy"),
    (r"\bpostnatal\b", "after-delivery"),
    (r"\babdomen\b", "belly"),
]

# Phrase-level Hindi (Devanagari) medical & patient-care translations.
# Preserves numeric values, units, and English drug names so families can match medicine strips.
_HI_PHRASE_MAP: list[tuple[str, str]] = [
    # Diagnoses
    (r"Uncontrolled T2DM with mild dehydration and HTN\.?", "अनियंत्रित टाइप 2 डायबिटीज़ (शुगर की बीमारी), शरीर में हल्की पानी की कमी और हाई ब्लड प्रेशर।"),
    (r"Symptomatic cholelithiasis;\s*s/p Laparoscopic Cholecystectomy on (\d{2}/\d{2}/\d{4})\.?", r"पित्ताशय की पथरी; \1 को दूरबीन से पित्ताशय का ऑपरेशन (लैप्रोस्कोपिक कोलेसिस्टेक्टॉमी)।"),
    (r"ACS \(NSTEMI\),\s*CAD,\s*HTN\.?", "हल्का दिल का दौरा (ACS/NSTEMI), दिल की नसों का संकरा होना और हाई ब्लड प्रेशर।"),
    (r"Acute exacerbation of COPD\.?", "फेफड़ों की पुरानी सांस की बीमारी (COPD) का अचानक बढ़ना।"),
    (r"Primigravida,\s*s/p Emergency LSCS on (\d{2}/\d{2}/\d{4})\.\s*Healthy live baby\.?", r"पहली डिलीवरी, \1 को आपातकालीन सिज़ेरियन ऑपरेशन (LSCS)। स्वस्थ शिशु।"),

    # Special medication notes
    (r"rinse mouth with water after every use", "हर बार उपयोग के बाद पानी से कुल्ला करें"),
    (r"for sudden breathlessness or wheezing", "अचानक सांस फूलने या घरघराहट होने पर"),
    (r"for mild pain if needed", "हल्का दर्द होने पर ज़रूरत के अनुसार"),
    (r"do not take with tea or milk", "चाय या दूध के साथ न लें"),

    # Diet & activity bullets
    (r"Diabetic low-sugar,\s*high-fiber diet;\s*avoid sweets,\s*fruit juices,\s*and white rice excess\.?", "कम शुगर और अधिक फाइबर वाला भोजन लें; मिठाई, फलों का जूस और ज़्यादा सफेद चावल न खाएं।"),
    (r"Walk 20 minutes daily after dinner;\s*never skip meals after taking Glimepiride or Insulin\.?", "रात के खाने के बाद रोज़ 20 मिनट टहलें; Glimepiride या Insulin लेने के बाद खाना कभी न छोड़ें।"),
    (r"Check FBS and PPBS twice weekly at home and maintain log\.?", "घर पर सप्ताह में दो बार खाली पेट शुगर (FBS) और खाने के बाद की शुगर (PPBS) जांचें और लिखकर रखें।"),
    (r"Eat soft,\s*low-fat,\s*non-spicy home meals for 2 weeks;\s*drink 8 glasses of water daily\.?", "2 सप्ताह तक घर का बना नरम, कम तेल और बिना मिर्च-मसाले का खाना खाएं; रोज़ 8 गिलास पानी पिएं।"),
    (r"Keep surgical dressing clean and dry;\s*do not scrub wound while bathing for 5 days\.?", "सर्जरी की पट्टी को साफ और सूखा रखें; 5 दिनों तक नहाते समय घाव को रगड़ें नहीं।"),
    (r"Walk gently indoors;\s*avoid lifting weights over 3 kg or strenuous exercise for 4 weeks\.?", "घर के अंदर धीरे-धीरे टहलें; 4 सप्ताह तक 3 kg से ज़्यादा वजन न उठाएं और भारी व्यायाम न करें।"),
    (r"Low-salt \(less than 1 teaspoon daily\),\s*low-oil heart-healthy diet;\s*strictly no smoking or tobacco\.?", "कम नमक (दिन में 1 चम्मच से कम) और कम तेल वाला दिल के लिए स्वस्थ भोजन लें; धूम्रपान और तंबाकू बिल्कुल बंद रखें।"),
    (r"Rest for 1 week,\s*then short slow walks on flat ground;\s*avoid climbing stairs rapidly or heavy lifting\.?", "1 सप्ताह आराम करें, फिर समतल ज़मीन पर थोड़ी देर धीरे-धीरे टहलें; तेज़ी से सीढ़ियां चढ़ने और भारी वजन उठाने से बचें।"),
    (r"Do not stop Aspirin or Clopidogrel on your own without asking the cardiologist\.?", "दिल के डॉक्टर से पूछे बिना Aspirin या Clopidogrel अपने आप बंद न करें।"),
    (r"Drink warm fluids and eat small frequent protein-rich meals\.?", "गुनगुने तरल पदार्थ पिएं और थोड़ी-थोड़ी देर में प्रोटीन से भरपूर हल्का भोजन करें।"),
    (r"Strictly avoid smoke,\s*dust,\s*incense fumes,\s*and cold air exposure\.?", "धुआं, धूल, अगरबत्ती-धूप का धुआं और ठंडी हवा से पूरी तरह बचें।"),
    (r"Practice pursed-lip breathing exercises twice daily;\s*pace yourself during daily chores\.?", "दिन में दो बार होंठ गोल करके धीरे सांस छोड़ने का अभ्यास करें; रोज़मर्रा के काम आराम-आराम से करें।"),
    (r"Nutritious iron-rich and protein-rich home food \(dal,\s*green leafy vegetables,\s*milk,\s*eggs/sprouts\) and 3 liters of water daily for breastfeeding\.?", "स्तनपान के लिए घर का पौष्टिक, आयरन और प्रोटीन युक्त भोजन (दाल, हरी पत्तेदार सब्ज़ियां, दूध, अंडे/अंकुरित अनाज) लें और रोज़ 3 liters पानी पिएं।"),
    (r"Keep C-section wound dry and clean;\s*support abdomen with a pillow when coughing or getting up\.?", "सिज़ेरियन घाव को सूखा और साफ रखें; खांसते या उठते समय पेट पर तकिया लगाकर सहारा दें।"),
    (r"Short walks around the room;\s*avoid heavy lifting or climbing stairs repeatedly for 6 weeks\.?", "कमरे में थोड़ी-थोड़ी देर टहलें; 6 सप्ताह तक भारी वजन उठाने या बार-बार सीढ़ियां चढ़ने से बचें।"),

    # Warning signs
    (r"Blood sugar below 70 mg/dL with sweating,\s*shaking,\s*dizziness,\s*or confusion\.?", "ब्लड शुगर 70 mg/dL से कम होना और साथ में पसीना आना, कंपकंपी, चक्कर आना या घबराहट/भ्रम होना।"),
    (r"Blood sugar persistently above 300 mg/dL with vomiting,\s*fast breathing,\s*or extreme thirst\.?", "ब्लड शुगर लगातार 300 mg/dL से ऊपर रहना और साथ में उल्टी, तेज़ सांस चलना या बहुत ज़्यादा प्यास लगना।"),
    (r"Unconsciousness or inability to keep fluids down\.?", "बेहोशी आना या पानी/तरल पदार्थ भी पेट में न टिक पाना।"),
    (r"Fever above 100\.4 F \(38 C\) or chills\.?", "100.4 F (38 C) से ज़्यादा बुखार या ठंड लगकर कंपकंपी आना।"),
    (r"Increasing belly pain,\s*repeated vomiting,\s*or yellowing of eyes\.?", "पेट दर्द बढ़ना, बार-बार उल्टी होना या आंखों का पीला पड़ना।"),
    (r"Redness,\s*swelling,\s*pus,\s*or bleeding from surgical stitches\.?", "सर्जरी के टांकों में लालिमा, सूजन, मवाद (पस) या खून आना।"),
    (r"Chest pain,\s*heaviness,\s*tightness,\s*or pain spreading to arm,\s*jaw,\s*or back\.?", "सीने में दर्द, भारीपन, जकड़न या बांह, जबड़े अथवा पीठ तक दर्द फैलना।"),
    (r"Sudden SOB,\s*cold sweats,\s*fainting,\s*or very slow pulse\.?", "अचानक सांस फूलना, ठंडा पसीना आना, बेहोशी या नब्ज़ बहुत धीमी चलना।"),
    (r"Black stools,\s*blood in vomit,\s*or unusual bleeding\.?", "काला मल आना, उल्टी में खून आना या शरीर से असामान्य रक्तस्राव होना।"),
    (r"Severe SOB at rest or inability to speak full sentences\.?", "आराम की स्थिति में भी तेज़ सांस फूलना या पूरे वाक्य न बोल पाना।"),
    (r"Bluish lips or fingernails,\s*high fever,\s*or confusion/drowsiness\.?", "होंठ या नाखून नीले पड़ना, तेज़ बुखार, भ्रम या बहुत अधिक नींद/सुस्ती आना।"),
    (r"Rescue inhaler \(Asthalin\) does not relieve breathlessness within 15 minutes\.?", "रिलीफ इन्हेलर (Asthalin) लेने के 15 minutes के अंदर सांस फूलने में आराम न मिलना।"),
    (r"High fever above 100\.4 F or foul-smelling vaginal discharge\.?", "100.4 F से ज़्यादा तेज़ बुखार या बदबूदार योनि स्राव होना।"),
    (r"Heavy vaginal bleeding soaking more than 1 pad per hour or passing large clots\.?", "तेज़ रक्तस्राव जिसमें 1 घंटे में 1 से ज़्यादा पैड भीग जाए या बड़े थक्के निकलें।"),
    (r"Severe abdominal pain,\s*wound redness/pus,\s*severe headache,\s*blurred vision,\s*or painful swollen leg\.?", "तेज़ पेट दर्द, घाव में लालिमा या मवाद, तेज़ सिरदर्द, धुंधला दिखना या पैर में दर्द व सूजन।"),

    # Follow-up instructions
    (r"with FBS,\s*PPBS,\s*and HbA1c reports\.?", "खाली पेट शुगर (FBS), खाने के बाद की शुगर (PPBS) और HbA1c की रिपोर्ट साथ लेकर जाएं।"),
    (r"for stitch check and dressing removal", "टांकों की जांच और पट्टी हटवाने के लिए"),
    (r"with ECG and lipid profile\.?", "ECG और लिपिड प्रोफाइल (कोलेस्ट्रॉल जांच) की रिपोर्ट साथ लेकर जाएं।"),
    (r"\(bring all inhalers to check technique\)", "(इन्हेलर लेने का सही तरीका जांचने के लिए अपने सभी इन्हेलर साथ ले जाएं)"),
    (r"for wound check and baby weight review\.?", "घाव की जांच और शिशु के वजन की जांच के लिए।"),
]

# General fallback word/term replacements for unseen clinical texts in Hindi.
_HI_TERM_FALLBACKS: list[tuple[str, str]] = [
    (r"\bblood sugar\b", "ब्लड शुगर"),
    (r"\bblood pressure\b", "ब्लड प्रेशर"),
    (r"\bhigh fever\b", "तेज़ बुखार"),
    (r"\bfever\b", "बुखार"),
    (r"\bchest pain\b", "सीने में दर्द"),
    (r"\bvomiting\b", "उल्टी"),
    (r"\bbleeding\b", "रक्तस्राव"),
    (r"\bswelling\b", "सूजन"),
    (r"\bredness\b", "लालिमा"),
    (r"\bshortness of breath\b", "सांस फूलना"),
    (r"\bdizziness\b", "चक्कर आना"),
    (r"\bfainting\b", "बेहोशी"),
    (r"\bwound\b", "घाव"),
    (r"\bstitches\b", "टांके"),
    (r"\bdrink\b", "पिएं"),
    (r"\bwater\b", "पानी"),
    (r"\bdaily\b", "रोज़ाना"),
    (r"\bavoid\b", "से बचें"),
    (r"\brest\b", "आराम करें"),
    (r"\bwalk\b", "टहलें"),
    (r"\bmedicine\b", "दवा"),
    (r"\bdays\b", "दिन"),
    (r"\bweeks\b", "सप्ताह"),
    (r"\bhours\b", "घंटे"),
    (r"\bminutes\b", "मिनट"),
]


def expand_clinical_terms_en(text: str) -> str:
    """Replace dense clinical abbreviations & jargon with Class-8 English."""
    if not text:
        return ""
    result = text.strip()
    for pattern, replacement in _EN_SIMPLIFICATIONS:
        result = re.sub(pattern, replacement, result, flags=re.IGNORECASE)

    glossary = load_glossary()
    clinical_terms: dict[str, dict[str, str]] = glossary.get("clinical_terms", {})
    # Replace standalone clinical abbreviations when not already explained in parens
    for abbr, info in sorted(clinical_terms.items(), key=lambda kv: -len(kv[0])):
        en_val = info.get("en", "")
        if not en_val:
            continue
        escaped = re.escape(abbr)
        # Skip if already inside "(...)" explanation right next to it
        pattern = rf"\b{escaped}\b(?!\s*\))"
        if abbr.upper() in {"OPD"}:
            result = re.sub(pattern, f"{abbr} ({en_val})", result)
        elif abbr.upper() in {"FBS", "PPBS", "HBA1C", "ECG", "COPD", "ACS", "NSTEMI", "LSCS", "T2DM"}:
            # Keep abbreviation for fidelity if useful, with plain meaning
            if en_val.lower() not in result.lower():
                result = re.sub(pattern, f"{en_val} ({abbr})", result)
        else:
            if en_val.lower() not in result.lower():
                result = re.sub(pattern, en_val, result)

    result = re.sub(r"\s{2,}", " ", result).strip()
    if result and result[-1] not in ".!?":
        result += "."
    return result


def translate_clinical_text_hi(text: str) -> str:
    """Translate clinical bullet, diagnosis, or note into Devanagari Hindi while preserving drug names & numbers."""
    if not text:
        return ""
    cleaned = text.strip()
    for pattern, replacement in _HI_PHRASE_MAP:
        if re.search(pattern, cleaned, flags=re.IGNORECASE):
            translated = re.sub(pattern, replacement, cleaned, flags=re.IGNORECASE).strip()
            return translated

    # Fallback: expand glossary clinical terms + basic clinical terms into Devanagari
    result = cleaned
    glossary = load_glossary()
    clinical_terms: dict[str, dict[str, str]] = glossary.get("clinical_terms", {})
    for abbr, info in sorted(clinical_terms.items(), key=lambda kv: -len(kv[0])):
        hi_val = info.get("hi", "")
        if hi_val:
            result = re.sub(rf"\b{re.escape(abbr)}\b", f"{hi_val} ({abbr})", result)

    for pattern, replacement in _HI_TERM_FALLBACKS:
        result = re.sub(pattern, replacement, result, flags=re.IGNORECASE)

    result = re.sub(r"\s{2,}", " ", result).strip()
    return result


def duration_to_en_hi(days: Optional[int], raw_tail: str = "") -> tuple[str, str]:
    """Return plain English and Hindi duration strings."""
    if days is not None:
        day_word_en = "day" if days == 1 else "days"
        return f"for {days} {day_word_en}", f"{days} दिनों तक"
    tail_lower = raw_tail.lower()
    if "sos" in tail_lower or "prn" in tail_lower or "needed" in tail_lower:
        return "only when needed", "केवल ज़रूरत पड़ने पर"
    if "lifelong" in tail_lower or "continue" in tail_lower:
        return "as long as your doctor advises", "डॉक्टर की सलाह तक लगातार"
    return "as directed by your doctor", "डॉक्टर के निर्देश अनुसार"


def normalize_ws(text: str) -> str:
    """Collapse whitespace for resilient span comparisons."""
    return re.sub(r"\s+", " ", text).strip()
