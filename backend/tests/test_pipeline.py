"""Comprehensive unit, faithfulness, adversarial, and API tests for MediSaral HC-02."""

from __future__ import annotations

import json
from pathlib import Path

from fastapi.testclient import TestClient

from backend.app.adapters.dataset_loader import load_samples
from backend.app.main import app
from backend.app.pipeline.orchestrator import evaluate_dataset, generate_care_plan
from backend.app.pipeline.verifier import verify_faithfulness

client = TestClient(app)


def test_all_five_samples_positive_recall_and_readability() -> None:
    samples = load_samples()
    assert len(samples) == 5
    report = evaluate_dataset(samples, use_llm=False)
    assert report.total_cases == 5
    assert report.pass_rate == 1.0
    assert report.avg_faithfulness_score == 100.0
    assert report.avg_medication_recall == 1.0
    assert report.avg_dose_accuracy == 1.0
    assert report.avg_frequency_accuracy == 1.0
    assert report.avg_followup_accuracy == 1.0
    assert report.total_hallucinations == 0
    assert report.readability_pass_rate == 1.0
    for item in report.results:
        assert item.readability.fk_grade_en <= 8.0
        assert item.faithfulness.passed is True


def test_same_drug_multiple_doses_distinguished() -> None:
    samples = {s["id"]: s for s in load_samples()}
    plan = generate_care_plan(samples["postop-02"]["summary_text"], "postop-02", use_llm=False)
    paracetamol_meds = [m for m in plan.extracted.medications if "paracetamol" in m.generic_name.lower()]
    assert len(paracetamol_meds) == 2
    assert {(m.dose, m.frequency_code) for m in paracetamol_meds} == {
        ("650", "TDS"),
        ("500", "SOS"),
    }
    assert any("Paracetamol" in e.name and "500 mg" in e.dose_display for e in plan.timetable.sos_medications)
    assert plan.faithfulness.passed is True


def test_prednisolone_taper_schedule_across_days() -> None:
    samples = {s["id"]: s for s in load_samples()}
    plan = generate_care_plan(samples["respiratory-04"]["summary_text"], "respiratory-04", use_llm=False)
    pred_steps = [m for m in plan.extracted.medications if "prednisolone" in m.generic_name.lower()]
    assert len(pred_steps) == 2
    assert (pred_steps[0].dose, pred_steps[0].start_day, pred_steps[0].end_day) == ("40", 1, 3)
    assert (pred_steps[1].dose, pred_steps[1].start_day, pred_steps[1].end_day) == ("20", 4, 6)

    # Verify 7-day timetable accurately reflects taper
    day1_morning = [e.dose_display for e in plan.timetable.days[0].slots["Morning"] if "Prednisolone" in e.name]
    day4_morning = [e.dose_display for e in plan.timetable.days[3].slots["Morning"] if "Prednisolone" in e.name]
    day7_morning = [e.dose_display for e in plan.timetable.days[6].slots["Morning"] if "Prednisolone" in e.name]
    assert day1_morning == ["40 mg"]
    assert day4_morning == ["20 mg"]
    assert day7_morning == []


def test_span_grounding_on_all_extracted_items() -> None:
    for sample in load_samples():
        src = sample["summary_text"]
        plan = generate_care_plan(src, sample["id"], use_llm=False)
        for m in plan.extracted.medications:
            assert m.source_span in src
        for fu in plan.extracted.follow_ups:
            assert fu.source_span in src
        for b in plan.warning_signs + plan.diet_guidance + plan.activity_guidance:
            assert b.source_span in src


def test_adversarial_dropped_med_detected_en_and_hi() -> None:
    sample = load_samples()[0]
    plan = generate_care_plan(sample["summary_text"], sample["id"], use_llm=False)

    # Drop Metformin line in English
    tampered_en = "\n".join(line for line in plan.care_plan_text_en.splitlines() if "Metformin" not in line)
    rep_en = verify_faithfulness(sample["summary_text"], plan.extracted, tampered_en, plan.care_plan_text_hi)
    assert rep_en.passed is False
    assert any(i.code == "DROPPED_MED_EN" for i in rep_en.issues)

    # Drop Metformin line in Hindi
    tampered_hi = "\n".join(line for line in plan.care_plan_text_hi.splitlines() if "Metformin" not in line)
    rep_hi = verify_faithfulness(sample["summary_text"], plan.extracted, plan.care_plan_text_en, tampered_hi)
    assert rep_hi.passed is False
    assert any(i.code == "DROPPED_MED_HI" for i in rep_hi.issues)


def test_adversarial_altered_dose_detected() -> None:
    sample = load_samples()[0]
    plan = generate_care_plan(sample["summary_text"], sample["id"], use_llm=False)

    tampered_en = plan.care_plan_text_en.replace("Metformin (Glycomet) 500 mg", "Metformin (Glycomet) 850 mg")
    tampered_hi = plan.care_plan_text_hi.replace("Metformin (Glycomet) 500 mg", "Metformin (Glycomet) 850 mg")
    rep = verify_faithfulness(sample["summary_text"], plan.extracted, tampered_en, tampered_hi)
    assert rep.passed is False
    codes = {i.code for i in rep.issues}
    assert "ALTERED_DOSE_EN" in codes
    assert "ALTERED_DOSE_HI" in codes
    assert "INVENTED_DOSE" in codes


def test_adversarial_altered_frequency_detected() -> None:
    sample = load_samples()[0]
    plan = generate_care_plan(sample["summary_text"], sample["id"], use_llm=False)

    # Metformin is BD ("twice a day (morning and night)" / "दिन में दो बार (सुबह और रात)")
    tampered_en = plan.care_plan_text_en.replace("twice a day (morning and night)", "once a day")
    tampered_hi = plan.care_plan_text_hi.replace("दिन में दो बार (सुबह और रात)", "दिन में एक बार")
    rep = verify_faithfulness(sample["summary_text"], plan.extracted, tampered_en, tampered_hi)
    assert rep.passed is False
    codes = {i.code for i in rep.issues}
    assert "ALTERED_FREQ_EN" in codes
    assert "ALTERED_FREQ_HI" in codes


def test_adversarial_missing_followup_date_detected() -> None:
    sample = load_samples()[0]
    plan = generate_care_plan(sample["summary_text"], sample["id"], use_llm=False)

    tampered_en = plan.care_plan_text_en.replace("09/12/2026", "next week")
    tampered_hi = plan.care_plan_text_hi.replace("09/12/2026", "अगले सप्ताह")
    rep = verify_faithfulness(sample["summary_text"], plan.extracted, tampered_en, tampered_hi)
    assert rep.passed is False
    codes = {i.code for i in rep.issues}
    assert "MISSING_FOLLOWUP_DATE_EN" in codes
    assert "MISSING_FOLLOWUP_DATE_HI" in codes


def test_adversarial_hallucinated_medication_and_ungrounded_span_detected() -> None:
    sample = load_samples()[0]
    plan = generate_care_plan(sample["summary_text"], sample["id"], use_llm=False)

    hallucinated_en = plan.care_plan_text_en + "\n5. Take Atorvastatin 40 mg once at bedtime."
    bad_extracted = plan.extracted.model_copy(deep=True)
    bad_extracted.medications[0].source_span = "NONEXISTENT FABRICATED SPAN"

    rep = verify_faithfulness(sample["summary_text"], bad_extracted, hallucinated_en, plan.care_plan_text_hi)
    assert rep.passed is False
    assert rep.hallucination_count >= 2
    codes = {i.code for i in rep.issues}
    assert "INVENTED_MEDICATION" in codes
    assert "UNGROUNDED_MED_SPAN" in codes


def test_fastapi_endpoints() -> None:
    health = client.get("/api/health")
    assert health.status_code == 200
    assert health.json()["offline_mode_ready"] is True

    samples_res = client.get("/api/samples")
    assert samples_res.status_code == 200
    samples_data = samples_res.json()
    assert samples_data["count"] == 5

    gen_res = client.post(
        "/api/generate",
        json={"summary_text": samples_data["samples"][0]["summary_text"], "summary_id": "diabetes-01", "use_llm": False},
    )
    assert gen_res.status_code == 200
    gen_body = gen_res.json()
    assert gen_body["faithfulness"]["passed"] is True
    assert gen_body["readability"]["target_grade_met"] is True

    upload_res = client.post(
        "/api/upload",
        files={"file": ("note.txt", samples_data["samples"][2]["summary_text"].encode("utf-8"), "text/plain")},
        data={"use_llm": "false"},
    )
    assert upload_res.status_code == 200
    assert upload_res.json()["faithfulness"]["passed"] is True

    eval_res = client.post("/api/evaluate")
    assert eval_res.status_code == 200
    assert eval_res.json()["pass_rate"] == 1.0


def test_dataset_loader_supports_jsonl_and_csv(tmp_path: Path) -> None:
    samples = load_samples()
    jsonl_path = tmp_path / "cases.jsonl"
    jsonl_path.write_text("\n".join(json.dumps(s) for s in samples[:2]), encoding="utf-8")
    loaded_jsonl = load_samples(jsonl_path)
    assert len(loaded_jsonl) == 2
    assert loaded_jsonl[0]["id"] == samples[0]["id"]

    csv_path = tmp_path / "cases.csv"
    csv_path.write_text(
        'case_id,category,diagnosis,text\ncase-99,General,Fever,"DISCHARGE SUMMARY\nDISCHARGE MEDICATIONS:\n1. Tab. Paracetamol 500 mg PO SOS"\n',
        encoding="utf-8",
    )
    loaded_csv = load_samples(csv_path)
    assert len(loaded_csv) == 1
    assert loaded_csv[0]["id"] == "case-99"
