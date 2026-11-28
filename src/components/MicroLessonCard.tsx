import React, { useState } from 'react';
import { BookOpenCheck, ChevronDown, ChevronUp, GraduationCap, Volume2 } from 'lucide-react';
import { MicroLesson, PronunciationDeliveryCoach } from '../types';
import { speakEnglishAtRate } from '../utils/examinerSpeech';

interface MicroLessonCardProps {
  lesson?: MicroLesson;
  pronunciationCoach?: PronunciationDeliveryCoach;
  compact?: boolean;
  speedRate?: 1.0 | 0.75;
  onChangeSpeedRate?: (rate: 1.0 | 0.75) => void;
  enableAudioExamples?: boolean;
}

export const MicroLessonCard: React.FC<MicroLessonCardProps> = ({
  lesson,
  pronunciationCoach,
  compact = false,
  speedRate: controlledSpeed,
  onChangeSpeedRate,
  enableAudioExamples = false,
}) => {
  const [expanded, setExpanded] = useState(true);
  const [internalSpeed, setInternalSpeed] = useState<1.0 | 0.75>(1.0);
  const activeSpeed = controlledSpeed ?? internalSpeed;

  const setSpeed = (next: 1.0 | 0.75) => {
    if (onChangeSpeedRate) {
      onChangeSpeedRate(next);
    } else {
      setInternalSpeed(next);
    }
  };

  if (!lesson && !pronunciationCoach) return null;

  return (
    <section className="rounded-xl border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-3.5">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="flex flex-1 flex-wrap items-center gap-2 text-left"
        >
          <GraduationCap className="h-4 w-4 shrink-0 text-blue-700" />
          <span className="text-xs font-bold text-slate-900">
            Targeted Micro-Lesson & Rule Expansion
          </span>
          {lesson?.weaknessTargeted && (
            <>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="text-xs font-medium text-blue-700">{lesson.weaknessTargeted}</span>
            </>
          )}
        </button>

        <div className="flex items-center gap-2">
          {(enableAudioExamples || pronunciationCoach) && (
            <div className="flex items-center rounded-md border border-slate-200 bg-slate-50 p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setSpeed(1.0)}
                className={`rounded px-2 py-0.5 font-mono-tabular font-semibold transition-colors ${
                  activeSpeed === 1.0 ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                1.0x Normal
              </button>
              <button
                type="button"
                onClick={() => setSpeed(0.75)}
                className={`rounded px-2 py-0.5 font-mono-tabular font-semibold transition-colors ${
                  activeSpeed === 0.75 ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                0.75x Slow
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900"
          >
            <span>{expanded ? 'Collapse' : 'Expand'}</span>
            {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {expanded && (
        <div className={compact ? 'space-y-4 p-4' : 'space-y-5 p-5'}>
          {lesson && (
            <div className="space-y-3">
              <div>
                <h4 className="text-sm font-bold text-slate-900">{lesson.title}</h4>
                <p className="mt-1 text-xs leading-relaxed text-slate-700">{lesson.ruleExplanation}</p>
              </div>

              {Array.isArray(lesson.examples) && lesson.examples.length > 0 && (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {lesson.examples.slice(0, 2).map((ex, idx) => (
                    <div key={idx} className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-800">{ex.label}</span>
                        {enableAudioExamples && ex.strongOrFix && (
                          <button
                            type="button"
                            onClick={() => speakEnglishAtRate(ex.strongOrFix, activeSpeed)}
                            className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:border-blue-700 hover:text-blue-700"
                          >
                            <Volume2 className="h-3 w-3" />
                            <span>Hear Fix ({activeSpeed}x)</span>
                          </button>
                        )}
                      </div>
                      <div className="text-slate-500 line-through">{ex.weakOrTrap}</div>
                      <div className="font-medium text-emerald-800">{ex.strongOrFix}</div>
                    </div>
                  ))}
                </div>
              )}

              {lesson.quickCheckTip && (
                <div className="flex items-start gap-2 rounded-lg border border-blue-200 bg-blue-50/50 px-3 py-2 text-xs text-blue-950">
                  <BookOpenCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-700" />
                  <span>
                    <strong className="font-semibold">Next-Attempt Rule: </strong>
                    {lesson.quickCheckTip}
                  </span>
                </div>
              )}
            </div>
          )}

          {pronunciationCoach && (
            <div className="space-y-3 border-t border-slate-100 pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-xs font-bold text-slate-900">
                  Pronunciation & Delivery Rule Card · {pronunciationCoach.phoneticFocus}
                </h4>
                <span className="font-mono-tabular text-[11px] text-slate-500">
                  Speed: {activeSpeed}x
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 text-xs">
                <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
                  <div className="font-semibold text-slate-800">
                    When to Pronounce Clearly vs. Link / Elide (Nối âm & Lướt âm)
                  </div>
                  <p className="mt-1 leading-relaxed text-slate-700">
                    {pronunciationCoach.pronounceVsElideRule}
                  </p>
                </div>

                <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
                  <div className="font-semibold text-slate-800">
                    Sentence Stress & Intonation Pattern
                  </div>
                  <p className="mt-1 leading-relaxed text-slate-700">
                    {pronunciationCoach.intonationPattern}
                  </p>
                </div>
              </div>

              {Array.isArray(pronunciationCoach.practiceSentences) &&
                pronunciationCoach.practiceSentences.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-[11px] font-semibold text-slate-600">
                      Shadowing Drill Sentences (Click to Hear & Repeat):
                    </div>
                    {pronunciationCoach.practiceSentences.map((item, idx) => (
                      <div
                        key={idx}
                        className="flex flex-col justify-between gap-2 rounded-lg border border-slate-200 bg-white p-3 sm:flex-row sm:items-center"
                      >
                        <div className="space-y-0.5 text-xs">
                          <div className="font-serif-passage text-sm font-medium text-slate-900">
                            “{item.sentence}”
                          </div>
                          <div className="text-[11px] text-slate-500">{item.focusNote}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => speakEnglishAtRate(item.sentence, activeSpeed)}
                          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-[11px] font-semibold text-slate-800 hover:border-blue-700 hover:text-blue-700 whitespace-nowrap"
                        >
                          <Volume2 className="h-3.5 w-3.5 text-blue-700" />
                          <span>Hear Correct Pronunciation ({activeSpeed}x)</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
