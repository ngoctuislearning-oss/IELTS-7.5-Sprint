import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  BookmarkPlus,
  CheckCircle2,
  Headphones,
  Loader2,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  Timer,
  Volume2,
  XCircle,
} from 'lucide-react';
import { CURRICULUM_DAYS, getPhaseForDay } from '../data/curriculum';
import { getListeningBlueprint } from '../data/taskBlueprints';
import {
  AttemptRecord,
  ListeningExercise,
  ListeningFormat,
  ListeningGradeResult,
  ListeningQuestion,
  NotebookEntry,
  TestBankLaunchContext,
} from '../types';
import { generateListeningExercise, gradeListeningExercise, synthesizeListeningTTS } from '../utils/api';
import { getDistinctEnglishVoices, speakEnglishAtRate } from '../utils/examinerSpeech';
import { ListeningMapVisual } from './ListeningMapVisual';
import { MicroLessonCard } from './MicroLessonCard';
import { TaskBlueprintDrawer } from './TaskBlueprintDrawer';

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

interface ListeningLabProps {
  selectedDay: number;
  testContext?: TestBankLaunchContext;
  onRecordAttempt: (attempt: Omit<AttemptRecord, 'id' | 'timestamp'>) => void;
  onSaveToNotebook: (entry: Omit<NotebookEntry, 'id' | 'status' | 'createdAt'>) => void;
  isSavedTerm: (term: string) => boolean;
}

export const ListeningLab: React.FC<ListeningLabProps> = ({
  selectedDay,
  testContext,
  onRecordAttempt,
  onSaveToNotebook,
  isSavedTerm,
}) => {
  const dayPlan = CURRICULUM_DAYS[selectedDay - 1] || CURRICULUM_DAYS[0];
  const phaseInfo = getPhaseForDay(dayPlan.day);
  const activeTopic = testContext?.topic || dayPlan.topic;
  const activePhase = testContext ? 3 : dayPlan.phase;

  const [section, setSection] = useState<number>(
    testContext?.listeningSection ?? (dayPlan.phase === 1 ? 1 : dayPlan.phase === 2 ? 3 : 4)
  );
  const [formatPref, setFormatPref] = useState<ListeningFormat | 'auto'>(
    testContext?.listeningFormat || 'auto'
  );
  const [exercise, setExercise] = useState<ListeningExercise | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});

  const [isGenerating, setIsGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  // Web Speech API Playback State
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [activeSegmentIdx, setActiveSegmentIdx] = useState<number | null>(null);
  const [playbackRate, setPlaybackRate] = useState<number>(1.0);
  const [showTranscriptBeforeGrade, setShowTranscriptBeforeGrade] = useState(false);
  const stopFlagRef = useRef(false);

  // Optional Gemini Neural TTS WAV Audio
  const [neuralAudioUrl, setNeuralAudioUrl] = useState<string | null>(null);
  const [isSynthesizingTTS, setIsSynthesizingTTS] = useState(false);
  const [ttsError, setTtsError] = useState<string | null>(null);

  // Grading State
  const [isGrading, setIsGrading] = useState(false);
  const [gradeError, setGradeError] = useState<string | null>(null);
  const [gradeResult, setGradeResult] = useState<ListeningGradeResult | null>(null);

  // Countdown Timer State
  const [totalSeconds, setTotalSeconds] = useState<number>(10 * 60);
  const [secondsLeft, setSecondsLeft] = useState<number>(10 * 60);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);

  useEffect(() => {
    if (!timerRunning || secondsLeft <= 0) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning, secondsLeft]);

  const elapsedPct = totalSeconds > 0 ? Math.min(100, Math.round(((totalSeconds - secondsLeft) / totalSeconds) * 100)) : 0;
  const isFinalWarning = timerRunning && secondsLeft > 0 && secondsLeft <= 60;
  const isTimeUp = Boolean(exercise) && !gradeResult && secondsLeft === 0;

  useEffect(() => {
    return () => {
      stopFlagRef.current = true;
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      if (neuralAudioUrl) {
        URL.revokeObjectURL(neuralAudioUrl);
      }
    };
  }, [neuralAudioUrl]);

  const stopWebSpeech = () => {
    stopFlagRef.current = true;
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    setActiveSegmentIdx(null);
  };

  const playWebSpeech = () => {
    if (!exercise || !('speechSynthesis' in window)) return;
    stopWebSpeech();
    stopFlagRef.current = false;

    const enVoices = getDistinctEnglishVoices();
    const speakers = Array.from(new Set(exercise.segments.map((s) => s.speaker)));
    const pitches = [0.96, 1.06, 1.0, 0.92];

    setIsSpeaking(true);

    const speakSegment = (idx: number) => {
      if (stopFlagRef.current || idx >= exercise.segments.length) {
        setIsSpeaking(false);
        setActiveSegmentIdx(null);
        return;
      }
      const seg = exercise.segments[idx];
      setActiveSegmentIdx(idx);
      const utterance = new SpeechSynthesisUtterance(seg.text);
      utterance.rate = playbackRate;
      const speakerIndex = Math.max(0, speakers.indexOf(seg.speaker));
      if (enVoices.length > 0) {
        const assignedVoice = enVoices[speakerIndex % enVoices.length];
        utterance.voice = assignedVoice;
        utterance.lang = assignedVoice.lang || 'en-GB';
      } else {
        utterance.lang = 'en-GB';
      }
      utterance.pitch = pitches[speakerIndex % pitches.length];

      utterance.onend = () => {
        if (!stopFlagRef.current) {
          speakSegment(idx + 1);
        }
      };
      utterance.onerror = () => {
        setIsSpeaking(false);
        setActiveSegmentIdx(null);
      };
      window.speechSynthesis.speak(utterance);
    };

    speakSegment(0);
  };

  useEffect(() => {
    if (testContext) {
      const nextSec = testContext.listeningSection ?? section;
      const nextFmt = testContext.listeningFormat || 'auto';
      setSection(nextSec);
      setFormatPref(nextFmt);
      void handleGenerate(nextSec, nextFmt);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [testContext?.moduleKey]);

  const handleGenerate = async (
    targetSection: number = section,
    targetFormat: ListeningFormat | 'auto' = formatPref
  ) => {
    stopWebSpeech();
    setTimerRunning(false);
    if (neuralAudioUrl) {
      URL.revokeObjectURL(neuralAudioUrl);
      setNeuralAudioUrl(null);
    }
    setIsGenerating(true);
    setGenError(null);
    setTtsError(null);
    setGradeError(null);
    setGradeResult(null);
    setAnswers({});
    setShowTranscriptBeforeGrade(false);
    try {
      const data = await generateListeningExercise({
        day: dayPlan.day,
        phase: activePhase,
        topic: activeTopic,
        section: targetSection,
        format: targetFormat,
      });
      const resolvedData: ListeningExercise =
        !data.mapSpec && targetFormat === 'map_labeling' && testContext?.listeningMapSpec
          ? { ...data, mapSpec: testContext.listeningMapSpec }
          : data;
      const limitSec = Math.max(5, Math.min(20, Number(resolvedData.estimatedMinutes || 10))) * 60;
      setSection(targetSection);
      setFormatPref(targetFormat);
      setExercise(resolvedData);
      setTotalSeconds(limitSec);
      setSecondsLeft(limitSec);
      setTimerRunning(true);
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'Unable to generate listening exercise.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSynthesizeNeuralAudio = async () => {
    if (!exercise) return;
    setIsSynthesizingTTS(true);
    setTtsError(null);
    try {
      const res = await synthesizeListeningTTS({
        segments: exercise.segments.map((s) => ({ speaker: s.speaker, text: s.text })),
      });
      const byteCharacters = atob(res.audioBase64);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const blob = new Blob([new Uint8Array(byteNumbers)], { type: res.mimeType || 'audio/wav' });
      if (neuralAudioUrl) URL.revokeObjectURL(neuralAudioUrl);
      setNeuralAudioUrl(URL.createObjectURL(blob));
    } catch (err) {
      setTtsError(
        err instanceof Error
          ? `${err.message} You can still use the instant Browser Speech Player above.`
          : 'Neural TTS unavailable. Use the Browser Speech Player above.'
      );
    } finally {
      setIsSynthesizingTTS(false);
    }
  };

  const handleGrade = async () => {
    if (!exercise) return;
    stopWebSpeech();
    setTimerRunning(false);
    setIsGrading(true);
    setGradeError(null);
    try {
      const res = await gradeListeningExercise({ exercise, answers });
      if (!res || !Array.isArray(res.results)) {
        throw new Error('The grading response was incomplete. Please try submitting again.');
      }
      setGradeResult(res);
      onRecordAttempt({
        day: dayPlan.day,
        skill: 'listening',
        title: testContext
          ? `${testContext.testTitle} · Section ${exercise.section}: ${exercise.title}`
          : `Section ${exercise.section}: ${exercise.title}`,
        estimatedBand: Number(res.estimatedBand ?? 5.5),
        summary: `${res.score ?? 0}/${res.total ?? exercise.questions.length} correct`,
        testBankKey: testContext?.moduleKey,
      });
    } catch (err) {
      setGradeError(err instanceof Error ? err.message : 'Failed to grade listening answers.');
    } finally {
      setIsGrading(false);
    }
  };

  const speakWord = (text: string) => {
    speakEnglishAtRate(text, 0.95);
  };

  const highlightKeywords = (text: string, keywords: string[]) => {
    if (!keywords || keywords.length === 0) return text;
    const escaped = keywords.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).filter(Boolean);
    if (escaped.length === 0) return text;
    const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
    const parts = text.split(regex);
    return parts.map((part, idx) =>
      keywords.some((k) => k.toLowerCase() === part.toLowerCase()) ? (
        <mark key={idx} className="rounded bg-amber-100 px-1 font-medium text-slate-900">
          {part}
        </mark>
      ) : (
        <React.Fragment key={idx}>{part}</React.Fragment>
      )
    );
  };

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
              {testContext ? (
                <>
                  <span className="font-semibold text-blue-700">{testContext.testTitle}</span>
                  <span aria-hidden="true">·</span>
                  <span>Section {section} · Cambridge Academic Format</span>
                </>
              ) : (
                <>
                  <span>Day {dayPlan.day}</span>
                  <span aria-hidden="true">·</span>
                  <span>Phase {dayPlan.phase} (Target {phaseInfo.targetBand})</span>
                  <span aria-hidden="true">·</span>
                  <span>{dayPlan.topic}</span>
                </>
              )}
            </div>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">Listening & Distractor Lab</h1>
            <p className="mt-1 text-sm text-slate-600">
              Train Section 1–4 listening with audio synthesis, self-correction traps, and highlighted transcripts.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
              {[1, 2, 3, 4].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => handleGenerate(sec, formatPref)}
                  disabled={isGenerating}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    section === sec ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Sec {sec}
                </button>
              ))}
            </div>
            <select
              aria-label="Listening question format"
              value={formatPref}
              disabled={isGenerating}
              onChange={(e) => {
                const nextFmt = e.target.value as ListeningFormat | 'auto';
                setFormatPref(nextFmt);
                void handleGenerate(section, nextFmt);
              }}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 hover:border-blue-700 disabled:opacity-60"
            >
              <option value="auto">Format: Auto-Rotate</option>
              <option value="form_note">Form / Note Completion</option>
              <option value="mcq">Multiple Choice (1 & 2 Ans)</option>
              <option value="matching">Matching Features</option>
              <option value="map_labeling">Map / Plan Labeling</option>
              <option value="flowchart">Flowchart Completion</option>
            </select>
            <button
              type="button"
              onClick={() => handleGenerate(section, formatPref)}
              disabled={isGenerating}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-medium text-white hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap"
            >
              {isGenerating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
              <span>{exercise ? 'New Audio Script' : `Generate Section ${section}`}</span>
            </button>
          </div>
        </div>

        {genError && (
          <div className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{genError}</span>
          </div>
        )}
      </section>

      {!exercise && !isGenerating && (
        <section className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <Headphones className="mx-auto h-9 w-9 text-slate-300" />
          <h2 className="mt-3 text-base font-semibold text-slate-900">
            Ready for Day {dayPlan.day} Listening Practice
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">
            Click Generate Section {section} above to synthesize a realistic IELTS dialogue or lecture on{' '}
            <span className="font-medium text-slate-800">{dayPlan.topic}</span>.
          </p>
        </section>
      )}

      {exercise && (
        <div className="space-y-6">
          {/* Audio Player Bar */}
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
              <div>
                <div className="text-xs font-semibold text-blue-700">
                  IELTS Listening Section {exercise.section}
                </div>
                <h2 className="mt-0.5 text-lg font-bold text-slate-900">{exercise.title}</h2>
                <p className="mt-0.5 text-xs text-slate-500">{exercise.context}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {!isSpeaking ? (
                  <button
                    type="button"
                    onClick={playWebSpeech}
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap"
                  >
                    <Play className="h-3.5 w-3.5" />
                    <span>Play Audio (Speech Synthesis)</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopWebSpeech}
                    className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 whitespace-nowrap"
                  >
                    <Square className="h-3.5 w-3.5" />
                    <span>
                      Stop ({activeSegmentIdx !== null ? `${activeSegmentIdx + 1}/${exercise.segments.length}` : ''})
                    </span>
                  </button>
                )}

                <select
                  value={playbackRate}
                  onChange={(e) => setPlaybackRate(Number(e.target.value))}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 font-mono-tabular text-xs font-medium text-slate-700"
                  aria-label="Audio playback speed"
                >
                  <option value={0.85}>0.85x</option>
                  <option value={1.0}>1.0x</option>
                  <option value={1.15}>1.15x</option>
                </select>

                <button
                  type="button"
                  onClick={handleSynthesizeNeuralAudio}
                  disabled={isSynthesizingTTS}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:border-blue-700 hover:text-blue-700 disabled:opacity-60 whitespace-nowrap"
                >
                  {isSynthesizingTTS ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  <span>{neuralAudioUrl ? 'Neural WAV Ready' : 'Generate Neural WAV'}</span>
                </button>
              </div>
            </div>

            {neuralAudioUrl && (
              <div className="mt-4 border-t border-slate-100 pt-4">
                <audio controls src={neuralAudioUrl} className="w-full" />
              </div>
            )}

            {ttsError && (
              <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs text-amber-900">
                {ttsError}
              </div>
            )}

            {/* Section Time Limit & Countdown Bar */}
            <div className="mt-4 border-t border-slate-100 pt-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Timer className="h-4 w-4 text-blue-700" />
                  <span
                    className={`font-mono-tabular text-sm font-bold ${
                      isTimeUp ? 'text-red-700' : isFinalWarning ? 'text-amber-700' : 'text-slate-900'
                    }`}
                  >
                    {formatTimer(secondsLeft)} left
                  </span>
                  <span className="font-mono-tabular text-xs text-slate-500">
                    / Time Limit {formatTimer(totalSeconds)}
                    {isFinalWarning ? ' · Final 1 minute' : ''}
                  </span>
                </div>

                {!gradeResult ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setTimerRunning((r) => !r)}
                      disabled={secondsLeft === 0}
                      className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-blue-700 disabled:opacity-50"
                    >
                      {timerRunning ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                      <span>{timerRunning ? 'Pause' : 'Resume'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTimerRunning(true);
                        setSecondsLeft(totalSeconds);
                      }}
                      className="rounded border border-slate-200 p-1 text-slate-500 hover:text-slate-800"
                      aria-label="Reset listening timer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <span className="text-xs font-medium text-emerald-700">Completed · Timer Stopped</span>
                )}
              </div>

              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full transition-all duration-300 ${
                    isTimeUp ? 'bg-red-600' : isFinalWarning ? 'bg-amber-600' : 'bg-blue-700'
                  }`}
                  style={{ width: `${elapsedPct}%` }}
                />
              </div>

              {isTimeUp && (
                <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs text-amber-900">
                  Time limit reached (00:00). Submit your answers now to view the annotated transcript.
                </div>
              )}
            </div>
          </section>

          {/* Pre-Task Strategy & Blueprint Drawer */}
          <TaskBlueprintDrawer
            key={`${exercise.section}-${exercise.format || 'form_note'}`}
            blueprint={getListeningBlueprint(exercise.format || 'form_note', exercise.section)}
            enableAudioToolkit
          />

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
            {/* Questions */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-base font-bold text-slate-900">
                  {exercise.format === 'map_labeling'
                    ? 'Plan / Map Labeling Questions'
                    : exercise.format === 'matching'
                      ? 'Matching Features Questions'
                      : exercise.format === 'flowchart'
                        ? 'Flowchart Completion'
                        : exercise.format === 'mcq'
                          ? 'Multiple Choice Questions'
                          : 'Form / Note Completion'}
                </h3>
                {gradeResult && (
                  <span className="font-mono-tabular text-sm font-bold text-blue-700">
                    {gradeResult.score}/{gradeResult.total} · Band {gradeResult.estimatedBand.toFixed(1)}
                  </span>
                )}
              </div>

              {exercise.wordLimitBanner && (
                <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50/70 px-3.5 py-2 text-xs font-semibold text-amber-950">
                  Word Limit Rule: {exercise.wordLimitBanner}
                </div>
              )}

              {exercise.mapSpec && (
                <div className="mt-4">
                  <ListeningMapVisual
                    mapSpec={exercise.mapSpec}
                    selectedPinLetters={exercise.questions
                      .filter((q) => q.type === 'map_labeling')
                      .map((q) => answers[q.id] || '')
                      .filter(Boolean)}
                  />
                </div>
              )}

              {Array.isArray(exercise.matchingOptions) && exercise.matchingOptions.length > 0 && (
                <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50/80 p-3.5">
                  <div className="text-xs font-bold text-slate-800">
                    {exercise.matchingBoxTitle || 'Options Box'}
                  </div>
                  <ul className="mt-2 grid grid-cols-1 gap-1.5 text-xs text-slate-700 sm:grid-cols-2">
                    {exercise.matchingOptions.map((opt) => (
                      <li key={opt} className="font-medium">
                        {opt}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="mt-4 space-y-4">
                {exercise.questions.map((q: ListeningQuestion, idx: number) => {
                  const resItem = gradeResult?.results.find((r) => r.questionId === q.id);
                  const options = q.options || [];
                  const isCompletion = q.type === 'form_note' || q.type === 'gap_fill' || q.type === 'flowchart';
                  const currentVal = answers[q.id] || '';
                  const enteredWords = currentVal.trim().split(/\s+/).filter(Boolean).length;
                  const maxWords = Number(q.maxWords) || (q.wordLimitRule?.includes('ONE WORD') ? 1 : 0);
                  const exceedsLimit = isCompletion && maxWords > 0 && enteredWords > maxWords;

                  const typeLabel =
                    q.type === 'map_labeling'
                      ? 'Map Pin (A–H)'
                      : q.type === 'matching'
                        ? 'Matching'
                        : q.type === 'flowchart'
                          ? q.stepLabel || `Step ${idx + 1}`
                          : q.type === 'mcq'
                            ? q.multiSelect
                              ? `Choose ${q.maxSelections || 2}`
                              : 'Multiple Choice'
                            : q.wordLimitRule || 'Completion';

                  const mapPinLetters =
                    options.length > 0
                      ? options
                      : exercise.mapSpec?.pins.map((p) => p.letter) || ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
                  const matchingChoices =
                    options.length > 0 ? options : exercise.matchingOptions || [];

                  const selectedMulti = q.multiSelect
                    ? currentVal
                        .split(' | ')
                        .map((s) => s.trim())
                        .filter(Boolean)
                    : [];

                  return (
                    <div
                      key={q.id}
                      className={`rounded-lg border p-4 ${
                        resItem
                          ? resItem.isCorrect
                            ? 'border-emerald-200 bg-emerald-50/40'
                            : 'border-red-200 bg-red-50/40'
                          : 'border-slate-200 bg-slate-50/50'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                        <span className="font-mono-tabular font-semibold text-slate-700">Q{idx + 1}</span>
                        <span className="font-medium text-blue-700">{typeLabel}</span>
                      </div>

                      {q.type === 'flowchart' && q.stepLabel && (
                        <div className="mt-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                          {q.stepLabel}
                        </div>
                      )}
                      <p className="mt-1.5 text-sm font-medium text-slate-900">{q.prompt}</p>

                      {q.type === 'map_labeling' ? (
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {mapPinLetters.map((letter) => {
                            const cleanLetter = letter.trim().toUpperCase();
                            const active = currentVal.trim().toUpperCase() === cleanLetter;
                            return (
                              <button
                                key={cleanLetter}
                                type="button"
                                disabled={Boolean(gradeResult)}
                                onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: cleanLetter }))}
                                className={`h-8 w-9 rounded-md border font-mono-tabular text-xs font-bold transition-colors ${
                                  active
                                    ? 'border-blue-700 bg-blue-700 text-white'
                                    : 'border-slate-300 bg-white text-slate-700 hover:border-blue-700 hover:text-blue-700'
                                } disabled:opacity-60`}
                              >
                                {cleanLetter}
                              </button>
                            );
                          })}
                        </div>
                      ) : q.type === 'matching' && matchingChoices.length > 0 ? (
                        <select
                          aria-label={`Select match for Q${idx + 1}`}
                          value={currentVal}
                          disabled={Boolean(gradeResult)}
                          onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                          className="mt-2.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-blue-700 focus:outline-none disabled:bg-slate-100"
                        >
                          <option value="">Select matching option...</option>
                          {matchingChoices.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      ) : isCompletion || options.length === 0 ? (
                        <div className="mt-2.5 space-y-1">
                          <input
                            type="text"
                            value={currentVal}
                            onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                            disabled={Boolean(gradeResult)}
                            placeholder={
                              q.wordLimitRule
                                ? `${q.wordLimitRule}...`
                                : 'Type word or number...'
                            }
                            className={`w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none disabled:bg-slate-100 ${
                              exceedsLimit
                                ? 'border-red-500 focus:border-red-600'
                                : 'border-slate-300 focus:border-blue-700'
                            }`}
                          />
                          {maxWords > 0 && currentVal.trim() && (
                            <div
                              className={`font-mono-tabular text-[11px] ${
                                exceedsLimit ? 'font-semibold text-red-700' : 'text-slate-500'
                              }`}
                            >
                              {enteredWords} / {maxWords} word{maxWords > 1 ? 's' : ''} max
                              {exceedsLimit ? ' — Over word limit!' : ''}
                            </div>
                          )}
                        </div>
                      ) : q.multiSelect ? (
                        <div className="mt-2.5 space-y-1.5">
                          {options.map((opt) => {
                            const maxSel = q.maxSelections || 2;
                            const isChecked = selectedMulti.includes(opt);
                            const lockedOut = !isChecked && selectedMulti.length >= maxSel;
                            return (
                              <label
                                key={opt}
                                className={`flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-xs transition-colors ${
                                  isChecked
                                    ? 'border-blue-700 bg-blue-50 text-blue-900'
                                    : lockedOut
                                      ? 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  disabled={Boolean(gradeResult) || lockedOut}
                                  onChange={() => {
                                    const next = isChecked
                                      ? selectedMulti.filter((item) => item !== opt)
                                      : [...selectedMulti, opt];
                                    setAnswers((prev) => ({ ...prev, [q.id]: next.join(' | ') }));
                                  }}
                                  className="accent-blue-700"
                                />
                                <span>{opt}</span>
                              </label>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="mt-2.5 space-y-1.5">
                          {options.map((opt) => {
                            const selected = currentVal === opt;
                            return (
                              <label
                                key={opt}
                                className={`flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-xs transition-colors ${
                                  selected
                                    ? 'border-blue-700 bg-blue-50 text-blue-900'
                                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                                }`}
                              >
                                <input
                                  type="radio"
                                  name={`listening-q-${q.id}`}
                                  value={opt}
                                  checked={selected}
                                  disabled={Boolean(gradeResult)}
                                  onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                                  className="accent-blue-700"
                                />
                                <span>{opt}</span>
                              </label>
                            );
                          })}
                        </div>
                      )}

                      {resItem && (
                        <div className="mt-3 space-y-1.5 border-t border-slate-200/80 pt-3 text-xs">
                          <div className="flex items-center gap-1.5 font-semibold">
                            {resItem.isCorrect ? (
                              <>
                                <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                                <span className="text-emerald-800">Correct ({resItem.correctAnswer})</span>
                              </>
                            ) : (
                              <>
                                <XCircle className="h-4 w-4 text-red-700" />
                                <span className="text-red-800">Correct answer: {resItem.correctAnswer}</span>
                              </>
                            )}
                          </div>
                          {resItem.wordLimitViolation && (
                            <p className="font-semibold text-red-700">
                              Word Limit Rule Violated: {resItem.wordLimitViolation}
                            </p>
                          )}
                          <p className="text-slate-700">{resItem.explanation}</p>
                          <p className="text-amber-800">
                            <span className="font-semibold">Distractor Trap:</span> {resItem.distractorTrap}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {gradeError && (
                <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
                  {gradeError}
                </div>
              )}

              {!gradeResult && (
                <button
                  type="button"
                  onClick={handleGrade}
                  disabled={isGrading}
                  className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
                >
                  {isGrading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Grading & Annotating Transcript...</span>
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      <span>Submit Answers & Reveal Transcript</span>
                    </>
                  )}
                </button>
              )}
            </section>

            {/* Annotated Transcript */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-base font-bold text-slate-900">
                  Annotated Transcript & Distractor Notes
                </h3>
                {!gradeResult && (
                  <button
                    type="button"
                    onClick={() => setShowTranscriptBeforeGrade((v) => !v)}
                    className="text-xs font-medium text-blue-700 hover:underline"
                  >
                    {showTranscriptBeforeGrade ? 'Hide Script' : 'Peek Script'}
                  </button>
                )}
              </div>

              {!gradeResult && !showTranscriptBeforeGrade ? (
                <div className="py-12 text-center">
                  <p className="text-sm text-slate-600">
                    Transcript stays hidden while listening so you train real ear comprehension first.
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Submit your answers to reveal highlighted keywords and IELTS distractor traps.
                  </p>
                </div>
              ) : (
                <div className="mt-4 space-y-4">
                  {exercise.segments.map((seg, idx) => (
                    <div
                      key={idx}
                      className={`rounded-lg border p-3.5 ${
                        activeSegmentIdx === idx ? 'border-blue-400 bg-blue-50/50' : 'border-slate-200 bg-slate-50/50'
                      }`}
                    >
                      <div className="text-xs font-bold text-slate-700">{seg.speaker}</div>
                      <p className="mt-1 text-sm leading-relaxed text-slate-800">
                        {highlightKeywords(seg.text, seg.keywords)}
                      </p>
                      {seg.distractorNote && (
                        <div className="mt-2 text-xs text-amber-800">
                          <span className="font-semibold">Trap Note:</span> {seg.distractorNote}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {gradeResult?.microLesson && <MicroLessonCard lesson={gradeResult.microLesson} />}

          {/* Key Listening Expressions */}
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <h3 className="text-base font-bold text-slate-900">Useful Spoken Expressions from This Audio</h3>
            <div className="mt-4 divide-y divide-slate-100 rounded-lg border border-slate-200">
              {exercise.keyExpressions.map((expr) => {
                const saved = isSavedTerm(expr.term);
                return (
                  <div key={expr.term} className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-start">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-slate-900">{expr.term}</span>
                        <span className="font-mono-tabular text-xs text-slate-500">{expr.ipa}</span>
                        <button
                          type="button"
                          onClick={() => speakWord(expr.term)}
                          className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-blue-700"
                          aria-label={`Pronounce ${expr.term}`}
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="text-xs text-slate-600">
                        <span className="font-medium text-slate-700">Synonyms:</span> {expr.synonyms.join(', ')}
                      </div>
                      <p className="text-xs text-slate-700">{expr.example}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onSaveToNotebook({
                          term: expr.term,
                          tag: `Listening Sec ${exercise.section} · Day ${dayPlan.day}`,
                          ipa: expr.ipa,
                          synonyms: expr.synonyms,
                          example: expr.example,
                          lessonContext: `Listening: ${exercise.title}`,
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
          </section>
        </div>
      )}
    </div>
  );
};
