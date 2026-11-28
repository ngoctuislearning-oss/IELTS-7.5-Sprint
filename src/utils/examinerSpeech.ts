import { useCallback, useEffect, useRef, useState } from 'react';

let cachedVoices: SpeechSynthesisVoice[] = [];

function refreshVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const voices = window.speechSynthesis.getVoices();
  if (voices.length > 0) {
    cachedVoices = voices;
  }
  return cachedVoices;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  refreshVoices();
  window.speechSynthesis.addEventListener?.('voiceschanged', refreshVoices);
}

export function pickBestEnglishVoice(preferredAccent?: 'en-GB' | 'en-US'): SpeechSynthesisVoice | null {
  const voices = refreshVoices();
  if (voices.length === 0) return null;

  const englishVoices = voices.filter((v) => /^en(-|_)/i.test(v.lang));
  if (englishVoices.length === 0) return null;

  if (preferredAccent === 'en-US') {
    const usMatch =
      englishVoices.find((v) => /Google US English/i.test(v.name)) ||
      englishVoices.find((v) => /^en[-_]US/i.test(v.lang));
    if (usMatch) return usMatch;
  }

  const preferredPatterns = [
    /Google UK English Female/i,
    /Google UK English Male/i,
    /Google US English/i,
    /Microsoft.*Natural.*English/i,
    /Samantha|Daniel|Serena|Martha|Arthur|Karen|Oliver/i,
  ];

  for (const pattern of preferredPatterns) {
    const match = englishVoices.find((v) => pattern.test(v.name));
    if (match) return match;
  }

  return (
    englishVoices.find((v) => /^en[-_]GB/i.test(v.lang)) ||
    englishVoices.find((v) => /^en[-_]US/i.test(v.lang)) ||
    englishVoices[0]
  );
}

export function getDistinctEnglishVoices(): SpeechSynthesisVoice[] {
  const voices = refreshVoices();
  const enVoices = voices.filter((v) => /^en(-|_)/i.test(v.lang));
  if (enVoices.length <= 1) return enVoices;

  const natural = enVoices.filter((v) =>
    /Google|Microsoft.*Natural|Daniel|Serena|Samantha|Karen|Arthur|Oliver/i.test(v.name)
  );
  return natural.length >= 2 ? natural : enVoices;
}

export function stopExaminerSpeech(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export function speakEnglishAtRate(text: string, rate = 0.96, onDone?: () => void): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  const clean = text.trim();
  if (!clean) return;

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(clean);
  const voice = pickBestEnglishVoice();
  if (voice) {
    utterance.voice = voice;
    utterance.lang = voice.lang;
  } else {
    utterance.lang = 'en-GB';
  }
  utterance.rate = rate;
  utterance.pitch = 1.0;
  if (onDone) {
    utterance.onend = onDone;
    utterance.onerror = onDone;
  }
  window.speechSynthesis.speak(utterance);
}

export function useExaminerSpeech() {
  const [speakingKey, setSpeakingKey] = useState<string | null>(null);
  const speakingKeyRef = useRef<string | null>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      stopExaminerSpeech();
    };
  }, []);

  const stop = useCallback(() => {
    stopExaminerSpeech();
    speakingKeyRef.current = null;
    if (isMountedRef.current) {
      setSpeakingKey(null);
    }
  }, []);

  const speak = useCallback((key: string, text: string, rate = 0.96) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const clean = text.trim();
    if (!clean) return;

    // Toggle off if user clicks the same active speaker button
    if (speakingKeyRef.current === key && window.speechSynthesis.speaking) {
      stopExaminerSpeech();
      speakingKeyRef.current = null;
      if (isMountedRef.current) setSpeakingKey(null);
      return;
    }

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(clean);
    const voice = pickBestEnglishVoice();
    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang;
    } else {
      utterance.lang = 'en-GB';
    }
    utterance.rate = rate;
    utterance.pitch = 1.0;

    speakingKeyRef.current = key;
    if (isMountedRef.current) setSpeakingKey(key);

    const clearIfCurrent = () => {
      if (speakingKeyRef.current === key) {
        speakingKeyRef.current = null;
        if (isMountedRef.current) setSpeakingKey(null);
      }
    };

    utterance.onend = clearIfCurrent;
    utterance.onerror = clearIfCurrent;

    window.speechSynthesis.speak(utterance);
  }, []);

  return {
    speakingKey,
    speak,
    stop,
    isSupported: typeof window !== 'undefined' && 'speechSynthesis' in window,
  };
}
