"""FastAPI server for MediSaral (HC-02)."""

from __future__ import annotations

import io
import os
import sys
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, Response

# Allow launching via `uvicorn app.main:app` from backend/ as well as repo root.
ROOT_DIR = Path(__file__).resolve().parents[2]
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from backend.app.adapters.dataset_loader import load_samples
from backend.app.pipeline.audio import synthesize_speech_mp3
from backend.app.pipeline.orchestrator import evaluate_dataset, generate_care_plan
from backend.app.pipeline.schemas import (
    AudioRequest,
    BatchEvaluationResponse,
    CarePlanResponse,
    GenerateRequest,
)

app = FastAPI(
    title="MediSaral HC-02 API",
    description="Discharge Summary to Patient-Understandable Care Plan (English & Hindi)",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health_check() -> dict[str, object]:
    gemini_enabled = bool(os.getenv("GEMINI_API_KEY", "").strip())
    return {
        "status": "ok",
        "service": "medisaral-hc02",
        "gemini_configured": gemini_enabled,
        "offline_mode_ready": True,
    }


@app.get("/api/samples")
def get_samples() -> dict[str, object]:
    samples = load_samples()
    return {"count": len(samples), "samples": samples}


@app.post("/api/generate", response_model=CarePlanResponse)
def generate_endpoint(req: GenerateRequest) -> CarePlanResponse:
    return generate_care_plan(
        summary_text=req.summary_text,
        summary_id=req.summary_id,
        use_llm=req.use_llm,
    )


def _extract_text_from_pdf(raw_bytes: bytes) -> str:
    from pypdf import PdfReader

    reader = PdfReader(io.BytesIO(raw_bytes))
    pages = [page.extract_text() or "" for page in reader.pages]
    return "\n".join(p.strip() for p in pages if p.strip()).strip()


def _extract_text_from_image_gemini(raw_bytes: bytes, mime_type: str) -> str:
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        raise HTTPException(
            status_code=400,
            detail="Image OCR requires GEMINI_API_KEY to be set. For offline mode, upload a .txt or text .pdf file, or paste the summary text.",
        )
    from google import genai
    from google.genai import types

    client = genai.Client(api_key=api_key)
    response = client.models.generate_content(
        model="gemini-2.5-flash",
        contents=[
            types.Part.from_bytes(data=raw_bytes, mime_type=mime_type),
            "Transcribe this hospital discharge summary verbatim in plain text. Preserve all headings, drug names, doses, frequencies, durations, warnings, and follow-up dates exactly.",
        ],
    )
    return (response.text or "").strip()


@app.post("/api/upload", response_model=CarePlanResponse)
async def upload_summary(
    file: UploadFile = File(...),
    use_llm: bool = Form(True),
) -> CarePlanResponse:
    raw_bytes = await file.read()
    filename = (file.filename or "upload.txt").lower()

    if filename.endswith(".txt") or filename.endswith(".md") or filename.endswith(".csv"):
        extracted_text = raw_bytes.decode("utf-8", errors="replace").strip()
    elif filename.endswith(".pdf"):
        extracted_text = _extract_text_from_pdf(raw_bytes)
        if not extracted_text:
            raise HTTPException(
                status_code=422,
                detail="Could not extract selectable text from this PDF. If it is a scanned PDF, please paste the text or upload an image with GEMINI_API_KEY configured.",
            )
    elif filename.endswith((".png", ".jpg", ".jpeg", ".webp")):
        mime = file.content_type or "image/png"
        extracted_text = _extract_text_from_image_gemini(raw_bytes, mime)
    else:
        raise HTTPException(
            status_code=400,
            detail="Unsupported file format. Upload .txt, .pdf, .png, .jpg, or .webp.",
        )

    if len(extracted_text) < 10:
        raise HTTPException(status_code=422, detail="Uploaded file did not contain enough discharge summary text.")

    return generate_care_plan(
        summary_text=extracted_text,
        summary_id=Path(file.filename or "upload").stem,
        use_llm=use_llm,
    )


@app.post("/api/audio")
async def generate_audio(req: AudioRequest) -> Response:
    audio_bytes, engine, error_msg = await synthesize_speech_mp3(req.text, req.language)
    if audio_bytes:
        return Response(
            content=audio_bytes,
            media_type="audio/mpeg",
            headers={"X-Audio-Engine": engine},
        )
    return JSONResponse(
        status_code=200,
        content={
            "fallback": "browser_tts",
            "engine": engine,
            "language": req.language,
            "text": req.text,
            "detail": error_msg,
        },
    )


@app.post("/api/evaluate", response_model=BatchEvaluationResponse)
def evaluate_endpoint(
    dataset_path: Optional[str] = None,
    limit: Optional[int] = None,
    use_llm: bool = False,
) -> BatchEvaluationResponse:
    target = Path(dataset_path) if dataset_path else None
    if target and not target.is_absolute():
        target = ROOT_DIR / target
    records = load_samples(target)
    if limit is not None and limit > 0:
        records = records[:limit]
    return evaluate_dataset(records, use_llm=use_llm)
