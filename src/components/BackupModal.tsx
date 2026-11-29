import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Cloud,
  Download,
  Loader2,
  LogIn,
  LogOut,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useFirebase } from '../contexts/FirebaseContext';
import { AttemptRecord, DailyLessonPack, DayCompletion, NotebookEntry, SprintBackupData, StreakState } from '../types';
import { buildBackupPayload, parseAndValidateBackup } from '../utils/storage';

interface BackupModalProps {
  isOpen: boolean;
  onClose: () => void;
  completedDays: Record<number, DayCompletion>;
  attempts: AttemptRecord[];
  notebook: NotebookEntry[];
  dailyPacks: Record<number, DailyLessonPack>;
  streak: StreakState;
  onImport: (data: SprintBackupData) => void;
  onResetAll: () => void;
  syncAccountEmail?: string | null;
}

export const BackupModal: React.FC<BackupModalProps> = ({
  isOpen,
  onClose,
  completedDays,
  attempts,
  notebook,
  dailyPacks,
  streak,
  onImport,
  onResetAll,
  syncAccountEmail,
}) => {
  const { user, authLoading, signInWithGoogle, signInWithGoogleRedirect, signOutUser } = useFirebase();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  if (!isOpen) return null;

  const handleExport = () => {
    const payload = buildBackupPayload(completedDays, attempts, notebook, dailyPacks, streak);
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `ielts-75-sprint-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    setStatusMessage({ type: 'success', text: 'Backup JSON exported to your downloads folder.' });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const validated = parseAndValidateBackup(text);
      onImport(validated);
      setStatusMessage({
        type: 'success',
        text: `Restored ${Object.keys(validated.completedDays).length} day logs, ${validated.attempts.length} attempts, and ${validated.notebook.length} notebook entries.`,
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to parse backup JSON file.',
      });
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const completedCount = Object.values(completedDays).filter((d) => d.completedAt).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="backup-modal-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-lg">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h2 id="backup-modal-title" className="text-lg font-semibold text-slate-900">
              Progress Backup & Restore
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {syncAccountEmail
                ? `Synced automatically across devices via Google (${syncAccountEmail}). You can also export a JSON snapshot anytime.`
                : 'Your study data is saved automatically in this browser. Sign in with Google to sync across devices, or export a JSON snapshot.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setConfirmReset(false);
              onClose();
            }}
            className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close backup dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50/80 p-3.5">
          {user ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                  <Cloud className="h-3.5 w-3.5 shrink-0" />
                  <span>Cloud Sync Active</span>
                </div>
                <div className="mt-0.5 truncate text-xs text-slate-700">
                  {user.email || user.displayName || 'Signed in with Google'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => void signOutUser()}
                disabled={authLoading}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-60 whitespace-nowrap"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign out</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                  <Cloud className="h-3.5 w-3.5 text-blue-700" />
                  <span>Google Cloud Sync</span>
                </div>
                <p className="mt-0.5 text-xs text-slate-600">
                  Sign in once to sync your 90-day streak & scores across Safari, laptop, and installed app.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void signInWithGoogle()}
                  disabled={authLoading}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap"
                >
                  {authLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <LogIn className="h-3.5 w-3.5" />}
                  <span>Sign in with Google</span>
                </button>
                <button
                  type="button"
                  onClick={() => void signInWithGoogleRedirect()}
                  disabled={authLoading}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-60 whitespace-nowrap"
                  title="Use redirect flow if Safari or installed app blocks pop-ups"
                >
                  Safari / App Redirect
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 border-b border-slate-100 pb-5 text-center sm:grid-cols-4">
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-3">
            <div className="font-mono-tabular text-xl font-semibold text-slate-900">{completedCount}</div>
            <div className="mt-0.5 text-xs text-slate-600">Days Done</div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-3">
            <div className="font-mono-tabular text-xl font-semibold text-slate-900">{streak.currentStreak}d</div>
            <div className="mt-0.5 text-xs text-slate-600">Current Streak</div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-3">
            <div className="font-mono-tabular text-xl font-semibold text-slate-900">{attempts.length}</div>
            <div className="mt-0.5 text-xs text-slate-600">Attempts</div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-3">
            <div className="font-mono-tabular text-xl font-semibold text-slate-900">{notebook.length}</div>
            <div className="mt-0.5 text-xs text-slate-600">Notebook</div>
          </div>
        </div>

        <div className="mt-5 space-y-3">
          <button
            type="button"
            onClick={handleExport}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-800 whitespace-nowrap"
          >
            <Download className="h-4 w-4" />
            Export Data (JSON)
          </button>

          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileChange}
              className="hidden"
              id="import-json-input"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap"
            >
              <Upload className="h-4 w-4" />
              Import Data (JSON)
            </button>
          </div>

          <div className="border-t border-slate-100 pt-3">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-red-200 bg-red-50/60 px-4 py-2 text-xs font-medium text-red-700 transition-colors hover:bg-red-100 whitespace-nowrap"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Reset All Progress (Fresh Start)
              </button>
            ) : (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3">
                <p className="text-xs font-medium text-red-900">
                  Clear all completed days, test attempts, streak, and notebook entries?
                </p>
                <div className="mt-2.5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onResetAll();
                      setConfirmReset(false);
                      setStatusMessage({
                        type: 'success',
                        text: 'All practice data and progress cleared to zero.',
                      });
                    }}
                    className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-red-700 whitespace-nowrap"
                  >
                    Confirm Reset Everything
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {statusMessage && (
          <div
            className={`mt-4 flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-sm ${
              statusMessage.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-red-200 bg-red-50 text-red-900'
            }`}
          >
            {statusMessage.type === 'success' ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
            ) : (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
            )}
            <span>{statusMessage.text}</span>
          </div>
        )}
      </div>
    </div>
  );
};
