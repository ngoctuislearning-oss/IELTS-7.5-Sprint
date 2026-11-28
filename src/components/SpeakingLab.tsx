import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookmarkPlus,
  Check,
  CheckCircle2,
  Loader2,
  Mic,
  Play,
  RefreshCw,
  Square,
  Timer,
  Volume2,
} from 'lucide-react';
import { CURRICULUM_DAYS, getPhaseForDay } from '../data/curriculum';
import { AttemptRecord, DayPlan, NotebookEntry, SpeakingEvaluation, TestBankLaunchContext } from '../types';
import { evaluateSpeakingAudioStream, generateSpeakingPrompt, SpeakingPromptResponse } from '../utils/api';

const PART_TIME_LIMITS: Record<1 | 2 | 3, number> = {
  1: 120, // 2 minutes for Part 1 interview
  2: 120, // 2 minutes for Part 2 long turn
  3: 180, // 3 minutes for Part 3 abstract discussion
};

interface SpeakingLabProps {
  selectedDay: number;
  initialPrompt?: string;
  testContext?: TestBankLaunchContext;
  onRecordAttempt: (attempt: Omit<AttemptRecord, 'id' | 'timestamp'>) => void;
  onSaveToNotebook: (entry: Omit<NotebookEntry, 'id' | 'status' | 'createdAt'>) => void;
  isSavedTerm: (term: string) => boolean;
  onProceedNextBlock?: () => void;
}

type SpeakingPart = 1 | 2 | 3;

interface PartSessionState {
  promptData: SpeakingPromptResponse;
  evaluation: SpeakingEvaluation | null;
  speakSeconds: number;
  practicedAt?: string;
}

interface PartAudioState {
  blob: Blob;
  url: string;
}

const SPEAKING_STORAGE_KEY = 'ielts_sprint_speaking_sessions_v1';

function formatSeconds(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function buildDefaultPrompt(
  dayPlan: DayPlan,
  part: SpeakingPart,
  targetBand: string,
  initialPrompt?: string,
  testContext?: TestBankLaunchContext
): SpeakingPromptResponse {
  if (testContext?.speakingParts) {
    const sp = testContext.speakingParts;
    if (part === 1) {
      return {
        part: 1,
        title: `${testContext.testTitle} · ${sp.part1Topic}`,
        mainPrompt: `Part 1 Interview on "${sp.part1Topic}". Answer naturally in 2–4 sentences per question:`,
        bullets: sp.part1Questions,
        targetFocus: 'Cambridge Exam Standard: Direct answer first, 1 specific detail, crisp ending consonants.',
      };
    }
    if (part === 2) {
      return {
        part: 2,
        title: `${testContext.testTitle} · Cue Card`,
        mainPrompt: sp.part2Prompt,
        bullets: sp.part2Bullets,
        targetFocus: 'Cambridge Exam Standard: Use the 1-min prep timer, then speak for 1.5–2 full minutes.',
      };
    }
    return {
      part: 3,
      title: `${testContext.testTitle} · ${sp.part3Topic}`,
      mainPrompt: `Part 3 Abstract Discussion on "${sp.part3Topic}". Support each opinion with causes, comparisons, or examples:`,
      bullets: sp.part3Questions,
      targetFocus: 'Cambridge Exam Standard: State a nuanced stance and deploy Band 7.5+ collocations.',
    };
  }

  if (part === 1) {
    return {
      part: 1,
      title: `${dayPlan.topic} — Interview`,
      mainPrompt:
        initialPrompt ||
        `Let's talk about ${dayPlan.topic}. Answer these three Part 1 questions naturally in 2–4 sentences each:`,
      bullets: [
        `How does ${dayPlan.topic.toLowerCase()} play a role in your daily routine?`,
        `Has your interest in or experience with ${dayPlan.topic.toLowerCase()} changed over the last few years?`,
        `What is one improvement you would like to see in this area in the future?`,
      ],
      targetFocus: `Phase ${dayPlan.phase} (${targetBand}): Direct answer first, 1 reason + 1 example, crisp word endings (-s, -ed, -t, -d).`,
    };
  }

  if (part === 2) {
    return {
      part: 2,
      title: `${dayPlan.topic} — Long Turn`,
      mainPrompt: `Describe a memorable experience, decision, or development connected to ${dayPlan.topic.toLowerCase()}.`,
      bullets: [
        'What the situation or experience was',
        'When and where it took place',
        'Who or what influenced the outcome',
        'And explain why it left a strong impression on you',
      ],
      targetFocus: `Phase ${dayPlan.phase} (${targetBand}): Use the 1-min prep timer, then speak for 1.5–2 minutes with clear time signposting.`,
    };
  }

  return {
    part: 3,
    title: `${dayPlan.topic} — Abstract Discussion`,
    mainPrompt: `Let's explore broader societal questions about ${dayPlan.topic.toLowerCase()}. Give developed, analytical answers:`,
    bullets: [
      `Why do different generations often hold contrasting views on ${dayPlan.topic.toLowerCase()}?`,
      `To what extent should governments invest public funds in improving ${dayPlan.topic.toLowerCase()}?`,
      `How might ${dayPlan.topic.toLowerCase()} evolve over the next two decades?`,
    ],
    targetFocus: `Phase ${dayPlan.phase} (${targetBand}): State a nuanced position, explain causes/effects, and compare perspectives with Band 7.5+ collocations.`,
  };
}

function loadSavedDayParts(
  storageKey: string,
  dayPlan: DayPlan,
  targetBand: string,
  initialPrompt?: string,
  testContext?: TestBankLaunchContext
): Record<SpeakingPart, PartSessionState> {
  const defaults: Record<SpeakingPart, PartSessionState> = {
    1: { promptData: buildDefaultPrompt(dayPlan, 1, targetBand, initialPrompt, testContext), evaluation: null, speakSeconds: 0 },
    2: { promptData: buildDefaultPrompt(dayPlan, 2, targetBand, undefined, testContext), evaluation: null, speakSeconds: 0 },
    3: { promptData: buildDefaultPrompt(dayPlan, 3, targetBand, undefined, testContext), evaluation: null, speakSeconds: 0 },
  };

  try {
    const raw = localStorage.getItem(SPEAKING_STORAGE_KEY);
    if (!raw) return defaults;
    const all = JSON.parse(raw) as Record<string, Partial<Record<SpeakingPart, PartSessionState>>>;
    const daySaved = all?.[storageKey];
    if (!daySaved) return defaults;

    ([1, 2, 3] as const).forEach((p) => {
      const item = daySaved[p];
      if (item && item.promptData) {
        defaults[p] = {
          promptData: item.promptData,
          evaluation: item.evaluation ?? null,
          speakSeconds: Number(item.speakSeconds ?? 0),
          practicedAt: item.practicedAt,
        };
      }
    });
  } catch {
    // Ignore storage read errors
  }
  return defaults;
}

function persistDayParts(storageKey: string, parts: Record<SpeakingPart, PartSessionState>): void {
  try {
    const raw = localStorage.getItem(SPEAKING_STORAGE_KEY);
    const all = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
    all[storageKey] = parts;
    localStorage.setItem(SPEAKING_STORAGE_KEY, JSON.stringify(all));
  } catch {
    // Ignore storage quota errors
  }
}

export const SpeakingLab: React.FC<SpeakingLabProps> = ({
  selectedDay,
  initialPrompt,
  testContext,
  onRecordAttempt,
  onSaveToNotebook,
  isSavedTerm,
  onProceedNextBlock,
}) => {
  const dayPlan = CURRICULUM_DAYS[selectedDay - 1] || CURRICULUM_DAYS[0];
  const phaseInfo = getPhaseForDay(dayPlan.day);
  const storageKey = testContext ? testContext.moduleKey : String(dayPlan.day);

  const [part, setPart] = useState<SpeakingPart>(1);
  const [partSessions, setPartSessions] = useState<Record<SpeakingPart, PartSessionState>>(() =>
    loadSavedDayParts(storageKey, dayPlan, phaseInfo.targetBand, initialPrompt, testContext)
  );
  const [audioByPart, setAudioByPart] = useState<Partial<Record<SpeakingPart, PartAudioState>>>({});

  const [isGeneratingPrompt, setIsGeneratingPrompt] = useState(false);
  const [promptError, setPromptError] = useState<string | null>(null);

  // Part 2 Prep Timer
  const [prepRemaining, setPrepRemaining] = useState<number | null>(null);

  // Web Audio Recording State
  const [isRecording, setIsRecording] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [recordError, setRecordError] = useState<string | null>(null);

  // Evaluation State
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [evalStage, setEvalStage] = useState<string | null>(null);
  const [streamingTranscript, setStreamingTranscript] = useState<string | null>(null);
  const [evalError, setEvalError] = useState<string | null>(null);
  const [limitReachedNotice, setLimitReachedNotice] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const audioByPartRef = useRef(audioByPart);
  audioByPartRef.current = audioByPart;

  const currentSession = partSessions[part];
  const promptData = currentSession.promptData;
  const evaluation = currentSession.evaluation;
  const speakSeconds = currentSession.speakSeconds;
  const partTimeLimit = PART_TIME_LIMITS[part];
  const remainingSeconds = Math.max(0, partTimeLimit - speakSeconds);
  const timerProgressPct = Math.min(100, Math.round((speakSeconds / partTimeLimit) * 100));
  const isFinalWarning = isRecording && remainingSeconds > 0 && remainingSeconds <= 15;
  const currentAudio = audioByPart[part];

  // Persist per-part prompts & evaluations in localStorage whenever they update
  useEffect(() => {
    persistDayParts(storageKey, partSessions);
  }, [storageKey, partSessions]);

  // Clean up mic, timers, and blob URLs only on unmount
  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop());
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close().catch(() => {});
      }
      Object.values(audioByPartRef.current).forEach((item) => {
        if (item?.url) URL.revokeObjectURL(item.url);
      });
    };
  }, []);

  // Prep countdown timer
  useEffect(() => {
    if (prepRemaining === null || prepRemaining <= 0) return;
    const id = window.setInterval(() => {
      setPrepRemaining((prev) => (prev !== null && prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [prepRemaining]);

  // Recording elapsed + auto-stop countdown timer
  useEffect(() => {
    if (!isRecording) return;
    const id = window.setInterval(() => {
      setPartSessions((prev) => ({
        ...prev,
        [part]: {
          ...prev[part],
          speakSeconds: (prev[part]?.speakSeconds ?? 0) + 1,
        },
      }));
    }, 1000);
    return () => clearInterval(id);
  }, [isRecording, part]);

  useEffect(() => {
    if (isRecording && speakSeconds >= partTimeLimit) {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      setIsRecording(false);
      setLimitReachedNotice(
        `Time limit reached (${formatSeconds(partTimeLimit)}). Recording stopped automatically—listen back or analyze your take.`
      );
    }
  }, [isRecording, speakSeconds, partTimeLimit]);

  // Instant Part Switch (never blocked by network, preserves every part's saved work)
  const handleSwitchPart = (targetPart: SpeakingPart) => {
    if (isRecording) {
      stopRecording();
    }
    setPromptError(null);
    setEvalError(null);
    setRecordError(null);
    setLimitReachedNotice(null);
    setStreamingTranscript(null);
    setEvalStage(null);
    setPrepRemaining(null);
    setPart(targetPart);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Generate a fresh AI prompt for the selected part without touching other parts
  const handleGenerateNewPrompt = async (targetPart: SpeakingPart = part) => {
    setPart(targetPart);
    setIsGeneratingPrompt(true);
    setPromptError(null);
    setLimitReachedNotice(null);
    setStreamingTranscript(null);
    setPrepRemaining(null);
    try {
      const res = await generateSpeakingPrompt({
        day: dayPlan.day,
        phase: testContext ? 3 : dayPlan.phase,
        part: targetPart,
        topic: testContext?.topic || dayPlan.topic,
      });
      setPartSessions((prev) => ({
        ...prev,
        [targetPart]: {
          ...prev[targetPart],
          promptData: res,
          evaluation: null,
          speakSeconds: 0,
        },
      }));
      setAudioByPart((prev) => {
        const old = prev[targetPart];
        if (old?.url) URL.revokeObjectURL(old.url);
        const copy = { ...prev };
        delete copy[targetPart];
        return copy;
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setPromptError(err instanceof Error ? err.message : 'Unable to generate a new speaking prompt.');
    } finally {
      setIsGeneratingPrompt(false);
    }
  };

  const startRecording = async () => {
    setRecordError(null);
    setEvalError(null);
    setLimitReachedNotice(null);
    setStreamingTranscript(null);
    setPrepRemaining(null);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setRecordError('Microphone recording is not supported in this browser.');
      return;
    }

    const activePart = part;

    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            channelCount: 1,
            sampleRate: 16000,
            echoCancellation: true,
            noiseSuppression: true,
          },
        });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      }
      streamRef.current = stream;

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const audioCtx = new AudioCtx();
      audioCtxRef.current = audioCtx;
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      const updateMeter = () => {
        analyser.getByteFrequencyData(dataArray);
        const avg = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
        setMicLevel(Math.min(100, Math.round((avg / 128) * 100)));
        rafRef.current = requestAnimationFrame(updateMeter);
      };
      updateMeter();

      const preferredMime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : '';

      let recorder: MediaRecorder;
      try {
        recorder = preferredMime
          ? new MediaRecorder(stream, { mimeType: preferredMime, audioBitsPerSecond: 24000 })
          : new MediaRecorder(stream, { audioBitsPerSecond: 24000 });
      } catch {
        recorder = preferredMime
          ? new MediaRecorder(stream, { mimeType: preferredMime })
          : new MediaRecorder(stream);
      }

      mediaRecorderRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      recorder.onstop = () => {
        const mimeType = recorder.mimeType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: mimeType });
        const url = URL.createObjectURL(blob);
        setAudioByPart((prev) => {
          const old = prev[activePart];
          if (old?.url) URL.revokeObjectURL(old.url);
          return { ...prev, [activePart]: { blob, url } };
        });
        setMicLevel(0);
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
        stream.getTracks().forEach((t) => t.stop());
        if (audioCtx.state !== 'closed') {
          audioCtx.close().catch(() => {});
        }
      };

      setPartSessions((prev) => ({
        ...prev,
        [activePart]: {
          ...prev[activePart],
          speakSeconds: 0,
        },
      }));
      recorder.start(250);
      setIsRecording(true);
    } catch (err) {
      setRecordError(
        err instanceof Error
          ? `Microphone access failed: ${err.message}`
          : 'Microphone permission was denied.'
      );
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const handleAnalyzeAudio = async () => {
    if (!currentAudio?.blob) return;
    const activePart = part;
    const activePrompt = partSessions[activePart].promptData;
    setIsEvaluating(true);
    setEvalStage('Transcribing & scoring in parallel...');
    setStreamingTranscript(null);
    setEvalError(null);
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const result = reader.result;
          if (typeof result === 'string') {
            const commaIdx = result.indexOf(',');
            resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
          } else {
            reject(new Error('Failed to encode audio.'));
          }
        };
        reader.onerror = () => reject(new Error('Failed to read recorded audio.'));
        reader.readAsDataURL(currentAudio.blob);
      });

      const fullPrompt = `${activePrompt.mainPrompt}\n${activePrompt.bullets.map((b) => `- ${b}`).join('\n')}`;
      const result = await evaluateSpeakingAudioStream(
        {
          audioBase64: base64,
          mimeType: currentAudio.blob.type || 'audio/webm',
          part: activePart,
          prompt: fullPrompt,
          day: dayPlan.day,
          phase: dayPlan.phase,
        },
        {
          onStatus: () => {
            setEvalStage('Transcribing speech & analyzing fluency...');
          },
          onTranscript: (text) => {
            setStreamingTranscript(text);
            setEvalStage('Transcript ready — finalizing Band scores & 7.5+ upgrade...');
          },
        }
      );

      if (!result || !result.scores) {
        throw new Error('The AI evaluation returned an incomplete response. Please try analyzing again.');
      }

      const normalized: SpeakingEvaluation = {
        transcript: String(result.transcript || ''),
        pronunciation: {
          summary: String(result.pronunciation?.summary || ''),
          intonationAndStress: String(result.pronunciation?.intonationAndStress || ''),
          issues: (Array.isArray(result.pronunciation?.issues) ? result.pronunciation.issues : []).filter(Boolean),
        },
        scores: {
          overall: Number(result.scores.overall ?? 5.5),
          fluencyCoherence: Number(result.scores.fluencyCoherence ?? 5.5),
          lexicalResource: Number(result.scores.lexicalResource ?? 5.5),
          grammaticalRange: Number(result.scores.grammaticalRange ?? 5.5),
          pronunciation: Number(result.scores.pronunciation ?? 5.5),
        },
        criteriaFeedback: {
          fluency: String(result.criteriaFeedback?.fluency || ''),
          lexical: String(result.criteriaFeedback?.lexical || ''),
          grammar: String(result.criteriaFeedback?.grammar || ''),
          pronunciation: String(result.criteriaFeedback?.pronunciation || ''),
        },
        enhancedVersion: {
          text: String(result.enhancedVersion?.text || ''),
          highlights: (Array.isArray(result.enhancedVersion?.highlights)
            ? result.enhancedVersion.highlights
            : []
          )
            .filter(Boolean)
            .map((hl) => ({
              original: String(hl.original ?? ''),
              upgraded: String(hl.upgraded ?? ''),
              reason: String(hl.reason ?? ''),
              ipa: String(hl.ipa ?? ''),
              synonyms: Array.isArray(hl.synonyms)
                ? hl.synonyms.map((s) => String(s))
                : typeof hl.synonyms === 'string'
                  ? String(hl.synonyms)
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean)
                  : [],
              example: String(hl.example ?? ''),
            })),
        },
      };

      setPartSessions((prev) => ({
        ...prev,
        [activePart]: {
          ...prev[activePart],
          evaluation: normalized,
          practicedAt: new Date().toISOString(),
        },
      }));

      onRecordAttempt({
        day: dayPlan.day,
        skill: 'speaking',
        title: testContext
          ? `${testContext.testTitle} · Part ${activePart}`
          : `Part ${activePart}: ${activePrompt.title}`,
        estimatedBand: normalized.scores.overall,
        summary: `Fluency ${normalized.scores.fluencyCoherence} · Lexical ${normalized.scores.lexicalResource} · Grammar ${normalized.scores.grammaticalRange} · Pronunciation ${normalized.scores.pronunciation}`,
        testBankKey: testContext?.moduleKey,
      });
    } catch (err) {
      setEvalError(err instanceof Error ? err.message : 'Unable to evaluate audio response.');
    } finally {
      setIsEvaluating(false);
      setEvalStage(null);
    }
  };

  const speakWord = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-GB';
      u.rate = 0.9;
      window.speechSynthesis.speak(u);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Part Selector */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
              {testContext ? (
                <>
                  <span className="font-semibold text-blue-700">{testContext.testTitle}</span>
                  <span aria-hidden="true">·</span>
                  <span>Cambridge Academic Speaking (Parts 1–3)</span>
                </>
              ) : (
                <>
                  <span>Day {dayPlan.day}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Phase {dayPlan.phase} (Target {phaseInfo.targetBand})
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{dayPlan.topic}</span>
                </>
              )}
            </div>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">Speaking & Pronunciation Lab</h1>
            <p className="mt-1 text-sm text-slate-600">
              Each Part saves your prompt and AI feedback automatically so you can switch freely between Part 1, 2, and 3.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
              {([1, 2, 3] as const).map((p) => {
                const doneScore = partSessions[p]?.evaluation?.scores?.overall;
                const active = part === p;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => handleSwitchPart(p)}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      active ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <span>Part {p}</span>
                    {typeof doneScore === 'number' && (
                      <span className="inline-flex items-center gap-0.5 font-mono-tabular text-[11px] font-semibold text-emerald-700">
                        <Check className="h-3 w-3" />
                        {doneScore.toFixed(1)}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => handleGenerateNewPrompt(part)}
              disabled={isGeneratingPrompt}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:border-blue-700 hover:text-blue-700 disabled:opacity-60 whitespace-nowrap"
            >
              {isGeneratingPrompt ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              <span>New Part {part} Prompt</span>
            </button>
          </div>
        </div>

        {promptError && (
          <div className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{promptError}</span>
          </div>
        )}
      </section>

      {/* Prompt & Recorder Split */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Prompt Card */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <span className="text-xs font-semibold text-blue-700">
              IELTS Speaking Part {part}
              {currentSession.practicedAt ? ' · Saved' : ''}
            </span>
            {part === 2 && (
              <button
                type="button"
                onClick={() => setPrepRemaining(60)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 hover:border-blue-700 hover:text-blue-700"
              >
                <Timer className="h-3.5 w-3.5" />
                <span>
                  {prepRemaining !== null
                    ? prepRemaining === 0
                      ? 'Prep Complete — Start Speaking'
                      : `Prep: ${formatSeconds(prepRemaining)}`
                    : 'Start 1-Min Prep Timer'}
                </span>
              </button>
            )}
          </div>

          <h2 className="mt-4 text-lg font-semibold text-slate-900">{promptData.title}</h2>
          <p className="mt-2 font-serif-passage text-base leading-relaxed text-slate-800">
            {promptData.mainPrompt}
          </p>

          {Array.isArray(promptData.bullets) && promptData.bullets.length > 0 && (
            <ul className="mt-4 space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
              {promptData.bullets.map((bullet, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="font-mono-tabular text-xs font-semibold text-slate-400">0{idx + 1}.</span>
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>
          )}

          <p className="mt-4 text-xs text-slate-500">{promptData.targetFocus}</p>
        </section>

        {/* Audio Recorder Controls */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Audio Recorder (Part {part})</h2>
              <div className="text-xs text-slate-500">
                Task Limit: <span className="font-mono-tabular font-medium text-slate-700">{formatSeconds(partTimeLimit)}</span> (auto-stops at 00:00)
              </div>
            </div>
            <div className="text-right">
              <div
                className={`font-mono-tabular text-base font-bold ${
                  isFinalWarning
                    ? 'text-amber-700'
                    : remainingSeconds === 0 && speakSeconds > 0
                      ? 'text-red-700'
                      : 'text-slate-900'
                }`}
              >
                {formatSeconds(remainingSeconds)} left
              </div>
              <div className="font-mono-tabular text-[11px] text-slate-500">
                Elapsed {formatSeconds(speakSeconds)}
                {isFinalWarning ? ' · Final 15s' : ''}
              </div>
            </div>
          </div>

          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full transition-all duration-300 ${
                isFinalWarning ? 'bg-amber-600' : remainingSeconds === 0 && speakSeconds > 0 ? 'bg-red-600' : 'bg-blue-700'
              }`}
              style={{ width: `${timerProgressPct}%` }}
            />
          </div>

          <div className="mt-5 flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-6 text-center">
            {!isRecording ? (
              <button
                type="button"
                onClick={startRecording}
                disabled={isEvaluating}
                className="inline-flex items-center gap-2.5 rounded-lg bg-blue-700 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-800 disabled:opacity-60"
              >
                <Mic className="h-4 w-4" />
                <span>{currentAudio ? 'Record New Take' : `Start Recording Part ${part}`}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={stopRecording}
                className="inline-flex items-center gap-2.5 rounded-lg bg-red-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-red-700"
              >
                <Square className="h-4 w-4" />
                <span>Stop Recording ({formatSeconds(remainingSeconds)} left)</span>
              </button>
            )}

            {/* Live Input Meter */}
            <div className="mt-4 w-full max-w-xs">
              <div className="flex justify-between text-xs text-slate-500">
                <span>
                  {isRecording
                    ? 'Recording live audio...'
                    : currentAudio
                      ? 'Take ready for analysis'
                      : 'Ready when you are'}
                </span>
                <span className="font-mono-tabular">{micLevel}%</span>
              </div>
              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className={`h-full transition-all duration-75 ${isRecording ? 'bg-blue-600' : 'bg-slate-300'}`}
                  style={{ width: `${micLevel}%` }}
                />
              </div>
            </div>

            {limitReachedNotice && !isRecording && (
              <div className="mt-4 w-full rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-left text-xs text-amber-900">
                {limitReachedNotice}
              </div>
            )}

            {currentAudio?.url && !isRecording && (
              <div className="mt-5 w-full space-y-4 border-t border-slate-200 pt-5">
                <audio controls src={currentAudio.url} className="w-full" />
                <button
                  type="button"
                  onClick={handleAnalyzeAudio}
                  disabled={isEvaluating}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-800 disabled:opacity-60"
                >
                  {isEvaluating ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>{evalStage || `Transcribing & Analyzing Part ${part}...`}</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4" />
                      <span>Analyze Recording with Gemini</span>
                    </>
                  )}
                </button>
              </div>
            )}

            {recordError && (
              <div className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-left text-xs text-red-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{recordError}</span>
              </div>
            )}

            {evalError && (
              <div className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-left text-xs text-red-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{evalError}</span>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Live Streaming Transcript Preview while Analysis Finishes */}
      {isEvaluating && streamingTranscript && (
        <section className="rounded-xl border border-blue-200 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold text-slate-900">Verbatim Transcript (Ready)</h3>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>Finalizing pronunciation & Band 7.5+ feedback...</span>
            </span>
          </div>
          <blockquote className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-4 font-serif-passage text-sm leading-relaxed text-slate-800">
            “{streamingTranscript}”
          </blockquote>
        </section>
      )}

      {/* Evaluation Results */}
      {evaluation && evaluation.scores && (
        <div className="space-y-6">
          {/* 4-Criteria Score Matrix */}
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-slate-900">IELTS Speaking Part {part} Assessment</h2>
              <span className="text-xs font-medium text-emerald-700">Saved for Day {dayPlan.day}</span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-5">
              <div className="rounded-lg border border-blue-200 bg-blue-50/60 p-4">
                <div className="text-xs font-medium text-blue-800">Overall Band</div>
                <div className="mt-1 font-mono-tabular text-3xl font-bold text-blue-900">
                  {Number(evaluation.scores?.overall ?? 0).toFixed(1)}
                </div>
              </div>
              {[
                { label: 'Fluency & Coherence', score: evaluation.scores?.fluencyCoherence ?? 0 },
                { label: 'Lexical Resource', score: evaluation.scores?.lexicalResource ?? 0 },
                { label: 'Grammatical Range', score: evaluation.scores?.grammaticalRange ?? 0 },
                { label: 'Pronunciation', score: evaluation.scores?.pronunciation ?? 0 },
              ].map((item) => (
                <div key={item.label} className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <div className="text-xs text-slate-600">{item.label}</div>
                  <div className="mt-1 font-mono-tabular text-2xl font-bold text-slate-900">
                    {Number(item.score).toFixed(1)}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 border-t border-slate-100 pt-5 md:grid-cols-2">
              <div>
                <div className="text-xs font-semibold text-slate-700">Fluency & Coherence</div>
                <p className="mt-1 text-sm text-slate-600">{evaluation.criteriaFeedback?.fluency}</p>
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-700">Lexical Resource</div>
                <p className="mt-1 text-sm text-slate-600">{evaluation.criteriaFeedback?.lexical}</p>
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-700">Grammatical Range & Accuracy</div>
                <p className="mt-1 text-sm text-slate-600">{evaluation.criteriaFeedback?.grammar}</p>
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-700">Pronunciation & Delivery</div>
                <p className="mt-1 text-sm text-slate-600">{evaluation.criteriaFeedback?.pronunciation}</p>
              </div>
            </div>
          </section>

          {/* Verbatim Transcript & Pronunciation Clinic */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <section className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5">
              <h3 className="text-base font-bold text-slate-900">Verbatim Transcript</h3>
              <p className="mt-1 text-xs text-slate-500">Exact transcription of your recorded speech.</p>
              <blockquote className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4 font-serif-passage text-sm leading-relaxed text-slate-800">
                “{evaluation.transcript}”
              </blockquote>
            </section>

            <section className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7">
              <h3 className="text-base font-bold text-slate-900">Pronunciation & Delivery Clinic</h3>
              <p className="mt-1 text-sm text-slate-600">{evaluation.pronunciation?.summary}</p>
              <p className="mt-2 text-xs text-slate-500">
                <span className="font-semibold text-slate-700">Intonation & Word Stress:</span>{' '}
                {evaluation.pronunciation?.intonationAndStress}
              </p>

              <div className="mt-4 divide-y divide-slate-100 rounded-lg border border-slate-200">
                {(evaluation.pronunciation?.issues ?? []).map((issue, idx) => (
                  <div key={idx} className="p-3.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-slate-900">{issue.word}</span>
                      <span className="font-mono-tabular text-xs text-blue-700">{issue.targetIPA}</span>
                      <button
                        type="button"
                        onClick={() => speakWord(issue.word)}
                        className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-blue-700"
                        aria-label={`Hear pronunciation of ${issue.word}`}
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                      </button>
                      <span className="text-xs text-amber-700">· Heard: {issue.userAttempt}</span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">{issue.tip}</p>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Band 7.5+ Enhanced Version + Save to Notebook */}
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-slate-900">Band 7.5+ Enhanced Version</h3>
                <p className="text-xs text-slate-500">
                  Your original ideas preserved and elevated with natural collocations and cleaner syntax.
                </p>
              </div>
              <button
                type="button"
                onClick={() => speakWord(evaluation.enhancedVersion?.text || '')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-blue-700 hover:text-blue-700"
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span>Listen to Model Delivery</span>
              </button>
            </div>

            <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50/40 p-5 font-serif-passage text-base leading-relaxed text-slate-900">
              {evaluation.enhancedVersion?.text}
            </div>

            <div className="mt-5">
              <h4 className="text-xs font-semibold text-slate-500">Upgraded Expressions (Save to Notebook)</h4>
              <div className="mt-3 divide-y divide-slate-100 rounded-lg border border-slate-200">
                {(Array.isArray(evaluation.enhancedVersion?.highlights)
                  ? evaluation.enhancedVersion.highlights
                  : []
                ).map((hl, idx) => {
                  const safeSynonyms = Array.isArray(hl.synonyms) ? hl.synonyms : [];
                  const saved = isSavedTerm(hl.upgraded || '');
                  return (
                    <div key={idx} className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-start">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-sm">
                          <span className="text-slate-400 line-through">{hl.original}</span>
                          <span aria-hidden="true" className="text-slate-400">
                            →
                          </span>
                          <span className="font-semibold text-slate-900">{hl.upgraded}</span>
                          <span className="font-mono-tabular text-xs text-slate-500">{hl.ipa}</span>
                        </div>
                        <p className="text-xs text-slate-600">{hl.reason}</p>
                        <div className="text-xs text-slate-500">
                          <span className="font-medium text-slate-700">Synonyms:</span> {safeSynonyms.join(', ')}
                        </div>
                        <p className="text-xs text-slate-700">
                          <span className="font-medium">Example:</span> {hl.example}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          onSaveToNotebook({
                            term: hl.upgraded,
                            tag: `Speaking Part ${part} · Enhanced`,
                            ipa: hl.ipa,
                            synonyms: safeSynonyms,
                            example: hl.example,
                            lessonContext: `Day ${dayPlan.day}: ${promptData.title}`,
                          })
                        }
                        disabled={saved}
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                          saved
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                            : 'border-slate-300 bg-white text-slate-700 hover:border-blue-700 hover:text-blue-700'
                        }`}
                      >
                        {saved ? (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Saved</span>
                          </>
                        ) : (
                          <>
                            <BookmarkPlus className="h-3.5 w-3.5" />
                            <span>Save to Notebook</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Next Part / Next Block Progression Bar */}
          <section className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                {part < 3 ? `Part ${part} Saved — Ready for Part ${part + 1}?` : `Completed Speaking Part 3`}
              </h3>
              <p className="text-xs text-slate-500">
                {part === 1
                  ? 'Your Part 1 evaluation is saved. Switch instantly to Part 2 (1-min prep + 2-min monologue).'
                  : part === 2
                    ? 'Your Part 2 evaluation is saved. Switch instantly to Part 3 (abstract discussion).'
                    : 'All Speaking parts are saved. Move on to Block 2 for today or revisit any Part above.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => handleGenerateNewPrompt(part)}
                disabled={isGeneratingPrompt}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-800 hover:border-blue-700 hover:text-blue-700 disabled:opacity-60 whitespace-nowrap"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>New Part {part} Prompt</span>
              </button>

              {part < 3 ? (
                <button
                  type="button"
                  onClick={() => handleSwitchPart((part + 1) as SpeakingPart)}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap"
                >
                  <span>Continue to Part {part + 1}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              ) : (
                onProceedNextBlock && (
                  <button
                    type="button"
                    onClick={onProceedNextBlock}
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap"
                  >
                    <span>Continue to Day {dayPlan.day} Block 2</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
