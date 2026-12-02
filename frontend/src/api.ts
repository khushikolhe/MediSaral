import type { BatchEvaluationResponse, CarePlanResponse, SampleCase } from './types';

const API_BASE = '/api';

export async function fetchHealth(): Promise<{ status: string; gemini_configured: boolean }> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error('Backend health check failed');
  return res.json();
}

export async function fetchSamples(): Promise<SampleCase[]> {
  const res = await fetch(`${API_BASE}/samples`);
  if (!res.ok) throw new Error('Failed to load sample discharge summaries');
  const data = await res.json();
  return data.samples ?? [];
}

export async function generateCarePlan(
  summaryText: string,
  summaryId?: string,
  useLlm = true,
): Promise<CarePlanResponse> {
  const res = await fetch(`${API_BASE}/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      summary_text: summaryText,
      summary_id: summaryId,
      use_llm: useLlm,
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Generation failed' }));
    throw new Error(err.detail || 'Failed to generate care plan');
  }
  return res.json();
}

export async function uploadSummaryFile(file: File, useLlm = true): Promise<CarePlanResponse> {
  const form = new FormData();
  form.append('file', file);
  form.append('use_llm', String(useLlm));
  const res = await fetch(`${API_BASE}/upload`, {
    method: 'POST',
    body: form,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'File upload failed' }));
    throw new Error(err.detail || 'Failed to parse uploaded file');
  }
  return res.json();
}

export async function fetchAudioOrFallback(
  text: string,
  language: 'en' | 'hi',
): Promise<{ audioUrl?: string; fallbackText?: string; engine: string }> {
  const res = await fetch(`${API_BASE}/audio`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, language }),
  });
  if (!res.ok) throw new Error('Audio request failed');
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('audio/')) {
    const blob = await res.blob();
    return {
      audioUrl: URL.createObjectURL(blob),
      engine: res.headers.get('x-audio-engine') || 'tts',
    };
  }
  const data = await res.json();
  return {
    fallbackText: data.text || text,
    engine: data.engine || 'browser_fallback',
  };
}

export async function runBatchEvaluation(): Promise<BatchEvaluationResponse> {
  const res = await fetch(`${API_BASE}/evaluate`, { method: 'POST' });
  if (!res.ok) throw new Error('Batch evaluation failed');
  return res.json();
}
