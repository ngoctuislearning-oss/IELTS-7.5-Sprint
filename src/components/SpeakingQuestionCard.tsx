import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  BookmarkPlus,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Loader2,
  Mic,
  Play,
  RotateCcw,
  Square,
  Timer,
  Volume2,
} from 'lucide-react';
import { formatSpeakingSeconds, RecordedAudioItem } from '../hooks/useSpeakingRecorder';
import { NotebookEntry, SpeakingEvaluation } from '../types';
import { speakEnglishAtRate } from '../utils/examinerSpeech';
import { MicroLessonCard } from './MicroLessonCard';

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result;
      if (typeof result === 'string') {
        const commaIdx = result.indexOf(',');
        resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
      } else {
        reject(new Error('Failed to encode recorded audio.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read recorded audio.'));
    reader.readAsDataURL(blob);
  });
}

export function normalizeSpeakingEvaluationPayload(result: SpeakingEvaluation): SpeakingEvaluation {
  return {
    transcript: String(result.transcript || ''),
    pronunciation: {
      summary: String(result.pronunciation?.summary || ''),
      intonationAndStress: String(result.pronunciation?.intonationAndStress || ''),
      issues: (Array.isArray(result.pronunciation?.issues) ? result.pronunciation.issues : []).filter(Boolean),
    },
    scores: {
      overall: Number(result.scores?.overall ?? 5.5),
      fluencyCoherence: Number(result.scores?.fluencyCoherence ?? 5.5),
      lexicalResource: Number(result.scores?.lexicalResource ?? 5.5),
      grammaticalRange: Number(result.scores?.grammaticalRange ?? 5.5),
      pronunciation: Number(result.scores?.pronunciation ?? 5.5),
    },
    criteriaFeedback: {
      fluency: String(result.criteriaFeedback?.fluency || ''),
      lexical: String(result.criteriaFeedback?.lexical || ''),
      grammar: String(result.criteriaFeedback?.grammar || ''),
      pronunciation: String(result.criteriaFeedback?.pronunciation || ''),
    },
    enhancedVersion: {
      text: String(result.enhancedVersion?.text || ''),
      highlights: (Array.isArray(result.enhancedVersion?.highlights) ? result.enhancedVersion.highlights : [])
        .filter(Boolean)
        .map((hl) => ({
          original: String(hl.original ?? ''),
          upgraded: String(hl.upgraded ?? ''),
          reason: String(hl.reason ?? ''),
          ipa: String(hl.ipa ?? ''),
          synonyms: Array.isArray(hl.synonyms)
            ? hl.synonyms.map((s) => String(s))
            : typeof hl.synonyms === 'string'
              ? String(hl.synonyms)
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean)
              : [],
          example: String(hl.example ?? ''),
        })),
    },
    microLesson: result.microLesson
      ? {
          title: String(result.microLesson.title || 'Targeted Coaching Rule'),
          weaknessTargeted: String(result.microLesson.weaknessTargeted || 'Accuracy & Fluency'),
          ruleExplanation: String(result.microLesson.ruleExplanation || ''),
          examples: Array.isArray(result.microLesson.examples)
            ? result.microLesson.examples.map((ex) => ({
                label: String(ex.label || 'Example'),
                weakOrTrap: String(ex.weakOrTrap || ''),
                strongOrFix: String(ex.strongOrFix || ''),
              }))
            : [],
          quickCheckTip: String(result.microLesson.quickCheckTip || ''),
        }
      : undefined,
    pronunciationCoach: result.pronunciationCoach
      ? {
          phoneticFocus: String(result.pronunciationCoach.phoneticFocus || 'Connected Speech'),
          pronounceVsElideRule: String(result.pronunciationCoach.pronounceVsElideRule || ''),
          intonationPattern: String(result.pronunciationCoach.intonationPattern || ''),
          practiceSentences: Array.isArray(result.pronunciationCoach.practiceSentences)
            ? result.pronunciationCoach.practiceSentences.map((p) => ({
                sentence: String(p.sentence || ''),
                focusNote: String(p.focusNote || ''),
              }))
            : [],
        }
      : undefined,
  };
}

function roundHalfBand(val: number): number {
  return Math.round(val * 2) / 2;
}

export interface AggregateSpeakingScores {
  count: number;
  overall: number;
  fluencyCoherence: number;
  lexicalResource: number;
  grammaticalRange: number;
  pronunciation: number;
}

export function computeAggregateSpeakingScores(
  evaluations: (SpeakingEvaluation | null | undefined)[]
): AggregateSpeakingScores | null {
  const valid = evaluations.filter((e): e is SpeakingEvaluation => Boolean(e && e.scores));
  if (valid.length === 0) return null;

  const avg = (picker: (e: SpeakingEvaluation) => number) =>
    roundHalfBand(valid.reduce((sum, item) => sum + Number(picker(item) || 0), 0) / valid.length);

  const fluencyCoherence = avg((e) => e.scores.fluencyCoherence);
  const lexicalResource = avg((e) => e.scores.lexicalResource);
  const grammaticalRange = avg((e) => e.scores.grammaticalRange);
  const pronunciation = avg((e) => e.scores.pronunciation);
  const overall = roundHalfBand((fluencyCoherence + lexicalResource + grammaticalRange + pronunciation) / 4);

  return {
    count: valid.length,
    overall,
    fluencyCoherence,
    lexicalResource,
    grammaticalRange,
    pronunciation,
  };
}

interface SpeakingQuestionCardProps {
  badgeLabel: string;
  questionText: string;
  cueBullets?: string[];
  part: 1 | 2 | 3;
  timeLimitSeconds: number;
  audio?: RecordedAudioItem;
  isRecordingThis: boolean;
  isRecordingOther: boolean;
  elapsedSeconds: number;
  micLevel: number;
  recordError?: string;
  limitNotice?: string;
  evaluation: SpeakingEvaluation | null;
  isEvaluating: boolean;
  evalStage?: string | null;
  streamingTranscript?: string | null;
  evalError?: string | null;
  lessonContext: string;
  notebookTag: string;
  showPrepTimer?: boolean;
  prepRemaining?: number | null;
  examListeningMode?: boolean;
  isSpeakingQuestion?: boolean;
  onSpeakQuestion?: () => void;
  onStartPrepTimer?: () => void;
  onStartRecord: () => void;
  onStopRecord: () => void;
  onAnalyze: () => void;
  onSaveToNotebook: (entry: Omit<NotebookEntry, 'id' | 'status' | 'createdAt'>) => void;
  isSavedTerm: (term: string) => boolean;
}



export const SpeakingQuestionCard: React.FC<SpeakingQuestionCardProps> = ({
  badgeLabel,
  questionText,
  cueBullets,
  part,
  timeLimitSeconds,
  audio,
  isRecordingThis,
  isRecordingOther,
  elapsedSeconds,
  micLevel,
  recordError,
  limitNotice,
  evaluation,
  isEvaluating,
  evalStage,
  streamingTranscript,
  evalError,
  lessonContext,
  notebookTag,
  showPrepTimer,
  prepRemaining,
  examListeningMode = false,
  isSpeakingQuestion = false,
  onSpeakQuestion,
  onStartPrepTimer,
  onStartRecord,
  onStopRecord,
  onAnalyze,
  onSaveToNotebook,
  isSavedTerm,
}) => {
  const [feedbackExpanded, setFeedbackExpanded] = useState(true);
  const [revealedText, setRevealedText] = useState(false);
  const [feedbackRate, setFeedbackRate] = useState<1.0 | 0.75>(1.0);

  useEffect(() => {
    setRevealedText(false);
  }, [examListeningMode, questionText]);

  const isTextHidden = examListeningMode && !revealedText;

  const handleListenClick = () => {
    if (onSpeakQuestion) {
      onSpeakQuestion();
      return;
    }
    const speechBody =
      cueBullets && cueBullets.length > 0
        ? `${questionText}. You should say: ${cueBullets.join(', ')}`
        : questionText;
    speakEnglishAtRate(speechBody, 0.96);
  };

  const remainingSeconds = Math.max(0, timeLimitSeconds - (isRecordingThis ? elapsedSeconds : 0));
  const progressPct = isRecordingThis
    ? Math.min(100, Math.round((elapsedSeconds / Math.max(1, timeLimitSeconds)) * 100))
    : 0;
  const isFinalWarning = isRecordingThis && remainingSeconds > 0 && remainingSeconds <= 10;

  return (
    <div
      className={`rounded-xl border bg-white p-5 transition-colors ${
        isRecordingThis
          ? 'border-blue-400 ring-2 ring-blue-100'
          : evaluation
            ? 'border-emerald-200'
            : 'border-slate-200'
      }`}
    >
      {/* Question Prompt Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-md bg-blue-50 px-2 py-0.5 font-mono-tabular text-xs font-bold text-blue-800">
              {badgeLabel}
            </span>
            <span className="font-mono-tabular text-[11px] text-slate-500">
              Target ≤ {formatSpeakingSeconds(timeLimitSeconds)}
            </span>
            {evaluation?.scores && (
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 font-mono-tabular text-xs font-semibold text-emerald-800">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Band {Number(evaluation.scores.overall).toFixed(1)}
              </span>
            )}
            {!evaluation && audio && !isRecordingThis && (
              <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                Recorded · Ready to Analyze
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-start justify-between gap-2.5">
            <div className="min-w-0 flex-1">
              {isTextHidden ? (
                <div className="flex flex-wrap items-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-2">
                  <span className="text-xs font-medium text-slate-500">
                    Question hidden (Exam Listening Mode) — click Listen to hear the examiner.
                  </span>
                </div>
              ) : (
                <h3 className="text-base font-semibold leading-snug text-slate-900">{questionText}</h3>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={handleListenClick}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                  isSpeakingQuestion
                    ? 'border-blue-600 bg-blue-50 text-blue-800'
                    : 'border-slate-300 bg-white text-slate-700 hover:border-blue-700 hover:text-blue-700'
                }`}
                title="Listen to examiner ask this question"
                aria-label={`Listen to ${badgeLabel}`}
              >
                <Volume2 className={`h-3.5 w-3.5 ${isSpeakingQuestion ? 'animate-pulse text-blue-700' : ''}`} />
                <span>{isSpeakingQuestion ? 'Stop' : 'Listen'}</span>
              </button>

              {examListeningMode && (
                <button
                  type="button"
                  onClick={() => setRevealedText((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 hover:border-slate-300 hover:text-slate-900"
                >
                  {revealedText ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  <span>{revealedText ? 'Hide Text' : 'Show Text'}</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {showPrepTimer && onStartPrepTimer && (
          <button
            type="button"
            onClick={onStartPrepTimer}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-blue-700 hover:text-blue-700"
          >
            <Timer className="h-3.5 w-3.5" />
            <span>
              {prepRemaining !== null && prepRemaining !== undefined
                ? prepRemaining === 0
                  ? 'Prep Complete — Speak Now'
                  : `Prep: ${formatSpeakingSeconds(prepRemaining)}`
                : 'Start 1-Min Prep'}
            </span>
          </button>
        )}
      </div>

      {/* Part 2 Cue Card Bullets */}
      {Array.isArray(cueBullets) && cueBullets.length > 0 && !isTextHidden && (
        <ul className="mt-3 space-y-1.5 rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-sm text-slate-700">
          {cueBullets.map((bullet, idx) => (
            <li key={idx} className="flex items-start gap-2">
              <span className="font-mono-tabular text-xs font-semibold text-slate-400">0{idx + 1}.</span>
              <span>{bullet}</span>
            </li>
          ))}
        </ul>
      )}

      {/* Individual Recording Controls */}
      <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50/80 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            {!isRecordingThis ? (
              <button
                type="button"
                onClick={onStartRecord}
                disabled={isEvaluating || isRecordingOther}
                className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors disabled:opacity-50 ${
                  audio
                    ? 'border border-slate-300 bg-white text-slate-800 hover:border-blue-700 hover:text-blue-700'
                    : 'bg-blue-700 text-white hover:bg-blue-800'
                }`}
              >
                {audio ? <RotateCcw className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                <span>{audio ? 'Re-record Answer' : 'Record Answer'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onStopRecord}
                className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-700"
              >
                <Square className="h-3.5 w-3.5" />
                <span>Stop ({formatSpeakingSeconds(remainingSeconds)} left)</span>
              </button>
            )}

            {isRecordingThis ? (
              <div className="flex items-center gap-2">
                <span className="font-mono-tabular text-xs font-semibold text-blue-700">
                  {formatSpeakingSeconds(elapsedSeconds)}
                </span>
                <div className="h-2 w-24 overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full bg-blue-600 transition-all duration-75"
                    style={{ width: `${micLevel}%` }}
                  />
                </div>
                <span className="font-mono-tabular text-[11px] text-slate-500">{micLevel}%</span>
              </div>
            ) : audio ? (
              <span className="font-mono-tabular text-xs text-slate-500">
                Recorded {formatSpeakingSeconds(audio.durationSeconds)}
              </span>
            ) : (
              <span className="text-xs text-slate-500">
                {part === 2 ? 'Speak for 1.5–2 minutes' : 'Speak for 20–45 seconds (2–4 sentences)'}
              </span>
            )}
          </div>

          {audio?.url && !isRecordingThis && (
            <button
              type="button"
              onClick={onAnalyze}
              disabled={isEvaluating || isRecordingOther}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-50"
            >
              {isEvaluating ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>{evalStage || 'Analyzing...'}</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  <span>{evaluation ? 'Re-analyze' : 'Analyze Answer'}</span>
                </>
              )}
            </button>
          )}
        </div>

        {isRecordingThis && (
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className={`h-full transition-all duration-300 ${isFinalWarning ? 'bg-amber-600' : 'bg-blue-700'}`}
              style={{ width: `${progressPct}%` }}
            />
          </div>
        )}

        {audio?.url && !isRecordingThis && (
          <div className="mt-3">
            <audio controls src={audio.url} className="h-9 w-full" />
          </div>
        )}

        {limitNotice && !isRecordingThis && (
          <div className="mt-2.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            {limitNotice}
          </div>
        )}

        {recordError && (
          <div className="mt-2.5 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{recordError}</span>
          </div>
        )}

        {evalError && (
          <div className="mt-2.5 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{evalError}</span>
          </div>
        )}
      </div>

      {/* Live Streaming Transcript while Analysis Runs */}
      {isEvaluating && streamingTranscript && (
        <div className="mt-3 rounded-lg border border-blue-200 bg-blue-50/40 p-3.5">
          <div className="text-xs font-semibold text-blue-700">Live Transcript (Finalizing Band Feedback...)</div>
          <p className="mt-1 font-serif-passage text-sm text-slate-800">“{streamingTranscript}”</p>
        </div>
      )}

      {/* Individual Per-Question AI Feedback */}
      {evaluation && evaluation.scores && (
        <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50/20">
          <button
            type="button"
            onClick={() => setFeedbackExpanded((v) => !v)}
            className="flex w-full flex-wrap items-center justify-between gap-2 px-4 py-3 text-left"
          >
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-bold text-slate-900">{badgeLabel} Feedback</span>
              <span className="rounded bg-blue-700 px-2 py-0.5 font-mono-tabular font-bold text-white">
                Band {Number(evaluation.scores.overall).toFixed(1)}
              </span>
              <span className="font-mono-tabular text-slate-600">
                FC {Number(evaluation.scores.fluencyCoherence).toFixed(1)} · LR{' '}
                {Number(evaluation.scores.lexicalResource).toFixed(1)} · GR{' '}
                {Number(evaluation.scores.grammaticalRange).toFixed(1)} · PR{' '}
                {Number(evaluation.scores.pronunciation).toFixed(1)}
              </span>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600">
              <span>{feedbackExpanded ? 'Hide Details' : 'Show Details'}</span>
              {feedbackExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </span>
          </button>

          {feedbackExpanded && (
            <div className="space-y-4 border-t border-emerald-200/80 bg-white p-4">
              {/* Speak-to-Learn Playback Speed Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
                <span className="font-medium text-slate-700">
                  Interactive Audio Feedback (Click any <span className="font-semibold text-blue-700">Hear</span> button below)
                </span>
                <div className="flex items-center rounded-md border border-slate-200 bg-white p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setFeedbackRate(1.0)}
                    className={`rounded px-2 py-0.5 font-mono-tabular font-semibold transition-colors ${
                      feedbackRate === 1.0 ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    1.0x Normal
                  </button>
                  <button
                    type="button"
                    onClick={() => setFeedbackRate(0.75)}
                    className={`rounded px-2 py-0.5 font-mono-tabular font-semibold transition-colors ${
                      feedbackRate === 0.75 ? 'bg-blue-700 text-white' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    0.75x Slow
                  </button>
                </div>
              </div>

              {/* Transcript */}
              <div>
                <div className="text-xs font-semibold text-slate-700">Your Transcript</div>
                <blockquote className="mt-1 rounded-lg border border-slate-200 bg-slate-50 p-3 font-serif-passage text-sm leading-relaxed text-slate-800">
                  “{evaluation.transcript}”
                </blockquote>
              </div>

              {/* 4 Criteria Brief Notes */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3">
                  <div className="text-[11px] font-semibold text-slate-700">
                    Fluency ({Number(evaluation.scores.fluencyCoherence).toFixed(1)})
                  </div>
                  <p className="mt-1 text-xs text-slate-600">{evaluation.criteriaFeedback?.fluency}</p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3">
                  <div className="text-[11px] font-semibold text-slate-700">
                    Lexical ({Number(evaluation.scores.lexicalResource).toFixed(1)})
                  </div>
                  <p className="mt-1 text-xs text-slate-600">{evaluation.criteriaFeedback?.lexical}</p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3">
                  <div className="text-[11px] font-semibold text-slate-700">
                    Grammar ({Number(evaluation.scores.grammaticalRange).toFixed(1)})
                  </div>
                  <p className="mt-1 text-xs text-slate-600">{evaluation.criteriaFeedback?.grammar}</p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3">
                  <div className="text-[11px] font-semibold text-slate-700">
                    Pronunciation ({Number(evaluation.scores.pronunciation).toFixed(1)})
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    {evaluation.criteriaFeedback?.pronunciation || evaluation.pronunciation?.summary}
                  </p>
                </div>
              </div>

              {/* Pronunciation & IPA Clinic */}
              {(evaluation.pronunciation?.issues ?? []).length > 0 && (
                <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-800">Pronunciation & IPA Focus</span>
                    {evaluation.pronunciation?.intonationAndStress && (
                      <span className="text-[11px] text-slate-500">
                        {evaluation.pronunciation.intonationAndStress}
                      </span>
                    )}
                  </div>
                  <div className="divide-y divide-slate-200/70">
                    {evaluation.pronunciation.issues.map((issue, idx) => (
                      <div key={idx} className="py-2 first:pt-0 last:pb-0">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-slate-900">{issue.word}</span>
                            <span className="font-mono-tabular text-blue-700">{issue.targetIPA}</span>
                            {issue.userAttempt && (
                              <span className="text-amber-700">· Heard: {issue.userAttempt}</span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => speakEnglishAtRate(issue.word, feedbackRate)}
                            className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:border-blue-700 hover:text-blue-700"
                            aria-label={`Hear correct pronunciation of ${issue.word}`}
                          >
                            <Volume2 className="h-3 w-3 text-blue-700" />
                            <span>Hear Correct Pronunciation ({feedbackRate}x)</span>
                          </button>
                        </div>
                        <p className="mt-0.5 text-xs text-slate-600">{issue.tip}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Band 7.5+ Enhanced Version */}
              {evaluation.enhancedVersion?.text && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50/40 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-emerald-900">Band 7.5+ Enhanced Answer</span>
                    <button
                      type="button"
                      onClick={() => speakEnglishAtRate(evaluation.enhancedVersion.text, feedbackRate)}
                      className="inline-flex items-center gap-1 rounded border border-emerald-300 bg-white px-2.5 py-1 text-[11px] font-medium text-emerald-800 hover:bg-emerald-50"
                    >
                      <Volume2 className="h-3 w-3" />
                      <span>Hear Correct Pronunciation ({feedbackRate}x)</span>
                    </button>
                  </div>
                  <p className="mt-2 font-serif-passage text-sm leading-relaxed text-slate-900">
                    {evaluation.enhancedVersion.text}
                  </p>
                </div>
              )}

              {/* Upgraded Expressions (Save to Notebook) */}
              {(evaluation.enhancedVersion?.highlights ?? []).length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-slate-600">Upgraded Expressions (Save to Notebook)</div>
                  {evaluation.enhancedVersion.highlights.map((hl, idx) => {
                    const safeSynonyms = Array.isArray(hl.synonyms) ? hl.synonyms : [];
                    const saved = isSavedTerm(hl.upgraded || '');
                    return (
                      <div
                        key={idx}
                        className="flex flex-col justify-between gap-2 rounded-lg border border-slate-200 p-3 text-xs sm:flex-row sm:items-start"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-slate-400 line-through">{hl.original}</span>
                            <span aria-hidden="true" className="text-slate-400">
                              →
                            </span>
                            <span className="font-semibold text-slate-900">{hl.upgraded}</span>
                            <span className="font-mono-tabular text-slate-500">{hl.ipa}</span>
                            <button
                              type="button"
                              onClick={() => speakEnglishAtRate(hl.upgraded, feedbackRate)}
                              className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[11px] font-medium text-slate-700 hover:border-blue-700 hover:text-blue-700"
                              aria-label={`Hear ${hl.upgraded}`}
                            >
                              <Volume2 className="h-3 w-3 text-blue-700" />
                              <span>Hear ({feedbackRate}x)</span>
                            </button>
                          </div>
                          <p className="text-slate-600">{hl.reason}</p>
                          {safeSynonyms.length > 0 && (
                            <div className="text-slate-500">
                              <span className="font-medium text-slate-700">Synonyms:</span> {safeSynonyms.join(', ')}
                            </div>
                          )}
                          {hl.example && (
                            <div className="flex flex-wrap items-center gap-2 text-slate-700">
                              <span>
                                <span className="font-medium">Example:</span> {hl.example}
                              </span>
                              <button
                                type="button"
                                onClick={() => speakEnglishAtRate(hl.example, feedbackRate)}
                                className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[11px] font-medium text-slate-600 hover:border-blue-700 hover:text-blue-700"
                                aria-label={`Hear example sentence for ${hl.upgraded}`}
                              >
                                <Volume2 className="h-3 w-3 text-blue-700" />
                                <span>Hear Example</span>
                              </button>
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            onSaveToNotebook({
                              term: hl.upgraded,
                              tag: notebookTag,
                              ipa: hl.ipa,
                              synonyms: safeSynonyms,
                              example: hl.example,
                              lessonContext,
                            })
                          }
                          disabled={saved}
                          className={`inline-flex shrink-0 items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium whitespace-nowrap ${
                            saved
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                              : 'border-slate-300 bg-white text-slate-700 hover:border-blue-700 hover:text-blue-700'
                          }`}
                        >
                          {saved ? <CheckCircle2 className="h-3 w-3" /> : <BookmarkPlus className="h-3 w-3" />}
                          <span>{saved ? 'Saved' : 'Save'}</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Post-Evaluation Micro-Lesson + Pronunciation & Delivery Rule Card */}
              {(evaluation.microLesson || evaluation.pronunciationCoach) && (
                <MicroLessonCard
                  lesson={evaluation.microLesson}
                  pronunciationCoach={evaluation.pronunciationCoach}
                  compact
                  speedRate={feedbackRate}
                  onChangeSpeedRate={setFeedbackRate}
                  enableAudioExamples
                />
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

interface ExaminerVoiceControlsBarProps {
  examListeningMode: boolean;
  onToggleExamListeningMode: () => void;
  autoReadEnabled: boolean;
  onToggleAutoRead: () => void;
  isSpeaking?: boolean;
  onStopSpeaking?: () => void;
}

export const ExaminerVoiceControlsBar: React.FC<ExaminerVoiceControlsBarProps> = ({
  examListeningMode,
  onToggleExamListeningMode,
  autoReadEnabled,
  onToggleAutoRead,
  isSpeaking = false,
  onStopSpeaking,
}) => {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs">
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          role="switch"
          aria-checked={examListeningMode}
          onClick={onToggleExamListeningMode}
          className="inline-flex items-center gap-2 text-left text-slate-700 hover:text-slate-900"
        >
          <span
            className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
              examListeningMode ? 'bg-blue-700' : 'bg-slate-300'
            }`}
          >
            <span
              className={`inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform ${
                examListeningMode ? 'translate-x-4.5' : 'translate-x-1'
              }`}
            />
          </span>
          <span className="font-medium">Exam Listening Mode (Hide Question Text)</span>
        </button>

        <button
          type="button"
          role="switch"
          aria-checked={autoReadEnabled}
          onClick={onToggleAutoRead}
          className="inline-flex items-center gap-2 text-left text-slate-700 hover:text-slate-900"
        >
          <span
            className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
              autoReadEnabled ? 'bg-blue-700' : 'bg-slate-300'
            }`}
          >
            <span
              className={`inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform ${
                autoReadEnabled ? 'translate-x-4.5' : 'translate-x-1'
              }`}
            />
          </span>
          <span className="font-medium">Auto-read questions</span>
        </button>
      </div>

      {isSpeaking && onStopSpeaking && (
        <button
          type="button"
          onClick={onStopSpeaking}
          className="inline-flex items-center gap-1 rounded border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-medium text-blue-800 hover:bg-blue-100"
        >
          <Square className="h-3 w-3" />
          <span>Stop Voice</span>
        </button>
      )}
    </div>
  );
};

