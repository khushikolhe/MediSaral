import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  CalendarClock,
  FileCheck2,
  HeartPulse,
  Loader2,
  Pill,
  Play,
  Plus,
  Sheet,
  Square,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { fetchAudioOrFallback } from '../api';
import type { CarePlanResponse, SampleCase } from '../types';

interface HealixHeroProps {
  samples: SampleCase[];
  selectedSampleId: string;
  summaryText: string;
  loading: boolean;
  error: string | null;
  plan: CarePlanResponse | null;
  onSelectSample: (sample: SampleCase) => void;
  onChangeText: (text: string) => void;
  onGenerate: () => void;
  onUploadFile: (file: File) => void;
  onNavigateTab: (tab: 'careplan' | 'timetable' | 'fridge' | 'eval') => void;
  onJumpToSection: (sectionId: string) => void;
}

const ACCEPTED_EXTENSIONS = ['.txt', '.md', '.csv', '.pdf', '.png', '.jpg', '.jpeg', '.webp'];

export const HealixHero: React.FC<HealixHeroProps> = ({
  samples,
  selectedSampleId,
  summaryText,
  loading,
  error,
  plan,
  onSelectSample,
  onChangeText,
  onGenerate,
  onUploadFile,
  onNavigateTab,
  onJumpToSection,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [intakeTab, setIntakeTab] = useState<'paste' | 'upload'>('paste');
  const [isDragging, setIsDragging] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [localValidation, setLocalValidation] = useState<string | null>(null);

  const [playingLang, setPlayingLang] = useState<'en' | 'hi' | null>(null);
  const [audioLoadingLang, setAudioLoadingLang] = useState<'en' | 'hi' | null>(null);
  const [audioError, setAudioError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const urlRef = useRef<string | null>(null);

  const stopPlayback = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    if (urlRef.current) {
      URL.revokeObjectURL(urlRef.current);
      urlRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setPlayingLang(null);
  };

  useEffect(() => {
    return () => stopPlayback();
  }, [plan?.audio_script_en, plan?.audio_script_hi]);

  const handlePlayAudio = async (lang: 'en' | 'hi') => {
    if (!plan) return;
    if (playingLang === lang) {
      stopPlayback();
      return;
    }
    stopPlayback();
    setAudioError(null);
    setAudioLoadingLang(lang);

    const text = lang === 'en' ? plan.audio_script_en : plan.audio_script_hi;
    try {
      const res = await fetchAudioOrFallback(text, lang);
      if (res.audioUrl) {
        urlRef.current = res.audioUrl;
        const audio = new Audio(res.audioUrl);
        audioRef.current = audio;
        audio.onended = () => setPlayingLang(null);
        audio.onerror = () => {
          setPlayingLang(null);
          setAudioError('Audio playback failed in browser.');
        };
        setPlayingLang(lang);
        await audio.play();
      } else if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        const utter = new SpeechSynthesisUtterance(res.fallbackText || text);
        utter.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
        utter.rate = 0.9;
        utter.onend = () => setPlayingLang(null);
        utter.onerror = () => setPlayingLang(null);
        setPlayingLang(lang);
        window.speechSynthesis.speak(utter);
      } else {
        setAudioError('Voice playback is unavailable in this browser.');
      }
    } catch (err) {
      setAudioError(err instanceof Error ? err.message : 'Unable to play audio');
    } finally {
      setAudioLoadingLang(null);
    }
  };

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
      setLocalValidation(
        'Please paste your discharge summary text or choose a sample patient case on the right.',
      );
      setIntakeTab('paste');
      return;
    }
    setLocalValidation(null);
    onGenerate();
  };

  return (
    <section
      aria-label="MediSaral Care Plan Hero and Intake"
      className="border border-[#DCE7F3] rounded-xl overflow-hidden bg-white shadow-[0_6px_28px_-8px_rgba(16,35,71,0.08)] no-print"
    >
      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".txt,.md,.csv,.pdf,.png,.jpg,.jpeg,.webp"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Atmospheric Glacial Blue Hero Area */}
      <div className="healix-hero-bg px-6 sm:px-10 lg:px-12 py-8 sm:py-11">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-9 lg:gap-12 items-start">
          {/* LEFT SIDE: Headline + Upload / Paste Discharge Summary + Primary CTA */}
          <div className="lg:col-span-8 space-y-6">
            <div className="space-y-3">
              <span className="inline-flex items-center gap-2 healix-pill px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-[#102347]">
                <HeartPulse className="w-4 h-4 text-[#257CE2]" aria-hidden="true" />
                Patient-centered discharge care
              </span>

              <h2 className="font-display text-3xl sm:text-5xl leading-[1.08] tracking-tight text-[#102347]">
                Clear care plans,{' '}
                <span className="text-[#257CE2]">better recovery</span>
              </h2>

              <p className="text-sm sm:text-base text-[#4B5B76] max-w-2xl leading-relaxed">
                Upload your hospital discharge paper or paste the text below. We turn medical notes into simple, large-print steps in English and Hindi.
              </p>
            </div>

            {/* Periwinkle Backdrop Block framing the Clean Intake Card */}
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
              className={`rounded-lg p-3 sm:p-4 transition-colors ${
                isDragging ? 'bg-[#94B5EC]' : 'bg-[#B8CBF0]/60'
              }`}
            >
              <div className="bg-white border border-[#DCE7F3] rounded-md p-5 sm:p-6 space-y-4 shadow-xs">
                {/* Simple Step Header + Mode Switcher */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div
                    role="tablist"
                    aria-label="How would you like to add your discharge summary?"
                    className="inline-flex rounded-full bg-[#F1F6FC] border border-[#DCE7F3] p-1"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={intakeTab === 'paste'}
                      onClick={() => setIntakeTab('paste')}
                      className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-bold transition-colors ${
                        intakeTab === 'paste'
                          ? 'bg-white text-[#102347] shadow-2xs'
                          : 'text-[#4B5B76] hover:text-[#102347]'
                      }`}
                    >
                      Paste / Edit Summary
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={intakeTab === 'upload'}
                      onClick={() => setIntakeTab('upload')}
                      className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-bold transition-colors ${
                        intakeTab === 'upload'
                          ? 'bg-white text-[#102347] shadow-2xs'
                          : 'text-[#4B5B76] hover:text-[#102347]'
                      }`}
                    >
                      Upload Document
                    </button>
                  </div>

                  <div className="flex items-center gap-3 text-xs sm:text-sm text-[#4B5B76]">
                    {uploadedFileName && (
                      <span className="inline-flex items-center gap-1.5 font-bold text-[#059669]">
                        <FileCheck2 className="w-4 h-4" aria-hidden="true" />
                        {uploadedFileName}
                      </span>
                    )}
                    {intakeTab === 'paste' && summaryText && (
                      <button
                        type="button"
                        onClick={() => {
                          onChangeText('');
                          setUploadedFileName(null);
                          setLocalValidation(null);
                        }}
                        className="inline-flex items-center gap-1 font-bold text-[#4B5B76] hover:text-[#DC2626]"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        Clear
                      </button>
                    )}
                  </div>
                </div>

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
                    className="rounded-md border-2 border-dashed border-[#BDD2EB] bg-[#F7FAFE] hover:border-[#257CE2] hover:bg-[#EFF6FD] p-7 sm:p-8 text-center transition-colors"
                  >
                    <div className="w-12 h-12 rounded-full bg-white border border-[#DCE7F3] text-[#257CE2] flex items-center justify-center mx-auto">
                      {loading ? (
                        <Loader2 className="w-6 h-6 animate-spin" aria-hidden="true" />
                      ) : (
                        <UploadCloud className="w-6 h-6" aria-hidden="true" />
                      )}
                    </div>
                    <p className="mt-3 text-base font-bold text-[#102347]">
                      {loading
                        ? 'Reading your hospital discharge file...'
                        : 'Click here or drop your hospital discharge file'}
                    </p>
                    <p className="mt-1.5 text-sm text-[#4B5B76] max-w-lg mx-auto">
                      Supports .txt, .pdf, .png, and .jpg hospital discharge files.
                    </p>
                    <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                      {['.TXT', '.PDF', '.PNG', '.JPG'].map((fmt) => (
                        <span
                          key={fmt}
                          className="text-xs font-bold px-3 py-1 rounded-full bg-white border border-[#DCE7F3] text-[#4B5B76]"
                        >
                          {fmt}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="rounded-md border border-[#DCE7F3] bg-[#F9FBFE] focus-within:bg-white focus-within:border-[#257CE2] transition-colors">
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
                      rows={5}
                      placeholder="Paste hospital discharge summary here (medicines, diet, warning signs, and follow-up date)..."
                      className="w-full bg-transparent px-4 py-3 text-[15px] leading-relaxed text-[#102347] focus:outline-none resize-y min-h-[136px]"
                    />
                  </div>
                )}

                {(localValidation || error) && (
                  <div
                    role="alert"
                    className="rounded-md border border-red-300 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-900"
                  >
                    {localValidation || error}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-end gap-3 pt-1 text-xs sm:text-sm text-[#4B5B76]">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={loading}
                    className="inline-flex items-center gap-1.5 font-bold text-[#257CE2] hover:underline"
                  >
                    <UploadCloud className="w-4 h-4" aria-hidden="true" />
                    Choose a file from device
                  </button>
                </div>
              </div>
            </div>

            {/* Healix Primary CTA + Spoken Audio Play Trigger Row */}
            <div className="flex flex-wrap items-center gap-5 pt-1">
              <button
                type="button"
                onClick={handleCreateClick}
                disabled={loading}
                aria-busy={loading}
                className="inline-flex items-center gap-3.5 bg-[#102347] hover:bg-[#1E3A6E] text-white pl-5 pr-2 py-2 rounded-[3px] text-sm font-bold transition-colors disabled:opacity-50 shadow-xs"
              >
                <span>{loading ? 'Creating Care Plan...' : 'Create Care Plan'}</span>
                <span className="w-7 h-7 rounded-[2px] bg-white text-[#102347] flex items-center justify-center">
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Plus className="w-4 h-4" aria-hidden="true" />
                  )}
                </span>
              </button>

              {plan && (
                <div className="flex flex-wrap items-center gap-4 sm:border-l sm:border-[#D3E1F0] sm:pl-5">
                  <button
                    type="button"
                    onClick={() => handlePlayAudio('en')}
                    disabled={audioLoadingLang !== null}
                    className="inline-flex items-center gap-2.5 text-sm font-bold text-[#102347] hover:text-[#257CE2] transition-colors"
                  >
                    <span
                      className={`w-9 h-9 rounded-full border flex items-center justify-center transition-colors ${
                        playingLang === 'en'
                          ? 'bg-[#102347] border-[#102347] text-white'
                          : 'bg-white border-[#D3E1F0] text-[#102347]'
                      }`}
                    >
                      {audioLoadingLang === 'en' ? (
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      ) : playingLang === 'en' ? (
                        <Square className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <Play className="w-4 h-4 ml-0.5" aria-hidden="true" />
                      )}
                    </span>
                    <span>{playingLang === 'en' ? 'Stop Audio' : 'Listen (English)'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handlePlayAudio('hi')}
                    disabled={audioLoadingLang !== null}
                    className="inline-flex items-center gap-2.5 text-sm font-bold font-hi text-[#102347] hover:text-[#257CE2] transition-colors"
                  >
                    <span
                      className={`w-9 h-9 rounded-full border flex items-center justify-center transition-colors ${
                        playingLang === 'hi'
                          ? 'bg-[#102347] border-[#102347] text-white'
                          : 'bg-white border-[#D3E1F0] text-[#102347]'
                      }`}
                    >
                      {audioLoadingLang === 'hi' ? (
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      ) : playingLang === 'hi' ? (
                        <Square className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <Play className="w-4 h-4 ml-0.5" aria-hidden="true" />
                      )}
                    </span>
                    <span>{playingLang === 'hi' ? 'रोकें' : 'सुनें (हिन्दी)'}</span>
                  </button>
                </div>
              )}
            </div>

            {audioError && (
              <p role="alert" className="text-sm text-[#DC2626] font-medium">
                {audioError}
              </p>
            )}
          </div>

          {/* RIGHT SIDE: 3-Tier Clinical Trust & Sample Patient Cases */}
          <div className="lg:col-span-4 divide-y divide-[#D3E1F0] lg:pt-2">
            {/* Tier 1: Language Clarity & Audit Link */}
            <div className="pb-6 space-y-2">
              <div className="text-sm text-[#4B5B76]">
                Plain Care in{' '}
                <span className="font-display text-2xl sm:text-[1.65rem] text-[#102347] ml-1">
                  English &amp; हिन्दी
                </span>
              </div>
              <p className="text-sm text-[#4B5B76] leading-relaxed">
                Every medicine, dose, and date is checked against your original hospital notes so nothing important is missed.
              </p>
              <button
                type="button"
                onClick={() => onNavigateTab('eval')}
                className="inline-flex items-center gap-1.5 text-sm font-bold text-[#102347] underline underline-offset-4 hover:text-[#257CE2] pt-1"
              >
                Check Accuracy Report
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {/* Tier 2: Sample Clinical Cases */}
            <div className="py-6 space-y-3">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-full bg-[#102347] text-white inline-flex items-center justify-center shrink-0">
                  <Activity className="w-4 h-4" aria-hidden="true" />
                </span>
                <div>
                  <span className="block text-sm font-bold text-[#102347]">
                    Try a Sample Patient Case
                  </span>
                  <span className="block text-xs text-[#4B5B76]">
                    Tap any condition below to see an example
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {samples.map((s) => {
                  const active = selectedSampleId === s.id;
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
                      className={`px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-semibold border transition-colors ${
                        active
                          ? 'bg-[#102347] text-white border-[#102347]'
                          : 'bg-white/95 text-[#102347] border-[#D3E1F0] hover:border-[#257CE2] hover:bg-white'
                      }`}
                    >
                      {s.condition}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Tier 3: Simple Accuracy Assurance */}
            <div className="pt-6 space-y-2.5">
              <span className="inline-flex items-center gap-2 healix-pill px-3.5 py-1.5 text-xs sm:text-sm font-bold text-[#102347]">
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    !plan || plan.faithfulness.passed ? 'bg-[#22C55E]' : 'bg-[#DC2626]'
                  }`}
                  aria-hidden="true"
                />
                {!plan || plan.faithfulness.passed
                  ? 'Checked Against Doctor Notes'
                  : 'Please Review Instructions'}
              </span>
              <p className="text-sm text-[#4B5B76] leading-relaxed">
                No outside medical advice is ever added — only clear, safe instructions from your doctor.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Healix Flush White 3-Column Feature Strip (Divided by 1px Hairline Borders) */}
      {plan && (
        <div className="bg-white border-t border-[#DCE7F3] grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-[#DCE7F3]">
          {/* Col 1: Care Summary */}
          <div className="p-6 sm:p-7 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl text-[#102347]">Your Care Summary</h3>
              <button
                type="button"
                onClick={() => onNavigateTab('eval')}
                className="text-xs sm:text-sm font-bold text-[#257CE2] hover:underline"
              >
                See Audit
              </button>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                onClick={() => {
                  onNavigateTab('careplan');
                  onJumpToSection('section-medicines');
                }}
                className="w-full flex items-center justify-between gap-3 text-left group py-1"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className="w-10 h-10 rounded-full bg-[#EFF6FD] text-[#257CE2] flex items-center justify-center shrink-0">
                    <Pill className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[#102347] group-hover:text-[#257CE2] truncate">
                      {plan.medications_plain.length} Medicines to Take
                    </div>
                    <div className="text-xs text-[#4B5B76] truncate">
                      Tap to view doses &amp; meal times
                    </div>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-[#4B5B76] group-hover:text-[#257CE2] shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => {
                  onNavigateTab('careplan');
                  onJumpToSection('section-warnings');
                }}
                className="w-full flex items-center justify-between gap-3 text-left group py-1"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className="w-10 h-10 rounded-full bg-[#E6F4EC] text-[#059669] flex items-center justify-center shrink-0">
                    <CalendarClock className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[#102347] group-hover:text-[#257CE2] truncate">
                      {plan.diet_guidance.length + plan.activity_guidance.length} Home Care Tips &bull;{' '}
                      {plan.warning_signs.length} Warning Signs
                    </div>
                    <div className="text-xs text-[#4B5B76] truncate">
                      {plan.follow_ups.length} doctor follow-up scheduled
                    </div>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-[#4B5B76] group-hover:text-[#257CE2] shrink-0" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Col 2: One-Page Home Fridge Sheet */}
          <div className="p-6 sm:p-7 flex items-center justify-between gap-4">
            <div className="space-y-3">
              <span className="inline-block healix-pill px-3 py-1 text-xs font-semibold text-[#102347]">
                For Kitchen or Bedside
              </span>
              <h3 className="font-display text-xl sm:text-2xl leading-snug text-[#102347]">
                Print your 1-page fridge sheet
              </h3>
              <button
                type="button"
                onClick={() => onNavigateTab('fridge')}
                className="inline-flex items-center gap-2 bg-[#243B64] hover:bg-[#102347] text-white px-4 py-2 rounded-[3px] text-xs sm:text-sm font-bold transition-colors"
              >
                Open Fridge Sheet
              </button>
            </div>

            <div className="w-20 h-20 rounded-2xl bg-[#EFF6FD] border border-[#DCE7F3] text-[#257CE2] flex items-center justify-center shrink-0">
              <Sheet className="w-9 h-9" aria-hidden="true" />
            </div>
          </div>

          {/* Col 3: Active Patient & Reading Level */}
          <div className="p-6 sm:p-7 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <span className="block text-xs font-semibold text-[#4B5B76]">
                Patient Care Plan For
              </span>
              <div className="flex flex-wrap items-center gap-2.5">
                <h3 className="font-display text-2xl text-[#102347]">
                  {plan.extracted.patient_name || 'Patient Plan'}
                </h3>
                {plan.extracted.patient_age_sex && (
                  <span className="healix-pill px-3 py-0.5 text-xs font-semibold text-[#102347]">
                    {plan.extracted.patient_age_sex}
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <span className="px-3 py-1 rounded-full bg-[#E6F4EC] text-[#14532D] text-xs font-bold">
                Simple Everyday Language
              </span>

              <button
                type="button"
                onClick={() => onNavigateTab('timetable')}
                className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-[#102347] hover:text-[#257CE2]"
              >
                7-Day Schedule
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
