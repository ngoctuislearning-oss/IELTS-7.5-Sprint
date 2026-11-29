import React, { useState } from 'react';
import { Clock, Flame } from 'lucide-react';
import {
  CURRICULUM_DAYS,
  PHASES,
  SPRINT_END_ISO,
  SPRINT_START_ISO,
  detectTodaySprintDay,
  formatReadableDate,
  getPhaseForDay,
} from '../data/curriculum';
import { getQuoteForDay } from '../data/quotes';
import {
  AttemptRecord,
  DayCompletion,
  NotebookEntry,
  PhaseNumber,
  StreakState,
} from '../types';

interface DashboardViewProps {
  selectedDay: number;
  onSelectDay: (day: number) => void;
  onOpenSession: (mode: 'full' | 'busy', day: number) => void;
  completedDays: Record<number, DayCompletion>;
  attempts: AttemptRecord[];
  notebook: NotebookEntry[];
  streak: StreakState;
  activeToday: boolean;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  selectedDay,
  onSelectDay,
  onOpenSession,
  completedDays,
  attempts,
  notebook,
  streak,
  activeToday,
}) => {
  const { detectedDay, status, localDateISO } = detectTodaySprintDay();
  const [phaseFilter, setPhaseFilter] = useState<PhaseNumber>(getPhaseForDay(selectedDay).phase);

  const dayPlan = CURRICULUM_DAYS[selectedDay - 1] || CURRICULUM_DAYS[0];
  const dailyQuote = getQuoteForDay(dayPlan.day);
  const todayFormatted = formatReadableDate(localDateISO);
  const sprintStartFormatted = formatReadableDate(SPRINT_START_ISO);
  const sprintEndFormatted = formatReadableDate(SPRINT_END_ISO);
  const sprintRangeLabel = `${sprintStartFormatted} – ${sprintEndFormatted}`;

  const totalDaysCompleted = Object.values(completedDays).filter((d) => Boolean(d.completedAt)).length;
  const totalBusyOnlyDays = Object.values(completedDays).filter(
    (d) => !d.completedAt && Boolean(d.busyModeCompletedAt)
  ).length;
  const progressPercent = Math.round(((totalDaysCompleted + totalBusyOnlyDays) / 90) * 100);

  const skillAverages = (['speaking', 'writing', 'reading', 'listening'] as const).map((skill) => {
    const filtered = attempts.filter((a) => a.skill === skill);
    if (filtered.length === 0) return { skill, avg: null, count: 0 };
    const avg = filtered.reduce((acc, item) => acc + item.estimatedBand, 0) / filtered.length;
    return { skill, avg: Number(avg.toFixed(1)), count: filtered.length };
  });

  const overallBandEstimate = (() => {
    const valid = skillAverages.filter((s) => s.avg !== null).map((s) => s.avg as number);
    if (valid.length === 0) return null;
    const raw = valid.reduce((a, b) => a + b, 0) / valid.length;
    return (Math.round(raw * 2) / 2).toFixed(1);
  })();

  const filteredPhaseDays = CURRICULUM_DAYS.filter((d) => d.phase === phaseFilter);
  const activePhaseInfo = PHASES.find((p) => p.phase === phaseFilter) || PHASES[0];

  return (
    <div className="space-y-8">
      {/* Hero Summary Row */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 md:p-8">
        <div className="space-y-5">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
              <span>{sprintRangeLabel}</span>
              <span aria-hidden="true">·</span>
              <span>Max 2 Hours / Day</span>
              <span aria-hidden="true">·</span>
              <span>Band 5.0 to 7.5 Curriculum</span>
            </div>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 md:text-3xl text-balance">
              Hey Too, you’re here! ✨
            </h1>
            <p className="mt-1.5 text-sm text-slate-600 md:text-base">
              {status === 'before_start' ? (
                dayPlan.day !== 1 ? (
                  <>
                    Today is {todayFormatted} (testing & prep) — Day 1 officially starts{' '}
                    <span className="font-semibold text-slate-900">{sprintStartFormatted}</span> · Previewing Day{' '}
                    {dayPlan.day} ({dayPlan.dateFormatted}).
                  </>
                ) : (
                  <>
                    Today is {todayFormatted} (testing & prep) — Day 1 of your 90-day IELTS glow-up officially starts{' '}
                    <span className="font-semibold text-slate-900">{sprintStartFormatted}</span>.
                  </>
                )
              ) : status === 'completed' ? (
                <>
                  Today is {todayFormatted} — 90-day sprint window completed ({sprintRangeLabel}) · Viewing Day{' '}
                  {dayPlan.day} ({dayPlan.dateFormatted}).
                </>
              ) : dayPlan.day === detectedDay ? (
                <>
                  Today is {todayFormatted} — officially Day {dayPlan.day} of your 90-day IELTS glow-up.
                </>
              ) : (
                <>
                  Today is {todayFormatted} (Sprint Day {detectedDay}) · Viewing Day {dayPlan.day} (
                  {dayPlan.dateFormatted}).
                </>
              )}
            </p>

            {/* Daily Aspirational Quote */}
            <blockquote className="mt-4 max-w-3xl rounded-lg border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm leading-relaxed text-slate-700">
              <p className="font-serif-passage italic text-slate-800">“{dailyQuote.text}”</p>
              <cite className="mt-1.5 block not-italic text-xs font-semibold text-slate-500">
                — {dailyQuote.author}
              </cite>
            </blockquote>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onOpenSession('full', dayPlan.day)}
              className="inline-flex items-center gap-2 rounded-lg border border-blue-700 bg-blue-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-800 whitespace-nowrap"
            >
              <Clock className="h-4 w-4 shrink-0" />
              <span>Full Session (2h)</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenSession('busy', dayPlan.day)}
              className="inline-flex items-center gap-2 rounded-lg border border-amber-600 bg-amber-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-amber-700 whitespace-nowrap"
            >
              <Flame className="h-4 w-4 shrink-0" />
              <span>Busy Mode (30m)</span>
            </button>
          </div>
        </div>

        {/* Overall Progress Bar + 4 Skill Metrics */}
        <div className="mt-6 border-t border-slate-100 pt-6">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium text-slate-700">
              Overall Sprint Completion:{' '}
              <span className="font-mono-tabular font-semibold text-slate-900">
                {totalDaysCompleted} / 90 days
              </span>
              {totalBusyOnlyDays > 0 && (
                <span className="ml-2 font-mono-tabular text-xs font-medium text-amber-700">
                  (+{totalBusyOnlyDays} kept alive via Busy Mode)
                </span>
              )}
              <span className="ml-3 font-mono-tabular text-xs text-slate-500">
                · Best Streak: {streak.longestStreak} {streak.longestStreak === 1 ? 'Day' : 'Days'}
                {activeToday ? ' · Active Today' : ''}
              </span>
            </span>
            <span className="font-mono-tabular text-sm font-semibold text-blue-700">{progressPercent}%</span>
          </div>
          <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-blue-700 transition-all duration-300"
              style={{ width: `${Math.max(progressPercent, totalDaysCompleted + totalBusyOnlyDays > 0 ? 2 : 0)}%` }}
            />
          </div>

          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            <div className="border-r border-slate-100 pr-4 last:border-r-0">
              <div className="text-xs text-slate-500">Est. Overall</div>
              <div className="mt-1 font-mono-tabular text-xl font-semibold text-slate-900">
                {overallBandEstimate ?? '—'}
              </div>
              <div className="text-xs text-slate-400">Target 7.5</div>
            </div>
            {skillAverages.map((item) => (
              <div key={item.skill} className="border-r border-slate-100 pr-4 last:border-r-0">
                <div className="text-xs capitalize text-slate-500">{item.skill}</div>
                <div className="mt-1 font-mono-tabular text-xl font-semibold text-slate-900">
                  {item.avg !== null ? item.avg.toFixed(1) : '—'}
                </div>
                <div className="text-xs text-slate-400 tabular-nums">
                  {item.count} {item.count === 1 ? 'attempt' : 'attempts'}
                </div>
              </div>
            ))}
            <div>
              <div className="text-xs text-slate-500">Notebook</div>
              <div className="mt-1 font-mono-tabular text-xl font-semibold text-slate-900">
                {notebook.length}
              </div>
              <div className="text-xs text-slate-400 tabular-nums">
                {notebook.filter((n) => n.status === 'needs_review').length} to review
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 90-Day Roadmap Navigator */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 md:p-8">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-5 md:flex-row md:items-end">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">90-Day Roadmap</h2>
            <p className="mt-1 text-xs text-slate-500">
              Select any day from {sprintStartFormatted} to {sprintEndFormatted}, then launch Full Session or Busy Mode above.
            </p>
          </div>

          {/* Phase Selector Tabs */}
          <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1 md:w-auto">
            {PHASES.map((p) => (
              <button
                key={p.phase}
                type="button"
                onClick={() => setPhaseFilter(p.phase)}
                className={`rounded-md px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  phaseFilter === p.phase
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Phase {p.phase} ({p.dayStart}–{p.dayEnd})
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 flex flex-col justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 md:flex-row md:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
              <span>{activePhaseInfo.dateRange}</span>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-blue-700">Target {activePhaseInfo.targetBand}</span>
            </div>
            <div className="mt-1 text-sm font-semibold text-slate-900">{activePhaseInfo.title}</div>
            <p className="mt-1 max-w-3xl text-xs leading-relaxed text-slate-600">{activePhaseInfo.focusSummary}</p>
          </div>

          <div className="shrink-0 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs">
            <div className="text-slate-500">Currently Selected</div>
            <div className="mt-0.5 font-semibold text-slate-900">
              Day {dayPlan.day} · {dayPlan.dateFormatted}
            </div>
            <div className="mt-0.5 text-slate-600">{dayPlan.topic}</div>
          </div>
        </div>

        {/* 30-Day Grid for Active Phase */}
        <div className="mt-4 grid grid-cols-5 gap-2 sm:grid-cols-6 md:grid-cols-10">
          {filteredPhaseDays.map((d) => {
            const isSelected = d.day === selectedDay;
            const isToday = d.day === detectedDay;
            const dayStatus = completedDays[d.day];
            const isDone = Boolean(dayStatus?.completedAt);
            const isBusyAlive = !isDone && Boolean(dayStatus?.busyModeCompletedAt);
            return (
              <button
                key={d.day}
                type="button"
                onClick={() => onSelectDay(d.day)}
                title={`Day ${d.day} (${d.dateFormatted}) — ${d.topic}`}
                className={`relative flex flex-col items-center justify-center rounded-lg border px-2 py-2.5 text-center transition-colors ${
                  isSelected
                    ? 'border-blue-700 bg-blue-700 text-white'
                    : isDone
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-900 hover:border-emerald-400'
                      : isBusyAlive
                        ? 'border-amber-200 bg-amber-50 text-amber-900 hover:border-amber-400'
                        : isToday
                          ? 'border-blue-400 bg-blue-50 text-blue-900 hover:border-blue-600'
                          : 'border-slate-200 bg-white text-slate-800 hover:border-slate-400'
                }`}
              >
                <span className="font-mono-tabular text-xs font-semibold">D{d.day}</span>
                <span
                  className={`mt-0.5 text-[10px] leading-none ${
                    isSelected
                      ? 'text-blue-100'
                      : isDone
                        ? 'text-emerald-700'
                        : isBusyAlive
                          ? 'text-amber-700'
                          : d.isReviewDay
                            ? 'text-amber-700'
                            : 'text-slate-400'
                  }`}
                >
                  {isDone
                    ? 'Done'
                    : isBusyAlive
                      ? 'Alive'
                      : d.isReviewDay
                        ? 'Review'
                        : d.blocks[0]?.skill === 'speaking'
                          ? 'Sp/Rd'
                          : 'Wr/Ls'}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-slate-100 pt-4 text-xs text-slate-500">
          <span>Sp/Rd = Speaking & Reading</span>
          <span aria-hidden="true">·</span>
          <span>Wr/Ls = Writing & Listening</span>
          <span aria-hidden="true">·</span>
          <span>Every 7th Day = Review & Quiz</span>
        </div>
      </section>
    </div>
  );
};
