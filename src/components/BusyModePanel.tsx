import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookmarkPlus,
  CheckCircle2,
  Eye,
  Flame,
  Loader2,
  Mic,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Square,
  Timer,
  Volume2,
} from 'lucide-react';
import { getPhaseForDay } from '../data/curriculum';
import {
  AttemptRecord,
  DailyLessonPack,
  DayCompletion,
  DayPlan,
  NotebookEntry,
  SpeakingEvaluation,
} from '../types';
import { evaluateSpeakingAudioStream, generateSpeakingPrompt } from '../utils/api';

interface BusyModePanelProps {
  dayPlan: DayPlan;
  completion: DayCompletion;
  notebook: NotebookEntry[];
  dailyPack?: DailyLessonPack;
  onCompleteBusyMode: (day: number, option: 'speaking_part1' | 'notebook_10') => void;
  onSwitchToFullSession: () => void;
  onLaunchSpeakingLab: (prompt?: string) => void;
  onRecordAttempt: (attempt: Omit<AttemptRecord, 'id' | 'timestamp'>) => void;
  onSaveToNotebook: (entry: Omit<NotebookEntry, 'id' | 'status' | 'createdAt'>) => void;
  onUpdateNotebookStatus: (id: string, status: 'needs_review' | 'mastered') => void;
  isSavedTerm: (term: string) => boolean;
}

interface ReviewDeckItem {
  key: string;
  notebookId?: string;
  term: string;
  tag: string;
  ipa: string;
  synonyms: string[];
  example: string;
  status?: 'needs_review' | 'mastered';
}

const CURATED_STARTER_CARDS: Omit<ReviewDeckItem, 'key'>[] = [
  {
    term: 'mitigate the adverse effects of',
    tag: 'Band 7.5+ Collocation',
    ipa: '/ˈmɪt.ɪ.ɡeɪt ði ˈæd.vɜːs ɪˈfekts əv/',
    synonyms: ['alleviate the impact of', 'cushion the blow of', 'reduce the harm from'],
    example: 'Targeted public transit subsidies can mitigate the adverse effects of urban congestion.',
  },
  {
    term: 'a double-edged sword',
    tag: 'Speaking & Writing Idiom',
    ipa: '/ə ˌdʌb.əl.edʒd ˈsɔːd/',
    synonyms: ['mixed blessing', 'boon and a curse', 'twofold impact'],
    example: 'Remote work has proved to be a double-edged sword for early-career employees.',
  },
  {
    term: 'bridge the widening gap',
    tag: 'Cohesion & Lexical Upgrade',
    ipa: '/brɪdʒ ðə ˈwaɪd.nɪŋ ɡæp/',
    synonyms: ['narrow the disparity', 'reduce inequality', 'close the divide'],
    example: 'Vocational scholarships help bridge the widening gap between rural and urban graduates.',
  },
  {
    term: 'foster a sense of belonging',
    tag: 'Speaking Part 1–3',
    ipa: '/ˈfɒs.tər ə sens əv bɪˈlɒŋ.ɪŋ/',
    synonyms: ['cultivate community spirit', 'encourage social cohesion', 'build rapport'],
    example: 'Neighborhood parks foster a sense of belonging among residents of all ages.',
  },
  {
    term: 'stem the tide of',
    tag: 'Academic Verb Phrase',
    ipa: '/stem ðə taɪd əv/',
    synonyms: ['curb the rise in', 'halt the spread of', 'keep in check'],
    example: 'Stricter labeling rules were introduced to stem the tide of single-use plastic waste.',
  },
  {
    term: 'be inextricably linked to',
    tag: 'Cause & Effect Pattern',
    ipa: '/ˌɪn.ɪkˈstrɪk.ə.bli lɪŋkt tuː/',
    synonyms: ['closely tied to', 'deeply intertwined with', 'inseparable from'],
    example: 'Mental resilience is inextricably linked to consistent sleep and physical activity.',
  },
  {
    term: 'strike a healthy balance between',
    tag: 'Balanced Argument Frame',
    ipa: '/straɪk ə ˈhel.θi ˈbæl.əns/',
    synonyms: ['find a middle ground', 'reconcile competing priorities', 'maintain equilibrium'],
    example: 'City planners must strike a healthy balance between housing density and green space.',
  },
  {
    term: 'far outweigh the drawbacks',
    tag: 'Opinion Evaluation Frame',
    ipa: '/fɑːr aʊtˈweɪ ðə ˈdrɔː.bæks/',
    synonyms: ['vastly exceed the downsides', 'more than compensate for', 'predominate over'],
    example: 'In the long run, the health dividends of clean air far outweigh the transition costs.',
  },
  {
    term: 'yield tangible results',
    tag: 'Band 7.5+ Collocation',
    ipa: '/jiːld ˈtæn.dʒə.bəl rɪˈzʌlts/',
    synonyms: ['produce measurable gains', 'deliver concrete outcomes', 'bear fruit'],
    example: 'Consistent 30-minute daily drills yield tangible results within a single month.',
  },
  {
    term: 'in the foreseeable future',
    tag: 'Time & Prediction Phrase',
    ipa: '/ɪn ðə fɔːˈsiː.ə.bəl ˈfjuː.tʃər/',
    synonyms: ['for years to come', 'over the coming decade', 'in the near term'],
    example: 'Hybrid learning models are likely to remain widespread in the foreseeable future.',
  },
];

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

const BUSY_TASK_PATTERN: ('speaking_part1' | 'notebook_10')[] = [
  'speaking_part1',
  'notebook_10',
  'speaking_part1',
  'notebook_10',
  'notebook_10',
  'speaking_part1',
  'speaking_part1',
  'notebook_10',
];

export function getBusyModeTaskForDay(day: number): 'speaking_part1' | 'notebook_10' {
  const index = Math.max(0, Math.floor(day) - 1) % BUSY_TASK_PATTERN.length;
  return BUSY_TASK_PATTERN[index];
}

export const BusyModePanel: React.FC<BusyModePanelProps> = ({
  dayPlan,
  completion,
  notebook,
  dailyPack,
  onCompleteBusyMode,
  onSwitchToFullSession,
  onLaunchSpeakingLab,
  onRecordAttempt,
  onSaveToNotebook,
  onUpdateNotebookStatus,
  isSavedTerm,
}) => {
  const phaseInfo = getPhaseForDay(dayPlan.day);
  const [busyOption, setBusyOption] = useState<'speaking_part1' | 'notebook_10'>(
    () => completion.busyModeOption || getBusyModeTaskForDay(dayPlan.day)
  );

  // 30-Minute Express Countdown Timer
  const BUSY_LIMIT = 30 * 60;
  const [secondsLeft, setSecondsLeft] = useState(BUSY_LIMIT);
  const [timerRunning, setTimerRunning] = useState(false);

  useEffect(() => {
    if (!timerRunning || secondsLeft <= 0) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning, secondsLeft]);

  // Option 1: Quick Speaking Part 1 Drill State
  const [questions, setQuestions] = useState<string[]>(() => [
    `How does ${dayPlan.topic.toLowerCase()} fit into your typical week?`,
    `What aspect of ${dayPlan.topic.toLowerCase()} do you enjoy or notice most?`,
    `Has your view on ${dayPlan.topic.toLowerCase()} changed over the past few years?`,
    `What small improvement related to ${dayPlan.topic.toLowerCase()} would help people most?`,
  ]);
  const [isRefreshingQuestions, setIsRefreshingQuestions] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [speakSeconds, setSpeakSeconds] = useState(0);
  const [micLevel, setMicLevel] = useState(0);
  const [audioData, setAudioData] = useState<{ blob: Blob; url: string } | null>(null);
  const [recordError, setRecordError] = useState<string | null>(null);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [evalStage, setEvalStage] = useState<string | null>(null);
  const [streamingTranscript, setStreamingTranscript] = useState<string | null>(null);
  const [evalError, setEvalError] = useState<string | null>(null);
  const [evaluation, setEvaluation] = useState<SpeakingEvaluation | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const audioUrlRef = useRef<string | null>(null);

  useEffect(() => {
    audioUrlRef.current = audioData?.url ?? null;
  }, [audioData]);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop());
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close().catch(() => {});
      }
      if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
    };
  }, []);

  const PART1_LIMIT = 120;
  useEffect(() => {
    if (!isRecording) return;
    const id = window.setInterval(() => {
      setSpeakSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [isRecording]);

  useEffect(() => {
    if (isRecording && speakSeconds >= PART1_LIMIT) {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      setIsRecording(false);
    }
  }, [isRecording, speakSeconds]);

  // Option 2: 10-Item Vocabulary & Phrase Review State
  const tenItemDeck: ReviewDeckItem[] = useMemo(() => {
    const needs = notebook.filter((n) => n.status === 'needs_review');
    const mastered = notebook.filter((n) => n.status === 'mastered');
    const combinedUser: ReviewDeckItem[] = [...needs, ...mastered].slice(0, 10).map((entry) => ({
      key: entry.id,
      notebookId: entry.id,
      term: entry.term,
      tag: entry.tag,
      ipa: entry.ipa,
      synonyms: entry.synonyms,
      example: entry.example,
      status: entry.status,
    }));

    if (combinedUser.length >= 10) return combinedUser;

    const usedTerms = new Set(combinedUser.map((c) => c.term.toLowerCase()));
    const packCards: ReviewDeckItem[] = (dailyPack?.targetExpressions || [])
      .filter((e) => !usedTerms.has(e.term.toLowerCase()))
      .map((e, idx) => {
        usedTerms.add(e.term.toLowerCase());
        return {
          key: `pack-${idx}-${e.term}`,
          term: e.term,
          tag: `${e.tag} · Day ${dayPlan.day}`,
          ipa: e.ipa,
          synonyms: e.synonyms,
          example: e.example,
        };
      });

    const starterFill: ReviewDeckItem[] = CURATED_STARTER_CARDS.filter(
      (c) => !usedTerms.has(c.term.toLowerCase())
    ).map((c, idx) => ({
      ...c,
      key: `starter-${idx}`,
    }));

    return [...combinedUser, ...packCards, ...starterFill].slice(0, 10);
  }, [notebook, dailyPack, dayPlan.day]);

  const [cardIndex, setCardIndex] = useState(0);
  const [isRevealed, setIsRevealed] = useState(false);
  const [reviewedIndices, setReviewedIndices] = useState<number[]>([]);

  const activeCard = tenItemDeck[cardIndex % Math.max(tenItemDeck.length, 1)];
  const reviewedCount = reviewedIndices.length;

  const speakText = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-GB';
      u.rate = 0.92;
      window.speechSynthesis.speak(u);
    }
  };

  const handleRefreshPart1Questions = async () => {
    setIsRefreshingQuestions(true);
    try {
      const res = await generateSpeakingPrompt({
        day: dayPlan.day,
        phase: dayPlan.phase,
        part: 1,
        topic: dayPlan.topic,
      });
      if (Array.isArray(res.bullets) && res.bullets.length > 0) {
        setQuestions(res.bullets.slice(0, 4));
      }
    } catch {
      // Keep existing starter questions silently
    } finally {
      setIsRefreshingQuestions(false);
    }
  };

  const startRecording = async () => {
    setRecordError(null);
    setEvalError(null);
    setStreamingTranscript(null);
    if (!timerRunning) setTimerRunning(true);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setRecordError('Microphone recording is not supported in this browser.');
      return;
    }

    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: { channelCount: 1, sampleRate: 16000, echoCancellation: true, noiseSuppression: true },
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
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        const url = URL.createObjectURL(blob);
        setAudioData((prev) => {
          if (prev?.url) URL.revokeObjectURL(prev.url);
          return { blob, url };
        });
        setMicLevel(0);
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
        stream.getTracks().forEach((t) => t.stop());
        if (audioCtx.state !== 'closed') audioCtx.close().catch(() => {});
      };

      setSpeakSeconds(0);
      recorder.start(250);
      setIsRecording(true);
    } catch (err) {
      setRecordError(err instanceof Error ? err.message : 'Microphone permission denied.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const handleAnalyzePart1 = async () => {
    if (!audioData?.blob) return;
    setIsEvaluating(true);
    setEvalStage('Transcribing & evaluating Part 1 drill...');
    setStreamingTranscript(null);
    setEvalError(null);
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const res = reader.result;
          if (typeof res === 'string') {
            const idx = res.indexOf(',');
            resolve(idx >= 0 ? res.slice(idx + 1) : res);
          } else {
            reject(new Error('Failed to encode audio.'));
          }
        };
        reader.onerror = () => reject(new Error('Failed to read recorded audio.'));
        reader.readAsDataURL(audioData.blob);
      });

      const promptText = `Busy Mode 30m Quick Part 1 Drill on ${dayPlan.topic}:\n${questions.map((q) => `- ${q}`).join('\n')}`;
      const result = await evaluateSpeakingAudioStream(
        {
          audioBase64: base64,
          mimeType: audioData.blob.type || 'audio/webm',
          part: 1,
          prompt: promptText,
          day: dayPlan.day,
          phase: dayPlan.phase,
        },
        {
          onTranscript: (t) => {
            setStreamingTranscript(t);
            setEvalStage('Transcript ready — scoring pronunciation & Band 7.5+ upgrade...');
          },
        }
      );

      setEvaluation(result);
      onRecordAttempt({
        day: dayPlan.day,
        skill: 'speaking',
        title: `Busy Mode Part 1: ${dayPlan.topic}`,
        estimatedBand: Number(result.scores?.overall ?? 5.5),
        summary: `Quick 30m Drill · Overall ${Number(result.scores?.overall ?? 5.5).toFixed(1)}`,
      });
      onCompleteBusyMode(dayPlan.day, 'speaking_part1');
    } catch (err) {
      setEvalError(err instanceof Error ? err.message : 'Unable to analyze audio.');
    } finally {
      setIsEvaluating(false);
      setEvalStage(null);
    }
  };

  const handleReviewCardAction = (newStatus?: 'needs_review' | 'mastered') => {
    if (!timerRunning) setTimerRunning(true);
    if (activeCard?.notebookId && newStatus) {
      onUpdateNotebookStatus(activeCard.notebookId, newStatus);
    }

    const updatedReviewed = reviewedIndices.includes(cardIndex)
      ? reviewedIndices
      : [...reviewedIndices, cardIndex];
    setReviewedIndices(updatedReviewed);
    setIsRevealed(false);

    if (updatedReviewed.length >= tenItemDeck.length) {
      onCompleteBusyMode(dayPlan.day, 'notebook_10');
    } else {
      setCardIndex((prev) => (prev + 1) % tenItemDeck.length);
    }
  };

  const isBusyCompleted = Boolean(completion.busyModeCompletedAt);
  const isFullCompleted = Boolean(completion.completedAt);

  return (
    <div className="mt-5 space-y-5">
      {/* Express Mode Banner + 30-Minute Countdown */}
      <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-900">
              <Flame className="h-4 w-4 text-amber-700" />
              <span>Busy Mode (30m Express Session)</span>
              {isBusyCompleted && !isFullCompleted && (
                <span className="rounded bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                  Kept Alive (Busy Mode)
                </span>
              )}
            </div>
            <p className="mt-1 text-xs leading-relaxed text-amber-900/90">
              Complete today’s assigned 30-minute express drill below to protect your streak. You can return anytime to
              finish the full 2-hour blocks.
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-white px-3 py-1.5 shrink-0">
            <Timer className="h-4 w-4 text-amber-700" />
            <span className="font-mono-tabular text-sm font-bold text-slate-900">{formatTimer(secondsLeft)}</span>
            <button
              type="button"
              onClick={() => setTimerRunning((r) => !r)}
              className="rounded border border-slate-200 p-1 text-slate-600 hover:border-blue-700 hover:text-blue-700"
              aria-label={timerRunning ? 'Pause 30m timer' : 'Start 30m timer'}
            >
              {timerRunning ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            </button>
            <button
              type="button"
              onClick={() => {
                setTimerRunning(false);
                setSecondsLeft(BUSY_LIMIT);
              }}
              className="rounded border border-slate-200 p-1 text-slate-500 hover:text-slate-800"
              aria-label="Reset 30m timer"
            >
              <RotateCcw className="h-3 w-3" />
            </button>
          </div>
        </div>
      </div>

      {/* Auto-assigned Daily Express Task Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs">
        <div>
          <span className="text-slate-500">Day {dayPlan.day} Express Assignment: </span>
          <span className="font-semibold text-slate-900">
            {busyOption === 'speaking_part1'
              ? 'Quick Speaking Part 1 Drill (~15–30m)'
              : `10-Item Notebook Active Recall (${reviewedCount}/10)`}
          </span>
        </div>
        <button
          type="button"
          onClick={() =>
            setBusyOption((prev) => (prev === 'speaking_part1' ? 'notebook_10' : 'speaking_part1'))
          }
          className="inline-flex items-center gap-1 font-medium text-blue-700 hover:underline whitespace-nowrap"
        >
          <RefreshCw className="h-3 w-3" />
          <span>
            Switch to {busyOption === 'speaking_part1' ? 'Notebook Review' : 'Speaking Part 1'}
          </span>
        </button>
      </div>

      {/* Option 1: Quick Speaking Part 1 Drill */}
      {busyOption === 'speaking_part1' && (
        <div className="space-y-4 rounded-lg border border-slate-200 bg-slate-50/60 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Express Part 1 Interview — {dayPlan.topic}
              </h3>
              <p className="text-xs text-slate-500">
                Phase {dayPlan.phase} ({phaseInfo.targetBand}): Answer these short questions in 2–4 crisp sentences each.
              </p>
            </div>
            <button
              type="button"
              onClick={handleRefreshPart1Questions}
              disabled={isRefreshingQuestions}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-blue-700 hover:text-blue-700 disabled:opacity-60"
            >
              {isRefreshingQuestions ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              <span>New Questions</span>
            </button>
          </div>

          <ul className="space-y-2 rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-800">
            {questions.map((q, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="font-mono-tabular text-xs font-semibold text-blue-700">Q{idx + 1}.</span>
                <span>{q}</span>
              </li>
            ))}
          </ul>

          {/* Compact Recorder */}
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                {!isRecording ? (
                  <button
                    type="button"
                    onClick={startRecording}
                    disabled={isEvaluating}
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
                  >
                    <Mic className="h-3.5 w-3.5" />
                    <span>{audioData ? 'Record New Take' : 'Record Part 1 Drill'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopRecording}
                    className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
                  >
                    <Square className="h-3.5 w-3.5" />
                    <span>Stop ({formatTimer(Math.max(0, PART1_LIMIT - speakSeconds))} left)</span>
                  </button>
                )}

                <span className="font-mono-tabular text-xs text-slate-500">
                  Limit 02:00 · Input {micLevel}%
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onLaunchSpeakingLab(questions.join('\n'))}
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline"
                >
                  <span>Full Speaking Lab</span>
                  <ArrowRight className="h-3 w-3" />
                </button>
              </div>
            </div>

            {audioData?.url && !isRecording && (
              <div className="mt-4 space-y-3 border-t border-slate-100 pt-3">
                <audio controls src={audioData.url} className="w-full" />
                <button
                  type="button"
                  onClick={handleAnalyzePart1}
                  disabled={isEvaluating}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
                >
                  {isEvaluating ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>{evalStage || 'Analyzing Part 1 Drill...'}</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" />
                      <span>Analyze & Complete Busy Mode</span>
                    </>
                  )}
                </button>
              </div>
            )}

            {recordError && (
              <div className="mt-3 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{recordError}</span>
              </div>
            )}
            {evalError && (
              <div className="mt-3 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{evalError}</span>
              </div>
            )}
          </div>

          {isEvaluating && streamingTranscript && (
            <div className="rounded-lg border border-blue-200 bg-white p-4">
              <div className="text-xs font-semibold text-blue-700">Live Transcript (Finalizing Band 7.5+ feedback...)</div>
              <p className="mt-1 font-serif-passage text-sm text-slate-800">“{streamingTranscript}”</p>
            </div>
          )}

          {evaluation && evaluation.scores && (
            <div className="space-y-4 rounded-lg border border-emerald-200 bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <div className="text-xs font-semibold text-emerald-700">
                    Busy Mode Complete — Day {dayPlan.day} Kept Alive
                  </div>
                  <div className="text-sm font-bold text-slate-900">
                    Instant Part 1 Band Estimate:{' '}
                    <span className="font-mono-tabular text-blue-700">
                      {Number(evaluation.scores.overall).toFixed(1)}
                    </span>
                  </div>
                </div>
                <span className="font-mono-tabular text-xs text-slate-500">
                  Pron {Number(evaluation.scores.pronunciation).toFixed(1)} · Lexical{' '}
                  {Number(evaluation.scores.lexicalResource).toFixed(1)}
                </span>
              </div>

              <div className="text-xs text-slate-700">
                <span className="font-semibold">Transcript:</span> “{evaluation.transcript}”
              </div>

              {(evaluation.pronunciation?.issues ?? []).length > 0 && (
                <div className="space-y-1.5 rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <div className="text-xs font-semibold text-slate-700">Pronunciation & IPA Focus</div>
                  {evaluation.pronunciation.issues.slice(0, 3).map((issue, idx) => (
                    <div key={idx} className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-semibold text-slate-900">{issue.word}</span>
                      <span className="font-mono-tabular text-blue-700">{issue.targetIPA}</span>
                      <button
                        type="button"
                        onClick={() => speakText(issue.word)}
                        className="rounded p-0.5 text-slate-400 hover:text-blue-700"
                        aria-label={`Hear ${issue.word}`}
                      >
                        <Volume2 className="h-3 w-3" />
                      </button>
                      <span className="text-slate-600">— {issue.tip}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="rounded-lg border border-emerald-200 bg-emerald-50/40 p-3">
                <div className="text-xs font-semibold text-emerald-800">Band 7.5+ Enhanced Version</div>
                <p className="mt-1 font-serif-passage text-sm leading-relaxed text-slate-900">
                  {evaluation.enhancedVersion?.text}
                </p>
              </div>

              {(evaluation.enhancedVersion?.highlights ?? []).length > 0 && (
                <div className="space-y-2">
                  {evaluation.enhancedVersion.highlights.slice(0, 3).map((hl, idx) => {
                    const saved = isSavedTerm(hl.upgraded);
                    return (
                      <div
                        key={idx}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs"
                      >
                        <div>
                          <span className="text-slate-400 line-through">{hl.original}</span> →{' '}
                          <span className="font-semibold text-slate-900">{hl.upgraded}</span>{' '}
                          <span className="font-mono-tabular text-slate-500">{hl.ipa}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            onSaveToNotebook({
                              term: hl.upgraded,
                              tag: `Speaking Part 1 · Busy Mode`,
                              ipa: hl.ipa,
                              synonyms: Array.isArray(hl.synonyms) ? hl.synonyms : [],
                              example: hl.example,
                              lessonContext: `Day ${dayPlan.day} Busy Mode`,
                            })
                          }
                          disabled={saved}
                          className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-medium ${
                            saved
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                              : 'border-slate-300 bg-white text-slate-700 hover:border-blue-700'
                          }`}
                        >
                          {saved ? <CheckCircle2 className="h-3 w-3" /> : <BookmarkPlus className="h-3 w-3" />}
                          <span>{saved ? 'Saved' : 'Save'}</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {!evaluation && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-slate-500">
              <span>Practiced aloud offline or finished in Speaking Lab?</span>
              <button
                type="button"
                onClick={() => onCompleteBusyMode(dayPlan.day, 'speaking_part1')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:border-emerald-700 hover:text-emerald-700"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Mark Part 1 Busy Mode Complete</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Option 2: 10-Item Vocabulary & Phrase Review */}
      {busyOption === 'notebook_10' && (
        <div className="space-y-4 rounded-lg border border-slate-200 bg-slate-50/60 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">10-Item Active Recall Sprint</h3>
              <p className="text-xs text-slate-500">
                {notebook.length >= 10
                  ? 'Prioritizing your saved Notebook phrases marked Needs Review.'
                  : `Combines your ${notebook.length} saved Notebook item(s) with high-ROI Band 7.5+ collocations.`}
              </p>
            </div>
            <span className="font-mono-tabular text-xs font-semibold text-blue-700">
              Reviewed {reviewedCount} / {tenItemDeck.length}
            </span>
          </div>

          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full bg-blue-700 transition-all duration-300"
              style={{ width: `${Math.round((reviewedCount / Math.max(tenItemDeck.length, 1)) * 100)}%` }}
            />
          </div>

          {activeCard && (
            <div className="rounded-xl border border-slate-200 bg-white p-5 text-center">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>{activeCard.tag}</span>
                <span className="font-mono-tabular">
                  Item {cardIndex + 1} / {tenItemDeck.length}
                </span>
              </div>

              <div className="mt-4 flex items-center justify-center gap-2">
                <h4 className="text-xl font-bold text-slate-900">{activeCard.term}</h4>
                <button
                  type="button"
                  onClick={() => speakText(activeCard.term)}
                  className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-blue-700"
                  aria-label={`Pronounce ${activeCard.term}`}
                >
                  <Volume2 className="h-4 w-4" />
                </button>
              </div>

              {!isRevealed ? (
                <div className="mt-4">
                  <p className="text-xs text-slate-500">
                    Say the phrase aloud, recall its IPA, 2 synonyms, and form 1 natural sentence.
                  </p>
                  <button
                    type="button"
                    onClick={() => setIsRevealed(true)}
                    className="mt-3 inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>Reveal IPA & Example</span>
                  </button>
                </div>
              ) : (
                <div className="mt-4 space-y-3 border-t border-slate-100 pt-4 text-left">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono-tabular text-xs font-medium text-blue-700">{activeCard.ipa}</span>
                    {!activeCard.notebookId && (
                      <button
                        type="button"
                        onClick={() =>
                          onSaveToNotebook({
                            term: activeCard.term,
                            tag: activeCard.tag,
                            ipa: activeCard.ipa,
                            synonyms: activeCard.synonyms,
                            example: activeCard.example,
                            lessonContext: `Day ${dayPlan.day} Busy Mode`,
                          })
                        }
                        disabled={isSavedTerm(activeCard.term)}
                        className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:border-blue-700 disabled:opacity-60"
                      >
                        <BookmarkPlus className="h-3 w-3" />
                        <span>{isSavedTerm(activeCard.term) ? 'Saved in Notebook' : 'Save to Notebook'}</span>
                      </button>
                    )}
                  </div>
                  <div className="text-xs text-slate-700">
                    <span className="font-semibold">Synonyms:</span> {activeCard.synonyms.join(' · ')}
                  </div>
                  <p className="text-sm leading-relaxed text-slate-800">{activeCard.example}</p>

                  <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => handleReviewCardAction('needs_review')}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Still Needs Review</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleReviewCardAction('mastered')}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Got It (Next)</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {reviewedCount >= tenItemDeck.length && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900">
              <span className="font-semibold">
                10/10 items reviewed! Day {dayPlan.day} is marked “Kept Alive (Busy Mode)” and your streak is protected.
              </span>
              <button
                type="button"
                onClick={() => {
                  setReviewedIndices([]);
                  setCardIndex(0);
                  setIsRevealed(false);
                }}
                className="font-semibold text-emerald-800 underline"
              >
                Review Again
              </button>
            </div>
          )}
        </div>
      )}

      {/* Catch-up footer link */}
      {isBusyCompleted && !isFullCompleted && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600">
          <span>
            Have more time later? Switch back to Full Session (2h) anytime to finish Block 1 & Block 2.
          </span>
          <button
            type="button"
            onClick={onSwitchToFullSession}
            className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:underline"
          >
            <span>Switch to Full Session (2h)</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
