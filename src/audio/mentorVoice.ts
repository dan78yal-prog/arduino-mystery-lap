import { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from './soundEngine';

export interface MentorVoiceState {
  currentText: string;
  isSpeaking: boolean;
  isPaused: boolean;
  isLoading: boolean;
  muted: boolean;
  volume: number;
  hasInteracted: boolean;
  ttsSource: 'gemini' | 'browser' | null;
  quotaNotice: string | null;
}

const audioUrlCache = new Map<string, string>();

// Tiny valid 1-sample silent WAV used to synchronously unlock HTMLAudioElement on tablet/iOS Safari
const SILENT_WAV_DATA_URI =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

export const MENTOR_LINES = {
  journeyStart: 'حيّاك الله يا مهندس! يلا نتعرّف مع بعض على أساسيات الأردوينو.',
  welcome: 'اختر أي بطاقة غامضة عشان تكتشف التحدي وتبدأ التركيب.',
  wireCorrect: 'ممتاز، التوصيل صح.',
  wireWrong: 'انتبه يا بطل، هذا السلك مو في مكانه الصح، شيّك على اسم المنفذ.',
  idleHelp: 'تحتاج مساعدة يا مهندس؟ أقدر أعطيك تلميح بسيط.',
  challengeSuccess: 'ما شاء الله عليك! الدائرة اشتغلت صح مية بالمية.',
  nextChallenge: 'مستعد للتحدي اللي بعده؟',
};

function base64ToBlobUrl(base64: string, mimeType: string): string {
  const byteChars = atob(base64);
  const byteNumbers = new Array(byteChars.length);
  for (let i = 0; i < byteChars.length; i++) {
    byteNumbers[i] = byteChars.charCodeAt(i);
  }
  const byteArray = new Uint8Array(byteNumbers);
  const blob = new Blob([byteArray], { type: mimeType });
  return URL.createObjectURL(blob);
}

function isRoboticVoiceName(name: string): boolean {
  return /espeak|mbrola|festival|pico/i.test(name);
}

function pickBestArabicVoice(
  voices: SpeechSynthesisVoice[]
): SpeechSynthesisVoice | undefined {
  const arabicVoices = voices.filter((v) =>
    v.lang.toLowerCase().startsWith('ar')
  );
  if (arabicVoices.length === 0) return undefined;

  const nonRobotic = arabicVoices.filter((v) => !isRoboticVoiceName(v.name));
  const pool = nonRobotic.length > 0 ? nonRobotic : arabicVoices;

  // Strongly prioritize Saudi Arabic (ar-SA) & natural/neural voices
  const saudiNatural = pool.find(
    (v) =>
      v.lang.toLowerCase() === 'ar-sa' &&
      /natural|neural|hamed|zariyah|google|online|majed/i.test(v.name)
  );
  if (saudiNatural) return saudiNatural;

  const saudiVoice = pool.find((v) => v.lang.toLowerCase() === 'ar-sa');
  if (saudiVoice) return saudiVoice;

  const preferredKeywords = [
    'natural',
    'neural',
    'google',
    'hamed',
    'zariyah',
    'majed',
    'maged',
    'tarik',
  ];
  for (const kw of preferredKeywords) {
    const match = pool.find((v) => v.name.toLowerCase().includes(kw));
    if (match) return match;
  }
  return pool[0];
}

export function useMentorVoice() {
  const [state, setState] = useState<MentorVoiceState>({
    currentText:
      'حيّاك الله يا مهندس! اضغط على «ابدأ الرحلة التعليمية» عشان نتعرّف على الأردوينو.',
    isSpeaking: false,
    isPaused: false,
    isLoading: false,
    muted: false,
    volume: 0.85,
    hasInteracted: false,
    ttsSource: null,
    quotaNotice: null,
  });

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUnlockedRef = useRef(false);
  const mutedRef = useRef(false);
  const volumeRef = useRef(0.85);
  const hasInteractedRef = useRef(false);
  const activeRequestIdRef = useRef(0);
  const lastTextRef = useRef<string>(MENTOR_LINES.journeyStart);
  const geminiCooldownUntilRef = useRef<number>(0);

  // Preload browser voices list (fires asynchronously on Chrome/Safari/iPadOS)
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.getVoices();
    const onVoices = () => window.speechSynthesis.getVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', onVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', onVoices);
    };
  }, []);

  useEffect(() => {
    soundEngine.setMuted(state.muted);
    mutedRef.current = state.muted;
  }, [state.muted]);

  useEffect(() => {
    soundEngine.setVolume(state.volume);
    volumeRef.current = state.volume;
    if (audioRef.current) {
      audioRef.current.volume = state.muted ? 0 : state.volume;
    }
  }, [state.volume, state.muted]);

  const ensureAudioElement = useCallback((): HTMLAudioElement | null => {
    if (typeof window === 'undefined') return null;
    if (!audioRef.current) {
      audioRef.current = new Audio();
      audioRef.current.preload = 'auto';
    }
    return audioRef.current;
  }, []);

  const primeAudioOnGesture = useCallback(() => {
    const audio = ensureAudioElement();
    if (!audio || audioUnlockedRef.current) return;
    try {
      audio.src = SILENT_WAV_DATA_URI;
      audio.volume = 0;
      const p = audio.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          audio.pause();
          audio.currentTime = 0;
          audio.volume = mutedRef.current ? 0 : volumeRef.current;
          audioUnlockedRef.current = true;
        }).catch(() => {});
      }
    } catch {
      // Ignore autoplay prime failure
    }
  }, [ensureAudioElement]);

  const stopCurrentAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.onplay = null;
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.pause();
      if (audioRef.current.src && audioRef.current.src !== SILENT_WAV_DATA_URI) {
        try {
          audioRef.current.currentTime = 0;
        } catch {
          // ignore reset error on unloaded audio
        }
      }
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  const speakWithBrowserFallback = useCallback(
    (text: string, requestId: number) => {
      if (
        typeof window === 'undefined' ||
        !('speechSynthesis' in window) ||
        mutedRef.current
      ) {
        setState((prev) => ({
          ...prev,
          isSpeaking: false,
          isPaused: false,
          isLoading: false,
        }));
        return;
      }

      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'ar-SA';
        utterance.rate = 0.98;
        utterance.pitch = 1.0;
        utterance.volume = mutedRef.current ? 0 : volumeRef.current;

        const arabicVoice = pickBestArabicVoice(
          window.speechSynthesis.getVoices()
        );
        // Assign matched voice if non-robotic; if voices list is empty (iOS/iPadOS), rely on ar-SA
        if (arabicVoice && !isRoboticVoiceName(arabicVoice.name)) {
          utterance.voice = arabicVoice;
        } else if (arabicVoice && isRoboticVoiceName(arabicVoice.name)) {
          // Only robot engine exists on this Linux desktop — keep silent instead of speaking robot voice
          setState((prev) => ({
            ...prev,
            isSpeaking: false,
            isPaused: false,
            isLoading: false,
            ttsSource: null,
          }));
          return;
        }

        utterance.onstart = () => {
          if (activeRequestIdRef.current !== requestId) return;
          setState((prev) => ({
            ...prev,
            isSpeaking: true,
            isPaused: false,
            isLoading: false,
            ttsSource: 'browser',
          }));
        };
        utterance.onend = () => {
          if (activeRequestIdRef.current !== requestId) return;
          setState((prev) => ({
            ...prev,
            isSpeaking: false,
            isPaused: false,
            isLoading: false,
          }));
        };
        utterance.onerror = () => {
          if (activeRequestIdRef.current !== requestId) return;
          setState((prev) => ({
            ...prev,
            isSpeaking: false,
            isPaused: false,
            isLoading: false,
          }));
        };

        window.speechSynthesis.speak(utterance);
      } catch {
        setState((prev) => ({
          ...prev,
          isSpeaking: false,
          isPaused: false,
          isLoading: false,
        }));
      }
    },
    []
  );

  const unlockAndSpeak = useCallback(
    async (text: string, options?: { force?: boolean }) => {
      hasInteractedRef.current = true;
      lastTextRef.current = text;
      const requestId = ++activeRequestIdRef.current;

      if (!mutedRef.current || options?.force) {
        primeAudioOnGesture();
      }
      stopCurrentAudio();

      setState((prev) => ({
        ...prev,
        currentText: text,
        hasInteracted: true,
        isPaused: false,
        isSpeaking: false,
        isLoading: !mutedRef.current,
      }));

      if (mutedRef.current && !options?.force) {
        setState((prev) => ({ ...prev, isLoading: false }));
        return;
      }

      if (mutedRef.current && options?.force) {
        mutedRef.current = false;
        soundEngine.setMuted(false);
        setState((prev) => ({ ...prev, muted: false }));
      }

      try {
        let blobUrl = audioUrlCache.get(text);
        if (!blobUrl) {
          if (Date.now() < geminiCooldownUntilRef.current) {
            speakWithBrowserFallback(text, requestId);
            return;
          }

          const resp = await fetch('/api/tts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text }),
          });

          if (!resp.ok) {
            let errBody: { quotaExceeded?: boolean } = {};
            try {
              errBody = (await resp.json()) as { quotaExceeded?: boolean };
            } catch {
              // ignore JSON parse error
            }
            if (resp.status === 429 || errBody.quotaExceeded) {
              geminiCooldownUntilRef.current = Date.now() + 2 * 60 * 1000;
              setState((prev) => ({
                ...prev,
                quotaNotice:
                  'تم استنفاد الحصة اليومية المجانية لصوت Gemini — يمكنك الترقية من Settings > Secrets لإبقاء الصوت السعودي السحابي مفعّلًا دائمًا.',
              }));
            }
            throw new Error('TTS request failed');
          }

          const data = (await resp.json()) as {
            audioBase64?: string;
            mimeType?: string;
          };
          if (!data.audioBase64) {
            throw new Error('Missing audio data');
          }
          blobUrl = base64ToBlobUrl(
            data.audioBase64,
            data.mimeType || 'audio/wav'
          );
          audioUrlCache.set(text, blobUrl);
        }

        if (activeRequestIdRef.current !== requestId) return;
        if (mutedRef.current) {
          setState((prev) => ({ ...prev, isLoading: false }));
          return;
        }

        const audio = ensureAudioElement();
        if (!audio) {
          speakWithBrowserFallback(text, requestId);
          return;
        }

        audio.src = blobUrl;
        audio.volume = volumeRef.current;

        audio.onplay = () => {
          if (activeRequestIdRef.current !== requestId) return;
          setState((prev) => ({
            ...prev,
            isSpeaking: true,
            isPaused: false,
            isLoading: false,
            ttsSource: 'gemini',
            quotaNotice: null,
          }));
        };
        audio.onended = () => {
          if (activeRequestIdRef.current !== requestId) return;
          setState((prev) => ({
            ...prev,
            isSpeaking: false,
            isPaused: false,
            isLoading: false,
          }));
        };
        audio.onerror = () => {
          if (activeRequestIdRef.current !== requestId) return;
          speakWithBrowserFallback(text, requestId);
        };

        await audio.play();
      } catch {
        if (activeRequestIdRef.current !== requestId) return;
        speakWithBrowserFallback(text, requestId);
      }
    },
    [ensureAudioElement, primeAudioOnGesture, speakWithBrowserFallback, stopCurrentAudio]
  );

  const speak = useCallback(
    (text: string) => {
      lastTextRef.current = text;
      if (!hasInteractedRef.current) {
        setState((prev) => ({ ...prev, currentText: text }));
        return;
      }
      void unlockAndSpeak(text);
    },
    [unlockAndSpeak]
  );

  const togglePause = useCallback(() => {
    hasInteractedRef.current = true;
    const audio = audioRef.current;
    if (audio && audio.src && audio.src !== SILENT_WAV_DATA_URI) {
      if (state.isSpeaking && !state.isPaused) {
        audio.pause();
        setState((prev) => ({ ...prev, isPaused: true, isSpeaking: false }));
        return;
      }
      if (state.isPaused) {
        audio.play().catch(() => {});
        setState((prev) => ({ ...prev, isPaused: false, isSpeaking: true }));
        return;
      }
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
        window.speechSynthesis.pause();
        setState((prev) => ({ ...prev, isPaused: true, isSpeaking: false }));
        return;
      }
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
        setState((prev) => ({ ...prev, isPaused: false, isSpeaking: true }));
        return;
      }
    }

    void unlockAndSpeak(lastTextRef.current, { force: true });
  }, [state.isPaused, state.isSpeaking, unlockAndSpeak]);

  const replay = useCallback(() => {
    void unlockAndSpeak(lastTextRef.current, { force: true });
  }, [unlockAndSpeak]);

  const toggleMute = useCallback(() => {
    hasInteractedRef.current = true;
    setState((prev) => {
      const nextMuted = !prev.muted;
      mutedRef.current = nextMuted;
      soundEngine.setMuted(nextMuted);
      if (nextMuted) {
        stopCurrentAudio();
      }
      return {
        ...prev,
        muted: nextMuted,
        hasInteracted: true,
        isSpeaking: nextMuted ? false : prev.isSpeaking,
        isPaused: false,
      };
    });
  }, [stopCurrentAudio]);

  const setVolume = useCallback((vol: number) => {
    const clamped = Math.max(0, Math.min(1, vol));
    volumeRef.current = clamped;
    soundEngine.setVolume(clamped);
    setState((prev) => ({
      ...prev,
      volume: clamped,
      muted: clamped === 0 ? true : prev.muted,
    }));
  }, []);

  useEffect(() => {
    return () => {
      stopCurrentAudio();
    };
  }, [stopCurrentAudio]);

  return {
    state,
    speak,
    unlockAndSpeak,
    togglePause,
    replay,
    toggleMute,
    setVolume,
    stopCurrentAudio,
  };
}
