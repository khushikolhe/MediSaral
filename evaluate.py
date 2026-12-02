"""Root batch CLI evaluation harness sharing the exact pipeline verifier & readability logic."""

from __future__ import annotations

import argparse
import json
from pathlib import Path

from backend.app.adapters.dataset_loader import load_samples
from backend.app.pipeline.orchestrator import evaluate_dataset


def main() -> int:
    parser = argparse.ArgumentParser(description="MediSaral HC-02 Batch Evaluation Harness")
    parser.add_argument("--input", default="data/samples.json", help="Path to JSON, JSONL, or CSV dataset")
    parser.add_argument("--out", default="reports/eval_report.json", help="Output JSON report path")
    parser.add_argument("--limit", type=int, default=0, help="Optional max records to evaluate (0 = all)")
    parser.add_argument("--use-llm", action="store_true", help="Enable optional Gemini refinement if GEMINI_API_KEY is set")
    args = parser.parse_args()

    input_path = Path(args.input)
    records = load_samples(input_path)
    if args.limit > 0:
        records = records[: args.limit]

    report = evaluate_dataset(records, use_llm=args.use_llm)

    out_path = Path(args.out)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(report.model_dump_json(indent=2), encoding="utf-8")

    print("=== MediSaral HC-02 Batch Evaluation ===")
    print(f"Cases evaluated       : {report.total_cases}")
    print(f"Faithfulness pass rate: {report.pass_rate * 100:.1f}%")
    print(f"Avg faithfulness score: {report.avg_faithfulness_score:.2f} / 100")
    print(f"  English score       : {report.avg_english_score:.2f}")
    print(f"  Hindi score         : {report.avg_hindi_score:.2f}")
    print(f"Medication recall     : {report.avg_medication_recall * 100:.1f}%")
    print(f"Dose accuracy         : {report.avg_dose_accuracy * 100:.1f}%")
    print(f"Frequency accuracy    : {report.avg_frequency_accuracy * 100:.1f}%")
    print(f"Follow-up accuracy    : {report.avg_followup_accuracy * 100:.1f}%")
    print(f"Total hallucinations  : {report.total_hallucinations}")
    print(f"Avg English FKGL      : {report.avg_fk_grade_en:.2f} (target <= 8.0)")
    print(f"Readability pass rate : {report.readability_pass_rate * 100:.1f}%")
    print(f"Report written to     : {out_path}")

    for item in report.results:
        status = "PASS" if item.faithfulness.passed else "FAIL"
        grade_ok = "OK" if item.readability.target_grade_met else "HIGH"
        print(
            f"  [{status}] {item.id:<15} | Faithfulness={item.faithfulness.score:5.1f} "
            f"| FKGL={item.readability.fk_grade_en:4.2f} ({grade_ok}) "
            f"| Meds={item.med_count} | F/U={item.followup_count}"
        )
        for issue in item.faithfulness.issues:
            print(f"      - [{issue.severity}] {issue.code} ({issue.language}): {issue.message}")

    return 0 if report.pass_rate == 1.0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
