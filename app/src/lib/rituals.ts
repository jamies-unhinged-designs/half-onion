// Weekly rituals (ARCHITECTURE.md §3, §4): use-up night, the shop-lighter list
// and the weekly recap. Pure functions over household state.
import { addDays, daysBetween, dayNumber, tally, type Food, type IsoDate, type Suggestion } from '@half-onion/core';
import type { Pack } from '@half-onion/data';
import type { AppState } from './state.ts';

/** Day of the week for an ISO date, 0 = Sunday. */
export function weekday(date: IsoDate): number {
  return (((dayNumber(date) + 4) % 7) + 7) % 7; // day 0 of the epoch, 1970-01-01, was a Thursday
}

/** The next shopping day on or after today, or null when none is set. */
export function nextShoppingDay(state: AppState, today: IsoDate): IsoDate | null {
  const day = state.setup.shoppingDay;
  if (day === null) return null;
  return addDays(today, (day - weekday(today) + 7) % 7);
}

/** Use-up night is the evening before shopping day. */
export function isUseUpNight(state: AppState, today: IsoDate): boolean {
  const next = nextShoppingDay(state, addDays(today, 1));
  return next === addDays(today, 1);
}

/** The clear-the-fridge dinner: the suggestion that uses the most shelf items, most urgent first on ties. */
export function useUpDinner(suggestions: Suggestion[]): Suggestion | null {
  let best: Suggestion | null = null;
  let bestCount = 0;
  for (const s of suggestions) {
    const count = s.fills.filter((f) => f.shelfItem).length;
    if (count > bestCount) { best = s; bestCount = count; }
  }
  return best;
}

export interface LighterHint { foodId: string; kind: 'still_have' | 'often_binned'; days?: number; times?: number }

/**
 * The shop-lighter list: perishables that will still be good after shopping day,
 * and foods binned at least twice in the last four weeks.
 */
export function shopLighter(state: AppState, today: IsoDate): LighterHint[] {
  const shop = nextShoppingDay(state, today) ?? today;
  const hints: LighterHint[] = [];
  const seen = new Set<string>();
  for (const item of [...state.shelf].sort((a, b) => b.useBy.localeCompare(a.useBy))) {
    if (seen.has(item.foodId) || item.storage === 'freezer') continue;
    const days = daysBetween(shop, item.useBy);
    if (days >= 2) { hints.push({ foodId: item.foodId, kind: 'still_have', days: daysBetween(today, item.useBy) }); seen.add(item.foodId); }
  }
  const since = addDays(today, -28);
  const binned = new Map<string, number>();
  for (const e of state.events) {
    if (e.type === 'binned' && e.at >= since && !e.foodId.startsWith('leftover:')) binned.set(e.foodId, (binned.get(e.foodId) ?? 0) + 1);
  }
  for (const [foodId, times] of binned) {
    if (times >= 2 && !seen.has(foodId)) hints.push({ foodId, kind: 'often_binned', times });
  }
  return hints;
}

export interface Recap { dinners: number; rescues: number; binned: number; aboutSaved: number }

/** The last seven days, today included. */
export function weeklyRecap(state: AppState, pack: Pack, today: IsoDate): Recap {
  const since = addDays(today, -6);
  const events = state.events.filter((e) => e.at >= since && e.at <= today);
  const foods = new Map<string, Food>(pack.foods.map((f) => [f.id, f]));
  const totals = tally(events, foods, pack.prices);
  return { dinners: state.cooked.filter((c) => c.at >= since && c.at <= today).length, ...totals };
}
