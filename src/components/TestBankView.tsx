import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Headphones,
  Mic,
  PenTool,
  Trophy,
} from 'lucide-react';
import {
  CAMBRIDGE_EDITIONS,
  CAMBRIDGE_TEST_BANK,
  CambridgeEditionId,
  CambridgeTestItem,
  buildLaunchContextFromTest,
} from '../data/testBank';
import { AttemptRecord, TestBankLaunchContext } from '../types';

interface TestBankViewProps {
  attempts: AttemptRecord[];
  onLaunchTestModule: (context: TestBankLaunchContext) => void;
}

export const TestBankView: React.FC<TestBankViewProps> = ({
  attempts,
  onLaunchTestModule,
}) => {
  const [edition, setEdition] = useState<CambridgeEditionId>('cam20');

  const latestScoreByModule = useMemo(() => {
    const map = new Map<string, AttemptRecord>();
    attempts.forEach((att) => {
      if (att.testBankKey && !map.has(att.testBankKey)) {
        map.set(att.testBankKey, att);
      }
    });
    return map;
  }, [attempts]);

  const totalModules = CAMBRIDGE_TEST_BANK.length * 4;
  const testedModulesCount = useMemo(() => {
    const unique = new Set(attempts.map((a) => a.testBankKey).filter(Boolean));
    return unique.size;
  }, [attempts]);

  const activeEdition = CAMBRIDGE_EDITIONS.find((e) => e.id === edition) || CAMBRIDGE_EDITIONS[0];
  const testsInEdition = CAMBRIDGE_TEST_BANK.filter((t) => t.edition === edition);

  const launch = (test: CambridgeTestItem, skill: 'listening' | 'reading' | 'writing' | 'speaking') => {
    onLaunchTestModule(buildLaunchContextFromTest(test, skill));
  };

  return (
    <div className="space-y-6">
      {/* Header & Edition Tabs */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 md:p-8">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-5 md:flex-row md:items-end">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
              <span className="font-semibold text-blue-700">Cambridge Academic Series 18 – 20</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">
                {testedModulesCount} / {totalModules} modules tested
              </span>
            </div>
            <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900">
              IELTS Practice Test Bank
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-slate-600">
              Official-format Academic practice tests modeled on the newest Cambridge IELTS editions (20, 19 & 18) with instant AI grading, Band score tracking, and Notebook harvesting.
            </p>
          </div>

          {/* Edition Selector */}
          <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1 shrink-0">
            {CAMBRIDGE_EDITIONS.map((ed) => (
              <button
                key={ed.id}
                type="button"
                onClick={() => setEdition(ed.id)}
                className={`rounded-md px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  edition === ed.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {ed.label.replace('Cambridge IELTS ', 'Cam ')} ({ed.year})
              </button>
            ))}
          </div>
        </div>

        {/* Active Edition Banner */}
        <div className="mt-5 flex flex-col justify-between gap-3 rounded-lg border border-blue-200/80 bg-blue-50/40 p-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-slate-900">{activeEdition.label}</span>
              <span className="rounded border border-blue-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-blue-800">
                {activeEdition.badge}
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">{activeEdition.description}</p>
          </div>
          <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs shrink-0">
            <Trophy className="h-4 w-4 text-amber-600" />
            <span className="font-semibold text-slate-800">4 Full Tests · 16 Modules</span>
          </div>
        </div>
      </section>

      {/* Tests List */}
      <div className="space-y-5">
        {testsInEdition.map((test) => {
          const modules: {
            skill: 'listening' | 'reading' | 'writing' | 'speaking';
            label: string;
            title: string;
            meta: string;
            duration: string;
            Icon: React.FC<{ className?: string }>;
            accent: string;
          }[] = [
            {
              skill: 'listening',
              label: 'Listening',
              title: test.listening.title,
              meta: test.listening.questionTypes,
              duration: `${test.listening.durationMin}m`,
              Icon: Headphones,
              accent: 'text-amber-700',
            },
            {
              skill: 'reading',
              label: 'Reading',
              title: test.reading.title,
              meta: test.reading.questionTypes,
              duration: `${test.reading.durationMin}m`,
              Icon: BookOpen,
              accent: 'text-emerald-700',
            },
            {
              skill: 'writing',
              label: 'Writing (Task 1 & 2)',
              title: test.writing.task2.title,
              meta: test.writing.summary,
              duration: '60m',
              Icon: PenTool,
              accent: 'text-indigo-700',
            },
            {
              skill: 'speaking',
              label: 'Speaking (Parts 1–3)',
              title: test.speaking.part1Topic,
              meta: test.speaking.summary,
              duration: '15m',
              Icon: Mic,
              accent: 'text-blue-700',
            },
          ];

          return (
            <section key={test.id} className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
                    <span className="font-semibold text-blue-700">{test.editionLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{test.difficultyLabel}</span>
                  </div>
                  <h2 className="mt-1 text-lg font-bold text-slate-900">{test.title}</h2>
                  <p className="mt-0.5 text-xs text-slate-600">{test.theme}</p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                {modules.map((mod) => {
                  const moduleKey = `${test.id}-${mod.skill}`;
                  const attempt = latestScoreByModule.get(moduleKey);
                  const Icon = mod.Icon;

                  return (
                    <div
                      key={moduleKey}
                      className={`flex flex-col justify-between gap-3 rounded-lg border p-4 transition-colors ${
                        attempt
                          ? 'border-emerald-200 bg-emerald-50/30'
                          : 'border-slate-200 bg-slate-50/50'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${mod.accent}`}>
                            <Icon className="h-3.5 w-3.5" />
                            <span>{mod.label}</span>
                          </span>
                          <div className="flex items-center gap-2">
                            {attempt && (
                              <span className="inline-flex items-center gap-1 rounded border border-emerald-200 bg-emerald-100 px-2 py-0.5 font-mono-tabular text-[11px] font-semibold text-emerald-800">
                                <CheckCircle2 className="h-3 w-3" />
                                Band {attempt.estimatedBand.toFixed(1)}
                              </span>
                            )}
                            <span className="font-mono-tabular text-xs font-medium text-slate-500">
                              {mod.duration}
                            </span>
                          </div>
                        </div>
                        <h3 className="mt-1.5 text-sm font-semibold text-slate-900">{mod.title}</h3>
                        <p className="mt-1 text-xs leading-relaxed text-slate-600">{mod.meta}</p>
                      </div>

                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => launch(test, mod.skill)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:border-blue-700 hover:text-blue-700 whitespace-nowrap"
                        >
                          <span>{attempt ? 'Retake Module' : 'Start Test'}</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
};
