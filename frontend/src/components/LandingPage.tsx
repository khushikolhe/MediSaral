import React, { useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Check,
  Menu,
  X,
} from 'lucide-react';
import type { DashboardTab } from '../router';

interface LandingPageProps {
  onOpenDashboard: (tab?: DashboardTab) => void;
}

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

const BEFORE_AFTER_CASES = [
  {
    domain: 'Type 2 Diabetes Discharge',
    rawTitle: 'Hospital discharge prescription',
    rawLines: [
      'Dx: T2DM with uncontrolled hyperglycemia (HbA1c 9.4%)',
      '1. Tab. Metformin 500 mg BD PC x 30 days',
      '2. Tab. Glimepiride 1 mg OD BBF x 30 days',
      'Red flags: Hypoglycemia (<70 mg/dL), sweating, dizziness',
      'F/U: Medicine OPD on 22-Mar-2026 at 10:00 AM with FBS/PPBS',
    ],
    plainEn: 'Take 1 tablet of Metformin 500 mg twice daily after breakfast and dinner for 30 days.',
    plainHi: 'Metformin 500 mg की 1 गोली दिन में दो बार नाश्ते और रात के खाने के बाद 30 दिनों तक लें।',
    followUp: 'Medicine OPD on 22-Mar-2026 at 10:00 AM',
    sourceSpan: 'Tab. Metformin 500 mg BD PC x 30 days',
  },
  {
    domain: 'Cardiac Recovery & Taper',
    rawTitle: 'Hospital discharge prescription',
    rawLines: [
      'Dx: Acute coronary syndrome post-stenting, stable at discharge',
      '1. Tab. Ecosprin 75 mg OD PC lifelong',
      '2. Tab. Atorvastatin 40 mg HS x 30 days',
      '3. Tab. Clopidogrel 75 mg OD PC x 30 days',
      'F/U: Cardiology OPD on 18-Mar-2026 at 9:30 AM',
    ],
    plainEn: 'Take 1 tablet of Atorvastatin 40 mg once every night at bedtime for 30 days.',
    plainHi: 'Atorvastatin 40 mg की 1 गोली रोज़ रात को सोने से पहले 30 दिनों तक लें।',
    followUp: 'Cardiology OPD on 18-Mar-2026 at 9:30 AM',
    sourceSpan: 'Tab. Atorvastatin 40 mg HS x 30 days',
  },
  {
    domain: 'Post-Op Wound Care',
    rawTitle: 'Hospital discharge prescription',
    rawLines: [
      'Dx: Post-laparoscopic cholecystectomy, day 3 recovery',
      '1. Tab. Augmentin 625 mg BD PC x 5 days',
      '2. Tab. Paracetamol 650 mg TDS PC x 3 days, then SOS',
      'Red flags: Fever > 100.4 F, wound redness, pus discharge',
      'F/U: Surgery OPD on 15-Mar-2026 for suture check',
    ],
    plainEn: 'Take 1 tablet of Augmentin 625 mg twice daily after meals for 5 days. Finish the full course.',
    plainHi: 'Augmentin 625 mg की 1 गोली दिन में दो बार खाने के बाद 5 दिनों तक पूरा कोर्स लें।',
    followUp: 'Surgery OPD on 15-Mar-2026 for suture check',
    sourceSpan: 'Tab. Augmentin 625 mg BD PC x 5 days',
  },
];

const DELIVERABLES: {
  title: string;
  subtitle: string;
  tab: DashboardTab;
  preview: 'plan' | 'timetable' | 'fridge' | 'audit';
}[] = [
  {
    title: 'Verified care plan',
    subtitle: 'Class-8 English and Hindi with line-level source proof',
    tab: 'careplan',
    preview: 'plan',
  },
  {
    title: 'Seven-day timetable',
    subtitle: 'Maps morning to night slots, tapers, and SOS doses',
    tab: 'timetable',
    preview: 'timetable',
  },
  {
    title: 'One-page A4 fridge sheet',
    subtitle: 'High-contrast kitchen chart formatted for single-page print',
    tab: 'fridge',
    preview: 'fridge',
  },
  {
    title: 'Judge evaluation audit',
    subtitle: 'Shared Faithfulness Gate and FKGL batch verification',
    tab: 'eval',
    preview: 'audit',
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({ onOpenDashboard }) => {
  const prefersReduced = useReducedMotion();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [slideIdx, setSlideIdx] = useState(0);

  const heroRef = useRef<HTMLDivElement | null>(null);
  const lenisRef = useRef<Lenis | null>(null);

  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const heroImgScale = useTransform(heroScroll, [0, 1], [1, 1.08]);
  const heroImgY = useTransform(heroScroll, [0, 1], ['0%', '8%']);

  // Initialize Lenis smooth scroll cleanly (disabled for reduced motion)
  useEffect(() => {
    if (prefersReduced) return;

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    lenisRef.current = lenis;

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [prefersReduced]);

  // Header surface separation once scrolled past hero
  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 48);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (!el) return;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(el, { offset: -76 });
    } else {
      el.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth' });
    }
  };

  const activeCase = BEFORE_AFTER_CASES[slideIdx];

  return (
    <div className="min-h-screen bg-white text-[#0A0A0A]">
      {/* Fixed Single-Line Header: borderless over hero, crisp surface separation on scroll */}
      <header
        className={`fixed top-0 inset-x-0 z-40 transition-[background-color,border-color,backdrop-filter] duration-200 ${
          scrolled
            ? 'bg-white/95 backdrop-blur-md border-b border-[#E4E7EC]'
            : 'bg-transparent border-b border-transparent'
        }`}
      >
        <div className="max-w-[1400px] mx-auto px-5 sm:px-8 lg:px-12 h-18 flex items-center justify-between gap-4">
          {/* Brand Wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              if (lenisRef.current) lenisRef.current.scrollTo(0);
              else window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
            }}
            className={`inline-flex items-center gap-2 text-xl sm:text-2xl font-bold tracking-[-0.03em] transition-[color] duration-200 ${
              scrolled ? 'text-[#0A0A0A]' : 'text-white'
            }`}
          >
            <span
              className="w-6 h-6 rounded-md bg-[#0891B2] text-white inline-flex items-center justify-center text-sm font-bold leading-none"
              aria-hidden="true"
            >
              +
            </span>
            MediSaral
          </a>

          {/* Center Single-Line Navigation Pill (matching video nav cadence) */}
          <nav
            aria-label="Landing sections"
            className={`hidden md:flex items-center gap-1 rounded-full px-1.5 py-1 transition-[background-color,border-color] duration-200 ${
              scrolled
                ? 'bg-[#F4F6F8] border border-[#E4E7EC]'
                : 'bg-white/16 backdrop-blur-md border border-white/25'
            }`}
          >
            {[
              { id: 'capabilities', label: 'Capabilities' },
              { id: 'proof', label: 'Live proof' },
              { id: 'architecture', label: 'Architecture' },
              { id: 'deliverables', label: 'Deliverables' },
              { id: 'results', label: 'Results' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollToSection(item.id)}
                className={`px-4 py-1.5 rounded-full text-sm font-bold transition-[background-color,color] duration-150 whitespace-nowrap ${
                  scrolled
                    ? 'text-[#3F3F46] hover:text-[#0A0A0A] hover:bg-white'
                    : 'text-white/90 hover:text-white hover:bg-white/15'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Right Single Primary Action + Mobile Menu Trigger */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onOpenDashboard('careplan')}
              className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold bg-[#0A0A0A] text-white hover:bg-[#0891B2] transition-[background-color] duration-200 whitespace-nowrap"
            >
              Open workspace
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className={`md:hidden p-2 rounded-full transition-[background-color,color] duration-150 ${
                scrolled
                  ? 'text-[#0A0A0A] hover:bg-[#F4F6F8]'
                  : 'text-white hover:bg-white/15'
              }`}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile dropdown */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18, ease: EASE_OUT }}
              className="md:hidden bg-white border-b border-[#E4E7EC] px-6 py-4 space-y-2"
            >
              {[
                { id: 'capabilities', label: 'Capabilities' },
                { id: 'proof', label: 'Live proof' },
                { id: 'architecture', label: 'Architecture' },
                { id: 'deliverables', label: 'Deliverables' },
                { id: 'results', label: 'Results' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollToSection(item.id)}
                  className="block w-full text-left py-2 text-base font-bold text-[#0A0A0A] hover:text-[#0891B2]"
                >
                  {item.label}
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main id="top">
        {/* BAND 1: Full-Bleed Atmospheric Photographic Hero (bleeding to y = 0) */}
        <section
          ref={heroRef}
          aria-label="MediSaral overview"
          className="relative w-full min-h-[100dvh] max-h-[1040px] flex flex-col justify-between overflow-hidden bg-[#101B24]"
        >
          {/* Full-bleed parallax hero photo */}
          <motion.div
            style={prefersReduced ? undefined : { scale: heroImgScale, y: heroImgY }}
            className="absolute inset-0 will-change-transform"
          >
            <img
              src="/images/hero-recovery.jpg"
              alt="Serene Indian patient resting peacefully in warm morning daylight at home"
              className="w-full h-full object-cover object-center"
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(95deg, rgba(10, 18, 28, 0.78) 0%, rgba(10, 18, 28, 0.46) 46%, rgba(10, 18, 28, 0.16) 100%)',
              }}
              aria-hidden="true"
            />
          </motion.div>

          {/* Hero Content Grid */}
          <div className="relative z-10 flex-1 max-w-[1400px] w-full mx-auto px-5 sm:px-8 lg:px-12 pt-24 pb-10 sm:pb-12 flex flex-col justify-between gap-8">
            {/* Monumental Staggered Kinetic Headline (echoing video 00:00 - 00:03) */}
            <div className="my-auto max-w-5xl space-y-5">
              <h1 className="text-white font-bold uppercase tracking-[-0.035em] leading-[0.95] text-[clamp(2.55rem,5.2vw,4.9rem)]">
                <span className="block overflow-hidden">
                  <motion.span
                    className="block sm:whitespace-nowrap"
                    initial={prefersReduced ? false : { y: '100%' }}
                    animate={{ y: 0 }}
                    transition={{ duration: 0.75, ease: EASE_OUT, delay: 0.05 }}
                  >
                    Clear care plans
                  </motion.span>
                </span>

                <span className="block overflow-hidden">
                  <motion.span
                    className="inline-flex items-center gap-3 sm:gap-4 sm:whitespace-nowrap"
                    initial={prefersReduced ? false : { y: '100%' }}
                    animate={{ y: 0 }}
                    transition={{ duration: 0.78, ease: EASE_OUT, delay: 0.16 }}
                  >
                    <span
                      className="inline-flex items-center justify-center w-[0.72em] h-[0.72em] rounded-[0.18em] bg-[#0891B2] text-white shrink-0"
                      aria-hidden="true"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        className="w-[0.52em] h-[0.52em]"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3.2"
                        strokeLinecap="round"
                      >
                        <path d="M12 5v14M5 12h14" />
                      </svg>
                    </span>
                    <span>Safer recovery</span>
                  </motion.span>
                </span>

                <span className="block overflow-hidden">
                  <motion.span
                    className="block sm:whitespace-nowrap"
                    initial={prefersReduced ? false : { y: '100%' }}
                    animate={{ y: 0 }}
                    transition={{ duration: 0.8, ease: EASE_OUT, delay: 0.27 }}
                  >
                    at home
                  </motion.span>
                </span>
              </h1>

              <motion.p
                initial={prefersReduced ? false : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, ease: EASE_OUT, delay: 0.38 }}
                className="text-base sm:text-lg text-white/90 max-w-xl leading-relaxed"
              >
                Turn dense hospital discharge summaries into verified Class-8 English and Hindi care
                plans without dropping a single medicine, dose, or follow-up date.
              </motion.p>
            </div>

            {/* Bottom Horizon Balance (matching video lower corners cleanly) */}
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, ease: EASE_OUT, delay: 0.46 }}
              className="flex flex-wrap items-end justify-between gap-6"
            >
              <div className="text-sm text-white/85 space-y-0.5">
                <div className="font-bold text-white">
                  Problem Statement HC-02 &middot; Clinical Faithfulness First
                </div>
                <div>Span-grounded extraction &middot; English Class-8 &amp; हिन्दी &middot; Offline-safe</div>
              </div>

              <button
                type="button"
                onClick={() => onOpenDashboard('careplan')}
                className="group inline-flex items-center gap-3 rounded-full pl-6 pr-2 py-2 bg-white text-[#0A0A0A] hover:bg-[#0891B2] hover:text-white text-sm font-bold transition-[background-color,color] duration-200"
              >
                <span>Launch care plan</span>
                <span className="w-9 h-9 rounded-full bg-[#0A0A0A] text-white group-hover:bg-white group-hover:text-[#0A0A0A] inline-flex items-center justify-center transition-[background-color,color,transform] duration-200 group-hover:translate-x-0.5">
                  <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                </span>
              </button>
            </motion.div>
          </div>
        </section>

        {/* BAND 2: Light Asymmetric Editorial Bento Grid (video 00:05 - 00:06) */}
        <section id="capabilities" className="bg-white py-20 sm:py-28">
          <div className="max-w-[1400px] mx-auto px-5 sm:px-8 lg:px-12 space-y-10 sm:space-y-12">
            <motion.h2
              initial={prefersReduced ? false : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.6, ease: EASE_OUT }}
              className="text-[clamp(2.1rem,4.5vw,3.5rem)] font-bold tracking-[-0.03em] leading-[1.06] text-[#0A0A0A] max-w-2xl"
            >
              Built for safe recovery at home
            </motion.h2>

            {/* Asymmetric Bento Grid matching video proportions */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
              {/* Tall Left Editorial Card: Span-Grounded Medicines */}
              <motion.button
                type="button"
                onClick={() => onOpenDashboard('careplan')}
                initial={prefersReduced ? false : { opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.55, ease: EASE_OUT }}
                className="group relative md:col-span-4 md:row-span-2 min-h-[360px] md:min-h-[540px] rounded-[24px] overflow-hidden text-left bg-[#101820]"
              >
                <img
                  src="/images/bento-meds.jpg"
                  alt="Neatly arranged medicine strips beside a glass of water"
                  className="absolute inset-0 w-full h-full object-cover transition-[transform] duration-500 group-hover:scale-105"
                />
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(10,16,24,0.62) 0%, rgba(10,16,24,0.12) 45%, rgba(10,16,24,0.68) 100%)',
                  }}
                  aria-hidden="true"
                />
                <div className="relative z-10 h-full p-7 flex flex-col justify-between">
                  <div className="space-y-1.5">
                    <h3 className="text-xl font-bold text-white">Exact medicine extraction</h3>
                    <p className="text-sm text-white/85 max-w-xs">
                      Preserves every drug, dose, unit, route, frequency, and taper step with line provenance.
                    </p>
                  </div>
                  <div className="flex justify-end">
                    <span className="w-10 h-10 rounded-full bg-white text-[#0A0A0A] inline-flex items-center justify-center transition-[transform] duration-200 group-hover:translate-x-1">
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </span>
                  </div>
                </div>
              </motion.button>

              {/* Center Top Photo Card: Bilingual Family Clarity */}
              <motion.button
                type="button"
                onClick={() => onOpenDashboard('careplan')}
                initial={prefersReduced ? false : { opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.55, ease: EASE_OUT, delay: 0.08 }}
                className="group relative md:col-span-4 min-h-[260px] rounded-[24px] overflow-hidden text-left bg-[#101820]"
              >
                <img
                  src="/images/bento-family.jpg"
                  alt="Indian family member reviewing a clear printed care plan at a sunny dining table"
                  className="absolute inset-0 w-full h-full object-cover transition-[transform] duration-500 group-hover:scale-105"
                />
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(10,16,24,0.62) 0%, rgba(10,16,24,0.18) 55%, rgba(10,16,24,0.58) 100%)',
                  }}
                  aria-hidden="true"
                />
                <div className="relative z-10 h-full p-6 flex flex-col justify-between">
                  <h3 className="text-xl font-bold text-white">Class-8 English and हिन्दी</h3>
                  <div className="flex items-end justify-between gap-3">
                    <p className="text-sm text-white/90">
                      Plain active sentences that keep strip names recognizable.
                    </p>
                    <span className="w-9 h-9 rounded-full bg-white text-[#0A0A0A] inline-flex items-center justify-center shrink-0 transition-[transform] duration-200 group-hover:translate-x-1">
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </span>
                  </div>
                </div>
              </motion.button>

              {/* Right Top Photo Card: Spoken Voice Guidance */}
              <motion.button
                type="button"
                onClick={() => onOpenDashboard('careplan')}
                initial={prefersReduced ? false : { opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.55, ease: EASE_OUT, delay: 0.14 }}
                className="group relative md:col-span-4 min-h-[260px] rounded-[24px] overflow-hidden text-left bg-[#101820]"
              >
                <img
                  src="/images/bento-audio.jpg"
                  alt="Hand holding smartphone on a sunlit bedside table"
                  className="absolute inset-0 w-full h-full object-cover transition-[transform] duration-500 group-hover:scale-105"
                />
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(10,16,24,0.62) 0%, rgba(10,16,24,0.18) 55%, rgba(10,16,24,0.58) 100%)',
                  }}
                  aria-hidden="true"
                />
                <div className="relative z-10 h-full p-6 flex flex-col justify-between">
                  <h3 className="text-xl font-bold text-white">Spoken audio narration</h3>
                  <div className="flex items-end justify-between gap-3">
                    <p className="text-sm text-white/90">
                      Listen in English or Hindi with built-in browser speech fallback.
                    </p>
                    <span className="w-9 h-9 rounded-full bg-white text-[#0A0A0A] inline-flex items-center justify-center shrink-0 transition-[transform] duration-200 group-hover:translate-x-1">
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </span>
                  </div>
                </div>
              </motion.button>

              {/* Bottom Center Card: 7-Day Tapering Schedule */}
              <motion.button
                type="button"
                onClick={() => onOpenDashboard('timetable')}
                initial={prefersReduced ? false : { opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.55, ease: EASE_OUT, delay: 0.16 }}
                className="group md:col-span-4 min-h-[260px] rounded-[24px] bg-[#EBF4FC] border border-[#D4E6F7] p-6 text-left flex flex-col justify-between transition-[border-color] duration-200 hover:border-[#0891B2]"
              >
                <div className="space-y-1.5">
                  <h3 className="text-xl font-bold text-[#102347]">Seven-day tapering schedule</h3>
                  <p className="text-sm text-[#4A5B75]">
                    Splits morning, afternoon, evening, night, and SOS doses across days 1 to 7.
                  </p>
                </div>
                <div className="pt-4 border-t border-[#D4E6F7] flex items-center justify-between text-sm font-bold text-[#102347] tabular-nums">
                  <span>Day 1 &rarr; Day 7 taper tracking</span>
                  <span className="w-9 h-9 rounded-full bg-white text-[#102347] inline-flex items-center justify-center transition-[transform] duration-200 group-hover:translate-x-1">
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </span>
                </div>
              </motion.button>

              {/* Bottom Right Editorial Tile (echoing video's clean text-forward corner tile) */}
              <motion.button
                type="button"
                onClick={() => onOpenDashboard('eval')}
                initial={prefersReduced ? false : { opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.55, ease: EASE_OUT, delay: 0.22 }}
                className="group md:col-span-4 min-h-[260px] rounded-[24px] bg-[#F6F7F9] border border-[#E4E7EC] p-6 text-left flex flex-col justify-between transition-[border-color] duration-200 hover:border-[#0A0A0A]"
              >
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-xl font-bold text-[#0A0A0A]">
                    Inspect the Faithfulness Gate
                  </h3>
                  <ArrowUpRight
                    className="w-5 h-5 text-[#0891B2] shrink-0 transition-[transform] duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </div>
                <p className="text-base text-[#52525B] leading-relaxed">
                  Hard penalties flag any dropped medicine, altered dose, missing follow-up date, or
                  ungrounded advice across both English and Hindi.
                </p>
              </motion.button>
            </div>
          </div>
        </section>

        {/* BAND 3: Deep Ink Kinetic Statement + 50/50 Interactive Before/After Split (video 00:07 - 00:08) */}
        <section id="proof" className="bg-[#0A0A0A] text-white pt-20 sm:pt-28">
          {/* Kinetic Typographic Rows with Inline Framed Visual Tiles */}
          <div className="max-w-[1400px] mx-auto px-5 sm:px-8 lg:px-12 pb-20 sm:pb-24">
            <div className="space-y-4 sm:space-y-6 text-center">
              <motion.div
                initial={prefersReduced ? false : { opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.4 }}
                transition={{ duration: 0.6, ease: EASE_OUT }}
                className="flex flex-wrap items-center justify-center gap-x-4 sm:gap-x-6 gap-y-3 text-[clamp(1.65rem,4vw,3.4rem)] font-bold tracking-[-0.03em] leading-tight"
              >
                <span>Zero dropped doses</span>
                <span className="inline-block w-14 h-10 sm:w-20 sm:h-13 rounded-xl overflow-hidden align-middle border border-white/15">
                  <img
                    src="/images/bento-meds.jpg"
                    alt=""
                    aria-hidden="true"
                    className="w-full h-full object-cover"
                  />
                </span>
                <span className="text-white/80">Plain English</span>
                <span className="font-hi text-[#38BDF8]">हिन्दी</span>
              </motion.div>

              <motion.div
                initial={prefersReduced ? false : { opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.4 }}
                transition={{ duration: 0.6, ease: EASE_OUT, delay: 0.08 }}
                className="flex flex-wrap items-center justify-center gap-x-4 sm:gap-x-6 gap-y-3 text-[clamp(1.65rem,4vw,3.4rem)] font-bold tracking-[-0.03em] leading-tight"
              >
                <span className="text-white/75">Every line grounded</span>
                <span className="inline-block w-14 h-10 sm:w-20 sm:h-13 rounded-xl overflow-hidden align-middle border border-white/15">
                  <img
                    src="/images/bento-family.jpg"
                    alt=""
                    aria-hidden="true"
                    className="w-full h-full object-cover"
                  />
                </span>
                <span>Verified safety</span>
              </motion.div>

              <motion.div
                initial={prefersReduced ? false : { opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.4 }}
                transition={{ duration: 0.6, ease: EASE_OUT, delay: 0.16 }}
                className="flex flex-wrap items-center justify-center gap-x-4 sm:gap-x-6 gap-y-3 text-[clamp(1.5rem,3.6vw,3rem)] font-bold tracking-[-0.025em] leading-tight"
              >
                <span className="px-5 py-1.5 rounded-full border border-white/30">
                  Class-8 readability
                </span>
                <span className="px-5 py-1.5 rounded-full border border-[#0891B2] text-[#38BDF8]">
                  Offline-safe engine
                </span>
                <span className="inline-block w-14 h-10 sm:w-20 sm:h-13 rounded-xl overflow-hidden align-middle border border-white/15">
                  <img
                    src="/images/bento-audio.jpg"
                    alt=""
                    aria-hidden="true"
                    className="w-full h-full object-cover"
                  />
                </span>
              </motion.div>
            </div>
          </div>

          {/* 50/50 Interactive Before / After Transformation Stage (echoing video split + < > controls) */}
          <div className="border-t border-white/12 grid grid-cols-1 lg:grid-cols-2">
            {/* Left Half: Dense Raw Clinical Discharge Note */}
            <div className="p-8 sm:p-12 lg:p-16 bg-[#111317] border-b lg:border-b-0 lg:border-r border-white/12 flex flex-col justify-between gap-8 min-h-[420px]">
              <div className="space-y-5">
                <div className="flex items-center justify-between gap-4">
                  <h3 className="text-xl sm:text-2xl font-bold text-white">
                    {activeCase.domain}
                  </h3>
                  <span className="text-sm text-white/60 tabular-nums">
                    {slideIdx + 1} / {BEFORE_AFTER_CASES.length}
                  </span>
                </div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={`raw-${slideIdx}`}
                    initial={prefersReduced ? false : { opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={prefersReduced ? undefined : { opacity: 0, y: -12 }}
                    transition={{ duration: 0.28, ease: EASE_OUT }}
                    className="space-y-3"
                  >
                    <p className="text-sm text-white/60">{activeCase.rawTitle}</p>
                    <div className="rounded-xl bg-black/55 border border-white/12 p-5 font-mono-span text-sm text-white/85 space-y-2 leading-relaxed">
                      {activeCase.rawLines.map((line, idx) => (
                        <div key={idx}>{line}</div>
                      ))}
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>

              <p className="text-sm text-white/65 max-w-md">
                Clinical shorthand like BD, TDS, HS, PC, and BBF creates preventable confusion once
                patients return home.
              </p>
            </div>

            {/* Right Half: Verified MediSaral Plain-Language Output */}
            <div className="p-8 sm:p-12 lg:p-16 bg-[#0B141D] flex flex-col justify-between gap-8 min-h-[420px]">
              <div className="space-y-5">
                <div className="flex items-center justify-between gap-4">
                  <h3 className="text-xl sm:text-2xl font-bold text-[#38BDF8]">
                    Verified patient care plan
                  </h3>
                  <div className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      aria-label="Previous clinical example"
                      onClick={() =>
                        setSlideIdx(
                          (i) => (i - 1 + BEFORE_AFTER_CASES.length) % BEFORE_AFTER_CASES.length,
                        )
                      }
                      className="w-10 h-10 rounded-full border border-white/25 text-white hover:bg-white hover:text-[#0A0A0A] inline-flex items-center justify-center transition-[background-color,color] duration-150"
                    >
                      <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label="Next clinical example"
                      onClick={() => setSlideIdx((i) => (i + 1) % BEFORE_AFTER_CASES.length)}
                      className="w-10 h-10 rounded-full border border-white/25 text-white hover:bg-white hover:text-[#0A0A0A] inline-flex items-center justify-center transition-[background-color,color] duration-150"
                    >
                      <ChevronRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={`plain-${slideIdx}`}
                    initial={prefersReduced ? false : { opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={prefersReduced ? undefined : { opacity: 0, y: -12 }}
                    transition={{ duration: 0.28, ease: EASE_OUT }}
                    className="space-y-4"
                  >
                    <div className="rounded-xl bg-white text-[#102347] p-6 space-y-3.5">
                      <p className="text-base font-bold leading-relaxed">{activeCase.plainEn}</p>
                      <p className="text-base font-hi text-[#102347] bg-[#F2F8FD] border-l-2 border-[#0891B2] px-3.5 py-2.5 rounded-r-md leading-relaxed">
                        {activeCase.plainHi}
                      </p>
                      <div className="pt-2 border-t border-[#E4EDF7] flex flex-wrap items-center justify-between gap-2 text-sm text-[#4A5B75]">
                        <span>Next visit: {activeCase.followUp}</span>
                        <span className="inline-flex items-center gap-1 font-bold text-[#059669]">
                          <Check className="w-4 h-4" aria-hidden="true" />
                          100% grounded
                        </span>
                      </div>
                    </div>

                    <div className="text-sm text-white/75 font-mono-span">
                      Anchor span: &ldquo;{activeCase.sourceSpan}&rdquo;
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>

              <div>
                <button
                  type="button"
                  onClick={() => onOpenDashboard('careplan')}
                  className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 bg-white text-[#0A0A0A] hover:bg-[#38BDF8] text-sm font-bold transition-[background-color] duration-150"
                >
                  Try this live in workspace
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* BAND 4: Light Editorial Architecture Story (video 00:09 - 00:10 "About" beat) */}
        <section id="architecture" className="bg-white py-24 sm:py-32">
          <div className="max-w-[1400px] mx-auto px-5 sm:px-8 lg:px-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
              {/* Left Column: Heading + Staggered Pipeline Inset */}
              <div className="lg:col-span-5 space-y-10">
                <motion.h2
                  initial={prefersReduced ? false : { opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.4 }}
                  transition={{ duration: 0.6, ease: EASE_OUT }}
                  className="text-[clamp(2.1rem,4.4vw,3.4rem)] font-bold tracking-[-0.03em] leading-[1.06] text-[#0A0A0A]"
                >
                  How MediSaral stays clinically faithful
                </motion.h2>

                <motion.div
                  initial={prefersReduced ? false : { opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{ duration: 0.6, ease: EASE_OUT, delay: 0.1 }}
                  className="rounded-2xl bg-[#F6F8FA] border border-[#E4E7EC] p-6 space-y-4"
                >
                  <div className="text-base font-bold text-[#0A0A0A]">
                    Four-stage offline-first pipeline
                  </div>
                  <ol className="divide-y divide-[#E4E7EC] text-sm">
                    <li className="py-3 first:pt-0">
                      <strong className="text-[#0A0A0A]">Deterministic extractor:</strong> parses
                      tables, dosages, Indian drug references, and clinical glossary terms with zero
                      API keys.
                    </li>
                    <li className="py-3">
                      <strong className="text-[#0A0A0A]">Exact span grounding:</strong> anchors
                      every medication, warning sign, diet item, and follow-up to a literal substring.
                    </li>
                    <li className="py-3">
                      <strong className="text-[#0A0A0A]">Bilingual simplifier:</strong> renders
                      Class-8 English and Devanagari Hindi with optional Gemini phrasing assist.
                    </li>
                    <li className="py-3 last:pb-0">
                      <strong className="text-[#0A0A0A]">Faithfulness Gate:</strong> rejects
                      ungrounded claims and shares identical scoring with{' '}
                      <code className="font-mono-span text-[#0891B2]">evaluate.py</code>.
                    </li>
                  </ol>
                </motion.div>
              </div>

              {/* Right Column: Editorial Copy + Wide Staggered Architectural Photo */}
              <div className="lg:col-span-7 space-y-8">
                <motion.div
                  initial={prefersReduced ? false : { opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{ duration: 0.6, ease: EASE_OUT }}
                  className="space-y-4 max-w-2xl"
                >
                  <p className="text-base text-[#3F3F46] leading-relaxed">
                    Patients leave hospitals with multi-page discharge summaries written for doctors,
                    not families. Generic language models rewrite them fluently, but fluency without
                    verification risks dropping a taper step, altering a dose, or inventing outside
                    medical advice.
                  </p>
                  <p className="text-base text-[#3F3F46] leading-relaxed">
                    MediSaral puts clinical faithfulness first. Our deterministic-first engine
                    extracts structured Pydantic slots, enforces dual-language verification in
                    English and Hindi, and runs completely offline even when no external LLM key is
                    configured.
                  </p>
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => onOpenDashboard('eval')}
                      className="inline-flex items-center gap-3 rounded-full pl-6 pr-2 py-2 bg-[#0A0A0A] text-white hover:bg-[#0891B2] text-sm font-bold transition-[background-color] duration-200"
                    >
                      <span>Inspect accuracy audit</span>
                      <span className="w-8 h-8 rounded-full bg-white text-[#0A0A0A] inline-flex items-center justify-center">
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </span>
                    </button>
                  </div>
                </motion.div>

                <motion.div
                  initial={prefersReduced ? false : { opacity: 0, y: 32 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.65, ease: EASE_OUT, delay: 0.1 }}
                  className="rounded-[24px] overflow-hidden border border-[#E4E7EC]"
                >
                  <img
                    src="/images/about-clinic.jpg"
                    alt="Calm sunlit modern outpatient consultation space"
                    className="w-full aspect-[16/10] object-cover"
                  />
                </motion.div>
              </div>
            </div>
          </div>
        </section>

        {/* BAND 5: Four Clinical Deliverables Gallery (video 00:11 - 00:12 4-col gallery) */}
        <section id="deliverables" className="bg-white pb-24 sm:pb-32">
          <div className="max-w-[1400px] mx-auto px-5 sm:px-8 lg:px-12 space-y-12">
            <motion.h2
              initial={prefersReduced ? false : { opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.55, ease: EASE_OUT }}
              className="text-center text-[clamp(1.9rem,3.6vw,2.75rem)] font-bold tracking-[-0.03em] text-[#0A0A0A]"
            >
              Four verified outputs from one discharge summary
            </motion.h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {DELIVERABLES.map((item, idx) => (
                <motion.button
                  key={item.title}
                  type="button"
                  onClick={() => onOpenDashboard(item.tab)}
                  initial={prefersReduced ? false : { opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.5, ease: EASE_OUT, delay: idx * 0.07 }}
                  className="group text-left space-y-4 focus:outline-none"
                >
                  {/* Minimal Gallery Preview Card */}
                  <div className="aspect-[4/4.3] rounded-[20px] bg-[#F5F7FA] border border-[#E4E7EC] p-6 flex flex-col justify-between transition-[border-color,transform] duration-200 group-hover:border-[#0891B2] group-hover:-translate-y-1">
                    {item.preview === 'plan' && (
                      <div className="my-auto space-y-3">
                        <div className="bg-white rounded-xl border border-[#DCE7F3] p-4 space-y-2">
                          <div className="flex items-center justify-between text-sm font-bold text-[#102347]">
                            <span>Metformin</span>
                            <span className="text-[#0891B2] tabular-nums">500 mg</span>
                          </div>
                          <div className="text-[13px] text-[#4A5B75]">
                            Take 1 tablet twice daily after meals.
                          </div>
                          <div className="text-[13px] font-hi text-[#102347] bg-[#F2F8FD] px-2.5 py-1.5 rounded">
                            नाश्ते और रात के खाने के बाद लें।
                          </div>
                        </div>
                        <div className="text-[13px] font-bold text-[#059669]">
                          Source line verified
                        </div>
                      </div>
                    )}

                    {item.preview === 'timetable' && (
                      <div className="my-auto bg-white rounded-xl border border-[#DCE7F3] overflow-hidden text-[12px] tabular-nums">
                        <div className="grid grid-cols-4 bg-[#F2F8FD] border-b border-[#DCE7F3] font-bold text-[#102347] p-2">
                          <span>Slot</span>
                          <span>D1</span>
                          <span>D3</span>
                          <span>D5</span>
                        </div>
                        {[
                          ['Morning', '40mg', '20mg', '10mg'],
                          ['Night', '40mg', '40mg', '40mg'],
                        ].map((row) => (
                          <div
                            key={row[0]}
                            className="grid grid-cols-4 border-b border-[#EBF2F9] last:border-b-0 p-2 text-[#4A5B75]"
                          >
                            <span className="font-bold text-[#102347]">{row[0]}</span>
                            <span className="text-[#0891B2] font-bold">{row[1]}</span>
                            <span>{row[2]}</span>
                            <span>{row[3]}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {item.preview === 'fridge' && (
                      <div className="my-auto bg-white rounded-xl border-2 border-[#102347] p-4 space-y-2.5 text-[12px]">
                        <div className="font-bold text-[#102347] border-b border-[#102347] pb-1.5">
                          A4 Home Fridge Chart
                        </div>
                        <div className="flex justify-between text-[#4A5B75]">
                          <span>Morning</span>
                          <span className="font-bold text-[#102347]">M T W T F S S</span>
                        </div>
                        <div className="flex justify-between text-[#4A5B75]">
                          <span>Night</span>
                          <span className="font-bold text-[#102347]">M T W T F S S</span>
                        </div>
                        <div className="border border-[#DC2626] bg-[#FEF2F2] text-[#991B1B] font-bold px-2 py-1 rounded">
                          Emergency warning box
                        </div>
                      </div>
                    )}

                    {item.preview === 'audit' && (
                      <div className="my-auto bg-white rounded-xl border border-[#DCE7F3] p-4 space-y-3 tabular-nums">
                        <div className="flex items-baseline justify-between">
                          <span className="text-2xl font-bold text-[#059669]">100%</span>
                          <span className="text-[13px] font-bold text-[#102347]">5 / 5 pass</span>
                        </div>
                        <div className="space-y-1.5 text-[13px] text-[#4A5B75]">
                          <div className="flex justify-between">
                            <span>Med recall</span>
                            <strong className="text-[#102347]">100%</strong>
                          </div>
                          <div className="flex justify-between">
                            <span>Hallucinations</span>
                            <strong className="text-[#059669]">0</strong>
                          </div>
                          <div className="flex justify-between">
                            <span>English FKGL</span>
                            <strong className="text-[#0891B2]">&le; 8.0</strong>
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="flex items-center justify-between text-sm font-bold text-[#0A0A0A]">
                      <span>Open view</span>
                      <ArrowUpRight className="w-4 h-4 text-[#0891B2]" aria-hidden="true" />
                    </div>
                  </div>

                  {/* Caption beneath gallery card */}
                  <div className="space-y-1 px-1">
                    <h3 className="text-base font-bold text-[#0A0A0A] group-hover:text-[#0891B2] transition-[color] duration-150">
                      {item.title}
                    </h3>
                    <p className="text-sm text-[#52525B]">{item.subtitle}</p>
                  </div>
                </motion.button>
              ))}
            </div>
          </div>
        </section>

        {/* BAND 6: Deep Ink Dual Bilingual Proof Band (video 00:13 - 00:14 "Your health, our priority") */}
        <section className="bg-[#0A0A0A] text-white py-24 sm:py-32">
          <div className="max-w-[1400px] mx-auto px-5 sm:px-8 lg:px-12 space-y-12">
            <motion.h2
              initial={prefersReduced ? false : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.6, ease: EASE_OUT }}
              className="text-[clamp(2rem,4.2vw,3.25rem)] font-bold tracking-[-0.03em] leading-tight"
            >
              Same clinical accuracy in English and Hindi
            </motion.h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-5xl mx-auto">
              {/* Left Tall Panel: Class-8 English */}
              <motion.div
                initial={prefersReduced ? false : { opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.6, ease: EASE_OUT }}
                className="rounded-[24px] bg-[#F6FAFE] text-[#102347] p-8 sm:p-10 flex flex-col justify-between gap-8 min-h-[380px]"
              >
                <div className="space-y-5">
                  <div className="flex items-center justify-between border-b border-[#DCE7F3] pb-4">
                    <h3 className="text-xl font-bold">Plain English (Class-8)</h3>
                    <span className="text-sm font-bold text-[#0891B2] tabular-nums">
                      FKGL &le; 8.0
                    </span>
                  </div>
                  <div className="space-y-4 text-base leading-relaxed">
                    <p>
                      <strong>Metformin 500 mg:</strong> Take 1 tablet in the morning and 1 tablet
                      at night, right after food, for 30 days.
                    </p>
                    <p>
                      <strong>Next doctor visit:</strong> Visit Medicine OPD on 22-Mar-2026 at 10:00
                      AM. Bring your fasting sugar report.
                    </p>
                  </div>
                </div>
                <div className="border-t border-[#DCE7F3] pt-4 text-sm font-bold text-[#DC2626]">
                  Go to the hospital immediately if you feel sudden sweating, shaking, or confusion.
                </div>
              </motion.div>

              {/* Right Tall Panel: Hindi Devanagari preserving exact strip names */}
              <motion.div
                initial={prefersReduced ? false : { opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.6, ease: EASE_OUT, delay: 0.1 }}
                className="rounded-[24px] bg-[#FFFFFF] text-[#102347] p-8 sm:p-10 flex flex-col justify-between gap-8 min-h-[380px]"
              >
                <div className="space-y-5">
                  <div className="flex items-center justify-between border-b border-[#DCE7F3] pb-4">
                    <h3 className="text-xl font-bold font-hi">सरल हिन्दी (देवनागरी)</h3>
                    <span className="text-sm font-bold text-[#059669]">Exact strip names</span>
                  </div>
                  <div className="space-y-4 text-base font-hi leading-relaxed">
                    <p>
                      <strong>Metformin 500 mg:</strong> 1 गोली सुबह और 1 गोली रात को, खाना खाने के
                      तुरंत बाद, 30 दिनों तक लें।
                    </p>
                    <p>
                      <strong>अगली डॉक्टर जांच:</strong> 22-Mar-2026 को सुबह 10:00 AM पर Medicine OPD
                      में जाएं। खाली पेट शुगर की रिपोर्ट साथ लाएं।
                    </p>
                  </div>
                </div>
                <div className="border-t border-[#DCE7F3] pt-4 text-sm font-bold font-hi text-[#DC2626]">
                  अचानक पसीना आने, कंपकंपी होने या चक्कर आने पर तुरंत अस्पताल जाएं।
                </div>
              </motion.div>
            </div>

            <div className="flex justify-end">
              <p className="text-sm text-white/75 max-w-md text-left sm:text-right">
                Medicine names and numeric doses stay unambiguous alongside Devanagari guidance so
                patients match medicine strips safely at home.
              </p>
            </div>
          </div>
        </section>

        {/* BAND 7: Light Asymmetric Results Mosaic (video 00:15 - 00:16 "Our work real results") */}
        <section id="results" className="bg-white py-24 sm:py-32">
          <div className="max-w-[1400px] mx-auto px-5 sm:px-8 lg:px-12 space-y-14">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
              <p className="lg:col-span-5 text-base text-[#52525B] max-w-md leading-relaxed">
                Every clinical transformation is verified automatically against five real-world
                hospital discharge domains: Diabetes, Post-Op Recovery, Cardiac, Respiratory, and
                Maternity.
              </p>
              <motion.h2
                initial={prefersReduced ? false : { opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.4 }}
                transition={{ duration: 0.6, ease: EASE_OUT }}
                className="lg:col-span-7 lg:text-right text-[clamp(2.1rem,4.4vw,3.4rem)] font-bold tracking-[-0.03em] leading-[1.06] text-[#0A0A0A]"
              >
                Measured clinical results
              </motion.h2>
            </div>

            {/* Asymmetric Staggered Results Mosaic */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
              <motion.div
                initial={prefersReduced ? false : { opacity: 0, y: 26 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.55, ease: EASE_OUT }}
                className="md:col-span-4 rounded-[24px] overflow-hidden border border-[#E4E7EC]"
              >
                <img
                  src="/images/bento-family.jpg"
                  alt="Caregiver reviewing plain-language home care schedule"
                  className="w-full aspect-[4/5] object-cover"
                />
              </motion.div>

              <div className="md:col-span-4 space-y-6 md:pt-10">
                <motion.div
                  initial={prefersReduced ? false : { opacity: 0, y: 26 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.55, ease: EASE_OUT, delay: 0.08 }}
                  className="rounded-[24px] bg-[#F6FAFE] border border-[#DCE7F3] p-7 space-y-2 tabular-nums"
                >
                  <div className="text-4xl font-bold text-[#059669]">100%</div>
                  <h3 className="text-base font-bold text-[#102347]">
                    Medication and dose recall
                  </h3>
                  <p className="text-sm text-[#4A5B75]">
                    Keyed on drug, dose, and frequency so multiple strengths of the same medicine
                    never merge or disappear.
                  </p>
                </motion.div>

                <motion.div
                  initial={prefersReduced ? false : { opacity: 0, y: 26 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.55, ease: EASE_OUT, delay: 0.14 }}
                  className="rounded-[24px] bg-[#0A0A0A] text-white p-7 space-y-2 tabular-nums"
                >
                  <div className="text-4xl font-bold text-[#38BDF8]">0</div>
                  <h3 className="text-base font-bold">Ungrounded additions permitted</h3>
                  <p className="text-sm text-white/75">
                    Any optional LLM phrasing that fails source grounding is flagged or rejected
                    automatically by the Faithfulness Gate.
                  </p>
                </motion.div>
              </div>

              <div className="md:col-span-4 space-y-6">
                <motion.div
                  initial={prefersReduced ? false : { opacity: 0, y: 26 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.55, ease: EASE_OUT, delay: 0.12 }}
                  className="rounded-[24px] bg-[#F6F7F9] border border-[#E4E7EC] p-7 space-y-2 tabular-nums"
                >
                  <div className="text-4xl font-bold text-[#0891B2]">&le; 8.0</div>
                  <h3 className="text-base font-bold text-[#0A0A0A]">
                    Class-8 English reading grade
                  </h3>
                  <p className="text-sm text-[#52525B]">
                    Short, active-voice instructions verified by live Flesch-Kincaid Grade Level
                    scoring across every output.
                  </p>
                </motion.div>

                <motion.div
                  initial={prefersReduced ? false : { opacity: 0, y: 26 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.55, ease: EASE_OUT, delay: 0.18 }}
                  className="rounded-[24px] overflow-hidden border border-[#E4E7EC]"
                >
                  <img
                    src="/images/bento-meds.jpg"
                    alt="Clean medicine blister packs organized for daily adherence"
                    className="w-full aspect-[4/3] object-cover"
                  />
                </motion.div>
              </div>
            </div>
          </div>
        </section>

        {/* BAND 8: Full-Bleed Closing CTA Banner (video 00:17 - 00:18) */}
        <section className="relative w-full min-h-[460px] flex items-center justify-center overflow-hidden bg-[#101820]">
          <img
            src="/images/closing-banner.jpg"
            alt="Calm sunlit modern recovery space"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div
            className="absolute inset-0 bg-[#0A131D]/62"
            aria-hidden="true"
          />
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.6, ease: EASE_OUT }}
            className="relative z-10 max-w-2xl mx-auto px-6 py-20 text-center text-white space-y-6"
          >
            <h2 className="text-[clamp(2rem,4.5vw,3.5rem)] font-bold tracking-[-0.03em] leading-[1.06]">
              Turn discharge notes into clear recovery
            </h2>
            <p className="text-base text-white/90 max-w-lg mx-auto">
              Test all five hospital discharge summaries, inspect line-level provenance, print the
              A4 fridge sheet, or run the live judge audit.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => onOpenDashboard('careplan')}
                className="inline-flex items-center gap-2.5 rounded-full px-7 py-3.5 bg-white text-[#0A0A0A] hover:bg-[#0891B2] hover:text-white text-sm font-bold transition-[background-color,color] duration-200"
              >
                Open care plan workspace
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </motion.div>
        </section>
      </main>

      {/* Jet-Black Architectural Footer (video 00:18 - 00:19) */}
      <footer className="bg-[#0A0A0A] text-white border-t border-white/10">
        <div className="max-w-[1400px] mx-auto px-5 sm:px-8 lg:px-12 py-16">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-white/12">
            <div className="md:col-span-5 space-y-3">
              <div className="inline-flex items-center gap-2 text-2xl font-bold tracking-[-0.03em]">
                <span
                  className="w-6 h-6 rounded-md bg-[#0891B2] text-white inline-flex items-center justify-center text-sm font-bold leading-none"
                  aria-hidden="true"
                >
                  +
                </span>
                MediSaral
              </div>
              <p className="text-sm text-white/70 max-w-sm leading-relaxed">
                Discharge Summary to Patient-Understandable Care Plan (HC-02). Deterministic-first
                clinical extraction and bilingual verification for safer home recovery.
              </p>
            </div>

            <div className="md:col-span-3 space-y-3">
              <div className="text-sm font-bold text-white">Workspace views</div>
              <ul className="space-y-2 text-sm text-white/70">
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenDashboard('careplan')}
                    className="hover:text-white transition-[color] duration-150"
                  >
                    Care Plan
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenDashboard('timetable')}
                    className="hover:text-white transition-[color] duration-150"
                  >
                    7-Day Schedule
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenDashboard('fridge')}
                    className="hover:text-white transition-[color] duration-150"
                  >
                    A4 Fridge Sheet
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenDashboard('eval')}
                    className="hover:text-white transition-[color] duration-150"
                  >
                    Judge Audit Report
                  </button>
                </li>
              </ul>
            </div>

            <div className="md:col-span-4 space-y-3">
              <div className="text-sm font-bold text-white">Clinical safety guarantee</div>
              <p className="text-sm text-white/70 leading-relaxed">
                Every extracted medicine, dose, unit, route, duration, and follow-up date anchors to
                an exact substring of the original discharge summary. No outside medical advice is
                ever added.
              </p>
            </div>
          </div>

          <div className="pt-6 flex flex-wrap items-center justify-between gap-4 text-sm text-white/55">
            <span>MediSaral &middot; Problem Statement HC-02</span>
            <span>English Class-8 &amp; हिन्दी (Devanagari) &middot; Offline-Safe Engine</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
