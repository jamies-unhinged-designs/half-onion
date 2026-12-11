// One local reminder a day, only when something is about to turn (ARCHITECTURE.md §2).
// Scheduled on the device: no push service. In a browser this works while the app
// is open or installed; the Capacitor build uses the platform's local notifications.
import { daysBetween, type IsoDate } from '@half-onion/core';
import type { AppState } from './state.ts';
import { isUseUpNight } from './rituals.ts';
import { t } from './i18n.ts';

export interface ReminderPlan {
  at: Date;
  title: string;
  body: string;
}

export function planReminder(state: AppState, foodName: (id: string) => string, now: Date, today: IsoDate): ReminderPlan | null {
  if (!state.setup.reminders) return null;
  const urgent = state.shelf
    .filter((s) => s.storage !== 'freezer')
    .map((s) => ({ s, days: daysBetween(today, s.useBy) }))
    .filter(({ days }) => days >= 0 && days <= 1)
    .sort((a, b) => a.days - b.days);
  const useUp = isUseUpNight(state, today) && state.shelf.some((s) => s.storage !== 'freezer');
  if (urgent.length === 0 && !useUp) return null;
  const [h, m] = state.setup.dinnerTime.split(':').map(Number);
  const at = new Date(now);
  at.setHours(h || 17, m || 0, 0, 0);
  if (at <= now) return null; // today's slot has passed; one a day at most
  if (urgent.length === 0) {
    return { at, title: t('appName'), body: t('reminder.useUp') };
  }
  const names = [...new Set(urgent.map(({ s }) => foodName(s.foodId)))].slice(0, 2);
  const days = urgent[0].days;
  return {
    at,
    title: t('appName'),
    body: t('reminder.urgent', { foods: names.join(t('reminder.and')), days: t(days === 0 ? 'days.0' : 'days.1') }),
  };
}
