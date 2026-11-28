import React, { useState } from 'react';
import {
  Bell,
  BellOff,
  Calendar,
  CheckCircle2,
  Clock,
  Info,
  Send,
  Smartphone,
  X,
} from 'lucide-react';
import { triggerTextDownload } from '../utils/notebookExport';
import {
  SmartReminderConfig,
  buildDailyCalendarICS,
  dispatchSystemNotification,
} from '../utils/reminder';

interface SmartReminderModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: SmartReminderConfig;
  onUpdateConfig: (next: SmartReminderConfig) => void;
  activeToday: boolean;
  onShowToast: (msg: string) => void;
}

export const SmartReminderModal: React.FC<SmartReminderModalProps> = ({
  isOpen,
  onClose,
  config,
  onUpdateConfig,
  activeToday,
  onShowToast,
}) => {
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>(() =>
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported'
  );
  const [testStatus, setTestStatus] = useState<string | null>(null);

  if (!isOpen) return null;

  const requestNotificationPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setPermission('unsupported');
      setTestStatus('This browser view does not support web notifications. Use the 20:30 Calendar option below.');
      return;
    }

    const result = await Notification.requestPermission();
    setPermission(result);
    if (result === 'granted') {
      onUpdateConfig({ ...config, enabled: true });
      await dispatchSystemNotification(
        'IELTS 7.5 Smart Reminder Active',
        `We will remind you at ${config.reminderTime} only if you have not logged a session that day.`
      );
      setTestStatus('Notifications enabled! You will only be alerted when today’s streak is still incomplete.');
    } else if (result === 'denied') {
      setTestStatus('Permission was blocked. Enable notifications in Safari/Browser Site Settings, or use the 20:30 Calendar option.');
    }
  };

  const handleSendTest = async () => {
    if (permission !== 'granted') {
      await requestNotificationPermission();
      return;
    }
    const ok = await dispatchSystemNotification(
      'IELTS 7.5 Sprint — Smart Check Test',
      activeToday
        ? `Today’s streak is already complete! At ${config.reminderTime}, this alert stays silent automatically.`
        : `It’s ${config.reminderTime} and today isn’t logged yet — do a quick 30-min Busy Mode drill to protect your streak!`
    );
    setTestStatus(
      ok
        ? 'Test notification sent.'
        : 'Could not display system popup here (common in embedded previews); try installing as PWA or opening directly.'
    );
  };

  const handleDownloadCalendar = () => {
    const appUrl = typeof window !== 'undefined' ? window.location.origin : 'https://ielts-sprint.app';
    const ics = buildDailyCalendarICS(config.reminderTime, appUrl);
    triggerTextDownload('ielts-daily-2030-reminder.ics', ics, 'text/calendar;charset=utf-8');
    onShowToast(`Downloaded daily ${config.reminderTime} Calendar reminder (.ics).`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Smart Daily Reminder (Default 20:30)</h2>
            <p className="mt-1 text-xs text-slate-600">
              Checks your streak status daily: stays silent if you already studied today, and alerts you only if you haven’t.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close reminder modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Today's Smart Skip Status */}
        <div
          className={`mt-4 flex items-start gap-3 rounded-lg border p-3.5 text-xs ${
            activeToday
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-amber-200 bg-amber-50 text-amber-900'
          }`}
        >
          {activeToday ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
          ) : (
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          )}
          <div>
            <div className="font-semibold">
              {activeToday
                ? `Studied Today — ${config.reminderTime} Alert Automatically Skipped`
                : `Not Logged Yet Today — Smart Alert Armed for ${config.reminderTime}`}
            </div>
            <p className="mt-0.5 leading-relaxed opacity-90">
              {activeToday
                ? 'Because you already completed a Full Session or Busy Mode today, you will not be bothered tonight.'
                : `Once you finish either Full Session (2h) or Busy Mode (30m) before ${config.reminderTime}, tonight’s reminder automatically cancels itself.`}
            </p>
          </div>
        </div>

        {/* Toggle + Time Picker */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3.5">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onUpdateConfig({ ...config, enabled: !config.enabled })}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                config.enabled
                  ? 'border-blue-700 bg-blue-700 text-white'
                  : 'border-slate-300 bg-white text-slate-700'
              }`}
            >
              {config.enabled ? <Bell className="h-3.5 w-3.5" /> : <BellOff className="h-3.5 w-3.5" />}
              <span>{config.enabled ? 'Smart Check On' : 'Smart Check Off'}</span>
            </button>
            <span className="text-xs text-slate-600">Daily check time:</span>
          </div>

          <input
            type="time"
            value={config.reminderTime}
            onChange={(e) =>
              onUpdateConfig({
                ...config,
                reminderTime: e.target.value || '20:30',
                lastNotifiedDateISO: undefined,
              })
            }
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono-tabular text-xs font-semibold text-slate-900"
            aria-label="Daily reminder time"
          />
        </div>

        {/* Browser / PWA Push Permission */}
        <div className="mt-4 rounded-lg border border-slate-200 bg-white p-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                <Smartphone className="h-4 w-4 text-blue-700" />
                <span>In-App & PWA System Notifications</span>
              </div>
              <p className="mt-1 text-xs text-slate-600">
                Status:{' '}
                <span className="font-semibold text-slate-800">
                  {permission === 'granted'
                    ? 'Allowed'
                    : permission === 'denied'
                      ? 'Blocked'
                      : permission === 'unsupported'
                        ? 'Not supported in this frame'
                        : 'Not enabled yet'}
                </span>
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {permission !== 'granted' ? (
                <button
                  type="button"
                  onClick={requestNotificationPermission}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800"
                >
                  <Bell className="h-3.5 w-3.5" />
                  <span>Enable Alerts</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSendTest}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 hover:border-blue-700 hover:text-blue-700"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Test Alert</span>
                </button>
              )}
            </div>
          </div>

          {testStatus && (
            <p className="mt-2.5 rounded border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
              {testStatus}
            </p>
          )}
        </div>

        {/* Closed-Browser Guarantee: Calendar (Phone + Email) */}
        <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                <Calendar className="h-4 w-4 text-blue-700" />
                <span>Phone + Email Safety Net (Even When App Is Closed)</span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Browsers cannot wake up a closed tab on iPhone. Import this 90-day {config.reminderTime} schedule into Google Calendar or Apple Calendar to get guaranteed phone push + email alerts.
              </p>
            </div>
            <button
              type="button"
              onClick={handleDownloadCalendar}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:border-blue-700 hover:text-blue-700 whitespace-nowrap"
            >
              <Calendar className="h-3.5 w-3.5" />
              <span>Download .ICS</span>
            </button>
          </div>
        </div>

        {/* Quick Setup Guide */}
        <div className="mt-4 rounded-lg border border-blue-100 bg-blue-50/40 p-4 text-xs text-slate-700">
          <div className="flex items-center gap-1.5 font-semibold text-blue-900">
            <Info className="h-3.5 w-3.5 text-blue-700" />
            <span>How It Works</span>
          </div>
          <ul className="mt-1.5 space-y-1 leading-relaxed list-disc pl-4">
            <li>
              <span className="font-semibold">Smart Skip (App / Tab Open or Mac Desktop):</span> At {config.reminderTime}, the app checks if today is already logged. Studied today = silent. Not studied = popup notification + quick Busy Mode banner.
            </li>
            <li>
              <span className="font-semibold">iPhone Mini App:</span> In Safari, tap <span className="font-semibold">Share → Add to Home Screen</span>, open the installed app, and tap <span className="font-semibold">Enable Alerts</span>.
            </li>
            <li>
              <span className="font-semibold">Email + Closed-Phone Backup:</span> Open the downloaded <span className="font-mono-tabular">.ics</span> file with Google Calendar and add an Email notification at 0 minutes before {config.reminderTime}.
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};
