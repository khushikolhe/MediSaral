import React, { useRef, useState } from 'react';
import {
  Baby,
  ChevronDown,
  ChevronUp,
  Droplets,
  FileCheck2,
  FileText,
  HeartPulse,
  Loader2,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Trash2,
  UploadCloud,
  Wind,
} from 'lucide-react';
import type { SampleCase } from '../types';

interface InputWorkbenchProps {
  samples: SampleCase[];
  selectedSampleId: string;
  summaryText: string;
  useLlm: boolean;
  loading: boolean;
  geminiConfigured: boolean;
  error: string | null;
  hasPlan: boolean;
  onSelectSample: (sample: SampleCase) => void;
  onChangeText: (text: string) => void;
  onToggleLlm: (val: boolean) => void;
  onGenerate: () => void;
  onUploadFile: (file: File) => void;
}

type IntakeTab = 'paste' | 'upload';

function getConditionIcon(condition: string) {
  const c = condition.toLowerCase();
  if (c.includes('diabet')) return Droplets;
  if (c.includes('cardiac') || c.includes('heart')) return HeartPulse;
  if (c.includes('respir') || c.includes('copd')) return Wind;
  if (c.includes('matern') || c.includes('lscs')) return Baby;
  return Stethoscope;
}

const ACCEPTED_EXTENSIONS = ['.txt', '.md', '.csv', '.pdf', '.png', '.jpg', '.jpeg', '.webp'];

export const InputWorkbench: React.FC<InputWorkbenchProps> = ({
  samples,
  selectedSampleId,
  summaryText,
  useLlm,
  loading,
  geminiConfigured,
  error,
  hasPlan,
  onSelectSample,
  onChangeText,
  onToggleLlm,
  onGenerate,
  onUploadFile,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [intakeTab, setIntakeTab] = useState<IntakeTab>('paste');
  const [isDragging, setIsDragging] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [localValidation, setLocalValidation] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState(false);

  const processSelectedFile = (file: File) => {
    const lower = file.name.toLowerCase();
    const valid = ACCEPTED_EXTENSIONS.some((ext) => lower.endsWith(ext));
    if (!valid) {
      setLocalValidation(
        `Unsupported file "${file.name}". Please upload a .txt, .pdf, .png, .jpg, or .webp file.`,
      );
      return;
    }
    setLocalValidation(null);
    setUploadedFileName(file.name);
    onUploadFile(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processSelectedFile(file);
      e.target.value = '';
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (loading) return;
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processSelectedFile(file);
    }
  };

  const handleGenerateClick = () => {
    if (summaryText.trim().length < 10) {
      setLocalValidation(
        'Please enter at least 10 characters of a discharge summary or choose a sample case above.',
      );
      setIntakeTab('paste');
      return;
    }
    setLocalValidation(null);
    onGenerate();
  };

  const activeSample = samples.find((s) => s.id === selectedSampleId);
  const wordCount = summaryText.trim() ? summaryText.trim().split(/\s+/).length : 0;

  return (
    <section
      aria-label="Discharge Summary Input"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) {
          setIsDragging(false);
        }
      }}
      onDrop={handleDrop}
      className={`bento-card p-5 sm:p-6 h-full flex flex-col justify-between gap-4 no-print transition-all ${
        isDragging ? 'ring-2 ring-[#0891B2] border-[#0891B2] bg-[#F8FCFD]' : ''
      }`}
    >
      {/* Hidden global file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".txt,.md,.csv,.pdf,.png,.jpg,.jpeg,.webp"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Card Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#EAF1FB] text-[#0F6274] flex items-center justify-center shrink-0">
            <FileText className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg font-bold tracking-tight text-[#181A1B]">
              Discharge Summary Intake
            </h2>
            <p className="text-xs text-[#52565E] mt-0.5">
              Select a clinical case, upload a hospital sheet, or paste discharge notes.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1 rounded-full border ${
              geminiConfigured
                ? 'bg-[#E6F4EC] text-[#14532D] border-[#9CC3AC]'
                : 'bg-[#F7F6F3] text-[#181A1B] border-[#E5E3DD]'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#0F6274]" aria-hidden="true" />
            {geminiConfigured ? 'Hybrid AI Ready' : 'Offline Verified Mode'}
          </span>

          {hasPlan && (
            <button
              type="button"
              onClick={() => setCollapsed((v) => !v)}
              aria-expanded={!collapsed}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[#E5E3DD] bg-[#F7F6F3] hover:bg-[#EFECE6] text-[11px] font-bold text-[#52565E]"
            >
              {collapsed ? (
                <>
                  Edit <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                </>
              ) : (
                <>
                  Compact <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Sample Clinical Case Selector */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#52565E]">
            Sample Clinical Cases
          </span>
          {activeSample && (
            <span className="text-[11px] font-medium text-[#0F6274] truncate">
              Active: {activeSample.patient_label}
            </span>
          )}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {samples.map((s) => {
            const active = selectedSampleId === s.id;
            const Icon = getConditionIcon(s.condition);
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setLocalValidation(null);
                  setUploadedFileName(null);
                  setIntakeTab('paste');
                  onSelectSample(s);
                }}
                disabled={loading}
                className={`group px-3 py-2 rounded-2xl border text-left transition-all flex items-center gap-2 min-w-0 ${
                  active
                    ? 'bg-[#0F6274] text-white border-[#0F6274] shadow-xs'
                    : 'bg-[#F7F6F3] text-[#181A1B] border-[#E5E3DD] hover:bg-[#EFECE6] hover:border-[#D5D2CA]'
                }`}
              >
                <span
                  className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 ${
                    active ? 'bg-white/15 text-white' : 'bg-white text-[#0F6274] border border-[#EAE8E1]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-bold truncate">{s.condition}</div>
                  <div
                    className={`text-[10px] truncate ${
                      active ? 'text-white/80' : 'text-[#52565E]'
                    }`}
                  >
                    {s.patient_label.split(',')[0]}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {!collapsed && (
        <div className="space-y-3">
          {/* Segmented Intake Mode Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div
              role="tablist"
              aria-label="Summary input method"
              className="inline-flex rounded-full bg-[#F7F6F3] border border-[#E5E3DD] p-0.5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={intakeTab === 'paste'}
                onClick={() => setIntakeTab('paste')}
                className={`px-3.5 py-1 rounded-full text-xs font-bold transition-colors ${
                  intakeTab === 'paste'
                    ? 'bg-white text-[#181A1B] shadow-2xs'
                    : 'text-[#52565E] hover:text-[#181A1B]'
                }`}
              >
                Paste or Edit Notes
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={intakeTab === 'upload'}
                onClick={() => setIntakeTab('upload')}
                className={`px-3.5 py-1 rounded-full text-xs font-bold transition-colors ${
                  intakeTab === 'upload'
                    ? 'bg-white text-[#181A1B] shadow-2xs'
                    : 'text-[#52565E] hover:text-[#181A1B]'
                }`}
              >
                Upload Document
              </button>
            </div>

            {uploadedFileName && (
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#14532D] bg-[#E6F4EC] px-2.5 py-0.5 rounded-full">
                <FileCheck2 className="w-3.5 h-3.5" aria-hidden="true" />
                Loaded: {uploadedFileName}
              </span>
            )}
          </div>

          {intakeTab === 'upload' ? (
            /* Dedicated Document Upload Dropzone */
            <div
              role="button"
              tabIndex={0}
              onClick={() => !loading && fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if ((e.key === 'Enter' || e.key === ' ') && !loading) {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              aria-label="Upload discharge summary file"
              className={`rounded-2xl border-2 border-dashed p-6 sm:p-7 text-center transition-colors ${
                isDragging
                  ? 'border-[#0891B2] bg-[#EAF1FB]/60'
                  : 'border-[#D7D4CC] bg-[#F7F6F3] hover:border-[#0891B2] hover:bg-[#F4F8FA]'
              }`}
            >
              <div className="w-12 h-12 rounded-2xl bg-white border border-[#E5E3DD] text-[#0F6274] flex items-center justify-center mx-auto shadow-2xs">
                {loading ? (
                  <Loader2 className="w-6 h-6 animate-spin" aria-hidden="true" />
                ) : (
                  <UploadCloud className="w-6 h-6" aria-hidden="true" />
                )}
              </div>
              <p className="mt-3 text-sm font-bold text-[#181A1B]">
                {loading
                  ? 'Reading document and verifying clinical instructions...'
                  : 'Drop your hospital discharge summary here, or click to browse'}
              </p>
              <p className="mt-1 text-xs text-[#52565E] max-w-md mx-auto">
                Digital text files and PDFs are processed 100% offline. Photos of printed sheets use OCR when Gemini is configured.
              </p>
              <div className="mt-3.5 flex flex-wrap items-center justify-center gap-1.5">
                {['.TXT', '.PDF', '.PNG', '.JPG', '.WEBP'].map((fmt) => (
                  <span
                    key={fmt}
                    className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-white border border-[#E5E3DD] text-[#52565E]"
                  >
                    {fmt}
                  </span>
                ))}
              </div>
            </div>
          ) : (
            /* Clean Prose Discharge Summary Editor (Not a code editor) */
            <div className="rounded-2xl border border-[#E5E3DD] bg-[#F7F6F3] focus-within:bg-white focus-within:border-[#0891B2] transition-colors overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 border-b border-[#EAE8E1] bg-[#FAF9F6]">
                <span className="text-[11px] font-bold text-[#52565E]">
                  Hospital Summary Text &bull; {wordCount} words
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={loading}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0F6274] hover:underline"
                  >
                    <UploadCloud className="w-3.5 h-3.5" aria-hidden="true" />
                    Import file
                  </button>
                  {summaryText && (
                    <button
                      type="button"
                      onClick={() => {
                        onChangeText('');
                        setUploadedFileName(null);
                        setLocalValidation(null);
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[#52565E] hover:text-red-700"
                    >
                      <Trash2 className="w-3 h-3" aria-hidden="true" />
                      Clear
                    </button>
                  )}
                </div>
              </div>
              <label htmlFor="discharge-input" className="sr-only">
                Discharge summary text
              </label>
              <textarea
                id="discharge-input"
                value={summaryText}
                onChange={(e) => {
                  setLocalValidation(null);
                  onChangeText(e.target.value);
                }}
                rows={6}
                placeholder="Paste the discharge summary (patient details, medicines, diet, warning signs, and follow-up date)..."
                className="w-full bg-transparent px-3.5 py-3 text-sm leading-relaxed text-[#181A1B] focus:outline-none resize-y min-h-[148px]"
              />
            </div>
          )}

          {(localValidation || error) && (
            <div
              role="alert"
              className="rounded-2xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs sm:text-sm font-medium text-red-900"
            >
              {localValidation || error}
            </div>
          )}
        </div>
      )}

      {/* Primary & Secondary Actions */}
      <div className="pt-1 flex flex-wrap items-center justify-between gap-3 border-t border-[#ECEAE4]">
        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="button"
            role="switch"
            aria-checked={useLlm}
            onClick={() => onToggleLlm(!useLlm)}
            className="inline-flex items-center gap-2 text-xs font-semibold text-[#52565E] hover:text-[#181A1B]"
          >
            <span
              className={`w-8 h-4.5 rounded-full p-0.5 transition-colors inline-flex items-center ${
                useLlm ? 'bg-[#0F6274]' : 'bg-[#D5D2CA]'
              }`}
              aria-hidden="true"
            >
              <span
                className={`w-3.5 h-3.5 rounded-full bg-white shadow-2xs transition-transform ${
                  useLlm ? 'translate-x-3.5' : 'translate-x-0'
                }`}
              />
            </span>
            <span>Gemini phrasing assist {geminiConfigured ? '' : '(optional)'}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#E5E3DD] bg-[#F7F6F3] hover:bg-[#EFECE6] text-xs font-bold text-[#181A1B] disabled:opacity-50 transition-colors"
          >
            <UploadCloud className="w-3.5 h-3.5 text-[#0F6274]" aria-hidden="true" />
            Upload File
          </button>

          <button
            type="button"
            onClick={handleGenerateClick}
            disabled={loading}
            aria-busy={loading}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0F6274] hover:bg-[#0B4D5B] text-white text-xs sm:text-sm font-bold disabled:opacity-50 transition-colors shadow-xs"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles className="w-4 h-4" aria-hidden="true" />
            )}
            {loading ? 'Creating Care Plan...' : 'Create Care Plan'}
          </button>
        </div>
      </div>
    </section>
  );
};
