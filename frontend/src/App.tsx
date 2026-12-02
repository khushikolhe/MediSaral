import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  CalendarDays,
  ClipboardCheck,
  HeartPulse,
  Languages,
  Printer,
  Sheet,
} from 'lucide-react';
import { fetchHealth, fetchSamples, generateCarePlan, uploadSummaryFile } from './api';
import { AuditBanner } from './components/AuditBanner';
import { AudioPlayerBar } from './components/AudioPlayerBar';
import { BentoClinicalStats } from './components/BentoClinicalStats';
import { CarePlanView } from './components/CarePlanView';
import { FridgeSheet } from './components/FridgeSheet';
import { InputWorkbench } from './components/InputWorkbench';
import { JudgeEvalDashboard } from './components/JudgeEvalDashboard';
import { TimetableView } from './components/TimetableView';
import type { CarePlanResponse, LanguageMode, SampleCase } from './types';

type ActiveTab = 'careplan' | 'fridge' | 'timetable' | 'eval';

export const App: React.FC = () => {
  const [samples, setSamples] = useState<SampleCase[]>([]);
  const [selectedSampleId, setSelectedSampleId] = useState<string>('');
  const [summaryText, setSummaryText] = useState<string>('');
  const [useLlm, setUseLlm] = useState<boolean>(true);
  const [geminiConfigured, setGeminiConfigured] = useState<boolean>(false);
  const [plan, setPlan] = useState<CarePlanResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [langMode, setLangMode] = useState<LanguageMode>('bilingual');
  const [activeTab, setActiveTab] = useState<ActiveTab>('careplan');

  useEffect(() => {
    const init = async () => {
      try {
        const [healthRes, samplesRes] = await Promise.all([fetchHealth(), fetchSamples()]);
        setGeminiConfigured(Boolean(healthRes.gemini_configured));
        setSamples(samplesRes);
        if (samplesRes.length > 0) {
          const first = samplesRes[0];
          setSelectedSampleId(first.id);
          setSummaryText(first.summary_text);
          setLoading(true);
          const generated = await generateCarePlan(first.summary_text, first.id, true);
          setPlan(generated);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to connect to backend API');
      } finally {
        setLoading(false);
      }
    };
    void init();
  }, []);

  const handleSelectSample = async (sample: SampleCase) => {
    setSelectedSampleId(sample.id);
    setSummaryText(sample.summary_text);
    setError(null);
    setLoading(true);
    try {
      const generated = await generateCarePlan(sample.summary_text, sample.id, useLlm);
      setPlan(generated);
      if (activeTab === 'eval') setActiveTab('careplan');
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
        useLlm,
      );
      setPlan(generated);
      if (activeTab === 'eval') setActiveTab('careplan');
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
      const generated = await uploadSummaryFile(file, useLlm);
      setSelectedSampleId('');
      setSummaryText(generated.source_text);
      setPlan(generated);
      if (activeTab === 'eval') setActiveTab('careplan');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'File upload failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F3F2EE] text-[#181A1B]">
      {/* Floating Bento Navigation Header */}
      <header className="sticky top-0 z-20 pt-3 px-4 sm:px-6 no-print">
        <div className="max-w-7xl mx-auto bento-card rounded-2xl px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-3 bg-white/95 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#EAF1FB] border border-[#D4E3F8] text-[#0E7490] flex items-center justify-center shrink-0">
              <HeartPulse className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg sm:text-xl font-bold tracking-tight text-[#181A1B]">
                  MediSaral
                </h1>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#E7F6EE] text-[#047857]">
                  HC-02
                </span>
              </div>
              <p className="text-xs text-[#555961]">
                Discharge Summary to Verified English &amp; Hindi Care Plan
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Language Mode Pill Switcher (Dribbble Single Person / Family toggle aesthetic) */}
            <div
              role="group"
              aria-label="Care plan language"
              className="inline-flex items-center rounded-full border border-[#E6E4DF] bg-[#F7F6F3] p-1"
            >
              <Languages className="w-3.5 h-3.5 text-[#555961] ml-2 mr-1.5" aria-hidden="true" />
              {(
                [
                  { id: 'en', label: 'EN' },
                  { id: 'hi', label: 'हिन्दी' },
                  { id: 'bilingual', label: 'Bilingual' },
                ] as const
              ).map((opt) => {
                const active = langMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setLangMode(opt.id)}
                    aria-pressed={active}
                    className={`px-3 py-1 rounded-full text-xs font-bold transition-colors ${
                      active
                        ? 'bg-[#D7E9DF] text-[#14532D] border border-[#9DC3AE]'
                        : 'text-[#555961] hover:text-[#181A1B] border border-transparent'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {plan && (
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[#E6E4DF] bg-white hover:bg-[#F7F6F3] text-xs font-bold text-[#181A1B] transition-colors"
              >
                <Printer className="w-3.5 h-3.5 text-[#0E7490]" aria-hidden="true" />
                Print A4 Sheet
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-5 sm:py-6 space-y-5">
        {/* Asymmetric Bento Top Row: Left Workbench + Right Verified Snapshot & Clear Next Plans */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch no-print">
          <div className="lg:col-span-7">
            <InputWorkbench
              samples={samples}
              selectedSampleId={selectedSampleId}
              summaryText={summaryText}
              useLlm={useLlm}
              loading={loading}
              geminiConfigured={geminiConfigured}
              error={error}
              onSelectSample={handleSelectSample}
              onChangeText={(txt) => {
                setSummaryText(txt);
                if (selectedSampleId) setSelectedSampleId('');
              }}
              onToggleLlm={setUseLlm}
              onGenerate={handleGenerate}
              onUploadFile={handleUploadFile}
            />
          </div>
          <div className="lg:col-span-5">
            <BentoClinicalStats
              plan={plan}
              loading={loading}
              onNavigateTab={(tab) => setActiveTab(tab)}
            />
          </div>
        </div>

        {/* Segmented View Navigation Bento Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 no-print">
          <nav
            aria-label="Output Views"
            className="inline-flex flex-wrap gap-1.5 bg-white border border-[#E6E4DF] rounded-2xl p-1.5 shadow-2xs"
          >
            {(
              [
                { id: 'careplan', label: 'Patient Care Plan', Icon: ClipboardCheck },
                { id: 'fridge', label: 'A4 Fridge Sheet', Icon: Sheet },
                { id: 'timetable', label: '7-Day Timetable', Icon: CalendarDays },
                { id: 'eval', label: 'Judge Eval Dashboard', Icon: BarChart3 },
              ] as const
            ).map(({ id, label, Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  aria-current={active ? 'page' : undefined}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors ${
                    active
                      ? 'bg-[#0E7490] text-white shadow-2xs'
                      : 'bg-transparent text-[#374151] hover:text-[#181A1B] hover:bg-[#F7F6F3]'
                  }`}
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                  {label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Active Panel */}
        {activeTab === 'eval' ? (
          <JudgeEvalDashboard />
        ) : plan ? (
          <div className="space-y-5">
            <AuditBanner
              faithfulness={plan.faithfulness}
              readability={plan.readability}
              modeUsed={plan.mode_used}
            />

            <AudioPlayerBar
              scriptEn={plan.audio_script_en}
              scriptHi={plan.audio_script_hi}
            />

            {activeTab === 'careplan' && <CarePlanView plan={plan} langMode={langMode} />}
            {activeTab === 'fridge' && <FridgeSheet plan={plan} langMode={langMode} />}
            {activeTab === 'timetable' && (
              <TimetableView timetable={plan.timetable} langMode={langMode} />
            )}

            {/* Ensure A4 Fridge Sheet prints cleanly even when another tab is active */}
            {activeTab !== 'fridge' && (
              <div className="hidden print:block">
                <FridgeSheet plan={plan} langMode={langMode} hideToolbar />
              </div>
            )}
          </div>
        ) : (
          <div className="bento-card p-10 text-center text-[#555961] no-print">
            {loading
              ? 'Analyzing discharge summary and verifying clinical faithfulness...'
              : 'Select a sample case or paste a discharge summary above to generate a verified care plan.'}
          </div>
        )}
      </main>
    </div>
  );
};

export default App;
