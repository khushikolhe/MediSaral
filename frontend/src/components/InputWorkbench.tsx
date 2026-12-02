import React, { useRef } from 'react';
import { FileText, Sparkles, Upload, ShieldCheck } from 'lucide-react';
import type { SampleCase } from '../types';

interface InputWorkbenchProps {
  samples: SampleCase[];
  selectedSampleId: string;
  summaryText: string;
  useLlm: boolean;
  loading: boolean;
  geminiConfigured: boolean;
  error: string | null;
  onSelectSample: (sample: SampleCase) => void;
  onChangeText: (text: string) => void;
  onToggleLlm: (val: boolean) => void;
  onGenerate: () => void;
  onUploadFile: (file: File) => void;
}

export const InputWorkbench: React.FC<InputWorkbenchProps> = ({
  samples,
  selectedSampleId,
  summaryText,
  useLlm,
  loading,
  geminiConfigured,
  error,
  onSelectSample,
  onChangeText,
  onToggleLlm,
  onGenerate,
  onUploadFile,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onUploadFile(file);
      e.target.value = '';
    }
  };

  return (
    <section
      aria-label="Discharge Summary Input Workbench"
      className="bg-white border border-cyan-200 rounded-xl shadow-xs p-5 no-print"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <FileText className="w-5 h-5 text-cyan-700" aria-hidden="true" />
            1. Discharge Summary Input
          </h2>
          <p className="text-sm text-slate-600">
            Choose a sample clinical case, paste discharge notes, or upload a .txt / .pdf summary.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border ${
              geminiConfigured
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-cyan-50 text-cyan-900 border-cyan-200'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
            {geminiConfigured ? 'Hybrid AI + Deterministic Ready' : 'Offline Deterministic Mode'}
          </span>
        </div>
      </div>

      {/* Sample Case Selector Pills */}
      <div className="mb-3">
        <span className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-2">
          Sample Discharge Summaries
        </span>
        <div className="flex flex-wrap gap-2">
          {samples.map((s) => {
            const active = selectedSampleId === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => onSelectSample(s)}
                className={`px-3 py-1.5 rounded-lg text-sm font-semibold border transition-colors ${
                  active
                    ? 'bg-cyan-700 text-white border-cyan-700'
                    : 'bg-slate-50 text-slate-800 border-slate-300 hover:bg-cyan-50 hover:border-cyan-400'
                }`}
              >
                {s.condition}
              </button>
            );
          })}
        </div>
      </div>

      <label htmlFor="discharge-input" className="sr-only">
        Discharge summary text
      </label>
      <textarea
        id="discharge-input"
        value={summaryText}
        onChange={(e) => onChangeText(e.target.value)}
        rows={8}
        placeholder="Paste hospital discharge summary here..."
        className="w-full rounded-lg border border-slate-300 bg-slate-50 p-3 text-sm text-slate-900 font-mono-audit focus:bg-white focus:border-cyan-600 focus:outline-none"
      />

      {error && (
        <div
          role="alert"
          className="mt-3 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm font-medium text-red-800"
        >
          {error}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <input
            ref={fileInputRef}
            type="file"
            accept=".txt,.pdf,.png,.jpg,.jpeg,.webp"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={loading}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-sm font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-50"
          >
            <Upload className="w-4 h-4 text-cyan-700" aria-hidden="true" />
            Upload .txt / .pdf
          </button>

          <label className="inline-flex items-center gap-2 text-sm text-slate-700 select-none">
            <input
              type="checkbox"
              checked={useLlm}
              onChange={(e) => onToggleLlm(e.target.checked)}
              className="w-4 h-4 accent-cyan-700 rounded"
            />
            <span>Allow Gemini assist (when key configured)</span>
          </label>
        </div>

        <button
          type="button"
          onClick={onGenerate}
          disabled={loading || summaryText.trim().length < 10}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-cyan-700 text-white text-sm font-bold hover:bg-cyan-800 disabled:opacity-50 transition-colors"
        >
          <Sparkles className="w-4 h-4" aria-hidden="true" />
          {loading ? 'Generating Verified Plan...' : 'Generate Patient Care Plan'}
        </button>
      </div>
    </section>
  );
};
