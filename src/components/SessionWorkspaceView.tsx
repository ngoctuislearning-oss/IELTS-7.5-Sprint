import React from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  Clock,
  Compass,
  Headphones,
  Mic,
  PenTool,
  RotateCw,
} from 'lucide-react';
import { detectTodaySprintDay, getPhaseForDay } from '../data/curriculum';
import {
  AttemptRecord,
  DayCompletion,
  DayPlan,
  NotebookEntry,
  PhaseNumber,
  SkillId,
} from '../types';
import { BusyModePanel } from './BusyModePanel';

interface SessionWorkspaceViewProps {
  mode: 'full' | 'busy';
  onChangeMode: (mode: 'full' | 'busy') => void;
  dayPlan: DayPlan;
  completion: DayCompletion;
  notebook: NotebookEntry[];
  onToggleBlock: (day: number, blockId: string, blockMinutes: number, totalBlocks: number) => void;
  onLaunchSkill: (skill: SkillId, day: number, initialPrompt?: string) => void;
  onSaveToNotebook: (entry: Omit<NotebookEntry, 'id' | 'status' | 'createdAt'>) => void;
  onUpdateNotebookStatus: (id: string, status: 'needs_review' | 'mastered') => void;
  onRecordAttempt: (attempt: Omit<AttemptRecord, 'id' | 'timestamp'>) => void;
  onCompleteBusyMode: (day: number, option: 'speaking_part1' | 'notebook_10') => void;
  isSavedTerm: (term: string) => boolean;
}

function getSkillMeta(skill: SkillId): {
  label: string;
  Icon: React.FC<{ className?: string }>;
  accentClass: string;
} {
  switch (skill) {
    case 'speaking':
      return { label: 'Speaking Focus', Icon: Mic, accentClass: 'text-blue-700' };
    case 'writing':
      return { label: 'Writing Focus', Icon: PenTool, accentClass: 'text-indigo-700' };
    case 'reading':
      return { label: 'Reading Focus', Icon: BookOpen, accentClass: 'text-emerald-700' };
    case 'listening':
      return { label: 'Listening Focus', Icon: Headphones, accentClass: 'text-amber-700' };
    case 'review':
    default:
      return { label: 'Notebook Recall Focus', Icon: RotateCw, accentClass: 'text-slate-700' };
  }
}

function getSkillCoachingNote(skill: SkillId, phase: PhaseNumber, topic: string): string {
  if (skill === 'speaking') {
    if (phase === 1) {
      return `Keep ending consonants (/s/, /z/, /t/, /d/) crisp and expand every answer on "${topic}" with a clear reason plus a specific real-life example.`;
    }
    if (phase === 2) {
      return `Aim for natural rhythm, connected speech, and Band 7+ collocations on "${topic}" while sustaining ideas without long hesitations.`;
    }
    return `Deliver spontaneous, nuanced viewpoints on "${topic}" using hedging, contrast markers, and precise C1 vocabulary under exam pacing.`;
  }

  if (skill === 'writing') {
    if (phase === 1) {
      return `Prioritize a clear thesis and clean paragraph structure (Topic Sentence → Explanation → Example) on "${topic}" with fewer article and tense slips.`;
    }
    if (phase === 2) {
      return `Write under strict timing, use logical cohesive devices without over-stuffing, and upgrade everyday verbs to Band 7+ academic collocations.`;
    }
    return `Execute full exam conditions: sharpen analytical depth, address every part of the prompt on "${topic}", and polish complex sentence variety.`;
  }

  if (skill === 'reading') {
    if (phase === 1) {
      return `Locate keyword anchors fast, then check exact meaning rather than matching identical words—especially on True / False / Not Given questions.`;
    }
    if (phase === 2) {
      return `Focus on paraphrase mapping, distinguishing main ideas from supporting examples, and spotting qualifier traps (always, only, mainly).`;
    }
    return `Maintain strict ~18-minute passage pacing while verifying inference and author-attitude evidence directly from the text.`;
  }

  if (skill === 'listening') {
    if (phase === 1) {
      return `Lock in spelling, plurals, numbers, and dates, and listen closely for speaker self-corrections before finalizing your answer.`;
    }
    if (phase === 2) {
      return `Track agreement/disagreement shifts ("actually", "on second thought") and map paraphrased clues in multi-speaker sections.`;
    }
    return `Train single-play focus through dense academic talks by following structural signposts and filtering out tempting distractors.`;
  }

  return `Test active recall aloud: pronounce each saved phrase clearly with its IPA stress, check natural collocations, and use it in an original IELTS sentence.`;
}

function getSessionOverviewCopy(dayPlan: DayPlan, targetBand: string): string {
  if (dayPlan.isReviewDay) {
    return `Today is a consolidation checkpoint designed to lock in what you practiced this week. Instead of cramming brand-new material, you will audit recurring slips, rebuild weaker responses to Band ${targetBand} quality, and actively recall saved Notebook expressions so they stick long-term.`;
  }

  const firstSkill = dayPlan.blocks[0]?.skill;
  if (firstSkill === 'speaking') {
    return `Today pairs active Spoken Output with Academic Reading around "${dayPlan.topic}". You will spend the first hour building spoken fluency, pronunciation clarity, and Band ${targetBand} vocabulary, then shift to timed reading evidence and paraphrase precision in Block 2.`;
  }

  return `Today pairs Structured Writing with Focused Listening around "${dayPlan.topic}". You will build clear, cohesive written arguments under time limits in Block 1, then train your ear to catch signposts and distractor traps in Block 2.`;
}

export const SessionWorkspaceView: React.FC<SessionWorkspaceViewProps> = ({
  mode,
  onChangeMode,
  dayPlan,
  completion,
  notebook,
  onToggleBlock,
  onLaunchSkill,
  onSaveToNotebook,
  onUpdateNotebookStatus,
  onRecordAttempt,
  onCompleteBusyMode,
  isSavedTerm,
}) => {
  const { detectedDay } = detectTodaySprintDay();
  const dayPhase = getPhaseForDay(dayPlan.day);

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-6 md:p-8">
        {/* Top Metadata + Mode Switcher */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
              <span className="font-semibold text-blue-700">Day {dayPlan.day} of 90</span>
              <span aria-hidden="true">·</span>
              <span>{dayPlan.dateFormatted}</span>
              <span aria-hidden="true">·</span>
              <span>
                Phase {dayPlan.phase} (Target {dayPhase.targetBand})
              </span>
              {dayPlan.day === detectedDay && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-emerald-700">Today</span>
                </>
              )}
              {completion.completedAt ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-emerald-700">Full Session Completed</span>
                </>
              ) : completion.busyModeCompletedAt ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-amber-700">Kept Alive (Busy Mode)</span>
                </>
              ) : null}
            </div>
            <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900">
              {dayPlan.topic}
            </h1>
            <p className="mt-1 text-sm text-slate-600">{dayPlan.objective}</p>
          </div>

          <div className="flex flex-col items-end gap-2 shrink-0">
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => onChangeMode('full')}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  mode === 'full'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Full Session (2h)
              </button>
              <button
                type="button"
                onClick={() => onChangeMode('busy')}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  mode === 'busy'
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Busy Mode (30m)
              </button>
            </div>

            <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700">
              <Clock className="h-3.5 w-3.5 text-slate-500" />
              <span className="font-mono-tabular">
                {mode === 'busy' ? '30 min express' : `${dayPlan.totalMinutes} min / 120m cap`}
              </span>
            </div>
          </div>
        </div>

        {mode === 'busy' ? (
          <BusyModePanel
            key={dayPlan.day}
            dayPlan={dayPlan}
            completion={completion}
            notebook={notebook}
            onCompleteBusyMode={onCompleteBusyMode}
            onSwitchToFullSession={() => onChangeMode('full')}
            onLaunchSpeakingLab={(promptText) => onLaunchSkill('speaking', dayPlan.day, promptText)}
            onRecordAttempt={onRecordAttempt}
            onSaveToNotebook={onSaveToNotebook}
            onUpdateNotebookStatus={onUpdateNotebookStatus}
            isSavedTerm={isSavedTerm}
          />
        ) : (
          <div className="mt-6 space-y-6">
            {/* Today's Lesson & Skill Focus Introduction */}
            <div className="rounded-xl border border-blue-200/80 bg-blue-50/40 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-blue-800">
                  <Compass className="h-4 w-4 text-blue-700" />
                  <span>Today’s Lesson & Skill Focus</span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {dayPlan.coreFocusTags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded border border-blue-200 bg-white px-2 py-0.5 text-[11px] font-medium text-blue-800"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              <p className="mt-2.5 text-sm leading-relaxed text-slate-700">
                {getSessionOverviewCopy(dayPlan, dayPhase.targetBand)}
              </p>

              <div className="mt-4 grid grid-cols-1 gap-3.5 md:grid-cols-2">
                {dayPlan.blocks.map((block, index) => {
                  const { label, Icon, accentClass } = getSkillMeta(block.skill);
                  return (
                    <div
                      key={`intro-${block.id}`}
                      className="rounded-lg border border-slate-200 bg-white p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${accentClass}`}>
                          <Icon className="h-3.5 w-3.5" />
                          <span>
                            Block {index + 1} · {label}
                          </span>
                        </span>
                        <span className="font-mono-tabular text-xs font-medium text-slate-500">
                          {block.minutes} min
                        </span>
                      </div>
                      <div className="mt-1.5 text-sm font-semibold text-slate-900">
                        {block.subType}
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                        {getSkillCoachingNote(block.skill, dayPlan.phase, dayPlan.topic)}
                      </p>
                    </div>
                  );
                })}
              </div>

              <p className="mt-3.5 border-t border-blue-100 pt-3 text-xs leading-relaxed text-slate-600">
                <span className="font-semibold text-slate-800">Phase {dayPlan.phase} Goal: </span>
                {dayPhase.focusSummary}
              </p>
            </div>

            {completion.busyModeCompletedAt && !completion.completedAt && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
                Day {dayPlan.day} is already <span className="font-semibold">Kept Alive (Busy Mode)</span>. Complete both
                blocks below whenever you have time to log the full 2-hour session.
              </div>
            )}

            {/* Two-Block Daily Schedule */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
                  Study Blocks
                </h2>
                <span className="font-mono-tabular text-xs text-slate-500">
                  {completion.completedBlockIds.length} / {dayPlan.blocks.length} completed
                </span>
              </div>

              {dayPlan.blocks.map((block) => {
                const isDone = completion.completedBlockIds.includes(block.id);
                return (
                  <div
                    key={block.id}
                    className={`rounded-lg border p-4 transition-colors ${
                      isDone ? 'border-emerald-200 bg-emerald-50/40' : 'border-slate-200 bg-slate-50/50'
                    }`}
                  >
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                      <div className="flex items-start gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            onToggleBlock(dayPlan.day, block.id, block.minutes, dayPlan.blocks.length)
                          }
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                            isDone
                              ? 'border-emerald-600 bg-emerald-600 text-white'
                              : 'border-slate-300 bg-white text-transparent hover:border-blue-600'
                          }`}
                          aria-label={`Mark ${block.taskTitle} as ${isDone ? 'incomplete' : 'complete'}`}
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                        <div>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                            <span className="font-mono-tabular font-semibold text-slate-700">
                              {block.label}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="capitalize">
                              {block.skill === 'review' ? 'Notebook Recall' : block.skill}
                            </span>
                            {isDone && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-medium text-emerald-700">Completed</span>
                              </>
                            )}
                          </div>
                          <h3 className="mt-1 text-base font-semibold text-slate-900">
                            {block.taskTitle}
                          </h3>
                          <p className="mt-1 text-sm leading-relaxed text-slate-600">
                            {block.taskDetail}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onLaunchSkill(block.skill, dayPlan.day)}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 transition-colors hover:border-blue-700 hover:text-blue-700 whitespace-nowrap"
                      >
                        <span>
                          {block.skill === 'review'
                            ? 'Open Notebook Quiz'
                            : `Open ${block.skill.charAt(0).toUpperCase() + block.skill.slice(1)} Lab`}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
