import React, { useEffect, useState } from 'react';
import { ArrowLeft, Bell, CheckCircle2, Database, Flame, Snowflake, X } from 'lucide-react';
import { BackupModal } from './components/BackupModal';
import { DashboardView } from './components/DashboardView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ListeningLab } from './components/ListeningLab';
import { NotebookView } from './components/NotebookView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { ReadingLab } from './components/ReadingLab';
import { SessionWorkspaceView } from './components/SessionWorkspaceView';
import { SmartReminderModal } from './components/SmartReminderModal';
import { SpeakingLab } from './components/SpeakingLab';
import { TestBankView } from './components/TestBankView';
import { WritingLab } from './components/WritingLab';
import { CURRICULUM_DAYS, detectTodaySprintDay } from './data/curriculum';
import {
  AttemptRecord,
  DailyLessonPack,
  DayCompletion,
  NotebookEntry,
  SkillId,
  SprintBackupData,
  StreakState,
  TestBankLaunchContext,
} from './types';
import {
  clearAllStudyProgress,
  clearPreviousTestSessionOnce,
  loadAttempts,
  loadCompletedDays,
  loadDailyPacks,
  loadNotebook,
  loadStreakState,
  saveAttempts,
  saveCompletedDays,
  saveDailyPacks,
  saveNotebook,
  saveStreakState,
} from './utils/storage';
import {
  createInitialStreakState,
  hasQualifiedToday,
  reconcileStreak,
  recordDailyQualification,
} from './utils/streak';
import {
  SmartReminderConfig,
  dispatchSystemNotification,
  getLocalDateISO,
  loadReminderConfig,
  saveReminderConfig,
  shouldTriggerSmartReminder,
} from './utils/reminder';

type ActiveTab =
  | 'dashboard'
  | 'test_bank'
  | 'full_session'
  | 'busy_mode'
  | 'speaking'
  | 'writing'
  | 'reading'
  | 'listening'
  | 'notebook';

const NAV_ITEMS: { id: 'dashboard' | 'notebook' | 'test_bank'; label: string }[] = [
  { id: 'dashboard', label: 'Daily Sprint' },
  { id: 'notebook', label: 'Notebook' },
  { id: 'test_bank', label: 'Test Bank' },
];

const NON_DASHBOARD_LABELS: Record<
  'full_session' | 'busy_mode' | 'speaking' | 'writing' | 'reading' | 'listening',
  string
> = {
  full_session: 'Full Session (2h)',
  busy_mode: 'Busy Mode (30m)',
  speaking: 'Speaking & Pronunciation Lab',
  writing: 'Academic Writing Lab',
  reading: 'Academic Reading Lab',
  listening: 'Listening & Distractor Lab',
};

clearPreviousTestSessionOnce();

export default function App() {
  const { detectedDay } = detectTodaySprintDay();

  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [returnTab, setReturnTab] = useState<'dashboard' | 'full_session' | 'busy_mode' | 'test_bank'>('dashboard');
  const [selectedDay, setSelectedDay] = useState<number>(detectedDay);
  const [launchedPrompt, setLaunchedPrompt] = useState<string | undefined>(undefined);
  const [activeTestContext, setActiveTestContext] = useState<TestBankLaunchContext | null>(null);
  const [notebookFlashcardStart, setNotebookFlashcardStart] = useState(false);

  const [completedDays, setCompletedDays] = useState<Record<number, DayCompletion>>(() =>
    loadCompletedDays()
  );
  const [attempts, setAttempts] = useState<AttemptRecord[]>(() => loadAttempts());
  const [notebook, setNotebook] = useState<NotebookEntry[]>(() => loadNotebook());
  const [dailyPacks, setDailyPacks] = useState<Record<number, DailyLessonPack>>(() =>
    loadDailyPacks()
  );
  const [streak, setStreak] = useState<StreakState>(() => reconcileStreak(loadStreakState()).nextState);
  const [reminderConfig, setReminderConfig] = useState<SmartReminderConfig>(() =>
    loadReminderConfig()
  );

  const [isBackupOpen, setIsBackupOpen] = useState(false);
  const [isReminderOpen, setIsReminderOpen] = useState(false);
  const [dueReminderBanner, setDueReminderBanner] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    saveCompletedDays(completedDays);
  }, [completedDays]);

  useEffect(() => {
    saveAttempts(attempts);
  }, [attempts]);

  useEffect(() => {
    saveNotebook(notebook);
  }, [notebook]);

  useEffect(() => {
    saveDailyPacks(dailyPacks);
  }, [dailyPacks]);

  useEffect(() => {
    saveStreakState(streak);
  }, [streak]);

  useEffect(() => {
    saveReminderConfig(reminderConfig);
  }, [reminderConfig]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3500);
  };

  useEffect(() => {
    const rawSaved = loadStreakState();
    const { nextState, autoFrozeDays, streakReset } = reconcileStreak(rawSaved);
    setStreak(nextState);
    if (autoFrozeDays > 0) {
      showToast(
        `${autoFrozeDays} Streak Freeze${autoFrozeDays > 1 ? 's' : ''} automatically protected your ${nextState.currentStreak}-day streak (${nextState.freezesRemaining}/2 left this week).`
      );
    } else if (streakReset) {
      showToast('Both weekly Streak Freezes were used up — streak reset to 0. Complete a session today to restart.');
    }
  }, []);

  const qualifyTodayForStreak = (sourceLabel: string) => {
    setStreak((prevStreak) => {
      const { nextState, newlyQualified } = recordDailyQualification(prevStreak);
      if (newlyQualified) {
        showToast(
          `${sourceLabel} complete — Daily Streak is now ${nextState.currentStreak} ${nextState.currentStreak === 1 ? 'Day' : 'Days'}!`
        );
      }
      return nextState;
    });
  };

  const handleToggleBlock = (
    day: number,
    blockId: string,
    blockMinutes: number,
    totalBlocks: number
  ) => {
    const existing = completedDays[day] || { completedBlockIds: [], minutesLogged: 0 };
    const hasBlock = existing.completedBlockIds.includes(blockId);
    const nextBlocks = hasBlock
      ? existing.completedBlockIds.filter((id) => id !== blockId)
      : [...existing.completedBlockIds, blockId];
    const allDone = nextBlocks.length >= totalBlocks;

    setCompletedDays((prev) => {
      const curr = prev[day] || { completedBlockIds: [], minutesLogged: 0 };
      const currHas = curr.completedBlockIds.includes(blockId);
      const updatedBlocks = currHas
        ? curr.completedBlockIds.filter((id) => id !== blockId)
        : [...curr.completedBlockIds, blockId];
      const nextMinutes = Math.max(
        0,
        curr.minutesLogged + (currHas ? -blockMinutes : blockMinutes)
      );
      const updatedAllDone = updatedBlocks.length >= totalBlocks;
      return {
        ...prev,
        [day]: {
          ...curr,
          completedBlockIds: updatedBlocks,
          minutesLogged: nextMinutes,
          completedAt: updatedAllDone ? curr.completedAt || new Date().toISOString() : undefined,
        },
      };
    });

    if (allDone && !existing.completedAt) {
      qualifyTodayForStreak(`Day ${day} Full Session`);
    }
  };

  const handleCompleteBusyMode = (day: number, option: 'speaking_part1' | 'notebook_10') => {
    setCompletedDays((prev) => {
      const curr = prev[day] || { completedBlockIds: [], minutesLogged: 0 };
      return {
        ...prev,
        [day]: {
          ...curr,
          busyModeCompletedAt: curr.busyModeCompletedAt || new Date().toISOString(),
          busyModeOption: option,
          minutesLogged: Math.max(curr.minutesLogged, 30),
        },
      };
    });
    qualifyTodayForStreak(`Day ${day} Busy Mode (30m)`);
  };

  const handleRecordAttempt = (attempt: Omit<AttemptRecord, 'id' | 'timestamp'>) => {
    const newAttempt: AttemptRecord = {
      ...attempt,
      id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toISOString(),
    };
    setAttempts((prev) => [newAttempt, ...prev]);
  };

  const isSavedTerm = (term: string): boolean => {
    const normalized = String(term ?? '').trim().toLowerCase();
    if (!normalized) return false;
    return notebook.some((entry) => String(entry?.term ?? '').trim().toLowerCase() === normalized);
  };

  const handleSaveToNotebook = (entry: Omit<NotebookEntry, 'id' | 'status' | 'createdAt'>) => {
    const cleanTerm = String(entry?.term ?? '').trim();
    if (!cleanTerm) return;
    if (isSavedTerm(cleanTerm)) {
      showToast(`"${cleanTerm}" is already in your Notebook.`);
      return;
    }
    const newItem: NotebookEntry = {
      ...entry,
      id: `nb-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      status: 'needs_review',
      createdAt: new Date().toISOString(),
    };
    setNotebook((prev) => [newItem, ...prev]);
    showToast(`Saved "${entry.term}" to Vocabulary Notebook.`);
  };

  const handleUpdateNotebookStatus = (id: string, status: 'needs_review' | 'mastered') => {
    setNotebook((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, status, lastReviewedAt: new Date().toISOString() } : item
      )
    );
  };

  const handleDeleteNotebookEntry = (id: string) => {
    setNotebook((prev) => prev.filter((item) => item.id !== id));
  };

  const handleOpenSession = (mode: 'full' | 'busy', day: number) => {
    setSelectedDay(day);
    setActiveTestContext(null);
    setNotebookFlashcardStart(false);
    setActiveTab(mode === 'full' ? 'full_session' : 'busy_mode');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLaunchSkill = (skill: SkillId, day: number, initialPrompt?: string) => {
    setSelectedDay(day);
    setLaunchedPrompt(initialPrompt);
    setActiveTestContext(null);
    if (activeTab === 'full_session' || activeTab === 'busy_mode') {
      setReturnTab(activeTab);
    } else {
      setReturnTab('dashboard');
    }
    if (skill === 'review') {
      setNotebookFlashcardStart(true);
      setActiveTab('notebook');
    } else {
      setNotebookFlashcardStart(false);
      setActiveTab(skill);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLaunchTestModule = (context: TestBankLaunchContext) => {
    setActiveTestContext(context);
    setLaunchedPrompt(undefined);
    setNotebookFlashcardStart(false);
    setReturnTab('test_bank');
    setActiveTab(context.skill);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleImportBackup = (data: SprintBackupData) => {
    setCompletedDays(data.completedDays);
    setAttempts(data.attempts);
    setNotebook(data.notebook);
    setDailyPacks(data.dailyPacks || {});
    if (data.streak) {
      setStreak(reconcileStreak(data.streak).nextState);
    }
    showToast('Backup restored successfully.');
  };

  const handleResetAllProgress = () => {
    clearAllStudyProgress();
    setCompletedDays({});
    setAttempts([]);
    setNotebook([]);
    setDailyPacks({});
    setStreak(createInitialStreakState());
    showToast('All study progress and test practice data cleared.');
  };

  const activeToday = hasQualifiedToday(streak);

  // Smart 20:30 check: automatically skips when activeToday is true, alerts only when not studied yet
  useEffect(() => {
    if (activeToday) {
      setDueReminderBanner(false);
      return;
    }

    const evaluateReminder = () => {
      if (shouldTriggerSmartReminder(reminderConfig, activeToday)) {
        const todayISO = getLocalDateISO();
        setDueReminderBanner(true);
        setReminderConfig((prev) =>
          prev.lastNotifiedDateISO === todayISO ? prev : { ...prev, lastNotifiedDateISO: todayISO }
        );
        void dispatchSystemNotification(
          'IELTS 7.5 Sprint — Keep Your Streak Alive!',
          `It’s past ${reminderConfig.reminderTime} and today isn’t logged yet. Finish a quick 30-min Busy Mode drill to protect your streak!`
        );
      }
    };

    evaluateReminder();
    const intervalId = window.setInterval(evaluateReminder, 30000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') evaluateReminder();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [activeToday, reminderConfig]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Bar: Brand + Nav + Streak Widget & Backup */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          {/* Zone 1: Brand Title */}
          <button
            type="button"
            onClick={() => setActiveTab('dashboard')}
            className="text-left text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            IELTS 7.5 Sprint
          </button>

          {/* Zone 2: Primary 3-Tab Navigation */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium" aria-label="Primary navigation">
            {NAV_ITEMS.map((item) => {
              const active =
                item.id === 'notebook'
                  ? activeTab === 'notebook'
                  : item.id === 'test_bank'
                    ? activeTab === 'test_bank' || (Boolean(activeTestContext) && activeTab !== 'dashboard')
                    : activeTab !== 'notebook' &&
                      activeTab !== 'test_bank' &&
                      !(Boolean(activeTestContext) && activeTab !== 'dashboard');
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setNotebookFlashcardStart(false);
                    if (item.id !== 'test_bank') setActiveTestContext(null);
                    setActiveTab(item.id);
                  }}
                  className={`border-b-2 py-1 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-blue-700 text-blue-700'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Streak Widget + Backup Action */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div
              className={`hidden sm:flex items-center gap-3 rounded-lg border px-3 py-1.5 text-xs ${
                activeToday
                  ? 'border-amber-200 bg-amber-50/70 text-slate-900'
                  : 'border-slate-200 bg-slate-50 text-slate-700'
              }`}
              title="Complete a Full Session (2h) or Busy Mode (30m) today to protect and extend your streak."
            >
              <span className="inline-flex items-center gap-1.5 font-semibold whitespace-nowrap">
                <Flame
                  className={`h-4 w-4 ${activeToday ? 'text-amber-600' : 'text-slate-400'}`}
                />
                <span className="font-mono-tabular">
                  {streak.currentStreak} {streak.currentStreak === 1 ? 'Day' : 'Days'}
                </span>
              </span>
              <span aria-hidden="true" className="text-slate-300">|</span>
              <span className="inline-flex items-center gap-1.5 text-slate-600 whitespace-nowrap">
                <Snowflake className="h-3.5 w-3.5 text-sky-600" />
                <span className="font-mono-tabular font-medium">
                  {streak.freezesRemaining}/2 Freezes left this week
                </span>
              </span>
            </div>

            <button
              type="button"
              onClick={() => setIsReminderOpen(true)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                reminderConfig.enabled
                  ? activeToday
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:border-emerald-400'
                    : 'border-slate-300 bg-white text-slate-800 hover:border-blue-700 hover:text-blue-700'
                  : 'border-slate-200 bg-slate-50 text-slate-500 hover:text-slate-800'
              }`}
              title={
                activeToday
                  ? `Studied today — ${reminderConfig.reminderTime} reminder skipped`
                  : `Smart daily reminder set for ${reminderConfig.reminderTime}`
              }
            >
              <Bell className="h-3.5 w-3.5" />
              <span className="font-mono-tabular hidden sm:inline">{reminderConfig.reminderTime}</span>
            </button>

            <PWAInstallButton />

            <button
              type="button"
              onClick={() => setIsBackupOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 transition-colors hover:border-blue-700 hover:text-blue-700 whitespace-nowrap shrink-0"
            >
              <Database className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Backup / Restore</span>
              <span className="sm:hidden">Backup</span>
            </button>
          </div>
        </div>

        {/* Compact Mobile Streak Banner */}
        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-4 py-1.5 text-xs sm:hidden">
          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
            <Flame className={`h-3.5 w-3.5 ${activeToday ? 'text-amber-600' : 'text-slate-400'}`} />
            <span className="font-mono-tabular">
              {streak.currentStreak} {streak.currentStreak === 1 ? 'Day' : 'Days'}
            </span>
            {activeToday && <span className="text-emerald-700">· Active today</span>}
          </span>
          <span className="inline-flex items-center gap-1 text-slate-600">
            <Snowflake className="h-3.5 w-3.5 text-sky-600" />
            <span className="font-mono-tabular">{streak.freezesRemaining}/2 Freezes left this week</span>
          </span>
        </div>

        {/* Mobile Nav Row */}
        <nav
          className="flex items-center gap-6 overflow-x-auto border-t border-slate-100 px-4 py-2 md:hidden"
          aria-label="Mobile navigation"
        >
          {NAV_ITEMS.map((item) => {
            const active =
              item.id === 'notebook'
                ? activeTab === 'notebook'
                : item.id === 'test_bank'
                  ? activeTab === 'test_bank' || (Boolean(activeTestContext) && activeTab !== 'dashboard')
                  : activeTab !== 'notebook' &&
                    activeTab !== 'test_bank' &&
                    !(Boolean(activeTestContext) && activeTab !== 'dashboard');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setNotebookFlashcardStart(false);
                  if (item.id !== 'test_bank') setActiveTestContext(null);
                  setActiveTab(item.id);
                }}
                className={`border-b-2 py-1 text-xs font-medium whitespace-nowrap shrink-0 ${
                  active ? 'border-blue-700 text-blue-700' : 'border-transparent text-slate-600'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 md:py-8 lg:px-8">
        {dueReminderBanner && !activeToday && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950">
            <div className="flex items-center gap-2.5">
              <Bell className="h-4 w-4 shrink-0 text-amber-700" />
              <span>
                <span className="font-semibold">Smart {reminderConfig.reminderTime} Check:</span> You haven’t logged today’s session yet. Complete a quick 30-min Busy Mode drill to keep your streak alive!
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setDueReminderBanner(false);
                  handleOpenSession('busy', detectedDay);
                }}
                className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 whitespace-nowrap"
              >
                Start Busy Mode (30m)
              </button>
              <button
                type="button"
                onClick={() => setDueReminderBanner(false)}
                className="rounded-lg p-1 text-amber-800 hover:bg-amber-100"
                aria-label="Dismiss reminder banner"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {activeTab !== 'dashboard' && activeTab !== 'test_bank' && activeTab !== 'notebook' && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                if (activeTab === 'full_session' || activeTab === 'busy_mode') {
                  setActiveTab('dashboard');
                } else {
                  setActiveTab(returnTab);
                }
              }}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 transition-colors hover:border-blue-700 hover:text-blue-700"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>
                {activeTab === 'full_session' || activeTab === 'busy_mode' || returnTab === 'dashboard'
                  ? `Back to Daily Sprint (Day ${selectedDay})`
                  : returnTab === 'test_bank'
                    ? 'Back to Test Bank'
                    : returnTab === 'full_session'
                      ? `Back to Full Session (Day ${selectedDay})`
                      : `Back to Busy Mode (Day ${selectedDay})`}
              </span>
            </button>
            <span className="text-xs font-medium text-slate-500">
              {activeTestContext
                ? `${activeTestContext.testTitle} · ${NON_DASHBOARD_LABELS[activeTab]}`
                : `Day ${selectedDay} · ${NON_DASHBOARD_LABELS[activeTab]}`}
            </span>
          </div>
        )}
        <ErrorBoundary key={`${activeTab}-${selectedDay}-${activeTestContext?.moduleKey ?? 'sprint'}`}>
          {activeTab === 'dashboard' && (
          <DashboardView
            selectedDay={selectedDay}
            onSelectDay={setSelectedDay}
            onOpenSession={handleOpenSession}
            completedDays={completedDays}
            attempts={attempts}
            notebook={notebook}
            streak={streak}
            activeToday={activeToday}
          />
        )}

        {activeTab === 'test_bank' && (
          <TestBankView
            attempts={attempts}
            onLaunchTestModule={handleLaunchTestModule}
          />
        )}

        {(activeTab === 'full_session' || activeTab === 'busy_mode') && (
          <SessionWorkspaceView
            mode={activeTab === 'full_session' ? 'full' : 'busy'}
            onChangeMode={(nextMode) => setActiveTab(nextMode === 'full' ? 'full_session' : 'busy_mode')}
            dayPlan={CURRICULUM_DAYS[selectedDay - 1] || CURRICULUM_DAYS[0]}
            completion={completedDays[selectedDay] || { completedBlockIds: [], minutesLogged: 0 }}
            notebook={notebook}
            onToggleBlock={handleToggleBlock}
            onLaunchSkill={handleLaunchSkill}
            onSaveToNotebook={handleSaveToNotebook}
            onUpdateNotebookStatus={handleUpdateNotebookStatus}
            onRecordAttempt={handleRecordAttempt}
            onCompleteBusyMode={handleCompleteBusyMode}
            isSavedTerm={isSavedTerm}
          />
        )}

        {activeTab === 'speaking' && (
          <SpeakingLab
            key={activeTestContext ? `sp-${activeTestContext.moduleKey}` : `sp-${selectedDay}`}
            selectedDay={selectedDay}
            initialPrompt={launchedPrompt}
            testContext={activeTestContext ?? undefined}
            onRecordAttempt={handleRecordAttempt}
            onSaveToNotebook={handleSaveToNotebook}
            isSavedTerm={isSavedTerm}
            onProceedNextBlock={
              activeTestContext
                ? undefined
                : () => {
                    const plan = CURRICULUM_DAYS[selectedDay - 1];
                    const nextBlock = plan?.blocks[1];
                    if (nextBlock) {
                      handleLaunchSkill(nextBlock.skill, selectedDay);
                    } else {
                      setActiveTab('dashboard');
                    }
                  }
            }
          />
        )}

        {activeTab === 'writing' && (
          <WritingLab
            key={activeTestContext ? `wr-${activeTestContext.moduleKey}` : `wr-${selectedDay}`}
            selectedDay={selectedDay}
            testContext={activeTestContext ?? undefined}
            onRecordAttempt={handleRecordAttempt}
            onSaveToNotebook={handleSaveToNotebook}
            isSavedTerm={isSavedTerm}
          />
        )}

        {activeTab === 'reading' && (
          <ReadingLab
            key={activeTestContext ? `rd-${activeTestContext.moduleKey}` : `rd-${selectedDay}`}
            selectedDay={selectedDay}
            testContext={activeTestContext ?? undefined}
            onRecordAttempt={handleRecordAttempt}
            onSaveToNotebook={handleSaveToNotebook}
            isSavedTerm={isSavedTerm}
          />
        )}

        {activeTab === 'listening' && (
          <ListeningLab
            key={activeTestContext ? `ls-${activeTestContext.moduleKey}` : `ls-${selectedDay}`}
            selectedDay={selectedDay}
            testContext={activeTestContext ?? undefined}
            onRecordAttempt={handleRecordAttempt}
            onSaveToNotebook={handleSaveToNotebook}
            isSavedTerm={isSavedTerm}
          />
        )}

        {activeTab === 'notebook' && (
          <NotebookView
            entries={notebook}
            onAddEntry={handleSaveToNotebook}
            onUpdateStatus={handleUpdateNotebookStatus}
            onDeleteEntry={handleDeleteNotebookEntry}
            initialReviewMode={notebookFlashcardStart}
          />
        )}
        </ErrorBoundary>
      </main>

      {/* Subtle Toast Confirmation */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-900 px-4 py-2.5 text-xs font-medium text-white shadow-lg"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Backup / Restore Modal */}
      <BackupModal
        isOpen={isBackupOpen}
        onClose={() => setIsBackupOpen(false)}
        completedDays={completedDays}
        attempts={attempts}
        notebook={notebook}
        dailyPacks={dailyPacks}
        streak={streak}
        onImport={handleImportBackup}
        onResetAll={handleResetAllProgress}
      />

      {/* Smart 20:30 Daily Reminder Modal */}
      <SmartReminderModal
        isOpen={isReminderOpen}
        onClose={() => setIsReminderOpen(false)}
        config={reminderConfig}
        onUpdateConfig={setReminderConfig}
        activeToday={activeToday}
        onShowToast={showToast}
      />

      {/* PWA Offline Banner */}
      <OfflineIndicator />
    </div>
  );
}
