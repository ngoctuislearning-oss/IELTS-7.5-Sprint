import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Loader2,
  Play,
  RefreshCw,
  Shuffle,
} from 'lucide-react';
import { CURRICULUM_DAYS, getPhaseForDay } from '../data/curriculum';
import { pickNextDiverseTopic } from '../data/speakingTopics';
import { getSpeakingBlueprint } from '../data/taskBlueprints';
import { useSpeakingRecorder } from '../hooks/useSpeakingRecorder';
import { AttemptRecord, DayPlan, NotebookEntry, SpeakingEvaluation, TestBankLaunchContext } from '../types';
import { evaluateSpeakingAudioStream, generateSpeakingPrompt, SpeakingPromptResponse } from '../utils/api';
import { useExaminerSpeech } from '../utils/examinerSpeech';
import {
  blobToBase64,
  computeAggregateSpeakingScores,
  ExaminerVoiceControlsBar,
  normalizeSpeakingEvaluationPayload,
  SpeakingQuestionCard,
} from './SpeakingQuestionCard';
import { TaskBlueprintDrawer } from './TaskBlueprintDrawer';

const QUESTION_TIME_LIMITS: Record<1 | 2 | 3, number> = {
  1: 60, // 60s per individual Part 1 question
  2: 120, // 2 minutes for Part 2 cue card monologue
  3: 90, // 90s per individual Part 3 analytical question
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
  evaluationsByQuestion: Record<string, SpeakingEvaluation>;
  practicedAt?: string;
}

const SPEAKING_STORAGE_KEY = 'ielts_sprint_speaking_sessions_v1';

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
        mainPrompt: `Part 1 Interview on "${sp.part1Topic}". Record each answer individually (20–45 seconds per question):`,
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
      mainPrompt: `Part 3 Abstract Discussion on "${sp.part3Topic}". Record each analytical answer individually:`,
      bullets: sp.part3Questions,
      targetFocus: 'Cambridge Exam Standard: State a nuanced stance and deploy Band 7.5+ collocations.',
    };
  }

  if (part === 1) {
    const parsedInitialLines = initialPrompt
      ? initialPrompt
          .split('\n')
          .map((l) => l.replace(/^[-*•\d.)\sQ]+[:.]?\s*/, '').trim())
          .filter((l) => l.length > 10 && l.endsWith('?'))
      : [];

    const bullets =
      parsedInitialLines.length >= 2
        ? parsedInitialLines
        : [
            `How does ${dayPlan.topic.toLowerCase()} play a role in your daily routine?`,
            `What aspect of ${dayPlan.topic.toLowerCase()} do you find most interesting or useful?`,
            `Has your experience with ${dayPlan.topic.toLowerCase()} changed over the last few years?`,
            `What is one improvement you would like to see in this area in the future?`,
          ];

    return {
      part: 1,
      title: `${dayPlan.topic} — Part 1 Interview`,
      mainPrompt: `Let's talk about ${dayPlan.topic}. Record each question individually in 2–4 natural sentences:`,
      bullets,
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
    mainPrompt: `Let's explore broader societal questions about ${dayPlan.topic.toLowerCase()}. Record each analytical response individually:`,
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
    1: {
      promptData: buildDefaultPrompt(dayPlan, 1, targetBand, initialPrompt, testContext),
      evaluationsByQuestion: {},
    },
    2: {
      promptData: buildDefaultPrompt(dayPlan, 2, targetBand, undefined, testContext),
      evaluationsByQuestion: {},
    },
    3: {
      promptData: buildDefaultPrompt(dayPlan, 3, targetBand, undefined, testContext),
      evaluationsByQuestion: {},
    },
  };

  try {
    const raw = localStorage.getItem(SPEAKING_STORAGE_KEY);
    if (!raw) return defaults;
    const all = JSON.parse(raw) as Record<
      string,
      Partial<
        Record<
          SpeakingPart,
          Partial<PartSessionState> & { evaluation?: SpeakingEvaluation | null }
        >
      >
    >;
    const daySaved = all?.[storageKey];
    if (!daySaved) return defaults;

    ([1, 2, 3] as const).forEach((p) => {
      const item = daySaved[p];
      if (item && item.promptData) {
        const evalMap: Record<string, SpeakingEvaluation> =
          item.evaluationsByQuestion && typeof item.evaluationsByQuestion === 'object'
            ? item.evaluationsByQuestion
            : item.evaluation
              ? { [p === 2 ? 'p2-cue' : `p${p}-q0`]: item.evaluation }
              : {};
        defaults[p] = {
          promptData: item.promptData,
          evaluationsByQuestion: evalMap,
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
  const [activeTopicByPart, setActiveTopicByPart] = useState<Record<SpeakingPart, string>>({
    1: testContext?.speakingParts?.part1Topic || testContext?.topic || dayPlan.topic,
    2: testContext?.topic || dayPlan.topic,
    3: testContext?.speakingParts?.part3Topic || testContext?.topic || dayPlan.topic,
  });

  // Examiner Voice (Zero-Cost Browser TTS) & Listening Mode
  const [examListeningMode, setExamListeningMode] = useState(false);
  const [autoReadEnabled, setAutoReadEnabled] = useState(false);
  const { speakingKey, speak: speakExaminer, stop: stopExaminer } = useExaminerSpeech();

  const autoReadRef = useRef(autoReadEnabled);
  autoReadRef.current = autoReadEnabled;
  const questionItemsRef = useRef<
    { id: string; badgeLabel: string; questionText: string; cueBullets?: string[]; timeLimit: number }[]
  >([]);

  const {
    activeRecordingId,
    elapsedSeconds,
    micLevel,
    audioById,
    recordErrorById,
    limitNoticeById,
    startRecording,
    stopRecording,
    clearAudioByPrefix,
  } = useSpeakingRecorder({
    onRecordingComplete: (finishedId) => {
      if (!autoReadRef.current) return;
      const items = questionItemsRef.current;
      const idx = items.findIndex((item) => item.id === finishedId);
      if (idx >= 0 && idx + 1 < items.length) {
        const nextItem = items[idx + 1];
        const speechBody = nextItem.cueBullets?.length
          ? `${nextItem.questionText}. You should say: ${nextItem.cueBullets.join(', ')}`
          : nextItem.questionText;
        window.setTimeout(() => {
          speakExaminer(nextItem.id, speechBody);
        }, 350);
      }
    },
  });

  const [isGeneratingPrompt, setIsGeneratingPrompt] = useState(false);
  const [promptError, setPromptError] = useState<string | null>(null);
  const [prepRemaining, setPrepRemaining] = useState<number | null>(null);

  // Per-question evaluation UI state
  const [evaluatingById, setEvaluatingById] = useState<Record<string, boolean>>({});
  const [evalStageById, setEvalStageById] = useState<Record<string, string | null>>({});
  const [streamingById, setStreamingById] = useState<Record<string, string | null>>({});
  const [evalErrorById, setEvalErrorById] = useState<Record<string, string | null>>({});
  const [isBatchAnalyzing, setIsBatchAnalyzing] = useState(false);

  const currentSession = partSessions[part];
  const promptData = currentSession.promptData;
  const questionItems = useMemo(() => {
    if (part === 2) {
      return [
        {
          id: 'p2-cue',
          badgeLabel: 'Part 2 Cue Card',
          questionText: promptData.mainPrompt,
          cueBullets: promptData.bullets,
          timeLimit: QUESTION_TIME_LIMITS[2],
        },
      ];
    }
    const bullets = Array.isArray(promptData.bullets) && promptData.bullets.length > 0
      ? promptData.bullets
      : [promptData.mainPrompt];
    return bullets.map((qText, idx) => ({
      id: `p${part}-q${idx}`,
      badgeLabel: `Q${idx + 1}`,
      questionText: qText,
      cueBullets: undefined,
      timeLimit: QUESTION_TIME_LIMITS[part],
    }));
  }, [part, promptData]);
  questionItemsRef.current = questionItems;

  const recordedPendingItems = useMemo(
    () =>
      questionItems.filter(
        (item) => Boolean(audioById[item.id]?.blob) && !currentSession.evaluationsByQuestion[item.id]
      ),
    [questionItems, audioById, currentSession.evaluationsByQuestion]
  );

  const partSummary = useMemo(() => {
    const orderedEvals = questionItems.map((item) => currentSession.evaluationsByQuestion[item.id]);
    return computeAggregateSpeakingScores(orderedEvals);
  }, [questionItems, currentSession.evaluationsByQuestion]);

  useEffect(() => {
    persistDayParts(storageKey, partSessions);
  }, [storageKey, partSessions]);

  useEffect(() => {
    if (prepRemaining === null || prepRemaining <= 0) return;
    const id = window.setInterval(() => {
      setPrepRemaining((prev) => (prev !== null && prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [prepRemaining]);

  const handleSwitchPart = (targetPart: SpeakingPart) => {
    stopExaminer();
    if (activeRecordingId) {
      stopRecording();
    }
    setPromptError(null);
    setPrepRemaining(null);
    setPart(targetPart);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGenerateNewPrompt = async (targetPart: SpeakingPart = part, useDiverseTopic = false) => {
    stopExaminer();
    if (activeRecordingId) {
      stopRecording();
    }
    setPart(targetPart);
    setIsGeneratingPrompt(true);
    setPromptError(null);
    setPrepRemaining(null);

    const currentTopic = activeTopicByPart[targetPart];
    const nextTopic = useDiverseTopic
      ? pickNextDiverseTopic([currentTopic, dayPlan.topic]).topic
      : testContext?.topic || currentTopic || dayPlan.topic;

    try {
      const existingQuestions = partSessions[targetPart]?.promptData?.bullets || [];
      const res = await generateSpeakingPrompt({
        day: dayPlan.day,
        phase: testContext ? 3 : dayPlan.phase,
        part: targetPart,
        topic: nextTopic,
        questionCount: targetPart === 1 ? 4 : targetPart === 3 ? 3 : undefined,
        avoidQuestions: existingQuestions,
      });

      setActiveTopicByPart((prev) => ({ ...prev, [targetPart]: nextTopic }));
      setPartSessions((prev) => ({
        ...prev,
        [targetPart]: {
          promptData: res,
          evaluationsByQuestion: {},
        },
      }));
      clearAudioByPrefix(`p${targetPart}-`);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setPromptError(err instanceof Error ? err.message : 'Unable to generate a new speaking prompt.');
    } finally {
      setIsGeneratingPrompt(false);
    }
  };

  const analyzeQuestion = async (item: {
    id: string;
    badgeLabel: string;
    questionText: string;
    cueBullets?: string[];
  }) => {
    const audio = audioById[item.id];
    if (!audio?.blob) return;
    const activePart = part;
    const activeTitle = partSessions[activePart].promptData.title;

    setEvaluatingById((prev) => ({ ...prev, [item.id]: true }));
    setEvalStageById((prev) => ({ ...prev, [item.id]: 'Transcribing & scoring...' }));
    setStreamingById((prev) => ({ ...prev, [item.id]: null }));
    setEvalErrorById((prev) => ({ ...prev, [item.id]: null }));

    try {
      const base64 = await blobToBase64(audio.blob);
      const promptText =
        activePart === 2 && item.cueBullets?.length
          ? `${item.questionText}\n${item.cueBullets.map((b) => `- ${b}`).join('\n')}`
          : `Part ${activePart} ${item.badgeLabel} (${activeTitle}): ${item.questionText}`;

      const result = await evaluateSpeakingAudioStream(
        {
          audioBase64: base64,
          mimeType: audio.blob.type || 'audio/webm',
          part: activePart,
          prompt: promptText,
          day: dayPlan.day,
          phase: dayPlan.phase,
        },
        {
          onStatus: () => {
            setEvalStageById((prev) => ({
              ...prev,
              [item.id]: 'Transcribing speech & analyzing fluency...',
            }));
          },
          onTranscript: (text) => {
            setStreamingById((prev) => ({ ...prev, [item.id]: text }));
            setEvalStageById((prev) => ({
              ...prev,
              [item.id]: 'Finalizing Band scores & 7.5+ upgrade...',
            }));
          },
        }
      );

      if (!result || !result.scores) {
        throw new Error('The AI evaluation returned an incomplete response. Please try again.');
      }

      const normalized = normalizeSpeakingEvaluationPayload(result);
      const nextEvaluationsMap = {
        ...partSessions[activePart].evaluationsByQuestion,
        [item.id]: normalized,
      };

      setPartSessions((prev) => ({
        ...prev,
        [activePart]: {
          ...prev[activePart],
          evaluationsByQuestion: {
            ...prev[activePart].evaluationsByQuestion,
            [item.id]: normalized,
          },
          practicedAt: new Date().toISOString(),
        },
      }));

      const agg = computeAggregateSpeakingScores(Object.values(nextEvaluationsMap));
      const bandToLog = agg ? agg.overall : normalized.scores.overall;

      onRecordAttempt({
        day: dayPlan.day,
        skill: 'speaking',
        title: testContext
          ? `${testContext.testTitle} · Part ${activePart}`
          : `Part ${activePart}: ${activeTitle}`,
        estimatedBand: bandToLog,
        summary: `${item.badgeLabel} analyzed · Part Avg ${bandToLog.toFixed(1)} (Fluency ${
          (agg?.fluencyCoherence ?? normalized.scores.fluencyCoherence).toFixed(1)
        } · Lexical ${(agg?.lexicalResource ?? normalized.scores.lexicalResource).toFixed(1)} · Pron ${
          (agg?.pronunciation ?? normalized.scores.pronunciation).toFixed(1)
        })`,
        testBankKey: testContext?.moduleKey,
      });
    } catch (err) {
      setEvalErrorById((prev) => ({
        ...prev,
        [item.id]: err instanceof Error ? err.message : 'Unable to evaluate audio response.',
      }));
    } finally {
      setEvaluatingById((prev) => ({ ...prev, [item.id]: false }));
      setEvalStageById((prev) => ({ ...prev, [item.id]: null }));
    }
  };

  const handleAnalyzeAllRecorded = async () => {
    if (recordedPendingItems.length === 0 || isBatchAnalyzing) return;
    setIsBatchAnalyzing(true);
    try {
      for (const item of recordedPendingItems) {
        await analyzeQuestion(item);
      }
    } finally {
      setIsBatchAnalyzing(false);
    }
  };

  const anyEvaluating = isBatchAnalyzing || Object.values(evaluatingById).some(Boolean);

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
                  <span>{activeTopicByPart[part]}</span>
                </>
              )}
            </div>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">Speaking & Pronunciation Lab</h1>
            <p className="mt-1 text-sm text-slate-600">
              {part === 2
                ? 'Prepare for 1 minute, then record your 2-minute Cue Card monologue.'
                : 'Record and analyze each question individually with per-question AI feedback and an overall Part score below.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
              {([1, 2, 3] as const).map((p) => {
                const partEvals = Object.values(partSessions[p]?.evaluationsByQuestion || {});
                const agg = computeAggregateSpeakingScores(partEvals);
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
                    {agg && (
                      <span className="inline-flex items-center gap-0.5 font-mono-tabular text-[11px] font-semibold text-emerald-700">
                        <Check className="h-3 w-3" />
                        {agg.overall.toFixed(1)}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => handleGenerateNewPrompt(part, false)}
              disabled={isGeneratingPrompt || anyEvaluating}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:border-blue-700 hover:text-blue-700 disabled:opacity-60 whitespace-nowrap"
            >
              {isGeneratingPrompt ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              <span>New Part {part} Prompt</span>
            </button>

            {!testContext && (
              <button
                type="button"
                onClick={() => handleGenerateNewPrompt(part, true)}
                disabled={isGeneratingPrompt || anyEvaluating}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:border-blue-700 hover:text-blue-700 disabled:opacity-60 whitespace-nowrap"
                title="Generate questions on a fresh IELTS Speaking topic"
              >
                <Shuffle className="h-3.5 w-3.5" />
                <span>Diverse Topic</span>
              </button>
            )}
          </div>
        </div>

        {promptError && (
          <div className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{promptError}</span>
          </div>
        )}
      </section>

      {/* Part Intro & Batch Analyze Bar */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-blue-700">IELTS Speaking Part {part}</span>
              <span className="text-xs text-slate-400">·</span>
              <span className="font-mono-tabular text-xs text-slate-600">
                {questionItems.filter((i) => Boolean(audioById[i.id])).length}/{questionItems.length} recorded ·{' '}
                {partSummary?.count ?? 0}/{questionItems.length} analyzed
              </span>
            </div>
            <h2 className="mt-1 text-base font-bold text-slate-900">{promptData.title}</h2>
            {part !== 2 && <p className="mt-0.5 text-sm text-slate-600">{promptData.mainPrompt}</p>}
            <p className="mt-1 text-xs text-slate-500">{promptData.targetFocus}</p>
          </div>

          {part !== 2 && recordedPendingItems.length >= 1 && (
            <button
              type="button"
              onClick={handleAnalyzeAllRecorded}
              disabled={anyEvaluating || Boolean(activeRecordingId)}
              className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap"
            >
              {isBatchAnalyzing ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Analyzing Recorded Answers...</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  <span>Analyze All Recorded ({recordedPendingItems.length})</span>
                </>
              )}
            </button>
          )}
        </div>
      </section>

      {/* Pre-Task Strategy & Blueprint Drawer */}
      <TaskBlueprintDrawer key={part} blueprint={getSpeakingBlueprint(part)} enableAudioToolkit />

      {/* Minimalist Examiner Voice & Listening Mode Toggles */}
      <ExaminerVoiceControlsBar
        examListeningMode={examListeningMode}
        onToggleExamListeningMode={() => setExamListeningMode((v) => !v)}
        autoReadEnabled={autoReadEnabled}
        onToggleAutoRead={() => setAutoReadEnabled((v) => !v)}
        isSpeaking={Boolean(speakingKey)}
        onStopSpeaking={stopExaminer}
      />

      {/* Individual Question Answer & Recording Cards */}
      <div className="space-y-4">
        {questionItems.map((item) => {
          const speechText = item.cueBullets?.length
            ? `${item.questionText}. You should say: ${item.cueBullets.join(', ')}`
            : item.questionText;
          return (
            <SpeakingQuestionCard
              key={item.id}
              badgeLabel={item.badgeLabel}
              questionText={item.questionText}
              cueBullets={item.cueBullets}
              part={part}
              timeLimitSeconds={item.timeLimit}
              audio={audioById[item.id]}
              isRecordingThis={activeRecordingId === item.id}
              isRecordingOther={Boolean(activeRecordingId && activeRecordingId !== item.id)}
              elapsedSeconds={activeRecordingId === item.id ? elapsedSeconds : 0}
              micLevel={activeRecordingId === item.id ? micLevel : 0}
              recordError={recordErrorById[item.id]}
              limitNotice={limitNoticeById[item.id]}
              evaluation={currentSession.evaluationsByQuestion[item.id] ?? null}
              isEvaluating={Boolean(evaluatingById[item.id])}
              evalStage={evalStageById[item.id]}
              streamingTranscript={streamingById[item.id]}
              evalError={evalErrorById[item.id]}
              lessonContext={`Day ${dayPlan.day}: ${promptData.title}`}
              notebookTag={`Speaking Part ${part} · Enhanced`}
              showPrepTimer={part === 2}
              prepRemaining={part === 2 ? prepRemaining : undefined}
              examListeningMode={examListeningMode}
              isSpeakingQuestion={speakingKey === item.id}
              onSpeakQuestion={() => speakExaminer(item.id, speechText)}
              onStartPrepTimer={part === 2 ? () => setPrepRemaining(60) : undefined}
              onStartRecord={() => startRecording(item.id, item.timeLimit)}
              onStopRecord={stopRecording}
              onAnalyze={() => analyzeQuestion(item)}
              onSaveToNotebook={onSaveToNotebook}
              isSavedTerm={isSavedTerm}
            />
          );
        })}
      </div>

      {/* Overall Part Summary Score Card at Bottom */}
      {partSummary && (
        <section className="rounded-xl border border-emerald-200 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                <span>
                  Part {part} Summary ({partSummary.count}/{questionItems.length}{' '}
                  {part === 2 ? 'Cue Card' : 'Questions'} Analyzed)
                </span>
              </span>
              <h2 className="mt-1 text-lg font-bold text-slate-900">Overall Part {part} Band Estimate</h2>
            </div>
            <span className="text-xs font-medium text-emerald-700">Saved for Day {dayPlan.day}</span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-5">
            <div className="rounded-lg border border-blue-200 bg-blue-50/70 p-4">
              <div className="text-xs font-medium text-blue-800">Overall Band</div>
              <div className="mt-1 font-mono-tabular text-3xl font-bold text-blue-900">
                {partSummary.overall.toFixed(1)}
              </div>
            </div>
            {[
              { label: 'Fluency & Coherence', score: partSummary.fluencyCoherence },
              { label: 'Lexical Resource', score: partSummary.lexicalResource },
              { label: 'Grammatical Range', score: partSummary.grammaticalRange },
              { label: 'Pronunciation', score: partSummary.pronunciation },
            ].map((metric) => (
              <div key={metric.label} className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <div className="text-xs text-slate-600">{metric.label}</div>
                <div className="mt-1 font-mono-tabular text-2xl font-bold text-slate-900">
                  {metric.score.toFixed(1)}
                </div>
              </div>
            ))}
          </div>

          {questionItems.length > 1 && (
            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4 text-xs">
              <span className="font-semibold text-slate-600">Per-Question Scores:</span>
              {questionItems.map((item) => {
                const ev = currentSession.evaluationsByQuestion[item.id];
                return (
                  <span
                    key={item.id}
                    className={`rounded-md border px-2.5 py-1 font-mono-tabular ${
                      ev
                        ? 'border-emerald-200 bg-emerald-50 font-semibold text-emerald-800'
                        : 'border-slate-200 bg-slate-50 text-slate-500'
                    }`}
                  >
                    {item.badgeLabel}: {ev ? Number(ev.scores.overall).toFixed(1) : '—'}
                  </span>
                );
              })}
            </div>
          )}

          {/* Progression Bar */}
          <div className="mt-5 flex flex-col justify-between gap-4 border-t border-slate-100 pt-5 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                {part < 3 ? `Part ${part} Saved — Ready for Part ${part + 1}?` : 'Completed Speaking Part 3'}
              </h3>
              <p className="text-xs text-slate-500">
                {part === 1
                  ? 'Switch anytime to Part 2 (1-min prep + 2-min monologue).'
                  : part === 2
                    ? 'Switch anytime to Part 3 (individual analytical discussion).'
                    : 'All Speaking parts are ready. Continue to Block 2 when finished.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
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
          </div>
        </section>
      )}
    </div>
  );
};
