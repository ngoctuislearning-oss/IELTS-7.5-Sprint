import { AttemptRecord, DailyLessonPack, DayCompletion, NotebookEntry, SprintBackupData, StreakState } from '../types';
import { createInitialStreakState } from './streak';

const KEYS = {
  COMPLETED_DAYS: 'ielts_sprint_completed_days_v1',
  ATTEMPTS: 'ielts_sprint_attempts_v1',
  NOTEBOOK: 'ielts_sprint_notebook_v1',
  DAILY_PACKS: 'ielts_sprint_daily_packs_v1',
  STREAK: 'ielts_sprint_streak_v1',
  SPEAKING_SESSIONS: 'ielts_sprint_speaking_sessions_v1',
  BUSY_SPEAKING_SESSIONS: 'ielts_sprint_busy_speaking_v2',
  RESET_SENTINEL: 'ielts_sprint_reset_v20261129',
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function loadCompletedDays(): Record<number, DayCompletion> {
  return safeRead<Record<number, DayCompletion>>(KEYS.COMPLETED_DAYS, {});
}

export function saveCompletedDays(data: Record<number, DayCompletion>): void {
  safeWrite(KEYS.COMPLETED_DAYS, data);
}

export function loadAttempts(): AttemptRecord[] {
  return safeRead<AttemptRecord[]>(KEYS.ATTEMPTS, []);
}

export function saveAttempts(data: AttemptRecord[]): void {
  safeWrite(KEYS.ATTEMPTS, data);
}

export function loadNotebook(): NotebookEntry[] {
  return safeRead<NotebookEntry[]>(KEYS.NOTEBOOK, []);
}

export function saveNotebook(data: NotebookEntry[]): void {
  safeWrite(KEYS.NOTEBOOK, data);
}

export function loadDailyPacks(): Record<number, DailyLessonPack> {
  return safeRead<Record<number, DailyLessonPack>>(KEYS.DAILY_PACKS, {});
}

export function saveDailyPacks(data: Record<number, DailyLessonPack>): void {
  safeWrite(KEYS.DAILY_PACKS, data);
}

export function loadStreakState(): StreakState {
  const fallback = createInitialStreakState();
  const saved = safeRead<Partial<StreakState> | null>(KEYS.STREAK, null);
  if (!saved || typeof saved !== 'object') return fallback;
  return {
    currentStreak: typeof saved.currentStreak === 'number' ? saved.currentStreak : 0,
    longestStreak: typeof saved.longestStreak === 'number' ? saved.longestStreak : 0,
    activeDates: Array.isArray(saved.activeDates) ? saved.activeDates : [],
    frozenDates: Array.isArray(saved.frozenDates) ? saved.frozenDates : [],
    weekStartISO: typeof saved.weekStartISO === 'string' ? saved.weekStartISO : fallback.weekStartISO,
    freezesRemaining: typeof saved.freezesRemaining === 'number' ? saved.freezesRemaining : 2,
    lastEvaluatedDateISO:
      typeof saved.lastEvaluatedDateISO === 'string' ? saved.lastEvaluatedDateISO : fallback.lastEvaluatedDateISO,
  };
}

export function saveStreakState(data: StreakState): void {
  safeWrite(KEYS.STREAK, data);
}

export function buildBackupPayload(
  completedDays: Record<number, DayCompletion>,
  attempts: AttemptRecord[],
  notebook: NotebookEntry[],
  dailyPacks: Record<number, DailyLessonPack>,
  streak?: StreakState
): SprintBackupData {
  return {
    version: 2,
    exportedAt: new Date().toISOString(),
    completedDays,
    attempts,
    notebook,
    dailyPacks,
    streak,
  };
}

export function parseAndValidateBackup(rawJson: string): SprintBackupData {
  const parsed = JSON.parse(rawJson) as Partial<SprintBackupData>;
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid JSON backup structure.');
  }
  if (!parsed.completedDays || !Array.isArray(parsed.attempts) || !Array.isArray(parsed.notebook)) {
    throw new Error('Backup file is missing required completedDays, attempts, or notebook fields.');
  }
  return {
    version: typeof parsed.version === 'number' ? parsed.version : 1,
    exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : new Date().toISOString(),
    completedDays: parsed.completedDays,
    attempts: parsed.attempts,
    notebook: parsed.notebook,
    dailyPacks: parsed.dailyPacks && typeof parsed.dailyPacks === 'object' ? parsed.dailyPacks : {},
    streak:
      parsed.streak && typeof parsed.streak === 'object'
        ? {
            ...createInitialStreakState(),
            ...parsed.streak,
          }
        : undefined,
  };
}

export function clearAllStudyProgress(): void {
  try {
    localStorage.removeItem(KEYS.COMPLETED_DAYS);
    localStorage.removeItem(KEYS.ATTEMPTS);
    localStorage.removeItem(KEYS.NOTEBOOK);
    localStorage.removeItem(KEYS.DAILY_PACKS);
    localStorage.removeItem(KEYS.STREAK);
    localStorage.removeItem(KEYS.SPEAKING_SESSIONS);
    localStorage.removeItem(KEYS.BUSY_SPEAKING_SESSIONS);
  } catch {
    // Ignore storage access errors gracefully
  }
}

export function clearPreviousTestSessionOnce(): void {
  try {
    if (!localStorage.getItem(KEYS.RESET_SENTINEL)) {
      clearAllStudyProgress();
      localStorage.setItem(KEYS.RESET_SENTINEL, '1');
    }
  } catch {
    // Ignore storage access errors gracefully
  }
}


