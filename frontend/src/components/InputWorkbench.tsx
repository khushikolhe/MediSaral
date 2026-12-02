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
      className="bento-card p-5 sm:p-6 h-full flex flex-col justify-between gap-4 no-print"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#EAF1FB] text-[#0E7490] flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-lg font-bold tracking-tight text-[#181A1B]">
                Discharge Summary Input
              </h2>
              <p className="text-xs text-[#555961] mt-0.5">
                Pick a clinical sample, paste hospital discharge text, or upload a .txt / .pdf.
              </p>
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1 rounded-full border shrink-0 ${
              geminiConfigured
                ? 'bg-[#E7F6EE] text-[#047857] border-[#B6E4CB]'
                : 'bg-[#F7F6F3] text-[#181A1B] border-[#E6E4DF]'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#0E7490]" aria-hidden="true" />
            {geminiConfigured ? 'Hybrid AI + Deterministic' : 'Offline Deterministic Ready'}
          </span>
        </div>

        {/* Sample Case Selector Pills */}
        <div>
          <span className="block text-[11px] font-bold uppercase tracking-wider text-[#555961] mb-2">
            Sample Clinical Cases
          </span>
          <div className="flex flex-wrap gap-2">
            {samples.map((s) => {
              const active = selectedSampleId === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onSelectSample(s)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors ${
                    active
                      ? 'bg-[#0E7490] text-white border-[#0E7490]'
                      : 'bg-[#F7F6F3] text-[#181A1B] border-[#E6E4DF] hover:bg-[#EFECE6]'
                  }`}
                >
                  {s.condition}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label htmlFor="discharge-input" className="sr-only">
            Discharge summary text
          </label>
          <textarea
            id="discharge-input"
            value={summaryText}
            onChange={(e) => onChangeText(e.target.value)}
            rows={10}
            placeholder="Paste hospital discharge summary here..."
            className="w-full rounded-2xl border border-[#E6E4DF] bg-[#F7F6F3] p-3.5 text-[13px] leading-relaxed text-[#181A1B] font-mono-audit focus:bg-white focus:border-[#0891B2] focus:outline-none transition-colors"
          />
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-2xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-800"
          >
            {error}
          </div>
        )}
      </div>

      <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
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
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#E6E4DF] bg-[#F7F6F3] text-xs font-bold text-[#181A1B] hover:bg-[#EFECE6] disabled:opacity-50 transition-colors"
          >
            <Upload className="w-3.5 h-3.5 text-[#0E7490]" aria-hidden="true" />
            Upload .txt / .pdf
          </button>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-[#555961] select-none cursor-pointer">
            <input
              type="checkbox"
              checked={useLlm}
              onChange={(e) => onToggleLlm(e.target.checked)}
              className="w-4 h-4 accent-[#0E7490] rounded"
            />
            <span>Allow Gemini assist (when key set)</span>
          </label>
        </div>

        <button
          type="button"
          onClick={onGenerate}
          disabled={loading || summaryText.trim().length < 10}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0E7490] text-white text-xs sm:text-sm font-bold hover:bg-[#155E75] disabled:opacity-50 transition-colors shadow-xs"
        >
          <Sparkles className="w-4 h-4" aria-hidden="true" />
          {loading ? 'Verifying & Generating...' : 'Generate Patient Care Plan'}
        </button>
      </div>
    </section>
  );
};
