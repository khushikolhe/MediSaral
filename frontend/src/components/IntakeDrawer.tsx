import React, { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FileCheck2, Loader2, Trash2, UploadCloud, X } from 'lucide-react';
import type { SampleCase } from '../types';

interface IntakeDrawerProps {
  open: boolean;
  canClose: boolean;
  samples: SampleCase[];
  selectedSampleId: string;
  summaryText: string;
  loading: boolean;
  error: string | null;
  onClose: () => void;
  onSelectSample: (sample: SampleCase) => void;
  onChangeText: (text: string) => void;
  onGenerate: () => void;
  onUploadFile: (file: File) => void;
}

const ACCEPTED_EXTENSIONS = ['.txt', '.md', '.csv', '.pdf', '.png', '.jpg', '.jpeg', '.webp'];

export const IntakeDrawer: React.FC<IntakeDrawerProps> = ({
  open,
  canClose,
  samples,
  selectedSampleId,
  summaryText,
  loading,
  error,
  onClose,
  onSelectSample,
  onChangeText,
  onGenerate,
  onUploadFile,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [intakeTab, setIntakeTab] = useState<'paste' | 'upload'>('paste');
  const [isDragging, setIsDragging] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [localValidation, setLocalValidation] = useState<string | null>(null);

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
    if (file) processSelectedFile(file);
  };

  const handleCreateClick = () => {
    if (summaryText.trim().length < 10) {
      setLocalValidation('Please paste at least 10 characters of a discharge summary or choose a sample case.');
      setIntakeTab('paste');
      return;
    }
    setLocalValidation(null);
    onGenerate();
  };

  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.section
          key="intake-drawer"
          aria-label="Discharge summary input panel"
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="overflow-hidden no-print"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".txt,.md,.csv,.pdf,.png,.jpg,.jpeg,.webp"
            onChange={handleFileChange}
            className="hidden"
          />

          <div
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
            className={`clinical-surface p-6 sm:p-7 space-y-5 transition-[border-color,background-color] duration-150 ${
              isDragging ? 'border-[#0891B2] bg-[#F2F9FC]' : 'bg-white'
            }`}
          >
            {/* Header row */}
            <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#EBF2F9]">
              <div className="space-y-1">
                <h2 className="text-xl font-bold tracking-[-0.02em] text-[#102347]">
                  Upload or paste a hospital discharge summary
                </h2>
                <p className="text-sm text-[#4A5B75]">
                  Switch between sample clinical cases, paste notes directly, or drop a .txt, .pdf, or photo file.
                </p>
              </div>

              {canClose && (
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close input panel"
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-[#4A5B75] hover:text-[#102347] transition-[color] duration-150"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                  Close
                </button>
              )}
            </div>

            {/* Mode switcher + Sample cases */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div
                role="tablist"
                aria-label="Summary input method"
                className="inline-flex rounded-lg bg-[#F2F8FD] border border-[#DCE7F3] p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={intakeTab === 'paste'}
                  onClick={() => setIntakeTab('paste')}
                  className={`px-4 py-1.5 rounded-md text-sm font-bold transition-[background-color,color] duration-150 ${
                    intakeTab === 'paste'
                      ? 'bg-white text-[#102347] shadow-2xs'
                      : 'text-[#4A5B75] hover:text-[#102347]'
                  }`}
                >
                  Paste or edit text
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={intakeTab === 'upload'}
                  onClick={() => setIntakeTab('upload')}
                  className={`px-4 py-1.5 rounded-md text-sm font-bold transition-[background-color,color] duration-150 ${
                    intakeTab === 'upload'
                      ? 'bg-white text-[#102347] shadow-2xs'
                      : 'text-[#4A5B75] hover:text-[#102347]'
                  }`}
                >
                  Upload file
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label htmlFor="drawer-sample-select" className="text-sm text-[#4A5B75]">
                  Load sample case:
                </label>
                <select
                  id="drawer-sample-select"
                  value={selectedSampleId}
                  disabled={loading}
                  onChange={(e) => {
                    const found = samples.find((s) => s.id === e.target.value);
                    if (found) {
                      setLocalValidation(null);
                      setUploadedFileName(null);
                      setIntakeTab('paste');
                      onSelectSample(found);
                    }
                  }}
                  className="rounded-lg border border-[#DCE7F3] bg-[#F8FBFF] px-3 py-1.5 text-sm font-bold text-[#102347] focus:border-[#0891B2]"
                >
                  <option value="">Custom summary</option>
                  {samples.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.condition}: {s.patient_label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Active input surface */}
            {intakeTab === 'upload' ? (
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
                className="rounded-lg border-2 border-dashed border-[#BFD7EE] bg-[#F8FBFF] hover:border-[#0891B2] hover:bg-[#EFF7FD] p-8 text-center transition-[border-color,background-color] duration-150"
              >
                <div className="w-11 h-11 rounded-full bg-white border border-[#DCE7F3] text-[#0891B2] flex items-center justify-center mx-auto">
                  {loading ? (
                    <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                  ) : (
                    <UploadCloud className="w-5 h-5" aria-hidden="true" />
                  )}
                </div>
                <p className="mt-3 text-base font-bold text-[#102347]">
                  {loading
                    ? 'Reading discharge file and verifying instructions...'
                    : 'Drop your hospital discharge file here, or click to choose'}
                </p>
                <p className="mt-1 text-sm text-[#4A5B75]">
                  Accepts .txt, .pdf, .png, .jpg, and .webp files. Digital text and PDFs run offline.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm text-[#4A5B75]">
                  <label htmlFor="discharge-input" className="font-bold text-[#102347]">
                    Discharge summary text
                  </label>
                  <div className="flex items-center gap-4">
                    {uploadedFileName && (
                      <span className="inline-flex items-center gap-1.5 font-bold text-[#059669]">
                        <FileCheck2 className="w-4 h-4" aria-hidden="true" />
                        {uploadedFileName}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={loading}
                      className="font-bold text-[#0891B2] hover:underline"
                    >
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
                        className="inline-flex items-center gap-1 font-bold text-[#4A5B75] hover:text-[#DC2626]"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        Clear
                      </button>
                    )}
                  </div>
                </div>
                <textarea
                  id="discharge-input"
                  value={summaryText}
                  onChange={(e) => {
                    setLocalValidation(null);
                    onChangeText(e.target.value);
                  }}
                  rows={6}
                  placeholder="Paste hospital discharge summary here (diagnosis, medicines, doses, diet, warning signs, and follow-up date)..."
                  className="w-full rounded-lg border border-[#DCE7F3] bg-[#F8FBFF] focus:bg-white focus:border-[#0891B2] px-4 py-3 text-base leading-relaxed text-[#102347] focus:outline-none resize-y min-h-[144px] transition-[background-color,border-color] duration-150"
                />
              </div>
            )}

            {(localValidation || error) && (
              <div
                role="alert"
                className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-2.5 text-sm font-bold text-[#991B1B]"
              >
                {localValidation || error}
              </div>
            )}

            {/* Single clear primary CTA */}
            <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#EBF2F9]">
              <p className="text-sm text-[#4A5B75]">
                Every extracted medicine, dose, and follow-up date is anchored to the original text.
              </p>
              <button
                type="button"
                onClick={handleCreateClick}
                disabled={loading}
                aria-busy={loading}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#102347] hover:bg-[#1E3A6E] text-white text-sm font-bold disabled:opacity-50 transition-[background-color] duration-150"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                {loading ? 'Verifying care plan...' : 'Create verified care plan'}
              </button>
            </div>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
};
