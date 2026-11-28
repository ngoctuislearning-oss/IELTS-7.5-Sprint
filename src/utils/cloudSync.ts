import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  AttemptRecord,
  DailyLessonPack,
  DayCompletion,
  NotebookEntry,
  SprintBackupData,
  StreakState,
} from '../types';
import { OperationType, db, handleFirestoreError } from '../firebase';
import { createInitialStreakState } from './streak';

const VALID_ID_RE = /^[a-zA-Z0-9_-]+$/;

function clampStr(val: unknown, max: number, fallback = ''): string {
  const s = typeof val === 'string' ? val : val == null ? fallback : String(val);
  return s.slice(0, max);
}

function clampInt(val: unknown, min: number, max: number, fallback: number): number {
  const n = Math.round(Number(val));
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function sanitizeDocId(rawId: string, prefix: string): string {
  const cleaned = rawId.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
  if (cleaned.length >= 1 && VALID_ID_RE.test(cleaned)) return cleaned;
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function sanitizeStreak(streak: StreakState): Record<string, unknown> {
  const fallback = createInitialStreakState();
  const activeDates = (Array.isArray(streak.activeDates) ? streak.activeDates : [])
    .map((d) => clampStr(d, 16))
    .filter(Boolean)
    .slice(0, 366);
  const frozenDates = (Array.isArray(streak.frozenDates) ? streak.frozenDates : [])
    .map((d) => clampStr(d, 16))
    .filter(Boolean)
    .slice(0, 366);

  return {
    currentStreak: clampInt(streak.currentStreak, 0, 3650, 0),
    longestStreak: clampInt(streak.longestStreak, 0, 3650, 0),
    activeDates,
    frozenDates,
    weekStartISO: clampStr(streak.weekStartISO || fallback.weekStartISO, 16),
    freezesRemaining: clampInt(streak.freezesRemaining, 0, 2, 2),
    lastEvaluatedDateISO: clampStr(streak.lastEvaluatedDateISO || fallback.lastEvaluatedDateISO, 16),
  };
}

function sanitizeDayCompletion(uid: string, day: number, item: DayCompletion) {
  const safeDay = clampInt(day, 1, 90, 1);
  const completedBlockIds = (Array.isArray(item.completedBlockIds) ? item.completedBlockIds : [])
    .map((id) => clampStr(id, 64))
    .filter(Boolean)
    .slice(0, 10);
  const busyModeOption =
    item.busyModeOption === 'speaking_part1' || item.busyModeOption === 'notebook_10'
      ? item.busyModeOption
      : '';

  return {
    ownerId: uid,
    day: safeDay,
    completedBlockIds,
    completedAt: clampStr(item.completedAt ?? '', 64),
    busyModeCompletedAt: clampStr(item.busyModeCompletedAt ?? '', 64),
    busyModeOption,
    minutesLogged: clampInt(item.minutesLogged, 0, 600, 0),
  };
}

function sanitizeNotebookEntry(uid: string, entry: NotebookEntry) {
  const nowISO = new Date().toISOString();
  const term = clampStr(entry.term, 160).trim() || 'Untitled Term';
  const synonyms = (Array.isArray(entry.synonyms) ? entry.synonyms : [])
    .map((s) => clampStr(s, 120))
    .filter(Boolean)
    .slice(0, 12);

  return {
    ownerId: uid,
    term,
    tag: clampStr(entry.tag ?? 'Academic', 80),
    ipa: clampStr(entry.ipa ?? '', 120),
    synonyms,
    example: clampStr(entry.example ?? '', 600),
    lessonContext: clampStr(entry.lessonContext ?? '', 240),
    status: entry.status === 'mastered' ? 'mastered' : 'needs_review',
    createdAtISO: clampStr(entry.createdAt || nowISO, 64),
    lastReviewedAtISO: clampStr(entry.lastReviewedAt ?? '', 64),
  };
}

function sanitizeAttempt(uid: string, attempt: AttemptRecord) {
  const nowISO = new Date().toISOString();
  const validSkills = new Set(['speaking', 'writing', 'reading', 'listening']);
  const skill = validSkills.has(attempt.skill) ? attempt.skill : 'speaking';
  const bandRaw = Number(attempt.estimatedBand);
  const estimatedBand = Number.isFinite(bandRaw) ? Math.min(9, Math.max(0, bandRaw)) : 5.5;

  return {
    ownerId: uid,
    day: clampInt(attempt.day, 1, 90, 1),
    skill,
    title: clampStr(attempt.title || 'Practice Attempt', 240).trim() || 'Practice Attempt',
    estimatedBand,
    timestamp: clampStr(attempt.timestamp || nowISO, 64),
    summary: clampStr(attempt.summary ?? '', 1200),
    testBankKey: clampStr(attempt.testBankKey ?? '', 120),
  };
}

function sanitizeDailyPack(uid: string, day: number, pack: DailyLessonPack) {
  const safeDay = clampInt(day, 1, 90, 1);
  const expressions = (Array.isArray(pack.targetExpressions) ? pack.targetExpressions : []).slice(0, 10).map((e) => ({
    term: clampStr(e?.term ?? '', 120),
    tag: clampStr(e?.tag ?? '', 60),
    ipa: clampStr(e?.ipa ?? '', 100),
    synonyms: (Array.isArray(e?.synonyms) ? e.synonyms : []).map((s) => clampStr(s, 80)).slice(0, 8),
    example: clampStr(e?.example ?? '', 400),
  }));

  return {
    ownerId: uid,
    day: safeDay,
    generatedAt: clampStr(pack.generatedAt || new Date().toISOString(), 64),
    warmupTip: clampStr(pack.warmupTip ?? '', 600),
    grammarOrDeliveryTarget: clampStr(pack.grammarOrDeliveryTarget ?? '', 600),
    targetExpressions: expressions,
    blockPrompts: {
      primaryPrompt: clampStr(pack.blockPrompts?.primaryPrompt ?? '', 1000),
      secondaryFocus: clampStr(pack.blockPrompts?.secondaryFocus ?? '', 1000),
    },
  };
}

function getDisplayName(user: User): string {
  return clampStr(user.displayName || user.email?.split('@')[0] || 'IELTS Learner', 120);
}

/**
 * Ensures the root `/users/{uid}` document exists and migrates any local-only study progress
 * into Firestore on sign-in without overwriting existing cloud progress from other devices.
 */
export async function bootstrapAndSyncUserOnSignIn(
  user: User,
  localState: {
    completedDays: Record<number, DayCompletion>;
    attempts: AttemptRecord[];
    notebook: NotebookEntry[];
    dailyPacks: Record<number, DailyLessonPack>;
    streak: StreakState;
  }
): Promise<void> {
  const uid = user.uid;
  const userPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);

  let userSnap;
  try {
    userSnap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  const batchOps: {
    ref: ReturnType<typeof doc>;
    type: 'set' | 'update';
    data: Record<string, unknown>;
  }[] = [];

  if (!userSnap.exists()) {
    // First cloud sign-in: create parent profile + migrate local data atomically
    batchOps.push({
      ref: userRef,
      type: 'set',
      data: {
        ownerId: uid,
        displayName: getDisplayName(user),
        streak: sanitizeStreak(localState.streak),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
    });

    for (const [dayKey, completion] of Object.entries(localState.completedDays)) {
      const dayNum = Number(dayKey);
      if (dayNum >= 1 && dayNum <= 90) {
        batchOps.push({
          ref: doc(db, 'users', uid, 'dayCompletions', String(dayNum)),
          type: 'set',
          data: {
            ...sanitizeDayCompletion(uid, dayNum, completion),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          },
        });
      }
    }

    for (const entry of localState.notebook) {
      const id = sanitizeDocId(entry.id, 'nb');
      batchOps.push({
        ref: doc(db, 'users', uid, 'notebook', id),
        type: 'set',
        data: {
          ...sanitizeNotebookEntry(uid, entry),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
      });
    }

    for (const attempt of localState.attempts) {
      const id = sanitizeDocId(attempt.id, 'att');
      batchOps.push({
        ref: doc(db, 'users', uid, 'attempts', id),
        type: 'set',
        data: {
          ...sanitizeAttempt(uid, attempt),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
      });
    }

    for (const [dayKey, pack] of Object.entries(localState.dailyPacks)) {
      const dayNum = Number(dayKey);
      if (dayNum >= 1 && dayNum <= 90) {
        batchOps.push({
          ref: doc(db, 'users', uid, 'dailyPacks', String(dayNum)),
          type: 'set',
          data: {
            ...sanitizeDailyPack(uid, dayNum, pack),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          },
        });
      }
    }
  } else {
    // Existing cloud account: merge any local items created offline before signing in
    const existingData = userSnap.data();
    const cloudStreak = (existingData?.streak ?? createInitialStreakState()) as StreakState;
    const mergedActive = Array.from(
      new Set([...(cloudStreak.activeDates || []), ...(localState.streak.activeDates || [])])
    ).sort();
    const mergedFrozen = Array.from(
      new Set([...(cloudStreak.frozenDates || []), ...(localState.streak.frozenDates || [])])
    ).sort();

    if (
      mergedActive.length > (cloudStreak.activeDates?.length ?? 0) ||
      mergedFrozen.length > (cloudStreak.frozenDates?.length ?? 0)
    ) {
      batchOps.push({
        ref: userRef,
        type: 'update',
        data: {
          displayName: getDisplayName(user),
          streak: sanitizeStreak({
            ...cloudStreak,
            activeDates: mergedActive,
            frozenDates: mergedFrozen,
            currentStreak: Math.max(cloudStreak.currentStreak || 0, localState.streak.currentStreak || 0),
            longestStreak: Math.max(cloudStreak.longestStreak || 0, localState.streak.longestStreak || 0),
          }),
          updatedAt: serverTimestamp(),
        },
      });
    }

    // Merge un-synced local dayCompletions, notebook terms, and attempts safely
    const [cloudDaysSnap, cloudNbSnap, cloudAttSnap] = await Promise.all([
      getDocs(query(collection(db, 'users', uid, 'dayCompletions'), where('ownerId', '==', uid))).catch(
        (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/dayCompletions`)
      ),
      getDocs(query(collection(db, 'users', uid, 'notebook'), where('ownerId', '==', uid))).catch((err) =>
        handleFirestoreError(err, OperationType.LIST, `users/${uid}/notebook`)
      ),
      getDocs(query(collection(db, 'users', uid, 'attempts'), where('ownerId', '==', uid))).catch((err) =>
        handleFirestoreError(err, OperationType.LIST, `users/${uid}/attempts`)
      ),
    ]);

    const existingDayIds = new Set(cloudDaysSnap.docs.map((d) => d.id));
    for (const [dayKey, completion] of Object.entries(localState.completedDays)) {
      const dayNum = Number(dayKey);
      if (
        dayNum >= 1 &&
        dayNum <= 90 &&
        !existingDayIds.has(String(dayNum)) &&
        (completion.completedBlockIds.length > 0 || Boolean(completion.busyModeCompletedAt))
      ) {
        batchOps.push({
          ref: doc(db, 'users', uid, 'dayCompletions', String(dayNum)),
          type: 'set',
          data: {
            ...sanitizeDayCompletion(uid, dayNum, completion),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          },
        });
      }
    }

    const existingTerms = new Set(
      cloudNbSnap.docs.map((d) => String(d.data()?.term ?? '').trim().toLowerCase()).filter(Boolean)
    );
    const existingNbIds = new Set(cloudNbSnap.docs.map((d) => d.id));
    for (const entry of localState.notebook) {
      const id = sanitizeDocId(entry.id, 'nb');
      const norm = entry.term.trim().toLowerCase();
      if (!existingNbIds.has(id) && !existingTerms.has(norm)) {
        existingTerms.add(norm);
        batchOps.push({
          ref: doc(db, 'users', uid, 'notebook', id),
          type: 'set',
          data: {
            ...sanitizeNotebookEntry(uid, entry),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          },
        });
      }
    }

    const existingAttIds = new Set(cloudAttSnap.docs.map((d) => d.id));
    for (const attempt of localState.attempts) {
      const id = sanitizeDocId(attempt.id, 'att');
      if (!existingAttIds.has(id)) {
        batchOps.push({
          ref: doc(db, 'users', uid, 'attempts', id),
          type: 'set',
          data: {
            ...sanitizeAttempt(uid, attempt),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          },
        });
      }
    }
  }

  // Commit in chunks of 400 (well within Firestore's 500-write batch limit)
  for (let i = 0; i < batchOps.length; i += 400) {
    const chunk = batchOps.slice(i, i + 400);
    const batch = writeBatch(db);
    for (const op of chunk) {
      if (op.type === 'set') {
        batch.set(op.ref, op.data);
      } else {
        batch.update(op.ref, op.data);
      }
    }
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, userPath);
    }
  }
}

export function subscribeToUserCloudData(
  uid: string,
  callbacks: {
    onStreak: (streak: StreakState) => void;
    onCompletedDays: (days: Record<number, DayCompletion>) => void;
    onNotebook: (entries: NotebookEntry[]) => void;
    onAttempts: (attempts: AttemptRecord[]) => void;
    onDailyPacks: (packs: Record<number, DailyLessonPack>) => void;
    onError: (err: unknown) => void;
  }
): Unsubscribe {
  const userRef = doc(db, 'users', uid);
  const unsubUser = onSnapshot(
    userRef,
    (snap) => {
      if (!snap.exists()) return;
      const data = snap.data();
      if (data?.streak && typeof data.streak === 'object') {
        const s = data.streak as Partial<StreakState>;
        const base = createInitialStreakState();
        callbacks.onStreak({
          currentStreak: typeof s.currentStreak === 'number' ? s.currentStreak : base.currentStreak,
          longestStreak: typeof s.longestStreak === 'number' ? s.longestStreak : base.longestStreak,
          activeDates: Array.isArray(s.activeDates) ? s.activeDates : [],
          frozenDates: Array.isArray(s.frozenDates) ? s.frozenDates : [],
          weekStartISO: typeof s.weekStartISO === 'string' ? s.weekStartISO : base.weekStartISO,
          freezesRemaining: typeof s.freezesRemaining === 'number' ? s.freezesRemaining : base.freezesRemaining,
          lastEvaluatedDateISO:
            typeof s.lastEvaluatedDateISO === 'string' ? s.lastEvaluatedDateISO : base.lastEvaluatedDateISO,
        });
      }
    },
    (error) => {
      callbacks.onError(error);
      handleFirestoreError(error, OperationType.GET, `users/${uid}`);
    }
  );

  const daysQuery = query(collection(db, 'users', uid, 'dayCompletions'), where('ownerId', '==', uid));
  const unsubDays = onSnapshot(
    daysQuery,
    (snap) => {
      const next: Record<number, DayCompletion> = {};
      for (const docSnap of snap.docs) {
        const d = docSnap.data();
        const dayNum = Number(d.day ?? docSnap.id);
        if (dayNum >= 1 && dayNum <= 90) {
          next[dayNum] = {
            completedBlockIds: Array.isArray(d.completedBlockIds) ? d.completedBlockIds : [],
            completedAt: typeof d.completedAt === 'string' && d.completedAt ? d.completedAt : undefined,
            busyModeCompletedAt:
              typeof d.busyModeCompletedAt === 'string' && d.busyModeCompletedAt
                ? d.busyModeCompletedAt
                : undefined,
            busyModeOption:
              d.busyModeOption === 'speaking_part1' || d.busyModeOption === 'notebook_10'
                ? d.busyModeOption
                : undefined,
            minutesLogged: typeof d.minutesLogged === 'number' ? d.minutesLogged : 0,
          };
        }
      }
      callbacks.onCompletedDays(next);
    },
    (error) => {
      callbacks.onError(error);
      handleFirestoreError(error, OperationType.LIST, `users/${uid}/dayCompletions`);
    }
  );

  const nbQuery = query(collection(db, 'users', uid, 'notebook'), where('ownerId', '==', uid));
  const unsubNb = onSnapshot(
    nbQuery,
    (snap) => {
      const list: NotebookEntry[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          term: String(d.term ?? ''),
          tag: String(d.tag ?? ''),
          ipa: String(d.ipa ?? ''),
          synonyms: Array.isArray(d.synonyms) ? d.synonyms : [],
          example: String(d.example ?? ''),
          lessonContext: typeof d.lessonContext === 'string' && d.lessonContext ? d.lessonContext : undefined,
          status: d.status === 'mastered' ? 'mastered' : 'needs_review',
          createdAt: String(d.createdAtISO ?? new Date().toISOString()),
          lastReviewedAt:
            typeof d.lastReviewedAtISO === 'string' && d.lastReviewedAtISO ? d.lastReviewedAtISO : undefined,
        };
      });
      list.sort((a, b) => (b.createdAt > a.createdAt ? 1 : -1));
      callbacks.onNotebook(list);
    },
    (error) => {
      callbacks.onError(error);
      handleFirestoreError(error, OperationType.LIST, `users/${uid}/notebook`);
    }
  );

  const attQuery = query(collection(db, 'users', uid, 'attempts'), where('ownerId', '==', uid));
  const unsubAtt = onSnapshot(
    attQuery,
    (snap) => {
      const list: AttemptRecord[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          day: Number(d.day ?? 1),
          skill: d.skill as AttemptRecord['skill'],
          title: String(d.title ?? ''),
          estimatedBand: Number(d.estimatedBand ?? 5.5),
          timestamp: String(d.timestamp ?? new Date().toISOString()),
          summary: String(d.summary ?? ''),
          testBankKey: typeof d.testBankKey === 'string' && d.testBankKey ? d.testBankKey : undefined,
        };
      });
      list.sort((a, b) => (b.timestamp > a.timestamp ? 1 : -1));
      callbacks.onAttempts(list);
    },
    (error) => {
      callbacks.onError(error);
      handleFirestoreError(error, OperationType.LIST, `users/${uid}/attempts`);
    }
  );

  const packsQuery = query(collection(db, 'users', uid, 'dailyPacks'), where('ownerId', '==', uid));
  const unsubPacks = onSnapshot(
    packsQuery,
    (snap) => {
      const next: Record<number, DailyLessonPack> = {};
      for (const docSnap of snap.docs) {
        const d = docSnap.data();
        const dayNum = Number(d.day ?? docSnap.id);
        if (dayNum >= 1 && dayNum <= 90) {
          next[dayNum] = {
            day: dayNum,
            generatedAt: String(d.generatedAt ?? ''),
            warmupTip: String(d.warmupTip ?? ''),
            grammarOrDeliveryTarget: String(d.grammarOrDeliveryTarget ?? ''),
            targetExpressions: Array.isArray(d.targetExpressions) ? d.targetExpressions : [],
            blockPrompts: d.blockPrompts as DailyLessonPack['blockPrompts'],
          };
        }
      }
      callbacks.onDailyPacks(next);
    },
    (error) => {
      callbacks.onError(error);
      handleFirestoreError(error, OperationType.LIST, `users/${uid}/dailyPacks`);
    }
  );

  return () => {
    unsubUser();
    unsubDays();
    unsubNb();
    unsubAtt();
    unsubPacks();
  };
}

export async function syncStreakToCloud(uid: string, streak: StreakState, displayName?: string | null): Promise<void> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  const safeStreak = sanitizeStreak(streak);
  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) {
        tx.set(ref, {
          ownerId: uid,
          displayName: clampStr(displayName || 'IELTS Learner', 120),
          streak: safeStreak,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.update(ref, {
          streak: safeStreak,
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function upsertDayCompletionToCloud(
  uid: string,
  day: number,
  completion: DayCompletion
): Promise<void> {
  const dayId = String(clampInt(day, 1, 90, 1));
  const path = `users/${uid}/dayCompletions/${dayId}`;
  const ref = doc(db, 'users', uid, 'dayCompletions', dayId);
  const sanitized = sanitizeDayCompletion(uid, day, completion);

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) {
        tx.set(ref, {
          ...sanitized,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.update(ref, {
          completedBlockIds: sanitized.completedBlockIds,
          completedAt: sanitized.completedAt,
          busyModeCompletedAt: sanitized.busyModeCompletedAt,
          busyModeOption: sanitized.busyModeOption,
          minutesLogged: sanitized.minutesLogged,
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createNotebookEntryInCloud(uid: string, entry: NotebookEntry): Promise<void> {
  const docId = sanitizeDocId(entry.id, 'nb');
  const path = `users/${uid}/notebook/${docId}`;
  const ref = doc(db, 'users', uid, 'notebook', docId);
  const sanitized = sanitizeNotebookEntry(uid, entry);
  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) {
        tx.set(ref, {
          ...sanitized,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateNotebookStatusInCloud(
  uid: string,
  id: string,
  status: 'needs_review' | 'mastered',
  lastReviewedAtISO: string
): Promise<void> {
  const docId = sanitizeDocId(id, 'nb');
  const path = `users/${uid}/notebook/${docId}`;
  const ref = doc(db, 'users', uid, 'notebook', docId);
  try {
    await updateDoc(ref, {
      status,
      lastReviewedAtISO: clampStr(lastReviewedAtISO, 64),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteNotebookEntryFromCloud(uid: string, id: string): Promise<void> {
  const docId = sanitizeDocId(id, 'nb');
  const path = `users/${uid}/notebook/${docId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'notebook', docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createAttemptInCloud(uid: string, attempt: AttemptRecord): Promise<void> {
  const docId = sanitizeDocId(attempt.id, 'att');
  const path = `users/${uid}/attempts/${docId}`;
  const ref = doc(db, 'users', uid, 'attempts', docId);
  const sanitized = sanitizeAttempt(uid, attempt);
  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) {
        tx.set(ref, {
          ...sanitized,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function resetAllCloudProgress(uid: string): Promise<void> {
  const subcollections = ['dayCompletions', 'notebook', 'attempts', 'dailyPacks'] as const;
  const refsToDelete: ReturnType<typeof doc>[] = [];

  for (const sub of subcollections) {
    const path = `users/${uid}/${sub}`;
    try {
      const snap = await getDocs(query(collection(db, 'users', uid, sub), where('ownerId', '==', uid)));
      for (const d of snap.docs) {
        refsToDelete.push(d.ref);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }

  for (let i = 0; i < refsToDelete.length; i += 400) {
    const batch = writeBatch(db);
    for (const ref of refsToDelete.slice(i, i + 400)) {
      batch.delete(ref);
    }
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `users/${uid}`);
    }
  }

  await syncStreakToCloud(uid, createInitialStreakState());
}

export async function replaceCloudWithBackup(
  uid: string,
  user: User,
  data: SprintBackupData
): Promise<void> {
  await resetAllCloudProgress(uid);

  const ops: { ref: ReturnType<typeof doc>; data: Record<string, unknown> }[] = [];
  if (data.streak) {
    await syncStreakToCloud(uid, data.streak, getDisplayName(user));
  }

  for (const [dayKey, completion] of Object.entries(data.completedDays || {})) {
    const dayNum = Number(dayKey);
    if (dayNum >= 1 && dayNum <= 90) {
      ops.push({
        ref: doc(db, 'users', uid, 'dayCompletions', String(dayNum)),
        data: {
          ...sanitizeDayCompletion(uid, dayNum, completion),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
      });
    }
  }

  for (const entry of data.notebook || []) {
    const id = sanitizeDocId(entry.id, 'nb');
    ops.push({
      ref: doc(db, 'users', uid, 'notebook', id),
      data: {
        ...sanitizeNotebookEntry(uid, entry),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
    });
  }

  for (const attempt of data.attempts || []) {
    const id = sanitizeDocId(attempt.id, 'att');
    ops.push({
      ref: doc(db, 'users', uid, 'attempts', id),
      data: {
        ...sanitizeAttempt(uid, attempt),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
    });
  }

  for (const [dayKey, pack] of Object.entries(data.dailyPacks || {})) {
    const dayNum = Number(dayKey);
    if (dayNum >= 1 && dayNum <= 90) {
      ops.push({
        ref: doc(db, 'users', uid, 'dailyPacks', String(dayNum)),
        data: {
          ...sanitizeDailyPack(uid, dayNum, pack),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
      });
    }
  }

  for (let i = 0; i < ops.length; i += 400) {
    const batch = writeBatch(db);
    for (const op of ops.slice(i, i + 400)) {
      batch.set(op.ref, op.data);
    }
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
    }
  }
}
