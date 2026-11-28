import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Compass, Volume2 } from 'lucide-react';
import { TaskBlueprint } from '../data/taskBlueprints';
import { speakEnglishAtRate } from '../utils/examinerSpeech';

interface TaskBlueprintDrawerProps {
  blueprint: TaskBlueprint;
  defaultExpanded?: boolean;
  enableAudioToolkit?: boolean;
}

export const TaskBlueprintDrawer: React.FC<TaskBlueprintDrawerProps> = ({
  blueprint,
  defaultExpanded = false,
  enableAudioToolkit = false,
}) => {
  const [expanded, setExpanded] = useState(defaultExpanded);

  return (
    <section className="rounded-xl border border-slate-200 bg-white">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        className="flex w-full flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors hover:bg-slate-50/70"
      >
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <Compass className="h-4 w-4 shrink-0 text-blue-700" />
          <span className="font-bold text-slate-900">Task Blueprint & How to Start</span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span className="font-medium text-blue-700">{blueprint.taskTypeId}</span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span className="font-mono-tabular text-slate-500">{blueprint.timingTarget}</span>
        </div>

        <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 whitespace-nowrap shrink-0">
          <span>{expanded ? 'Hide Guide' : 'Show Strategy'}</span>
          {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </span>
      </button>

      {expanded && (
        <div className="grid grid-cols-1 gap-5 border-t border-slate-100 px-5 py-4 md:grid-cols-12">
          {/* Where to Start: 3-Step Execution Plan */}
          <div className="space-y-2.5 md:col-span-6">
            <div className="text-xs font-semibold text-slate-900">
              Where to Start (3-Step Execution Plan)
            </div>
            <ol className="space-y-2 text-xs leading-relaxed text-slate-700">
              {blueprint.whereToStart.map((step, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <span className="font-mono-tabular text-[11px] font-bold text-blue-700">
                    0{idx + 1}.
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>

          {/* Band 7.5+ Toolkit & Trap Warning */}
          <div className="space-y-3 border-t border-slate-100 pt-4 md:col-span-6 md:border-l md:border-t-0 md:pl-5 md:pt-0">
            <div>
              <div className="text-xs font-semibold text-slate-900">Band 7.5+ Toolkit</div>
              <ul className="mt-2 space-y-1.5 text-xs text-slate-700">
                {blueprint.band75Toolkit.expressions.map((expr, idx) => (
                  <li key={idx} className="flex items-start justify-between gap-2">
                    <span>• {expr}</span>
                    {enableAudioToolkit && (
                      <button
                        type="button"
                        onClick={() => speakEnglishAtRate(expr.replace(/\[.*?\]|\.\.\./g, ''), 0.96)}
                        className="shrink-0 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-blue-700"
                        aria-label={`Listen to phrase: ${expr}`}
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs leading-relaxed text-amber-950">
              <span className="font-semibold">Examiner Trap Alert: </span>
              {blueprint.band75Toolkit.trapWarning}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
