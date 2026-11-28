import { SPRINT_END_ISO, SPRINT_START_ISO } from '../data/curriculum';

export interface SmartReminderConfig {
  enabled: boolean;
  reminderTime: string; // HH:MM in 24-hour local time, default "20:30"
  lastNotifiedDateISO?: string;
}

const REMINDER_KEY = 'ielts_sprint_smart_reminder_v1';

export const DEFAULT_REMINDER_CONFIG: SmartReminderConfig = {
  enabled: true,
  reminderTime: '20:30',
};

export function loadReminderConfig(): SmartReminderConfig {
  try {
    const raw = localStorage.getItem(REMINDER_KEY);
    if (!raw) return { ...DEFAULT_REMINDER_CONFIG };
    const parsed = JSON.parse(raw) as Partial<SmartReminderConfig>;
    return {
      enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : true,
      reminderTime:
        typeof parsed.reminderTime === 'string' && /^\d{2}:\d{2}$/.test(parsed.reminderTime)
          ? parsed.reminderTime
          : '20:30',
      lastNotifiedDateISO:
        typeof parsed.lastNotifiedDateISO === 'string' ? parsed.lastNotifiedDateISO : undefined,
    };
  } catch {
    return { ...DEFAULT_REMINDER_CONFIG };
  }
}

export function saveReminderConfig(config: SmartReminderConfig): void {
  try {
    localStorage.setItem(REMINDER_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota errors
  }
}

export function getLocalHHMM(now: Date = new Date()): string {
  const h = String(now.getHours()).padStart(2, '0');
  const m = String(now.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

export function getLocalDateISO(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function shouldTriggerSmartReminder(
  config: SmartReminderConfig,
  activeToday: boolean,
  now: Date = new Date()
): boolean {
  if (!config.enabled) return false;
  if (activeToday) return false; // Studied today -> stay silent!

  const todayISO = getLocalDateISO(now);
  if (config.lastNotifiedDateISO === todayISO) return false;

  const currentHHMM = getLocalHHMM(now);
  return currentHHMM >= config.reminderTime;
}

export async function dispatchSystemNotification(title: string, body: string): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        await reg.showNotification(title, {
          body,
          icon: '/pwa-192x192.png',
          badge: '/pwa-192x192.png',
          tag: 'ielts-daily-streak-reminder',
        });
        return true;
      }
    }
    new Notification(title, {
      body,
      icon: '/pwa-192x192.png',
      tag: 'ielts-daily-streak-reminder',
    });
    return true;
  } catch {
    return false;
  }
}

export function buildDailyCalendarICS(reminderTime: string, appUrl: string): string {
  const [hhStr, mmStr] = reminderTime.split(':');
  const hh = (hhStr || '20').padStart(2, '0');
  const mm = (mmStr || '30').padStart(2, '0');

  // Start on sprint start or today if already inside sprint
  const todayISO = getLocalDateISO();
  const startISO = todayISO > SPRINT_START_ISO && todayISO <= SPRINT_END_ISO ? todayISO : SPRINT_START_ISO;
  const startDateCompact = startISO.replace(/-/g, '');
  const endDateCompact = SPRINT_END_ISO.replace(/-/g, '');

  const dtStamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const uid = `ielts-sprint-2030-${startDateCompact}@ielts75sprint`;

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//IELTS 7.5 Sprint//Smart Streak Reminder//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART:${startDateCompact}T${hh}${mm}00`,
    `DURATION:PT30M`,
    `RRULE:FREQ=DAILY;UNTIL=${endDateCompact}T235959`,
    'SUMMARY:IELTS 7.5 Sprint — Keep Your Streak Alive!',
    `DESCRIPTION:If you already completed Full Session (2h) or Busy Mode (30m) today\\, you can skip this! Otherwise open ${appUrl} for a quick 30-min Busy Mode drill.`,
    `URL:${appUrl}`,
    'BEGIN:VALARM',
    'TRIGGER:PT0M',
    'ACTION:DISPLAY',
    'DESCRIPTION:Check IELTS 7.5 Sprint — protect your Daily Streak with Full Session or 30m Busy Mode.',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}
