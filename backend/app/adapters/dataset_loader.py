"""Modular dataset and reference loader supporting fixtures and dropped-in official files."""

from __future__ import annotations

import csv
import json
from functools import lru_cache
from pathlib import Path
from typing import Any


ROOT_DIR = Path(__file__).resolve().parents[3]
DATA_DIR = ROOT_DIR / "data"


@lru_cache(maxsize=1)
def load_glossary() -> dict[str, Any]:
    path = DATA_DIR / "glossary.json"
    with path.open("r", encoding="utf-8") as f:
        return json.load(f)


@lru_cache(maxsize=1)
def load_drug_reference() -> list[dict[str, Any]]:
    path = DATA_DIR / "drug_reference.json"
    with path.open("r", encoding="utf-8") as f:
        return json.load(f)


def load_samples(path: Path | None = None) -> list[dict[str, Any]]:
    """Load discharge summaries from JSON, JSONL, or CSV."""
    target = path or (DATA_DIR / "samples.json")
    if not target.exists():
        raise FileNotFoundError(f"Dataset file not found: {target}")

    suffix = target.suffix.lower()
    if suffix == ".json":
        with target.open("r", encoding="utf-8") as f:
            data = json.load(f)
        if isinstance(data, dict) and "records" in data:
            return [_normalize_record(r, idx) for idx, r in enumerate(data["records"])]
        if isinstance(data, list):
            return [_normalize_record(r, idx) for idx, r in enumerate(data)]
        raise ValueError(f"Unsupported JSON dataset structure in {target}")

    if suffix == ".jsonl":
        records = []
        with target.open("r", encoding="utf-8") as f:
            for idx, line in enumerate(f):
                line = line.strip()
                if line:
                    records.append(_normalize_record(json.loads(line), idx))
        return records

    if suffix == ".csv":
        records = []
        with target.open("r", encoding="utf-8-sig", newline="") as f:
            reader = csv.DictReader(f)
            for idx, row in enumerate(reader):
                records.append(_normalize_record(dict(row), idx))
        return records

    raise ValueError(f"Unsupported dataset format: {suffix}")


def _normalize_record(row: dict[str, Any], idx: int) -> dict[str, Any]:
    """Adapt diverse hackathon dataset column names to MediSaral's internal shape."""
    summary_text = (
        row.get("summary_text")
        or row.get("discharge_summary")
        or row.get("source_text")
        or row.get("text")
        or row.get("input")
        or ""
    )
    return {
        "id": str(row.get("id") or row.get("case_id") or f"case-{idx + 1:04d}"),
        "condition": str(row.get("condition") or row.get("category") or "General"),
        "title": str(row.get("title") or row.get("diagnosis") or f"Discharge Case {idx + 1}"),
        "patient_label": str(row.get("patient_label") or row.get("patient") or "Patient"),
        "summary_text": summary_text,
        "gold_summary": row.get("gold_summary") or row.get("reference") or row.get("target"),
    }
