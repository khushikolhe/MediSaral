import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  CalendarDays,
  ClipboardCheck,
  HeartPulse,
  Languages,
  Printer,
  Sheet,
  ShieldCheck,
} from 'lucide-react';
import { fetchSamples, generateCarePlan, uploadSummaryFile } from './api';
import { AuditBanner } from './components/AuditBanner';
import { CarePlanView } from './components/CarePlanView';
import { FridgeSheet } from './components/FridgeSheet';
import { HealixHero } from './components/HealixHero';
import { JudgeEvalDashboard } from './components/JudgeEvalDashboard';
import { TimetableView } from './components/TimetableView';
import type { CarePlanResponse, LanguageMode, SampleCase } from './types';

type ActiveTab = 'careplan' | 'timetable' | 'fridge' | 'eval';

const NAV_TABS = [
  { id: 'careplan', label: 'Care Plan', Icon: ClipboardCheck },
  { id: 'timetable', label: '7-Day Schedule', Icon: CalendarDays },
  { id: 'fridge', label: 'A4 Fridge Sheet', Icon: Sheet },
  { id: 'eval', label: 'Audit Report', Icon: BarChart3 },
] as const;

export const App: React.FC = () => {
  const [samples, setSamples] = useState<SampleCase[]>([]);
  const [selectedSampleId, setSelectedSampleId] = useState<string>('');
  const [summaryText, setSummaryText] = useState<string>('');
  const [plan, setPlan] = useState<CarePlanResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [langMode, setLangMode] = useState<LanguageMode>('bilingual');
  const [activeTab, setActiveTab] = useState<ActiveTab>('careplan');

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
        true,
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
      const generated = await uploadSummaryFile(file, true);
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

  const jumpToSection = (sectionId: string) => {
    window.requestAnimationFrame(() => {
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6FAFE] text-[#102347]">
      {/* Clean Healix-Inspired Header (Widened Canvas: max-w-[1440px]) */}
      <header className="sticky top-0 z-30 bg-[#EAF3FC]/95 backdrop-blur-md border-b border-[#DCE7F3] no-print">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-3.5 flex flex-wrap items-center justify-between gap-4">
          {/* Wordmark */}
          <div className="flex items-baseline">
            <h1 className="font-display text-2xl sm:text-[1.65rem] font-medium tracking-tight text-[#102347]">
              MediSaral<sup className="text-[#257CE2] font-sans text-sm font-bold ml-0.5">+</sup>
            </h1>
          </div>

          {/* Center Flat Navigation Links (Desktop) */}
          <nav aria-label="Primary Views" className="hidden lg:flex items-center gap-8">
            {NAV_TABS.map(({ id, label }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  aria-current={active ? 'page' : undefined}
                  className={`py-1.5 text-sm font-bold border-b-2 transition-colors ${
                    active
                      ? 'text-[#102347] border-[#257CE2]'
                      : 'text-[#4B5B76] border-transparent hover:text-[#102347]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </nav>

          {/* Right Controls: Language Toggle & Outlined Print Button */}
          <div className="flex items-center gap-3">
            <div
              role="group"
              aria-label="Care plan language"
              className="inline-flex items-center rounded-full border border-[#D3E1F0] bg-white p-0.5"
            >
              <Languages className="w-4 h-4 text-[#4B5B76] ml-2.5 mr-1 hidden sm:block" aria-hidden="true" />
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
                    className={`px-3 sm:px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-bold transition-colors ${
                      active
                        ? 'bg-[#102347] text-white'
                        : 'text-[#4B5B76] hover:text-[#102347]'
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
                className="inline-flex items-center gap-2 px-4 py-2 rounded-[2px] border border-[#102347]/45 bg-transparent hover:bg-white text-xs sm:text-sm font-bold text-[#102347] transition-colors"
              >
                <Printer className="w-4 h-4" aria-hidden="true" />
                <span className="hidden sm:inline">Print A4</span>
              </button>
            )}
          </div>
        </div>

        {/* Mobile / Tablet Navigation Bar */}
        <div className="lg:hidden border-t border-[#DCE7F3] px-5 py-2.5 overflow-x-auto">
          <nav aria-label="Mobile Views" className="inline-flex items-center gap-2 min-w-max">
            {NAV_TABS.map(({ id, label, Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  aria-current={active ? 'page' : undefined}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors ${
                    active
                      ? 'bg-[#102347] text-white'
                      : 'bg-white text-[#4B5B76] border border-[#DCE7F3]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  {label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content (Widened Canvas + Generous Fold Spacing) */}
      <main className="flex-1 w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-8 sm:py-10 space-y-10 sm:space-y-12">
        {activeTab === 'eval' ? (
          <JudgeEvalDashboard />
        ) : (
          <>
            <HealixHero
              samples={samples}
              selectedSampleId={selectedSampleId}
              summaryText={summaryText}
              loading={loading}
              error={error}
              plan={plan}
              onSelectSample={handleSelectSample}
              onChangeText={(txt) => {
                setSummaryText(txt);
                if (selectedSampleId) setSelectedSampleId('');
              }}
              onGenerate={handleGenerate}
              onUploadFile={handleUploadFile}
              onNavigateTab={(tab) => setActiveTab(tab)}
              onJumpToSection={jumpToSection}
            />

            {plan ? (
              <div className="space-y-10 sm:space-y-12">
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
                    onOpenTimetable={() => setActiveTab('timetable')}
                    onOpenFridgeSheet={() => setActiveTab('fridge')}
                  />
                )}
                {activeTab === 'timetable' && (
                  <TimetableView timetable={plan.timetable} langMode={langMode} />
                )}
                {activeTab === 'fridge' && <FridgeSheet plan={plan} langMode={langMode} />}

                {/* Ensure A4 Fridge Sheet prints cleanly even when another tab is active */}
                {activeTab !== 'fridge' && (
                  <div className="hidden print:block">
                    <FridgeSheet plan={plan} langMode={langMode} hideToolbar />
                  </div>
                )}
              </div>
            ) : (
              <div className="healix-card p-12 text-center text-base text-[#4B5B76] no-print">
                {loading
                  ? 'Reading discharge summary and preparing your patient care plan...'
                  : 'Select a clinical case or upload a discharge summary above to create a verified care plan.'}
              </div>
            )}
          </>
        )}
      </main>

      {/* Project Footer */}
      <footer className="bg-white border-t border-[#DCE7F3] mt-10 no-print">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-8 sm:py-10">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
            {/* Brand & Mission */}
            <div className="md:col-span-5 space-y-2.5">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-full bg-[#EAF2FD] text-[#257CE2] inline-flex items-center justify-center">
                  <HeartPulse className="w-4 h-4" aria-hidden="true" />
                </span>
                <span className="font-display text-2xl font-medium text-[#102347]">
                  MediSaral<sup className="text-[#257CE2] font-sans text-xs font-bold ml-0.5">+</sup>
                </span>
              </div>
              <p className="text-sm text-[#4B5B76] max-w-md leading-relaxed">
                Turning complex hospital discharge summaries into simple, verified care plans in English and Hindi for patients and caregivers.
              </p>
            </div>

            {/* Quick Navigation */}
            <div className="md:col-span-3 space-y-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-[#102347]">
                Quick Links
              </div>
              <ul className="space-y-1.5 text-sm">
                {NAV_TABS.map(({ id, label }) => (
                  <li key={id}>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab(id);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="text-[#4B5B76] hover:text-[#257CE2] font-semibold transition-colors"
                    >
                      {label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Clinical Safety Note */}
            <div className="md:col-span-4 space-y-2.5">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#102347]">
                <ShieldCheck className="w-4 h-4 text-[#059669]" aria-hidden="true" />
                Patient Safety &amp; Accuracy
              </div>
              <p className="text-sm text-[#4B5B76] leading-relaxed">
                Every medicine, dose, and follow-up date is anchored directly to your hospital discharge summary. Always contact your doctor or visit emergency care if warning signs appear.
              </p>
            </div>
          </div>

          <div className="mt-8 pt-5 border-t border-[#DCE7F3] flex flex-wrap items-center justify-between gap-3 text-xs text-[#4B5B76]">
            <span>MediSaral+ &bull; Patient Care Plans in English &amp; Hindi</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;
