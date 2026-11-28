import { StreakState } from '../types';

export const WEEKLY_FREEZE_ALLOWANCE = 2;

export function getLocalDateISO(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseISODateUTC(dateISO: string): Date {
  const [y, m, d] = dateISO.split('-').map((n) => Number(n));
  return new Date(Date.UTC(y || 2026, (m || 1) - 1, d || 1));
}

function formatUTCDateISO(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDaysISO(dateISO: string, days: number): string {
  const dt = parseISODateUTC(dateISO);
  dt.setUTCDate(dt.getUTCDate() + days);
  return formatUTCDateISO(dt);
}

/**
 * Returns the Monday (YYYY-MM-DD) of the week containing dateISO.
 */
export function getMondayISO(dateISO: string): string {
  const dt = parseISODateUTC(dateISO);
  const utcDay = dt.getUTCDay(); // 0 (Sun) .. 6 (Sat)
  const diffToMonday = utcDay === 0 ? -6 : 1 - utcDay;
  dt.setUTCDate(dt.getUTCDate() + diffToMonday);
  return formatUTCDateISO(dt);
}

export function createInitialStreakState(todayISO: string = getLocalDateISO()): StreakState {
  return {
    currentStreak: 0,
    longestStreak: 0,
    activeDates: [],
    frozenDates: [],
    weekStartISO: getMondayISO(todayISO),
    freezesRemaining: WEEKLY_FREEZE_ALLOWANCE,
    lastEvaluatedDateISO: todayISO,
  };
}

export function hasQualifiedToday(state: StreakState, todayISO: string = getLocalDateISO()): boolean {
  return state.activeDates.includes(todayISO);
}

/**
 * Walks day-by-day from the day after lastEvaluatedDateISO up to yesterday,
 * resetting weekly freezes every Monday and consuming 1 freeze per missed day
 * (or resetting currentStreak to 0 if both weekly freezes are already exhausted).
 */
export function reconcileStreak(
  rawState: StreakState,
  todayISO: string = getLocalDateISO()
): { nextState: StreakState; autoFrozeDays: number; streakReset: boolean } {
  const state: StreakState = {
    currentStreak: Math.max(0, Number(rawState.currentStreak) || 0),
    longestStreak: Math.max(0, Number(rawState.longestStreak) || 0),
    activeDates: Array.isArray(rawState.activeDates) ? Array.from(new Set(rawState.activeDates)).sort() : [],
    frozenDates: Array.isArray(rawState.frozenDates) ? Array.from(new Set(rawState.frozenDates)).sort() : [],
    weekStartISO: rawState.weekStartISO || getMondayISO(todayISO),
    freezesRemaining:
      typeof rawState.freezesRemaining === 'number'
        ? Math.max(0, Math.min(WEEKLY_FREEZE_ALLOWANCE, rawState.freezesRemaining))
        : WEEKLY_FREEZE_ALLOWANCE,
    lastEvaluatedDateISO: rawState.lastEvaluatedDateISO || todayISO,
  };

  if (state.lastEvaluatedDateISO >= todayISO) {
    const currentMonday = getMondayISO(todayISO);
    if (state.weekStartISO !== currentMonday && todayISO >= currentMonday) {
      state.weekStartISO = currentMonday;
      state.freezesRemaining = WEEKLY_FREEZE_ALLOWANCE;
    }
    return { nextState: state, autoFrozeDays: 0, streakReset: false };
  }

  let autoFrozeDays = 0;
  let streakReset = false;
  const yesterdayISO = addDaysISO(todayISO, -1);
  let cursor = addDaysISO(state.lastEvaluatedDateISO, 1);

  // Guard against corrupted far-past timestamps (>365 days)
  let safetyCounter = 0;
  while (cursor <= yesterdayISO && safetyCounter < 365) {
    safetyCounter += 1;
    const cursorMonday = getMondayISO(cursor);
    if (cursorMonday > state.weekStartISO) {
      state.weekStartISO = cursorMonday;
      state.freezesRemaining = WEEKLY_FREEZE_ALLOWANCE;
    }

    const wasActive = state.activeDates.includes(cursor) || state.frozenDates.includes(cursor);
    if (!wasActive && state.currentStreak > 0) {
      if (state.freezesRemaining > 0) {
        state.freezesRemaining -= 1;
        state.frozenDates.push(cursor);
        autoFrozeDays += 1;
      } else {
        state.currentStreak = 0;
        streakReset = true;
      }
    }

    cursor = addDaysISO(cursor, 1);
  }

  const todayMonday = getMondayISO(todayISO);
  if (todayMonday > state.weekStartISO) {
    state.weekStartISO = todayMonday;
    state.freezesRemaining = WEEKLY_FREEZE_ALLOWANCE;
  }

  state.lastEvaluatedDateISO = todayISO;
  return { nextState: state, autoFrozeDays, streakReset };
}

/**
 * Marks today as active and increments streak by +1 if today wasn't already qualified.
 */
export function recordDailyQualification(
  rawState: StreakState,
  todayISO: string = getLocalDateISO()
): { nextState: StreakState; newlyQualified: boolean } {
  const { nextState } = reconcileStreak(rawState, todayISO);
  if (nextState.activeDates.includes(todayISO)) {
    return { nextState, newlyQualified: false };
  }

  const nextStreak = nextState.currentStreak + 1;
  const updated: StreakState = {
    ...nextState,
    currentStreak: nextStreak,
    longestStreak: Math.max(nextState.longestStreak, nextStreak),
    activeDates: [...nextState.activeDates, todayISO].sort(),
    lastEvaluatedDateISO: todayISO,
  };
  return { nextState: updated, newlyQualified: true };
}
