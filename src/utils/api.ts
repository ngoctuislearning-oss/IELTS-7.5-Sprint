import {
  DailyLessonPack,
  ListeningExercise,
  ListeningFormat,
  ListeningGradeResult,
  PhaseNumber,
  ReadingExercise,
  ReadingGradeResult,
  SpeakingEvaluation,
  WritingEvaluation,
  WritingTask1Format,
  WritingTask1VisualSpec,
  WritingTask2Category,
} from '../types';

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      typeof payload?.error === 'string' && payload.error.trim()
        ? payload.error
        : `Request failed with status ${res.status}`;
    throw new Error(message);
  }
  return payload as T;
}

export function fetchDailyLessonPack(params: {
  day: number;
  phase: PhaseNumber;
  topic: string;
  subTypes: string[];
}): Promise<DailyLessonPack> {
  return postJson<DailyLessonPack>('/api/daily-lesson', params);
}

export interface SpeakingPromptResponse {
  part: number;
  title: string;
  mainPrompt: string;
  bullets: string[];
  targetFocus: string;
}

export function generateSpeakingPrompt(params: {
  day: number;
  phase: PhaseNumber;
  part: 1 | 2 | 3;
  topic: string;
  questionCount?: number;
  avoidQuestions?: string[];
  angle?: string;
}): Promise<SpeakingPromptResponse> {
  return postJson<SpeakingPromptResponse>('/api/speaking/generate-prompt', params);
}

export function evaluateSpeakingAudio(params: {
  audioBase64: string;
  mimeType: string;
  part: 1 | 2 | 3;
  prompt: string;
  day: number;
  phase: PhaseNumber;
}): Promise<SpeakingEvaluation> {
  return postJson<SpeakingEvaluation>('/api/speaking/evaluate', params);
}

export async function evaluateSpeakingAudioStream(
  params: {
    audioBase64: string;
    mimeType: string;
    part: 1 | 2 | 3;
    prompt: string;
    day: number;
    phase: PhaseNumber;
  },
  callbacks?: {
    onStatus?: (stage: string) => void;
    onTranscript?: (transcript: string) => void;
  }
): Promise<SpeakingEvaluation> {
  const res = await fetch('/api/speaking/evaluate-stream', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  if (!res.ok) {
    const payload = await res.json().catch(() => ({}));
    const message =
      typeof payload?.error === 'string' && payload.error.trim()
        ? payload.error
        : `Request failed with status ${res.status}`;
    throw new Error(message);
  }

  if (!res.body) {
    return evaluateSpeakingAudio(params);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let finalEvaluation: SpeakingEvaluation | null = null;

  const processBlock = (block: string) => {
    const lines = block.split('\n');
    let eventName = 'message';
    const dataLines: string[] = [];
    for (const line of lines) {
      if (line.startsWith('event:')) {
        eventName = line.slice(6).trim();
      } else if (line.startsWith('data:')) {
        dataLines.push(line.slice(5).trim());
      }
    }
    if (dataLines.length === 0) return;
    const rawData = dataLines.join('\n');
    let parsed: Record<string, unknown> = {};
    try {
      parsed = JSON.parse(rawData) as Record<string, unknown>;
    } catch {
      return;
    }

    if (eventName === 'status') {
      callbacks?.onStatus?.(String(parsed.stage ?? 'processing'));
    } else if (eventName === 'transcript') {
      const text = typeof parsed.transcript === 'string' ? parsed.transcript : '';
      if (text) callbacks?.onTranscript?.(text);
    } else if (eventName === 'error') {
      throw new Error(typeof parsed.message === 'string' ? parsed.message : 'Speaking evaluation failed.');
    } else if (eventName === 'evaluation') {
      finalEvaluation = parsed as unknown as SpeakingEvaluation;
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n');
    let boundary = buffer.indexOf('\n\n');
    while (boundary !== -1) {
      const block = buffer.slice(0, boundary).trim();
      buffer = buffer.slice(boundary + 2);
      if (block) processBlock(block);
      boundary = buffer.indexOf('\n\n');
    }
  }

  buffer += decoder.decode().replace(/\r\n/g, '\n');
  if (buffer.trim()) {
    processBlock(buffer.trim());
  }

  if (!finalEvaluation) {
    return evaluateSpeakingAudio(params);
  }

  return finalEvaluation;
}


export interface WritingPromptResponse {
  taskType: 'task1' | 'task2';
  task1Format?: WritingTask1Format;
  task2Type?: WritingTask2Category;
  title: string;
  prompt: string;
  recommendedMinutes: number;
  minWords: number;
  structuralTips: string[];
  visualSpec?: WritingTask1VisualSpec;
  dataTable: {
    caption: string;
    headers: string[];
    rows: string[][];
  };
}

export function generateWritingPrompt(params: {
  day: number;
  phase: PhaseNumber;
  taskType: 'task1' | 'task2';
  topic: string;
  task1Format?: WritingTask1Format | 'auto';
  task2Type?: WritingTask2Category | 'auto';
}): Promise<WritingPromptResponse> {
  return postJson<WritingPromptResponse>('/api/writing/generate-prompt', params);
}

export function evaluateWritingDraft(params: {
  taskType: 'task1' | 'task2';
  prompt: string;
  essay: string;
  day: number;
  phase: PhaseNumber;
}): Promise<WritingEvaluation> {
  return postJson<WritingEvaluation>('/api/writing/evaluate', params);
}

export function generateReadingExercise(params: {
  day: number;
  phase: PhaseNumber;
  topic: string;
  subType: string;
}): Promise<ReadingExercise> {
  return postJson<ReadingExercise>('/api/reading/generate', params);
}

export function gradeReadingExercise(params: {
  exercise: ReadingExercise;
  answers: Record<string, string>;
}): Promise<ReadingGradeResult> {
  return postJson<ReadingGradeResult>('/api/reading/grade', params);
}

export function generateListeningExercise(params: {
  day: number;
  phase: PhaseNumber;
  topic: string;
  section?: number;
  format?: ListeningFormat | 'auto';
}): Promise<ListeningExercise> {
  return postJson<ListeningExercise>('/api/listening/generate', params);
}

export function gradeListeningExercise(params: {
  exercise: ListeningExercise;
  answers: Record<string, string>;
}): Promise<ListeningGradeResult> {
  return postJson<ListeningGradeResult>('/api/listening/grade', params);
}

export function synthesizeListeningTTS(params: {
  segments: { speaker: string; text: string }[];
}): Promise<{ audioBase64: string; mimeType: string }> {
  return postJson<{ audioBase64: string; mimeType: string }>('/api/listening/tts', params);
}

export function enrichNotebookTerm(params: {
  term: string;
  context?: string;
}): Promise<{ tag: string; ipa: string; synonyms: string[]; example: string }> {
  return postJson<{ tag: string; ipa: string; synonyms: string[]; example: string }>('/api/notebook/enrich', params);
}
