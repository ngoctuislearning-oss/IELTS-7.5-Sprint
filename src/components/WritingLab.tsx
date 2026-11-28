import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  BookmarkPlus,
  CheckCircle2,
  Loader2,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Send,
} from 'lucide-react';
import { CURRICULUM_DAYS, getPhaseForDay } from '../data/curriculum';
import { getWritingTask1Blueprint, getWritingTask2Blueprint } from '../data/taskBlueprints';
import {
  AttemptRecord,
  NotebookEntry,
  TestBankLaunchContext,
  WritingEvaluation,
  WritingTask1Format,
  WritingTask2Category,
} from '../types';
import { evaluateWritingDraft, generateWritingPrompt, WritingPromptResponse } from '../utils/api';
import { MicroLessonCard } from './MicroLessonCard';
import { TaskBlueprintDrawer } from './TaskBlueprintDrawer';
import { WritingTask1Visual } from './WritingTask1Visual';

interface WritingLabProps {
  selectedDay: number;
  testContext?: TestBankLaunchContext;
  onRecordAttempt: (attempt: Omit<AttemptRecord, 'id' | 'timestamp'>) => void;
  onSaveToNotebook: (entry: Omit<NotebookEntry, 'id' | 'status' | 'createdAt'>) => void;
  isSavedTerm: (term: string) => boolean;
}

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function buildTestWritingPrompt(
  taskType: 'task1' | 'task2',
  testContext: TestBankLaunchContext
): WritingPromptResponse {
  if (taskType === 'task1' && testContext.writingTask1) {
    return {
      taskType: 'task1',
      task1Format: testContext.writingTask1.task1Format || testContext.writingTask1.visualSpec?.kind || 'table',
      title: testContext.writingTask1.title,
      prompt: testContext.writingTask1.prompt,
      recommendedMinutes: 20,
      minWords: 150,
      structuralTips: [
        'Write a concise 1–2 sentence overview highlighting the biggest trends or contrasts without listing every number.',
        'Group similar categories logically across two body paragraphs and back claims with accurate figures.',
        'Use varied comparison structures and avoid repeating the same trend verb.',
      ],
      visualSpec: testContext.writingTask1.visualSpec,
      dataTable: testContext.writingTask1.dataTable,
    };
  }

  return {
    taskType: 'task2',
    task2Type: testContext.writingTask2?.task2Type || 'discussion',
    title: testContext.writingTask2?.title || testContext.testTitle,
    prompt: testContext.writingTask2?.prompt || testContext.topic,
    recommendedMinutes: 40,
    minWords: 250,
    structuralTips: [
      'State a clear position in your introduction that directly addresses every part of the prompt.',
      'Develop two focused body paragraphs: Topic Sentence → Reasoning → Concrete Example.',
      'Use natural Band 7.5+ collocations and complex clauses without forced clichés.',
    ],
    dataTable: { caption: '', headers: [], rows: [] },
  };
}

export const WritingLab: React.FC<WritingLabProps> = ({
  selectedDay,
  testContext,
  onRecordAttempt,
  onSaveToNotebook,
  isSavedTerm,
}) => {
  const dayPlan = CURRICULUM_DAYS[selectedDay - 1] || CURRICULUM_DAYS[0];
  const phaseInfo = getPhaseForDay(dayPlan.day);

  const [taskType, setTaskType] = useState<'task1' | 'task2'>('task2');
  const [task1FormatPref, setTask1FormatPref] = useState<WritingTask1Format | 'auto'>('auto');
  const [task2CategoryPref, setTask2CategoryPref] = useState<WritingTask2Category | 'auto'>('auto');
  const [promptData, setPromptData] = useState<WritingPromptResponse>(() => {
    if (testContext) {
      return buildTestWritingPrompt('task2', testContext);
    }
    return {
      taskType: 'task2',
      task2Type: 'discussion',
      title: dayPlan.topic,
      prompt: `Some people argue that technological progress in ${dayPlan.topic.toLowerCase()} creates more challenges than benefits, while others believe it significantly improves society. Discuss both views and give your own opinion.`,
      recommendedMinutes: 40,
      minWords: 250,
      structuralTips: [
        'State a clear thesis in your introduction answering every part of the prompt.',
        'Dedicate one body paragraph per main idea with Topic Sentence + Explanation + Concrete Example.',
        'Use precise Band 7+ collocations instead of repetitive generic verbs.',
      ],
      dataTable: { caption: '', headers: [], rows: [] },
    };
  });

  const [essay, setEssay] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(40 * 60);
  const [timerRunning, setTimerRunning] = useState(false);

  const [isGenerating, setIsGenerating] = useState(false);
  const [promptError, setPromptError] = useState<string | null>(null);

  const [isEvaluating, setIsEvaluating] = useState(false);
  const [evalError, setEvalError] = useState<string | null>(null);
  const [evaluation, setEvaluation] = useState<WritingEvaluation | null>(null);

  const totalSeconds = (promptData.recommendedMinutes || (taskType === 'task1' ? 20 : 40)) * 60;
  const elapsedPct = totalSeconds > 0 ? Math.min(100, Math.round(((totalSeconds - secondsLeft) / totalSeconds) * 100)) : 0;
  const isFinalWarning = timerRunning && secondsLeft > 0 && secondsLeft <= 180;
  const isTimeUp = secondsLeft === 0;

  useEffect(() => {
    if (!timerRunning || secondsLeft <= 0) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning, secondsLeft]);

  const wordCount = essay
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;

  useEffect(() => {
    if (testContext) {
      const next = buildTestWritingPrompt(taskType, testContext);
      setPromptData(next);
      setEvaluation(null);
      setPromptError(null);
      setTimerRunning(false);
      setSecondsLeft((next.recommendedMinutes || (taskType === 'task1' ? 20 : 40)) * 60);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [testContext?.moduleKey]);

  const handleSelectTaskType = (targetType: 'task1' | 'task2') => {
    if (testContext) {
      const next = buildTestWritingPrompt(targetType, testContext);
      setTaskType(targetType);
      setPromptData(next);
      setEvaluation(null);
      setPromptError(null);
      setTimerRunning(false);
      setSecondsLeft((next.recommendedMinutes || (targetType === 'task1' ? 20 : 40)) * 60);
      return;
    }
    void handleGeneratePrompt(targetType);
  };

  const handleGeneratePrompt = async (
    targetType: 'task1' | 'task2' = taskType,
    overrideT1: WritingTask1Format | 'auto' = task1FormatPref,
    overrideT2: WritingTask2Category | 'auto' = task2CategoryPref
  ) => {
    setIsGenerating(true);
    setPromptError(null);
    setEvaluation(null);
    setTimerRunning(false);
    try {
      const res = await generateWritingPrompt({
        day: dayPlan.day,
        phase: testContext ? 3 : dayPlan.phase,
        taskType: targetType,
        topic: testContext?.topic || dayPlan.topic,
        task1Format: targetType === 'task1' ? overrideT1 : undefined,
        task2Type: targetType === 'task2' ? overrideT2 : undefined,
      });
      setTaskType(targetType);
      setPromptData(res);
      setSecondsLeft((res.recommendedMinutes || (targetType === 'task1' ? 20 : 40)) * 60);
    } catch (err) {
      setPromptError(err instanceof Error ? err.message : 'Unable to generate writing prompt.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleEvaluate = async () => {
    setEvalError(null);
    setIsEvaluating(true);
    setTimerRunning(false);
    try {
      const res = await evaluateWritingDraft({
        taskType,
        prompt: promptData.prompt,
        essay,
        day: dayPlan.day,
        phase: testContext ? 3 : dayPlan.phase,
      });
      if (!res || !res.scores) {
        throw new Error('The AI evaluation returned an incomplete response. Please try again.');
      }
      setEvaluation(res);
      onRecordAttempt({
        day: dayPlan.day,
        skill: 'writing',
        title: testContext
          ? `${testContext.testTitle} · ${taskType === 'task1' ? 'Task 1' : 'Task 2'}`
          : `${taskType === 'task1' ? 'Task 1' : 'Task 2'}: ${promptData.title}`,
        estimatedBand: Number(res.scores?.overall ?? 5.5),
        summary: `TR/TA ${res.scores?.taskAchievement ?? '-'} · CC ${res.scores?.coherenceCohesion ?? '-'} · LR ${res.scores?.lexicalResource ?? '-'} · GRA ${res.scores?.grammaticalRange ?? '-'}`,
        testBankKey: testContext?.moduleKey,
      });
    } catch (err) {
      setEvalError(err instanceof Error ? err.message : 'Failed to evaluate writing draft.');
    } finally {
      setIsEvaluating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Task Selector */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
              {testContext ? (
                <>
                  <span className="font-semibold text-blue-700">{testContext.testTitle}</span>
                  <span aria-hidden="true">·</span>
                  <span>Cambridge Academic Writing</span>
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
            <h1 className="mt-1 text-2xl font-bold text-slate-900">Academic Writing Lab</h1>
            <p className="mt-1 text-sm text-slate-600">
              Draft under timed exam conditions. Gemini pinpoints flaws and upgrades your own draft to Band 7.5+.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => handleSelectTaskType('task1')}
                disabled={isGenerating}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  taskType === 'task1' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Task 1 (20m)
              </button>
              <button
                type="button"
                onClick={() => handleSelectTaskType('task2')}
                disabled={isGenerating}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  taskType === 'task2' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Task 2 (40m)
              </button>
            </div>

            {taskType === 'task1' ? (
              <select
                aria-label="Writing Task 1 visual format"
                value={task1FormatPref}
                disabled={isGenerating}
                onChange={(e) => {
                  const next = e.target.value as WritingTask1Format | 'auto';
                  setTask1FormatPref(next);
                  if (!testContext) {
                    void handleGeneratePrompt('task1', next, task2CategoryPref);
                  }
                }}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 hover:border-blue-700 disabled:opacity-60"
              >
                <option value="auto">Visual: Auto-Rotate (7 Formats)</option>
                <option value="line">Line Graph</option>
                <option value="bar">Bar Chart</option>
                <option value="pie">Pie Charts</option>
                <option value="table">Data Table</option>
                <option value="process">Process Diagram</option>
                <option value="map">Map Comparison</option>
                <option value="mixed">Mixed Charts</option>
              </select>
            ) : (
              <select
                aria-label="Writing Task 2 prompt category"
                value={task2CategoryPref}
                disabled={isGenerating}
                onChange={(e) => {
                  const next = e.target.value as WritingTask2Category | 'auto';
                  setTask2CategoryPref(next);
                  if (!testContext) {
                    void handleGeneratePrompt('task2', task1FormatPref, next);
                  }
                }}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 hover:border-blue-700 disabled:opacity-60"
              >
                <option value="auto">Essay: Auto-Rotate (5 Types)</option>
                <option value="opinion">Opinion (Agree/Disagree)</option>
                <option value="discussion">Discussion (Both Views)</option>
                <option value="advantages_disadvantages">Advantages / Disadvantages</option>
                <option value="problem_solution">Problem & Solution</option>
                <option value="two_part">Two-Part / Direct Question</option>
              </select>
            )}

            <button
              type="button"
              onClick={() => handleGeneratePrompt(taskType)}
              disabled={isGenerating}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:border-blue-700 hover:text-blue-700 disabled:opacity-60 whitespace-nowrap"
            >
              {isGenerating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
              <span>New Prompt</span>
            </button>
          </div>
        </div>

        {promptError && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {promptError}
          </div>
        )}
      </section>

      {/* Pre-Task Strategy & Blueprint Drawer */}
      <TaskBlueprintDrawer
        key={`${taskType}-${promptData.task1Format || promptData.task2Type || 'default'}`}
        blueprint={
          taskType === 'task1'
            ? getWritingTask1Blueprint(
                promptData.task1Format ||
                  promptData.visualSpec?.kind ||
                  (task1FormatPref === 'auto' ? 'line' : task1FormatPref)
              )
            : getWritingTask2Blueprint(
                promptData.task2Type || (task2CategoryPref === 'auto' ? 'discussion' : task2CategoryPref)
              )
        }
      />

      {/* Prompt & Editor Split */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left: Prompt + Task 1 SVG Visuals */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 text-xs">
            <span className="font-semibold text-blue-700">
              IELTS Academic {taskType === 'task1' ? 'Writing Task 1' : 'Writing Task 2'}
            </span>
            <span className="font-mono-tabular text-slate-500">Min {promptData.minWords} words</span>
          </div>

          <h2 className="mt-4 text-lg font-semibold text-slate-900">{promptData.title}</h2>
          <p className="mt-2 font-serif-passage text-base leading-relaxed text-slate-800">
            {promptData.prompt}
          </p>

          {taskType === 'task1' &&
            (promptData.visualSpec || (promptData.dataTable && promptData.dataTable.headers.length > 0)) && (
              <div className="mt-4">
                <WritingTask1Visual
                  visualSpec={promptData.visualSpec}
                  fallbackTable={promptData.dataTable}
                />
              </div>
            )}

          <div className="mt-5 border-t border-slate-100 pt-4">
            <div className="text-xs font-semibold text-slate-500">Band 7.5+ Checklist</div>
            <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-600">
              {promptData.structuralTips.map((tip, idx) => (
                <li key={idx}>• {tip}</li>
              ))}
            </ul>
          </div>
        </section>

        {/* Right: Timed Writing Workspace */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="flex flex-wrap items-center gap-3">
              <div>
                <span
                  className={`font-mono-tabular text-sm font-bold ${
                    isTimeUp ? 'text-red-700' : isFinalWarning ? 'text-amber-700' : 'text-slate-900'
                  }`}
                >
                  {formatTimer(secondsLeft)} left
                </span>
                <span className="ml-2 font-mono-tabular text-xs text-slate-500">
                  / Limit {formatTimer(totalSeconds)}
                  {isFinalWarning ? ' · Final 3m' : ''}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setTimerRunning((r) => !r)}
                disabled={isTimeUp}
                className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-blue-700 disabled:opacity-50"
              >
                {timerRunning ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                <span>{timerRunning ? 'Pause' : 'Start Timer'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setTimerRunning(false);
                  setSecondsLeft(totalSeconds);
                }}
                className="rounded border border-slate-200 p-1 text-slate-500 hover:text-slate-800"
                aria-label="Reset timer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="text-xs font-medium text-slate-600">
              Word Count:{' '}
              <span
                className={`font-mono-tabular font-semibold ${
                  wordCount >= promptData.minWords ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                {wordCount}
              </span>{' '}
              <span className="text-slate-400">/ {promptData.minWords}+ target</span>
            </div>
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
              Time limit reached (00:00). Review your final sentence briefly and click Evaluate Draft.
            </div>
          )}

          <textarea
            value={essay}
            onChange={(e) => {
              if (!timerRunning && !evaluation && secondsLeft === totalSeconds && essay.length === 0 && e.target.value.length > 0) {
                setTimerRunning(true);
              }
              setEssay(e.target.value);
            }}
            rows={14}
            placeholder="Write your IELTS response here. Timer starts automatically on your first keystroke, or press Start Timer above..."
            className="mt-4 w-full rounded-lg border border-slate-300 p-4 font-serif-passage text-base leading-relaxed text-slate-900 focus:border-blue-700 focus:outline-none"
          />

          {evalError && (
            <div className="mt-3 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{evalError}</span>
            </div>
          )}

          <div className="mt-4 flex items-center justify-end">
            <button
              type="button"
              onClick={handleEvaluate}
              disabled={isEvaluating || wordCount < 15}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-800 disabled:opacity-50"
            >
              {isEvaluating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Grading & Generating Band 7.5+ Upgrade...</span>
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  <span>Evaluate Draft</span>
                </>
              )}
            </button>
          </div>
        </section>
      </div>

      {/* Evaluation Feedback */}
      {evaluation && evaluation.scores && (
        <div className="space-y-6">
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-bold text-slate-900">IELTS Writing Evaluation</h2>
            <p className="mt-1 text-sm text-slate-600">{evaluation.summary}</p>

            <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-5">
              <div className="rounded-lg border border-blue-200 bg-blue-50/60 p-4">
                <div className="text-xs font-medium text-blue-800">Overall Band</div>
                <div className="mt-1 font-mono-tabular text-3xl font-bold text-blue-900">
                  {Number(evaluation.scores?.overall ?? 0).toFixed(1)}
                </div>
              </div>
              {[
                { label: taskType === 'task1' ? 'Task Achievement' : 'Task Response', score: evaluation.scores?.taskAchievement ?? 0 },
                { label: 'Coherence & Cohesion', score: evaluation.scores?.coherenceCohesion ?? 0 },
                { label: 'Lexical Resource', score: evaluation.scores?.lexicalResource ?? 0 },
                { label: 'Grammatical Range', score: evaluation.scores?.grammaticalRange ?? 0 },
              ].map((item) => (
                <div key={item.label} className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <div className="text-xs text-slate-600">{item.label}</div>
                  <div className="mt-1 font-mono-tabular text-2xl font-bold text-slate-900">
                    {Number(item.score).toFixed(1)}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6">
              <h3 className="text-sm font-semibold text-slate-900">Diagnostic Flaws & Exact Fixes</h3>
              <div className="mt-3 divide-y divide-slate-100 rounded-lg border border-slate-200">
                {(evaluation.flaws ?? []).map((flaw, idx) => (
                  <div key={idx} className="p-4">
                    <div className="text-xs font-semibold text-amber-800">{flaw.category}</div>
                    <div className="mt-1 text-sm text-slate-500 line-through">“{flaw.excerpt}”</div>
                    <div className="mt-1 text-sm font-medium text-emerald-800">Fix: “{flaw.fix}”</div>
                    <p className="mt-1 text-xs text-slate-600">{flaw.issue}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <h3 className="text-base font-bold text-slate-900">Band 7.5+ Enhanced Version of Your Draft</h3>
            <p className="mt-1 text-xs text-slate-500">
              Built directly from your original ideas with upgraded academic cohesion and precision.
            </p>

            <div className="mt-4 whitespace-pre-line rounded-lg border border-emerald-200 bg-emerald-50/40 p-5 font-serif-passage text-base leading-relaxed text-slate-900">
              {evaluation.enhancedVersion?.text}
            </div>

            <div className="mt-5">
              <h4 className="text-xs font-semibold text-slate-500">Standout Collocations & Upgrades (Save to Notebook)</h4>
              <div className="mt-3 divide-y divide-slate-100 rounded-lg border border-slate-200">
                {(evaluation.enhancedVersion?.highlights ?? []).map((hl, idx) => {
                  const saved = isSavedTerm(hl.upgraded);
                  return (
                    <div key={idx} className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-start">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-sm">
                          <span className="text-slate-400 line-through">{hl.original}</span>
                          <span aria-hidden="true" className="text-slate-400">→</span>
                          <span className="font-semibold text-slate-900">{hl.upgraded}</span>
                          <span className="font-mono-tabular text-xs text-slate-500">{hl.ipa}</span>
                        </div>
                        <p className="text-xs text-slate-600">{hl.reason}</p>
                        <div className="text-xs text-slate-500">
                          <span className="font-medium text-slate-700">Synonyms:</span> {hl.synonyms.join(', ')}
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
                            tag: `Writing ${taskType === 'task1' ? 'Task 1' : 'Task 2'} · Enhanced`,
                            ipa: hl.ipa,
                            synonyms: hl.synonyms,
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

          {evaluation.microLesson && <MicroLessonCard lesson={evaluation.microLesson} />}
        </div>
      )}
    </div>
  );
};
