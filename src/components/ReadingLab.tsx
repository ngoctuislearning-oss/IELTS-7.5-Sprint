import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  BookmarkPlus,
  BookOpen,
  CheckCircle2,
  Loader2,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Send,
  Timer,
  Volume2,
  XCircle,
} from 'lucide-react';
import { CURRICULUM_DAYS, getPhaseForDay } from '../data/curriculum';
import { getReadingBlueprint } from '../data/taskBlueprints';
import { AttemptRecord, NotebookEntry, ReadingExercise, ReadingGradeResult, TestBankLaunchContext } from '../types';
import { generateReadingExercise, gradeReadingExercise } from '../utils/api';
import { MicroLessonCard } from './MicroLessonCard';
import { TaskBlueprintDrawer } from './TaskBlueprintDrawer';

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

interface ReadingLabProps {
  selectedDay: number;
  testContext?: TestBankLaunchContext;
  onRecordAttempt: (attempt: Omit<AttemptRecord, 'id' | 'timestamp'>) => void;
  onSaveToNotebook: (entry: Omit<NotebookEntry, 'id' | 'status' | 'createdAt'>) => void;
  isSavedTerm: (term: string) => boolean;
}

function questionTypeLabel(type: string): string {
  switch (type) {
    case 'tfng':
      return 'True / False / Not Given';
    case 'headings':
      return 'Matching Headings';
    case 'gap_fill':
      return 'Gap Fill (One Word Only)';
    case 'mcq':
      return 'Multiple Choice';
    default:
      return 'Comprehension';
  }
}

export const ReadingLab: React.FC<ReadingLabProps> = ({
  selectedDay,
  testContext,
  onRecordAttempt,
  onSaveToNotebook,
  isSavedTerm,
}) => {
  const dayPlan = CURRICULUM_DAYS[selectedDay - 1] || CURRICULUM_DAYS[0];
  const phaseInfo = getPhaseForDay(dayPlan.day);
  const readingBlock = dayPlan.blocks.find((b) => b.skill === 'reading');
  const activeTopic = testContext?.topic || dayPlan.topic;
  const activeSubType = testContext?.readingSubType || readingBlock?.subType || 'Academic Reading Practice';
  const activePhase = testContext ? 3 : dayPlan.phase;

  const [exercise, setExercise] = useState<ReadingExercise | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [isGenerating, setIsGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  const [isGrading, setIsGrading] = useState(false);
  const [gradeError, setGradeError] = useState<string | null>(null);
  const [gradeResult, setGradeResult] = useState<ReadingGradeResult | null>(null);

  // Countdown Timer State
  const [totalSeconds, setTotalSeconds] = useState<number>(18 * 60);
  const [secondsLeft, setSecondsLeft] = useState<number>(18 * 60);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);

  useEffect(() => {
    if (!timerRunning || secondsLeft <= 0) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning, secondsLeft]);

  const elapsedPct = totalSeconds > 0 ? Math.min(100, Math.round(((totalSeconds - secondsLeft) / totalSeconds) * 100)) : 0;
  const isFinalWarning = timerRunning && secondsLeft > 0 && secondsLeft <= 120;
  const isTimeUp = Boolean(exercise) && !gradeResult && secondsLeft === 0;

  useEffect(() => {
    if (testContext && !exercise && !isGenerating && !genError) {
      void handleGenerate();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [testContext?.moduleKey]);

  const handleGenerate = async () => {
    setIsGenerating(true);
    setGenError(null);
    setGradeError(null);
    setGradeResult(null);
    setAnswers({});
    setTimerRunning(false);
    try {
      const data = await generateReadingExercise({
        day: dayPlan.day,
        phase: activePhase,
        topic: activeTopic,
        subType: activeSubType,
      });
      const limitSec = Math.max(5, Math.min(30, Number(data.estimatedMinutes || 18))) * 60;
      setExercise(data);
      setTotalSeconds(limitSec);
      setSecondsLeft(limitSec);
      setTimerRunning(true);
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'Unable to generate reading passage.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGrade = async () => {
    if (!exercise) return;
    setTimerRunning(false);
    setIsGrading(true);
    setGradeError(null);
    try {
      const res = await gradeReadingExercise({ exercise, answers });
      if (!res || !Array.isArray(res.results)) {
        throw new Error('The grading response was incomplete. Please try submitting again.');
      }
      setGradeResult(res);
      onRecordAttempt({
        day: dayPlan.day,
        skill: 'reading',
        title: testContext ? `${testContext.testTitle} · ${exercise.title}` : exercise.title,
        estimatedBand: Number(res.estimatedBand ?? 5.5),
        summary: `${res.score ?? 0}/${res.total ?? exercise.questions.length} correct`,
        testBankKey: testContext?.moduleKey,
      });
    } catch (err) {
      setGradeError(err instanceof Error ? err.message : 'Failed to grade answers.');
    } finally {
      setIsGrading(false);
    }
  };

  const speakWord = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-GB';
      u.rate = 0.95;
      window.speechSynthesis.speak(u);
    }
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
                  <span>{testContext.readingSubType || 'Cambridge Academic Format'}</span>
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
            <h1 className="mt-1 text-2xl font-bold text-slate-900">Academic Reading Lab</h1>
            <p className="mt-1 text-sm text-slate-600">
              Practice TFNG, Matching Headings, Gap Fill, and MCQ with verbatim passage evidence and trap explanations.
            </p>
          </div>

          <button
            type="button"
            onClick={handleGenerate}
            disabled={isGenerating}
            className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Generating Passage...</span>
              </>
            ) : (
              <>
                <RefreshCw className="h-4 w-4" />
                <span>{exercise ? 'New Day Passage' : `Generate Day ${dayPlan.day} Passage`}</span>
              </>
            )}
          </button>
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
          <BookOpen className="mx-auto h-9 w-9 text-slate-300" />
          <h2 className="mt-3 text-base font-semibold text-slate-900">
            Ready for Day {dayPlan.day} Academic Reading
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">
            Click Generate Day {dayPlan.day} Passage above to load a phase-calibrated passage and 6 IELTS questions on{' '}
            <span className="font-medium text-slate-800">{dayPlan.topic}</span>.
          </p>
        </section>
      )}

      {exercise && (
        <div className="space-y-6">
          {/* Task Time Limit & Live Countdown Bar */}
          <section className="rounded-xl border border-slate-200 bg-white px-6 py-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Timer className="h-4 w-4 text-blue-700" />
                <div>
                  <span
                    className={`font-mono-tabular text-sm font-bold ${
                      isTimeUp ? 'text-red-700' : isFinalWarning ? 'text-amber-700' : 'text-slate-900'
                    }`}
                  >
                    {formatTimer(secondsLeft)} left
                  </span>
                  <span className="ml-2 font-mono-tabular text-xs text-slate-500">
                    / Time Limit {formatTimer(totalSeconds)}
                    {isFinalWarning ? ' · Final 2 minutes' : ''}
                  </span>
                </div>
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
                    aria-label="Reset reading timer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <span className="text-xs font-medium text-emerald-700">Completed · Timer Stopped</span>
              )}
            </div>

            <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full transition-all duration-300 ${
                  isTimeUp ? 'bg-red-600' : isFinalWarning ? 'bg-amber-600' : 'bg-blue-700'
                }`}
                style={{ width: `${elapsedPct}%` }}
              />
            </div>

            {isTimeUp && (
              <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs text-amber-900">
                Time limit reached (00:00). Submit your answers now to check passage evidence.
              </div>
            )}
          </section>

          <TaskBlueprintDrawer blueprint={getReadingBlueprint(activeSubType)} />

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
            {/* Left: Passage */}
            <article className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 text-xs text-slate-500">
                <span>{exercise.topic}</span>
                <span className="font-mono-tabular">~{exercise.estimatedMinutes} min target</span>
              </div>
              <h2 className="mt-4 text-xl font-bold text-slate-900">{exercise.title}</h2>
              <div className="mt-4 space-y-5 font-serif-passage text-base leading-relaxed text-slate-800">
                {exercise.passageParagraphs.map((para) => (
                  <p key={para.label}>
                    <span className="mr-2 font-sans text-xs font-bold text-blue-700">[{para.label}]</span>
                    {para.text}
                  </p>
                ))}
              </div>
            </article>

            {/* Right: Questions & Grading */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-base font-bold text-slate-900">
                  Questions ({exercise.questions.length})
                </h3>
                {gradeResult && (
                  <span className="font-mono-tabular text-sm font-bold text-blue-700">
                    {gradeResult.score}/{gradeResult.total} · Band {gradeResult.estimatedBand.toFixed(1)}
                  </span>
                )}
              </div>

              <div className="mt-4 space-y-5">
                {exercise.questions.map((q, idx) => {
                  const resItem = gradeResult?.results.find((r) => r.questionId === q.id);
                  const options =
                    q.type === 'tfng' && (!q.options || q.options.length === 0)
                      ? ['TRUE', 'FALSE', 'NOT GIVEN']
                      : q.options || [];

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
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span className="font-mono-tabular font-semibold">Q{idx + 1}</span>
                        <span>{questionTypeLabel(q.type)}</span>
                      </div>
                      <p className="mt-1.5 text-sm font-medium text-slate-900">{q.prompt}</p>

                      {q.type === 'gap_fill' || options.length === 0 ? (
                        <input
                          type="text"
                          value={answers[q.id] || ''}
                          onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                          disabled={Boolean(gradeResult)}
                          placeholder="Type ONE word from passage..."
                          className="mt-2.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none disabled:bg-slate-100"
                        />
                      ) : (
                        <div className="mt-2.5 space-y-1.5">
                          {options.map((opt) => {
                            const selected = answers[q.id] === opt;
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
                                  name={`reading-q-${q.id}`}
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
                                <span className="text-red-800">
                                  Correct answer: {resItem.correctAnswer}
                                </span>
                              </>
                            )}
                          </div>
                          <p className="text-slate-700">
                            <span className="font-semibold">Evidence:</span> “{resItem.evidenceQuote}”
                          </p>
                          <p className="text-slate-600">{resItem.explanation}</p>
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
                      <span>Checking Evidence & Explanations...</span>
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      <span>Submit & View Passage Evidence</span>
                    </>
                  )}
                </button>
              )}
            </section>
          </div>

          {gradeResult?.microLesson && <MicroLessonCard lesson={gradeResult.microLesson} />}

          {/* Academic Vocabulary Extraction */}
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <h3 className="text-base font-bold text-slate-900">Academic Vocabulary from This Passage</h3>
            <p className="mt-1 text-xs text-slate-500">
              Save high-utility academic terms directly to your Vocabulary & Phrase Notebook.
            </p>
            <div className="mt-4 divide-y divide-slate-100 rounded-lg border border-slate-200">
              {exercise.keyVocabulary.map((vocab) => {
                const saved = isSavedTerm(vocab.term);
                return (
                  <div key={vocab.term} className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-start">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-slate-900">{vocab.term}</span>
                        <span className="font-mono-tabular text-xs text-slate-500">{vocab.ipa}</span>
                        <button
                          type="button"
                          onClick={() => speakWord(vocab.term)}
                          className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-blue-700"
                          aria-label={`Pronounce ${vocab.term}`}
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="text-xs text-slate-600">
                        <span className="font-medium text-slate-700">Synonyms:</span> {vocab.synonyms.join(', ')}
                      </div>
                      <p className="text-xs text-slate-700">{vocab.example}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onSaveToNotebook({
                          term: vocab.term,
                          tag: `Reading · Day ${dayPlan.day}`,
                          ipa: vocab.ipa,
                          synonyms: vocab.synonyms,
                          example: vocab.example,
                          lessonContext: `Reading: ${exercise.title}`,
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
