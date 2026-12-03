import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  BarChart3,
  CalendarDays,
  ClipboardCheck,
  FilePenLine,
  Loader2,
  Play,
  Printer,
  Sheet,
  Square,
} from 'lucide-react';
import {
  fetchAudioOrFallback,
  fetchSamples,
  generateCarePlan,
  uploadSummaryFile,
} from '../api';
import type { DashboardTab } from '../router';
import type { CarePlanResponse, LanguageMode, SampleCase } from '../types';
import { AuditBanner } from './AuditBanner';
import { CarePlanView } from './CarePlanView';
import { FridgeSheet } from './FridgeSheet';
import { IntakeDrawer } from './IntakeDrawer';
import { JudgeEvalDashboard } from './JudgeEvalDashboard';
import { TimetableView } from './TimetableView';

interface DashboardPageProps {
  activeTab: DashboardTab;
  onSelectTab: (tab: DashboardTab) => void;
  onGoHome: () => void;
}

const NAV_TABS: { id: DashboardTab; label: string; Icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'careplan', label: 'Care Plan', Icon: ClipboardCheck },
  { id: 'timetable', label: '7-Day Schedule', Icon: CalendarDays },
  { id: 'fridge', label: 'A4 Fridge Sheet', Icon: Sheet },
  { id: 'eval', label: 'Audit Report', Icon: BarChart3 },
];

export const DashboardPage: React.FC<DashboardPageProps> = ({
  activeTab,
  onSelectTab,
  onGoHome,
}) => {
  const [samples, setSamples] = useState<SampleCase[]>([]);
  const [selectedSampleId, setSelectedSampleId] = useState<string>('');
  const [summaryText, setSummaryText] = useState<string>('');
  const [plan, setPlan] = useState<CarePlanResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [langMode, setLangMode] = useState<LanguageMode>('bilingual');
  const [intakeOpen, setIntakeOpen] = useState<boolean>(false);

  // Audio playback state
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

  useEffect(() => {
    let active = true;
    const init = async () => {
      try {
        const samplesRes = await fetchSamples();
        if (!active) return;
        setSamples(samplesRes);
        if (samplesRes.length > 0) {
          const first = samplesRes[0];
          setSelectedSampleId(first.id);
          setSummaryText(first.summary_text);
          setLoading(true);
          const generated = await generateCarePlan(first.summary_text, first.id, true);
          if (!active) return;
          setPlan(generated);
        }
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to connect to backend API');
        setIntakeOpen(true);
      } finally {
        if (active) setLoading(false);
      }
    };
    void init();
    return () => {
      active = false;
    };
  }, []);

  const handleSelectSample = async (sample: SampleCase) => {
    setSelectedSampleId(sample.id);
    setSummaryText(sample.summary_text);
    setError(null);
    setLoading(true);
    try {
      const generated = await generateCarePlan(sample.summary_text, sample.id, true);
      setPlan(generated);
      setIntakeOpen(false);
      if (activeTab === 'eval') onSelectTab('careplan');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate care plan');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerate = async () => {
    setError(null);
    setLoading(true);
    try {
      const generated = await generateCarePlan(
        summaryText,
        selectedSampleId || 'custom',
        true,
      );
      setPlan(generated);
      setIntakeOpen(false);
      if (activeTab === 'eval') onSelectTab('careplan');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate care plan');
    } finally {
      setLoading(false);
    }
  };

  const handleUploadFile = async (file: File) => {
    setError(null);
    setLoading(true);
    try {
      const generated = await uploadSummaryFile(file, true);
      setSelectedSampleId('');
      setSummaryText(generated.source_text);
      setPlan(generated);
      setIntakeOpen(false);
      if (activeTab === 'eval') onSelectTab('careplan');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'File upload failed');
    } finally {
      setLoading(false);
    }
  };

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

  const readingClass = plan ? Math.max(1, Math.round(plan.readability.fk_grade_en)) : null;

  return (
    <div className="min-h-screen flex flex-col bg-[#F6FAFE] text-[#102347]">
      {/* Healix Single-Line Clinical Header */}
      <header className="sticky top-0 z-30 healix-header-bg border-b border-[#DCE7F3] no-print">
        <div className="max-w-[1400px] mx-auto px-5 sm:px-8 lg:px-10 h-16 flex items-center justify-between gap-4">
          {/* Brand Wordmark + Back to Overview */}
          <div className="flex items-center gap-4 min-w-0">
            <button
              type="button"
              onClick={onGoHome}
              className="text-xl sm:text-2xl font-bold tracking-[-0.03em] text-[#102347] hover:text-[#0891B2] transition-[color] duration-150 shrink-0"
            >
              MediSaral<span className="text-[#0891B2]">+</span>
            </button>
            <span className="hidden sm:inline-block h-4 w-px bg-[#CBDCEE]" aria-hidden="true" />
            <button
              type="button"
              onClick={onGoHome}
              className="hidden sm:inline-flex items-center gap-1.5 text-sm font-bold text-[#4A5B75] hover:text-[#102347] transition-[color] duration-150 shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              Overview
            </button>
          </div>

          {/* Center Flat Desktop Navigation */}
          <nav aria-label="Workspace views" className="hidden lg:flex items-center gap-7 h-full">
            {NAV_TABS.map(({ id, label }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectTab(id)}
                  aria-current={active ? 'page' : undefined}
                  className={`h-full inline-flex items-center text-sm font-bold border-b-2 transition-[color,border-color] duration-150 whitespace-nowrap ${
                    active
                      ? 'text-[#102347] border-[#0891B2]'
                      : 'text-[#4A5B75] border-transparent hover:text-[#102347]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </nav>

          {/* Right Controls: Language Segmented Switch + Input Toggle + Print */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div
              role="group"
              aria-label="Care plan language"
              className="inline-flex items-center rounded-lg border border-[#D3E1F0] bg-white p-0.5"
            >
              {(
                [
                  { id: 'en', label: 'EN' },
                  { id: 'hi', label: 'हिन्दी' },
                  { id: 'bilingual', label: 'Both' },
                ] as const
              ).map((opt) => {
                const active = langMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setLangMode(opt.id)}
                    aria-pressed={active}
                    className={`px-2.5 sm:px-3 py-1 rounded-md text-sm font-bold transition-[background-color,color] duration-150 ${
                      active
                        ? 'bg-[#102347] text-white'
                        : 'text-[#4A5B75] hover:text-[#102347]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {activeTab !== 'eval' && (
              <button
                type="button"
                onClick={() => setIntakeOpen((v) => !v)}
                aria-expanded={intakeOpen}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-sm font-bold border transition-[background-color,border-color,color] duration-150 ${
                  intakeOpen
                    ? 'bg-[#0891B2] border-[#0891B2] text-white'
                    : 'bg-white border-[#D3E1F0] text-[#102347] hover:border-[#0891B2]'
                }`}
              >
                <FilePenLine className="w-4 h-4" aria-hidden="true" />
                <span className="hidden md:inline">
                  {intakeOpen ? 'Hide input' : 'Edit / upload'}
                </span>
              </button>
            )}

            {plan && (
              <button
                type="button"
                onClick={() => window.print()}
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-[#102347] bg-transparent hover:bg-white text-sm font-bold text-[#102347] transition-[background-color] duration-150"
              >
                <Printer className="w-4 h-4" aria-hidden="true" />
                <span className="hidden xl:inline">Print A4</span>
              </button>
            )}
          </div>
        </div>

        {/* Mobile / Tablet Compact Tab Strip */}
        <div className="lg:hidden border-t border-[#DCE7F3] px-5 py-2 overflow-x-auto bg-white/80">
          <nav aria-label="Mobile workspace views" className="inline-flex items-center gap-2 min-w-max">
            {NAV_TABS.map(({ id, label, Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectTab(id)}
                  aria-current={active ? 'page' : undefined}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-sm font-bold transition-[background-color,color] duration-150 ${
                    active
                      ? 'bg-[#102347] text-white'
                      : 'text-[#4A5B75] hover:text-[#102347]'
                  }`}
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                  {label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Clinical Workspace */}
      <main className="flex-1 w-full max-w-[1400px] mx-auto px-5 sm:px-8 lg:px-10 py-7 sm:py-9 space-y-7">
        {activeTab === 'eval' ? (
          <JudgeEvalDashboard />
        ) : (
          <>
            {/* Healix-Inspired Flush 3-Column Clinical Status Strip (Above the Fold) */}
            <section
              aria-label="Patient case summary and controls"
              className="clinical-surface overflow-hidden grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-[#DCE7F3] no-print"
            >
              {/* Col 1: Active Patient + Direct Sample Case Switcher */}
              <div className="p-5 sm:p-6 flex flex-col justify-between gap-3">
                <div>
                  <div className="text-sm text-[#4A5B75]">Active patient care plan</div>
                  <h1 className="text-xl sm:text-2xl font-bold tracking-[-0.02em] text-[#102347] mt-0.5">
                    {plan?.extracted.patient_name || (loading ? 'Loading case...' : 'No summary loaded')}
                  </h1>
                  {plan?.extracted.patient_age_sex && (
                    <p className="text-sm text-[#4A5B75] mt-0.5 tabular-nums">
                      {plan.extracted.patient_age_sex}
                      {plan.extracted.discharge_date
                        ? ` · Discharged ${plan.extracted.discharge_date}`
                        : ''}
                    </p>
                  )}
                </div>

                {samples.length > 0 && (
                  <div className="flex items-center gap-2 pt-1">
                    <label htmlFor="patient-case-select" className="text-sm text-[#4A5B75] shrink-0">
                      Case:
                    </label>
                    <select
                      id="patient-case-select"
                      value={selectedSampleId}
                      disabled={loading}
                      onChange={(e) => {
                        const found = samples.find((s) => s.id === e.target.value);
                        if (found) void handleSelectSample(found);
                      }}
                      className="w-full min-w-0 rounded-lg border border-[#DCE7F3] bg-[#F8FBFF] px-3 py-1.5 text-sm font-bold text-[#102347] focus:border-[#0891B2]"
                    >
                      {!selectedSampleId && <option value="">Custom uploaded summary</option>}
                      {samples.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.condition} ({s.patient_label})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* Col 2: Spoken Audio Guide */}
              <div className="p-5 sm:p-6 flex flex-col justify-between gap-3">
                <div>
                  <div className="text-sm text-[#4A5B75]">Spoken audio guide</div>
                  <p className="text-base font-bold text-[#102347] mt-0.5">
                    Listen to plain instructions aloud
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => handlePlayAudio('en')}
                    disabled={!plan || audioLoadingLang !== null}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-bold border transition-[background-color,border-color,color] duration-150 disabled:opacity-45 ${
                      playingLang === 'en'
                        ? 'bg-[#102347] border-[#102347] text-white'
                        : 'bg-[#F8FBFF] border-[#DCE7F3] text-[#102347] hover:border-[#0891B2]'
                    }`}
                  >
                    {audioLoadingLang === 'en' ? (
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    ) : playingLang === 'en' ? (
                      <Square className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <Play className="w-3.5 h-3.5 text-[#0891B2]" aria-hidden="true" />
                    )}
                    {playingLang === 'en' ? 'Stop English' : 'English'}
                  </button>

                  <button
                    type="button"
                    onClick={() => handlePlayAudio('hi')}
                    disabled={!plan || audioLoadingLang !== null}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-bold font-hi border transition-[background-color,border-color,color] duration-150 disabled:opacity-45 ${
                      playingLang === 'hi'
                        ? 'bg-[#102347] border-[#102347] text-white'
                        : 'bg-[#F8FBFF] border-[#DCE7F3] text-[#102347] hover:border-[#0891B2]'
                    }`}
                  >
                    {audioLoadingLang === 'hi' ? (
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    ) : playingLang === 'hi' ? (
                      <Square className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <Play className="w-3.5 h-3.5 text-[#0891B2]" aria-hidden="true" />
                    )}
                    {playingLang === 'hi' ? 'रोकें' : 'हिन्दी सुनें'}
                  </button>
                </div>

                {audioError && (
                  <p role="alert" className="text-sm font-bold text-[#DC2626]">
                    {audioError}
                  </p>
                )}
              </div>

              {/* Col 3: Faithfulness Verification & Readability Proof */}
              <div className="p-5 sm:p-6 flex flex-col justify-between gap-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-sm text-[#4A5B75]">Clinical verification</div>
                    {plan ? (
                      <div className="mt-0.5 flex items-baseline gap-2.5 tabular-nums">
                        <span
                          className={`text-xl sm:text-2xl font-bold ${
                            plan.faithfulness.passed ? 'text-[#059669]' : 'text-[#DC2626]'
                          }`}
                        >
                          {plan.faithfulness.score}% verified
                        </span>
                        {readingClass !== null && (
                          <span className="text-sm font-bold text-[#4A5B75]">
                            Class {readingClass} (FKGL {plan.readability.fk_grade_en})
                          </span>
                        )}
                      </div>
                    ) : (
                      <div className="text-base font-bold text-[#4A5B75] mt-0.5">
                        {loading ? 'Checking notes...' : 'Ready to verify'}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-sm font-bold">
                  <button
                    type="button"
                    onClick={() => setIntakeOpen((v) => !v)}
                    className="text-[#0891B2] hover:text-[#102347] transition-[color] duration-150"
                  >
                    {intakeOpen ? 'Close summary input' : 'Upload or edit summary'}
                  </button>

                  <button
                    type="button"
                    onClick={() => onSelectTab('eval')}
                    className="inline-flex items-center gap-1 text-[#102347] hover:text-[#0891B2] transition-[color] duration-150"
                  >
                    Audit report
                    <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </section>

            {/* Collapsible Slide-Down Intake Drawer */}
            <IntakeDrawer
              open={intakeOpen || !plan}
              canClose={Boolean(plan)}
              samples={samples}
              selectedSampleId={selectedSampleId}
              summaryText={summaryText}
              loading={loading}
              error={error}
              onClose={() => setIntakeOpen(false)}
              onSelectSample={handleSelectSample}
              onChangeText={(txt) => {
                setSummaryText(txt);
                if (selectedSampleId) setSelectedSampleId('');
              }}
              onGenerate={handleGenerate}
              onUploadFile={handleUploadFile}
            />

            {/* Main Clinical Content */}
            {plan ? (
              <div className="space-y-8">
                {!plan.faithfulness.passed && (
                  <AuditBanner
                    faithfulness={plan.faithfulness}
                    readability={plan.readability}
                    modeUsed={plan.mode_used}
                  />
                )}

                {activeTab === 'careplan' && (
                  <CarePlanView
                    plan={plan}
                    langMode={langMode}
                    onOpenTimetable={() => onSelectTab('timetable')}
                    onOpenFridgeSheet={() => onSelectTab('fridge')}
                  />
                )}
                {activeTab === 'timetable' && (
                  <TimetableView timetable={plan.timetable} langMode={langMode} />
                )}
                {activeTab === 'fridge' && <FridgeSheet plan={plan} langMode={langMode} />}

                {/* Print A4 Fridge Sheet cleanly regardless of active tab */}
                {activeTab !== 'fridge' && (
                  <div className="hidden print:block">
                    <FridgeSheet plan={plan} langMode={langMode} hideToolbar />
                  </div>
                )}
              </div>
            ) : (
              !intakeOpen && (
                <div className="clinical-surface p-12 text-center text-base text-[#4A5B75] no-print">
                  {loading
                    ? 'Reading discharge summary and verifying your patient care plan...'
                    : 'Choose a sample case or upload a discharge summary to generate a verified care plan.'}
                </div>
              )
            )}
          </>
        )}
      </main>

      {/* Clean Minimal Clinical Footer */}
      <footer className="bg-white border-t border-[#DCE7F3] mt-12 no-print">
        <div className="max-w-[1400px] mx-auto px-5 sm:px-8 lg:px-10 py-6 flex flex-wrap items-center justify-between gap-4 text-sm text-[#4A5B75]">
          <div>
            <strong className="text-[#102347]">MediSaral</strong> &middot; HC-02 Discharge Summary to
            Patient Care Plan (English Class-8 &amp; हिन्दी)
          </div>
          <div>
            Every medicine, dose, and follow-up date is anchored strictly to the source hospital note.
          </div>
        </div>
      </footer>
    </div>
  );
};
