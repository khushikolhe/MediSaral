"""English (FKGL / Flesch Ease) and Hindi (Devanagari akshara) readability metrics."""

from __future__ import annotations

import re

from backend.app.pipeline.schemas import ReadabilityReport


_ABBR_DOT_RE = re.compile(r"\b(?:Dr|Mr|Mrs|Ms|Tab|Cap|Inj|Inh|Syp|Oint|No|vs)\.", re.IGNORECASE)


def _count_syllables_en(word: str) -> int:
    """Heuristic English syllable counter calibrated for plain medical instructions."""
    clean = re.sub(r"[^a-zA-Z]", "", word).lower()
    if not clean:
        # Pure numbers or unit symbols like "500" or "mg"
        return 1
    if len(clean) <= 3:
        return 1
    # Remove trailing silent e (except "-le" preceded by a consonant)
    if clean.endswith("e") and not (clean.endswith("le") and len(clean) > 2 and clean[-3] not in "aeiouy"):
        clean = clean[:-1]
    groups = re.findall(r"[aeiouy]+", clean)
    count = len(groups)
    return max(1, count)


def _split_sentences_en(text: str) -> list[str]:
    safe = _ABBR_DOT_RE.sub(lambda m: m.group(0)[:-1] + "<DOT>", text)
    # Protect decimal numbers like 100.4 or 0.5
    safe = re.sub(r"(\d)\.(\d)", r"\1<DOT>\2", safe)
    # Protect numbered list prefixes like "1. "
    safe = re.sub(r"(?m)^\s*(\d+)\.\s+", r"\1) ", safe)
    parts = re.split(r"[.!?\n]+", safe)
    return [p.replace("<DOT>", ".").strip() for p in parts if re.search(r"[a-zA-Z0-9]", p)]


def _count_devanagari_aksharas(word: str) -> int:
    """Count Devanagari syllable-like akshara units in a word."""
    # Consonants/vowels: \u0904-\u0939, \u0958-\u0961; Virama: \u094D
    # Remove matras/modifiers when counting base akshara heads, subtract virama-joined conjuncts
    bases = re.findall(r"[\u0904-\u0939\u0958-\u0961]", word)
    viramas = len(re.findall(r"\u094D", word))
    if bases:
        return max(1, len(bases) - viramas)
    latin_syllables = _count_syllables_en(word)
    return latin_syllables


def score_readability(text_en: str, text_hi: str) -> ReadabilityReport:
    """Compute English FKGL / Flesch Reading Ease and Hindi readability metrics."""
    sentences_en = _split_sentences_en(text_en)
    words_en = re.findall(r"[A-Za-z0-9]+(?:[-'/][A-Za-z0-9]+)*", text_en)
    word_count_en = len(words_en)
    sent_count_en = max(1, len(sentences_en))

    if word_count_en == 0:
        avg_sent_len_en = 0.0
        fk_grade_en = 0.0
        flesch_ease_en = 100.0
    else:
        syllables_en = sum(_count_syllables_en(w) for w in words_en)
        avg_sent_len_en = word_count_en / sent_count_en
        avg_syll_per_word = syllables_en / word_count_en
        fk_grade_en = max(0.0, 0.39 * avg_sent_len_en + 11.8 * avg_syll_per_word - 15.59)
        flesch_ease_en = 206.835 - 1.015 * avg_sent_len_en - 84.6 * avg_syll_per_word

    # Hindi readability
    safe_hi = re.sub(r"(\d)\.(\d)", r"\1<DOT>\2", text_hi)
    safe_hi = re.sub(r"(?m)^\s*(\d+)\.\s+", r"\1) ", safe_hi)
    sentences_hi = [s.strip() for s in re.split(r"[।.!?\n]+", safe_hi) if s.strip()]
    words_hi = re.findall(r"[\u0900-\u097FA-Za-z0-9]+(?:[-'/][\u0900-\u097FA-Za-z0-9]+)*", text_hi)
    word_count_hi = len(words_hi)
    sent_count_hi = max(1, len(sentences_hi))

    if word_count_hi == 0:
        avg_sent_len_hi = 0.0
        akshara_per_word_hi = 0.0
    else:
        avg_sent_len_hi = word_count_hi / sent_count_hi
        total_aksharas = sum(_count_devanagari_aksharas(w) for w in words_hi)
        akshara_per_word_hi = total_aksharas / word_count_hi

    fk_rounded = round(fk_grade_en, 2)
    return ReadabilityReport(
        fk_grade_en=fk_rounded,
        flesch_ease_en=round(flesch_ease_en, 2),
        avg_sentence_len_en=round(avg_sent_len_en, 2),
        word_count_en=word_count_en,
        target_grade_met=fk_rounded <= 8.0,
        avg_sentence_len_hi=round(avg_sent_len_hi, 2),
        akshara_per_word_hi=round(akshara_per_word_hi, 2),
        word_count_hi=word_count_hi,
    )
