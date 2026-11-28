import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookmarkPlus,
  Check,
  CheckCircle2,
  Eye,
  Flame,
  Loader2,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Shuffle,
  Timer,
  Volume2,
} from 'lucide-react';
import { getPhaseForDay } from '../data/curriculum';
import {
  DIVERSE_IELTS_SPEAKING_TOPICS,
  pickBusyModeTopicsForDay,
  pickNextDiverseTopic,
  SpeakingTopicSeed,
} from '../data/speakingTopics';
import { getSpeakingBlueprint } from '../data/taskBlueprints';
import { useSpeakingRecorder } from '../hooks/useSpeakingRecorder';
import {
  AttemptRecord,
  DailyLessonPack,
  DayCompletion,
  DayPlan,
  NotebookEntry,
  SpeakingEvaluation,
} from '../types';
import { evaluateSpeakingAudioStream, generateSpeakingPrompt } from '../utils/api';
import { useExaminerSpeech } from '../utils/examinerSpeech';
import {
  blobToBase64,
  computeAggregateSpeakingScores,
  ExaminerVoiceControlsBar,
  normalizeSpeakingEvaluationPayload,
  SpeakingQuestionCard,
} from './SpeakingQuestionCard';
import { TaskBlueprintDrawer } from './TaskBlueprintDrawer';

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

type Set2Format = 'part2_3' | 'part1_b';

interface BusySpeakingState {
  set1Topic: string;
  set1Questions: string[];
  set2Topic: string;
  set2Format: Set2Format;
  set2Part1Questions: string[];
  set2Part2Prompt: string;
  set2Part2Bullets: string[];
  set2Part3Questions: string[];
  evaluationsById: Record<string, SpeakingEvaluation>;
}

interface BusyQuestionDescriptor {
  id: string;
  setNumber: 1 | 2;
  part: 1 | 2 | 3;
  badgeLabel: string;
  questionText: string;
  cueBullets?: string[];
  timeLimit: number;
  topic: string;
}

const BUSY_SPEAKING_STORAGE_KEY = 'ielts_sprint_busy_speaking_v2';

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

function buildInitialBusySpeakingState(day: number, fullSessionTopic: string): BusySpeakingState {
  const [seed1, seed2] = pickBusyModeTopicsForDay(day, fullSessionTopic);
  return {
    set1Topic: seed1.topic,
    set1Questions: seed1.part1Questions,
    set2Topic: seed2.topic,
    set2Format: day % 2 === 1 ? 'part2_3' : 'part1_b',
    set2Part1Questions: seed2.part1Questions,
    set2Part2Prompt: seed2.part2CueCard.prompt,
    set2Part2Bullets: seed2.part2CueCard.bullets,
    set2Part3Questions: seed2.part3Questions,
    evaluationsById: {},
  };
}

function loadBusySpeakingState(day: number, fullSessionTopic: string): BusySpeakingState {
  const fallback = buildInitialBusySpeakingState(day, fullSessionTopic);
  try {
    const raw = localStorage.getItem(BUSY_SPEAKING_STORAGE_KEY);
    if (!raw) return fallback;
    const all = JSON.parse(raw) as Record<string, Partial<BusySpeakingState>>;
    const saved = all?.[String(day)];
    if (!saved || typeof saved !== 'object') return fallback;
    return {
      set1Topic: typeof saved.set1Topic === 'string' && saved.set1Topic ? saved.set1Topic : fallback.set1Topic,
      set1Questions:
        Array.isArray(saved.set1Questions) && saved.set1Questions.length > 0
          ? saved.set1Questions
          : fallback.set1Questions,
      set2Topic: typeof saved.set2Topic === 'string' && saved.set2Topic ? saved.set2Topic : fallback.set2Topic,
      set2Format: saved.set2Format === 'part1_b' || saved.set2Format === 'part2_3' ? saved.set2Format : fallback.set2Format,
      set2Part1Questions:
        Array.isArray(saved.set2Part1Questions) && saved.set2Part1Questions.length > 0
          ? saved.set2Part1Questions
          : fallback.set2Part1Questions,
      set2Part2Prompt:
        typeof saved.set2Part2Prompt === 'string' && saved.set2Part2Prompt
          ? saved.set2Part2Prompt
          : fallback.set2Part2Prompt,
      set2Part2Bullets:
        Array.isArray(saved.set2Part2Bullets) && saved.set2Part2Bullets.length > 0
          ? saved.set2Part2Bullets
          : fallback.set2Part2Bullets,
      set2Part3Questions:
        Array.isArray(saved.set2Part3Questions) && saved.set2Part3Questions.length > 0
          ? saved.set2Part3Questions
          : fallback.set2Part3Questions,
      evaluationsById:
        saved.evaluationsById && typeof saved.evaluationsById === 'object' ? saved.evaluationsById : {},
    };
  } catch {
    return fallback;
  }
}

function saveBusySpeakingState(day: number, state: BusySpeakingState): void {
  try {
    const raw = localStorage.getItem(BUSY_SPEAKING_STORAGE_KEY);
    const all = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
    all[String(day)] = state;
    localStorage.setItem(BUSY_SPEAKING_STORAGE_KEY, JSON.stringify(all));
  } catch {
    // Ignore storage quota errors
  }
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

  // Option 1: 30-Min Express Speaking (2 Distinct Sets on Diverse Topics)
  const [activeSet, setActiveSet] = useState<1 | 2>(1);
  const [speakingState, setSpeakingState] = useState<BusySpeakingState>(() =>
    loadBusySpeakingState(dayPlan.day, dayPlan.topic)
  );
  const [isRefreshingSet, setIsRefreshingSet] = useState<{ 1: boolean; 2: boolean }>({ 1: false, 2: false });
  const [refreshError, setRefreshError] = useState<string | null>(null);
  const [prepRemaining, setPrepRemaining] = useState<number | null>(null);

  // Examiner Voice (Zero-Cost Browser TTS) & Listening Mode
  const [examListeningMode, setExamListeningMode] = useState(false);
  const [autoReadEnabled, setAutoReadEnabled] = useState(false);
  const { speakingKey, speak: speakExaminer, stop: stopExaminer } = useExaminerSpeech();

  const autoReadRef = useRef(autoReadEnabled);
  autoReadRef.current = autoReadEnabled;
  const activeSetItemsRef = useRef<BusyQuestionDescriptor[]>([]);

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
      const items = activeSetItemsRef.current;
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

  const [evaluatingById, setEvaluatingById] = useState<Record<string, boolean>>({});
  const [evalStageById, setEvalStageById] = useState<Record<string, string | null>>({});
  const [streamingById, setStreamingById] = useState<Record<string, string | null>>({});
  const [evalErrorById, setEvalErrorById] = useState<Record<string, string | null>>({});
  const [isBatchAnalyzingSet, setIsBatchAnalyzingSet] = useState<1 | 2 | null>(null);

  useEffect(() => {
    saveBusySpeakingState(dayPlan.day, speakingState);
  }, [dayPlan.day, speakingState]);

  useEffect(() => {
    if (prepRemaining === null || prepRemaining <= 0) return;
    const id = window.setInterval(() => {
      setPrepRemaining((prev) => (prev !== null && prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [prepRemaining]);

  const set1Items: BusyQuestionDescriptor[] = useMemo(
    () =>
      speakingState.set1Questions.map((qText, idx) => ({
        id: `s1-q${idx}`,
        setNumber: 1,
        part: 1,
        badgeLabel: `Q${idx + 1}`,
        questionText: qText,
        timeLimit: 60,
        topic: speakingState.set1Topic,
      })),
    [speakingState.set1Questions, speakingState.set1Topic]
  );

  const set2Items: BusyQuestionDescriptor[] = useMemo(() => {
    if (speakingState.set2Format === 'part1_b') {
      return speakingState.set2Part1Questions.map((qText, idx) => ({
        id: `s2-p1-q${idx}`,
        setNumber: 2,
        part: 1,
        badgeLabel: `Q${idx + 1}`,
        questionText: qText,
        timeLimit: 60,
        topic: speakingState.set2Topic,
      }));
    }
    const cueItem: BusyQuestionDescriptor = {
      id: 's2-cue',
      setNumber: 2,
      part: 2,
      badgeLabel: 'Part 2 Cue Card',
      questionText: speakingState.set2Part2Prompt,
      cueBullets: speakingState.set2Part2Bullets,
      timeLimit: 120,
      topic: speakingState.set2Topic,
    };
    const p3Items: BusyQuestionDescriptor[] = speakingState.set2Part3Questions.map((qText, idx) => ({
      id: `s2-p3-q${idx}`,
      setNumber: 2,
      part: 3,
      badgeLabel: `Part 3 · Q${idx + 1}`,
      questionText: qText,
      timeLimit: 90,
      topic: speakingState.set2Topic,
    }));
    return [cueItem, ...p3Items];
  }, [
    speakingState.set2Format,
    speakingState.set2Part1Questions,
    speakingState.set2Part2Prompt,
    speakingState.set2Part2Bullets,
    speakingState.set2Part3Questions,
    speakingState.set2Topic,
  ]);

  const set1Summary = useMemo(
    () => computeAggregateSpeakingScores(set1Items.map((i) => speakingState.evaluationsById[i.id])),
    [set1Items, speakingState.evaluationsById]
  );
  const set2Summary = useMemo(
    () => computeAggregateSpeakingScores(set2Items.map((i) => speakingState.evaluationsById[i.id])),
    [set2Items, speakingState.evaluationsById]
  );
  const overallBusySummary = useMemo(() => {
    const allItems = [...set1Items, ...set2Items];
    return computeAggregateSpeakingScores(allItems.map((i) => speakingState.evaluationsById[i.id]));
  }, [set1Items, set2Items, speakingState.evaluationsById]);

  const activeSetItems = activeSet === 1 ? set1Items : set2Items;
  activeSetItemsRef.current = activeSetItems;
  const activePendingItems = useMemo(
    () =>
      activeSetItems.filter(
        (item) => Boolean(audioById[item.id]?.blob) && !speakingState.evaluationsById[item.id]
      ),
    [activeSetItems, audioById, speakingState.evaluationsById]
  );

  // Refresh a set with a diverse topic (either picked explicitly or auto-rotated beyond Full Session topic)
  const handleRefreshSetQuestions = async (targetSet: 1 | 2, chosenSeed?: SpeakingTopicSeed) => {
    stopExaminer();
    if (activeRecordingId) stopRecording();
    setRefreshError(null);
    setIsRefreshingSet((prev) => ({ ...prev, [targetSet]: true }));

    const nextSeed =
      chosenSeed ||
      pickNextDiverseTopic([
        dayPlan.topic,
        speakingState.set1Topic,
        speakingState.set2Topic,
      ]);

    const clearEvalPrefix = (map: Record<string, SpeakingEvaluation>, prefix: string) => {
      const next: Record<string, SpeakingEvaluation> = {};
      for (const [k, v] of Object.entries(map)) {
        if (!k.startsWith(prefix)) next[k] = v;
      }
      return next;
    };

    try {
      if (targetSet === 1) {
        // Immediately load diverse starter questions so UI stays snappy even if offline
        clearAudioByPrefix('s1-');
        const res = await generateSpeakingPrompt({
          day: dayPlan.day,
          phase: dayPlan.phase,
          part: 1,
          topic: nextSeed.topic,
          questionCount: 4,
          avoidQuestions: speakingState.set1Questions,
          angle: `Busy Mode Express Set 1 (distinct from "${dayPlan.topic}")`,
        }).catch(() => null);

        const freshQuestions =
          res && Array.isArray(res.bullets) && res.bullets.length >= 3
            ? res.bullets.slice(0, 4)
            : nextSeed.part1Questions;

        setSpeakingState((prev) => ({
          ...prev,
          set1Topic: nextSeed.topic,
          set1Questions: freshQuestions,
          evaluationsById: clearEvalPrefix(prev.evaluationsById, 's1-'),
        }));
      } else {
        clearAudioByPrefix('s2-');
        setPrepRemaining(null);

        if (speakingState.set2Format === 'part1_b') {
          const res = await generateSpeakingPrompt({
            day: dayPlan.day,
            phase: dayPlan.phase,
            part: 1,
            topic: nextSeed.topic,
            questionCount: 4,
            avoidQuestions: speakingState.set2Part1Questions,
            angle: `Busy Mode Express Set 2 (distinct from "${dayPlan.topic}" and "${speakingState.set1Topic}")`,
          }).catch(() => null);

          const freshPart1 =
            res && Array.isArray(res.bullets) && res.bullets.length >= 3
              ? res.bullets.slice(0, 4)
              : nextSeed.part1Questions;

          setSpeakingState((prev) => ({
            ...prev,
            set2Topic: nextSeed.topic,
            set2Part1Questions: freshPart1,
            set2Part2Prompt: nextSeed.part2CueCard.prompt,
            set2Part2Bullets: nextSeed.part2CueCard.bullets,
            set2Part3Questions: nextSeed.part3Questions,
            evaluationsById: clearEvalPrefix(prev.evaluationsById, 's2-'),
          }));
        } else {
          const [p2Res, p3Res] = await Promise.all([
            generateSpeakingPrompt({
              day: dayPlan.day,
              phase: dayPlan.phase,
              part: 2,
              topic: nextSeed.topic,
              avoidQuestions: [speakingState.set2Part2Prompt],
            }).catch(() => null),
            generateSpeakingPrompt({
              day: dayPlan.day,
              phase: dayPlan.phase,
              part: 3,
              topic: nextSeed.topic,
              questionCount: 2,
              avoidQuestions: speakingState.set2Part3Questions,
            }).catch(() => null),
          ]);

          setSpeakingState((prev) => ({
            ...prev,
            set2Topic: nextSeed.topic,
            set2Part1Questions: nextSeed.part1Questions,
            set2Part2Prompt: p2Res?.mainPrompt || nextSeed.part2CueCard.prompt,
            set2Part2Bullets:
              p2Res && Array.isArray(p2Res.bullets) && p2Res.bullets.length > 0
                ? p2Res.bullets.slice(0, 4)
                : nextSeed.part2CueCard.bullets,
            set2Part3Questions:
              p3Res && Array.isArray(p3Res.bullets) && p3Res.bullets.length >= 2
                ? p3Res.bullets.slice(0, 2)
                : nextSeed.part3Questions,
            evaluationsById: clearEvalPrefix(prev.evaluationsById, 's2-'),
          }));
        }
      }
    } catch (err) {
      setRefreshError(err instanceof Error ? err.message : 'Could not refresh questions.');
    } finally {
      setIsRefreshingSet((prev) => ({ ...prev, [targetSet]: false }));
    }
  };

  const analyzeBusyQuestion = async (item: BusyQuestionDescriptor) => {
    const audio = audioById[item.id];
    if (!audio?.blob) return;
    if (!timerRunning) setTimerRunning(true);

    setEvaluatingById((prev) => ({ ...prev, [item.id]: true }));
    setEvalStageById((prev) => ({ ...prev, [item.id]: 'Transcribing & scoring...' }));
    setStreamingById((prev) => ({ ...prev, [item.id]: null }));
    setEvalErrorById((prev) => ({ ...prev, [item.id]: null }));

    try {
      const base64 = await blobToBase64(audio.blob);
      const promptText =
        item.part === 2 && item.cueBullets?.length
          ? `Busy Mode Set 2 Cue Card (${item.topic}): ${item.questionText}\n${item.cueBullets.map((b) => `- ${b}`).join('\n')}`
          : `Busy Mode Set ${item.setNumber} Part ${item.part} ${item.badgeLabel} (${item.topic}): ${item.questionText}`;

      const result = await evaluateSpeakingAudioStream(
        {
          audioBase64: base64,
          mimeType: audio.blob.type || 'audio/webm',
          part: item.part,
          prompt: promptText,
          day: dayPlan.day,
          phase: dayPlan.phase,
        },
        {
          onStatus: () => {
            setEvalStageById((prev) => ({
              ...prev,
              [item.id]: 'Transcribing speech & scoring fluency...',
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
      const nextMap = { ...speakingState.evaluationsById, [item.id]: normalized };

      setSpeakingState((prev) => ({
        ...prev,
        evaluationsById: {
          ...prev.evaluationsById,
          [item.id]: normalized,
        },
      }));

      const nextSet1Done = set1Items.some((i) => Boolean(nextMap[i.id]));
      const nextSet2Done = set2Items.some((i) => Boolean(nextMap[i.id]));
      const nextAgg = computeAggregateSpeakingScores(
        [...set1Items, ...set2Items].map((i) => nextMap[i.id])
      );

      onRecordAttempt({
        day: dayPlan.day,
        skill: 'speaking',
        title: `Busy Mode 30m Speaking: ${speakingState.set1Topic} & ${speakingState.set2Topic}`,
        estimatedBand: nextAgg ? nextAgg.overall : normalized.scores.overall,
        summary: `Set ${item.setNumber} ${item.badgeLabel} (${item.topic}) · Overall ${(nextAgg?.overall ?? normalized.scores.overall).toFixed(1)}`,
      });

      if (nextSet1Done && nextSet2Done) {
        onCompleteBusyMode(dayPlan.day, 'speaking_part1');
      }
    } catch (err) {
      setEvalErrorById((prev) => ({
        ...prev,
        [item.id]: err instanceof Error ? err.message : 'Unable to analyze audio.',
      }));
    } finally {
      setEvaluatingById((prev) => ({ ...prev, [item.id]: false }));
      setEvalStageById((prev) => ({ ...prev, [item.id]: null }));
    }
  };

  const handleAnalyzeAllActiveSet = async () => {
    if (activePendingItems.length === 0 || isBatchAnalyzingSet !== null) return;
    setIsBatchAnalyzingSet(activeSet);
    try {
      for (const item of activePendingItems) {
        await analyzeBusyQuestion(item);
      }
    } finally {
      setIsBatchAnalyzingSet(null);
    }
  };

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
  const anyEvaluating = isBatchAnalyzingSet !== null || Object.values(evaluatingById).some(Boolean);
  const currentSetTopic = activeSet === 1 ? speakingState.set1Topic : speakingState.set2Topic;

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
              Complete today’s 30-minute express workout (2 distinct speaking sets across diverse IELTS topics) to protect
              your streak. Return anytime to finish the full 2-hour blocks.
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
              ? '2-Set Diverse Speaking Workout (30m)'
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
            Switch to {busyOption === 'speaking_part1' ? 'Notebook Review' : '30m Speaking Workout'}
          </span>
        </button>
      </div>

      {/* Option 1: 30-Minute 2-Set Speaking Workout */}
      {busyOption === 'speaking_part1' && (
        <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/70 p-5">
          {/* Set Switcher Tabs (Set 1 vs Set 2) */}
          <div className="flex flex-col justify-between gap-3 border-b border-slate-200 pb-4 md:flex-row md:items-center">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 flex-1">
              <button
                type="button"
                onClick={() => {
                  stopExaminer();
                  setActiveSet(1);
                }}
                className={`flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-left transition-colors ${
                  activeSet === 1
                    ? 'border-blue-600 bg-white ring-2 ring-blue-100'
                    : 'border-slate-200 bg-white/70 hover:border-slate-300'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-blue-700">
                    Set 1 · Part 1 Rapid-Fire (~12m)
                  </div>
                  <div className="truncate text-sm font-bold text-slate-900">{speakingState.set1Topic}</div>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 rounded bg-slate-100 px-2 py-0.5 font-mono-tabular text-xs font-semibold text-slate-700">
                  {set1Summary ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-700" />
                      <span className="text-emerald-800">{set1Summary.overall.toFixed(1)}</span>
                    </>
                  ) : (
                    <span>
                      {set1Items.filter((i) => Boolean(audioById[i.id])).length}/{set1Items.length}
                    </span>
                  )}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  stopExaminer();
                  setActiveSet(2);
                }}
                className={`flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-left transition-colors ${
                  activeSet === 2
                    ? 'border-blue-600 bg-white ring-2 ring-blue-100'
                    : 'border-slate-200 bg-white/70 hover:border-slate-300'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-indigo-700">
                    Set 2 ·{' '}
                    {speakingState.set2Format === 'part2_3'
                      ? 'Part 2 + Part 3 Mini-Drill (~18m)'
                      : 'Part 1 Second Theme (~15m)'}
                  </div>
                  <div className="truncate text-sm font-bold text-slate-900">{speakingState.set2Topic}</div>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 rounded bg-slate-100 px-2 py-0.5 font-mono-tabular text-xs font-semibold text-slate-700">
                  {set2Summary ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-700" />
                      <span className="text-emerald-800">{set2Summary.overall.toFixed(1)}</span>
                    </>
                  ) : (
                    <span>
                      {set2Items.filter((i) => Boolean(audioById[i.id])).length}/{set2Items.length}
                    </span>
                  )}
                </span>
              </button>
            </div>
          </div>

          {/* Active Set Controls: Topic Selector, Format Toggle (for Set 2), New Diverse Questions */}
          <div className="flex flex-col justify-between gap-3 rounded-lg border border-slate-200 bg-white p-4 lg:flex-row lg:items-center">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-slate-900">
                  {activeSet === 1
                    ? `Set 1: Part 1 Interview (4 Questions)`
                    : speakingState.set2Format === 'part2_3'
                      ? `Set 2: Part 2 Cue Card + Part 3 Follow-Ups`
                      : `Set 2: Part 1 Rapid-Fire Theme B (4 Questions)`}
                </span>
                <span className="rounded bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-800">
                  Diverse Topic (Beyond Day {dayPlan.day}: {dayPlan.topic})
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Phase {dayPlan.phase} ({phaseInfo.targetBand}): Record & analyze each question individually for targeted feedback.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {activeSet === 2 && (
                <div className="flex items-center rounded-lg bg-slate-100 p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() =>
                      setSpeakingState((prev) => ({ ...prev, set2Format: 'part2_3' }))
                    }
                    className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                      speakingState.set2Format === 'part2_3'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Part 2+3 Drill
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setSpeakingState((prev) => ({ ...prev, set2Format: 'part1_b' }))
                    }
                    className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                      speakingState.set2Format === 'part1_b'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Part 1 (4 Qs)
                  </button>
                </div>
              )}

              <select
                aria-label={`Choose topic for Set ${activeSet}`}
                value={
                  DIVERSE_IELTS_SPEAKING_TOPICS.find((t) => t.topic === currentSetTopic)?.id || ''
                }
                onChange={(e) => {
                  const found = DIVERSE_IELTS_SPEAKING_TOPICS.find((t) => t.id === e.target.value);
                  if (found) handleRefreshSetQuestions(activeSet, found);
                }}
                disabled={isRefreshingSet[activeSet] || anyEvaluating}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-blue-700 disabled:opacity-60"
              >
                <option value="" disabled>
                  Select IELTS Topic...
                </option>
                {DIVERSE_IELTS_SPEAKING_TOPICS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.topic}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => handleRefreshSetQuestions(activeSet)}
                disabled={isRefreshingSet[activeSet] || anyEvaluating}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:border-blue-700 hover:text-blue-700 disabled:opacity-60"
              >
                {isRefreshingSet[activeSet] ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Shuffle className="h-3.5 w-3.5" />
                )}
                <span>New Questions (New Topic)</span>
              </button>
            </div>
          </div>

          {refreshError && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{refreshError}</span>
            </div>
          )}

          {/* Batch Analyze Bar for Active Set */}
          {activePendingItems.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-blue-200 bg-blue-50/60 px-4 py-2.5">
              <span className="text-xs font-medium text-blue-900">
                You have {activePendingItems.length} recorded answer(s) in Set {activeSet} ready for AI scoring.
              </span>
              <button
                type="button"
                onClick={handleAnalyzeAllActiveSet}
                disabled={anyEvaluating || Boolean(activeRecordingId)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {isBatchAnalyzingSet === activeSet ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Analyzing Set {activeSet}...</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" />
                    <span>Analyze All Recorded ({activePendingItems.length})</span>
                  </>
                )}
              </button>
            </div>
          )}

          {/* Pre-Task Strategy & Blueprint Drawer */}
          <TaskBlueprintDrawer
            key={
              activeSet === 1
                ? 'busy-p1'
                : speakingState.set2Format === 'part2_3'
                  ? 'busy-p2'
                  : 'busy-p1b'
            }
            blueprint={getSpeakingBlueprint(
              activeSet === 2 && speakingState.set2Format === 'part2_3' ? 2 : 1
            )}
            enableAudioToolkit
          />

          {/* Minimalist Examiner Voice & Listening Mode Toggles */}
          <ExaminerVoiceControlsBar
            examListeningMode={examListeningMode}
            onToggleExamListeningMode={() => setExamListeningMode((v) => !v)}
            autoReadEnabled={autoReadEnabled}
            onToggleAutoRead={() => setAutoReadEnabled((v) => !v)}
            isSpeaking={Boolean(speakingKey)}
            onStopSpeaking={stopExaminer}
          />

          {/* Individual Question Answer & Recording Cards for Active Set */}
          <div className="space-y-4">
            {activeSetItems.map((item) => {
              const speechText = item.cueBullets?.length
                ? `${item.questionText}. You should say: ${item.cueBullets.join(', ')}`
                : item.questionText;
              return (
                <SpeakingQuestionCard
                  key={item.id}
                  badgeLabel={item.badgeLabel}
                  questionText={item.questionText}
                  cueBullets={item.cueBullets}
                  part={item.part}
                  timeLimitSeconds={item.timeLimit}
                  audio={audioById[item.id]}
                  isRecordingThis={activeRecordingId === item.id}
                  isRecordingOther={Boolean(activeRecordingId && activeRecordingId !== item.id)}
                  elapsedSeconds={activeRecordingId === item.id ? elapsedSeconds : 0}
                  micLevel={activeRecordingId === item.id ? micLevel : 0}
                  recordError={recordErrorById[item.id]}
                  limitNotice={limitNoticeById[item.id]}
                  evaluation={speakingState.evaluationsById[item.id] ?? null}
                  isEvaluating={Boolean(evaluatingById[item.id])}
                  evalStage={evalStageById[item.id]}
                  streamingTranscript={streamingById[item.id]}
                  evalError={evalErrorById[item.id]}
                  lessonContext={`Day ${dayPlan.day} Busy Mode · ${item.topic}`}
                  notebookTag={`Speaking Part ${item.part} · Busy Mode`}
                  showPrepTimer={item.part === 2}
                  prepRemaining={item.part === 2 ? prepRemaining : undefined}
                  examListeningMode={examListeningMode}
                  isSpeakingQuestion={speakingKey === item.id}
                  onSpeakQuestion={() => speakExaminer(item.id, speechText)}
                  onStartPrepTimer={item.part === 2 ? () => setPrepRemaining(60) : undefined}
                  onStartRecord={() => {
                    if (!timerRunning) setTimerRunning(true);
                    startRecording(item.id, item.timeLimit);
                  }}
                  onStopRecord={stopRecording}
                  onAnalyze={() => analyzeBusyQuestion(item)}
                  onSaveToNotebook={onSaveToNotebook}
                  isSavedTerm={isSavedTerm}
                />
              );
            })}
          </div>

          {/* Switch between Set 1 and Set 2 CTA */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 text-xs">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => onLaunchSpeakingLab(speakingState.set1Questions.join('\n'))}
                className="inline-flex items-center gap-1 font-medium text-blue-700 hover:underline"
              >
                <span>Open Full Speaking Lab</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>
            {activeSet === 1 ? (
              <button
                type="button"
                onClick={() => {
                  stopExaminer();
                  setActiveSet(2);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800"
              >
                <span>Continue to Set 2 ({speakingState.set2Topic})</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  stopExaminer();
                  setActiveSet(1);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-blue-700 hover:text-blue-700"
              >
                <span>Back to Set 1</span>
              </button>
            )}
          </div>

          {/* Overall 30-Minute Busy Mode Summary Card */}
          {overallBusySummary && (
            <div className="space-y-4 rounded-xl border border-emerald-200 bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <div className="text-xs font-semibold text-emerald-700">
                    {isBusyCompleted
                      ? `Busy Mode Complete — Day ${dayPlan.day} Kept Alive`
                      : `30-Minute Speaking Progress (${overallBusySummary.count} answers analyzed)`}
                  </div>
                  <div className="mt-0.5 text-base font-bold text-slate-900">
                    Overall Busy Mode Band Estimate:{' '}
                    <span className="font-mono-tabular text-blue-700">
                      {overallBusySummary.overall.toFixed(1)}
                    </span>
                  </div>
                </div>
                {!isBusyCompleted && (
                  <button
                    type="button"
                    onClick={() => onCompleteBusyMode(dayPlan.day, 'speaking_part1')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Complete 30m Speaking & Protect Streak</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { label: 'Fluency & Coherence', value: overallBusySummary.fluencyCoherence },
                  { label: 'Lexical Resource', value: overallBusySummary.lexicalResource },
                  { label: 'Grammatical Range', value: overallBusySummary.grammaticalRange },
                  { label: 'Pronunciation', value: overallBusySummary.pronunciation },
                ].map((m) => (
                  <div key={m.label} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                    <div className="text-[11px] text-slate-600">{m.label}</div>
                    <div className="mt-0.5 font-mono-tabular text-lg font-bold text-slate-900">
                      {m.value.toFixed(1)}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                <span>
                  Set 1 ({speakingState.set1Topic}):{' '}
                  <strong className="font-mono-tabular text-slate-900">
                    {set1Summary ? `Band ${set1Summary.overall.toFixed(1)} (${set1Summary.count}/${set1Items.length})` : 'Pending'}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Set 2 ({speakingState.set2Topic}):{' '}
                  <strong className="font-mono-tabular text-slate-900">
                    {set2Summary ? `Band ${set2Summary.overall.toFixed(1)} (${set2Summary.count}/${set2Items.length})` : 'Pending'}
                  </strong>
                </span>
              </div>
            </div>
          )}

          {!isBusyCompleted && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-slate-500">
              <span>Practiced aloud offline or finished in Full Speaking Lab?</span>
              <button
                type="button"
                onClick={() => onCompleteBusyMode(dayPlan.day, 'speaking_part1')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:border-emerald-700 hover:text-emerald-700"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Mark Speaking Busy Mode Complete</span>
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
