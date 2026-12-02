import React, { useEffect, useRef, useState } from 'react';
import { Volume2, Square, Loader2 } from 'lucide-react';
import { fetchAudioOrFallback } from '../api';

interface AudioPlayerBarProps {
  scriptEn: string;
  scriptHi: string;
}

export const AudioPlayerBar: React.FC<AudioPlayerBarProps> = ({ scriptEn, scriptHi }) => {
  const [playingLang, setPlayingLang] = useState<'en' | 'hi' | null>(null);
  const [loadingLang, setLoadingLang] = useState<'en' | 'hi' | null>(null);
  const [engineLabel, setEngineLabel] = useState<string>('');
  const [statusError, setStatusError] = useState<string | null>(null);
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
  }, [scriptEn, scriptHi]);

  const handlePlay = async (lang: 'en' | 'hi') => {
    if (playingLang === lang) {
      stopPlayback();
      return;
    }
    stopPlayback();
    setStatusError(null);
    setLoadingLang(lang);

    const text = lang === 'en' ? scriptEn : scriptHi;
    try {
      const res = await fetchAudioOrFallback(text, lang);
      setEngineLabel(res.engine);
      if (res.audioUrl) {
        urlRef.current = res.audioUrl;
        const audio = new Audio(res.audioUrl);
        audioRef.current = audio;
        audio.onended = () => setPlayingLang(null);
        audio.onerror = () => {
          setPlayingLang(null);
          setStatusError('Audio playback failed in browser.');
        };
        setPlayingLang(lang);
        await audio.play();
      } else if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        const utter = new SpeechSynthesisUtterance(res.fallbackText || text);
        utter.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
        utter.rate = 0.92;
        utter.onend = () => setPlayingLang(null);
        utter.onerror = () => setPlayingLang(null);
        setPlayingLang(lang);
        window.speechSynthesis.speak(utter);
      } else {
        setStatusError('Speech synthesis is unavailable in this browser.');
      }
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Unable to play audio');
    } finally {
      setLoadingLang(null);
    }
  };

  return (
    <div className="bg-cyan-50/70 border border-cyan-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 no-print">
      <div className="flex items-center gap-2.5">
        <Volume2 className="w-5 h-5 text-cyan-700" aria-hidden="true" />
        <div>
          <p className="text-sm font-bold text-slate-900">Listen to Your Care Plan</p>
          <p className="text-xs text-slate-600">
            Spoken narration in clear English and Hindi for patients and caregivers
            {engineLabel ? ` (${engineLabel})` : ''}.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => handlePlay('en')}
          disabled={loadingLang !== null}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold border transition-colors ${
            playingLang === 'en'
              ? 'bg-cyan-700 text-white border-cyan-700'
              : 'bg-white text-slate-900 border-slate-300 hover:bg-cyan-100'
          }`}
        >
          {loadingLang === 'en' ? (
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
          ) : playingLang === 'en' ? (
            <Square className="w-4 h-4" aria-hidden="true" />
          ) : (
            <Volume2 className="w-4 h-4 text-cyan-700" aria-hidden="true" />
          )}
          {playingLang === 'en' ? 'Stop English' : 'Listen (English)'}
        </button>

        <button
          type="button"
          onClick={() => handlePlay('hi')}
          disabled={loadingLang !== null}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold font-hi border transition-colors ${
            playingLang === 'hi'
              ? 'bg-cyan-700 text-white border-cyan-700'
              : 'bg-white text-slate-900 border-slate-300 hover:bg-cyan-100'
          }`}
        >
          {loadingLang === 'hi' ? (
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
          ) : playingLang === 'hi' ? (
            <Square className="w-4 h-4" aria-hidden="true" />
          ) : (
            <Volume2 className="w-4 h-4 text-cyan-700" aria-hidden="true" />
          )}
          {playingLang === 'hi' ? 'रोकें (हिन्दी)' : 'सुनें (हिन्दी)'}
        </button>
      </div>

      {statusError && (
        <p className="w-full text-xs text-red-700 font-medium">{statusError}</p>
      )}
    </div>
  );
};
