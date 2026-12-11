// Household state on this device, and the pure changes the app makes to it.
// Kept free of Svelte so it can be tested with node --test.
import {
  addDays, daysBetween, defaultStorage, freezeItem, recordEvent, type Amount, type Food, type IsoDate, type ShelfEvent,
  type ShelfItem, type Storage, type Suggestion,
} from '@half-onion/core';

export const STATE_VERSION = 1;
export const STORAGE_KEY = 'half-onion:v1';

export interface Setup {
  region: string;
  diets: string[];
  allergens: string[];
  exclusions: string[];
  equipment: string[];
  staples: string[];
  /** Local time, HH:MM, for the optional daily reminder. */
  dinnerTime: string;
  reminders: boolean;
  nudges: boolean;
  /** Day of the week the household shops, 0 = Sunday. Null when unset. */
  shoppingDay: number | null;
}

export interface ListItem {
  id: string;
  foodId?: string;
  text: string;
  note?: string;
  addedOn: IsoDate;
  tickedOn?: IsoDate;
  /** The shelf item made when this was ticked, so unticking can take it back off. */
  shelfItemId?: string;
}

export interface Leftover {
  id: string;
  name: string;
  templateId: string;
  useBy: IsoDate;
  addedOn: IsoDate;
}

export interface AppState {
  version: number;
  setupDone: boolean;
  setup: Setup;
  shelf: (ShelfItem & { id: string })[];
  events: ShelfEvent[];
  picks: Record<string, number>;
  recentFamilies: string[];
  list: ListItem[];
  /** Cooked dishes saved as leftovers. Kept apart from the engine's shelf. */
  leftovers: Leftover[];
  /** Dates the household cooked from a suggestion, used in the weekly recap. */
  cooked: { at: IsoDate; templateId: string }[];
}

export function initialState(region = 'gb'): AppState {
  return {
    version: STATE_VERSION,
    setupDone: false,
    setup: {
      region,
      diets: [],
      allergens: [],
      exclusions: [],
      equipment: ['hob', 'oven'],
      staples: [],
      dinnerTime: '17:00',
      reminders: false,
      nudges: true,
      shoppingDay: null,
    },
    shelf: [],
    events: [],
    picks: {},
    recentFamilies: [],
    list: [],
    leftovers: [],
    cooked: [],
  };
}

let counter = 0;
export function newId(): string {
  counter = (counter + 1) % 1_000_000;
  return `${Date.now().toString(36)}-${counter.toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Parse saved state, falling back to a fresh state if it is missing or unreadable. */
export function parseState(text: string | null): AppState {
  if (!text) return initialState();
  try {
    const data = JSON.parse(text) as Partial<AppState>;
    if (data.version !== STATE_VERSION || typeof data.setup !== 'object') return initialState();
    const fresh = initialState();
    return { ...fresh, ...data, setup: { ...fresh.setup, ...data.setup } } as AppState;
  } catch {
    return initialState();
  }
}

export interface NewItem {
  foodId: string;
  storage: Storage;
  amount: Amount;
  useBy: IsoDate;
  origin: ShelfItem['origin'];
}

export function addItem(state: AppState, item: NewItem, today: IsoDate): AppState {
  return { ...state, shelf: [...state.shelf, { ...item, id: newId(), addedOn: today }] };
}

export function updateItem(state: AppState, id: string, change: Partial<ShelfItem>): AppState {
  return { ...state, shelf: state.shelf.map((s) => (s.id === id ? { ...s, ...change, id } : s)) };
}

/** Used, froze, shared or binned. Freezing keeps the item, with its freezer date. */
export function resolveItem(
  state: AppState, id: string, type: 'used' | 'frozen' | 'shared' | 'binned', today: IsoDate,
  food: Food | undefined, freezerUseBy?: IsoDate,
): AppState {
  const item = state.shelf.find((s) => s.id === id);
  if (!item) return state;
  const event = recordEvent(item, type, today);
  if (type === 'frozen') {
    const frozen = food ? freezeItem(item, food, today) : null;
    const useBy = frozen?.useBy ?? freezerUseBy;
    if (!useBy) return state;
    return { ...updateItem(state, id, { storage: 'freezer', useBy }), events: [...state.events, event] };
  }
  return { ...state, shelf: state.shelf.filter((s) => s.id !== id), events: [...state.events, event] };
}

/** Cooking a suggestion marks the shelf items it used, and teaches the household's taste. */
export function cook(state: AppState, suggestion: Suggestion, today: IsoDate): AppState {
  const used = new Set<string>();
  for (const fill of suggestion.fills) {
    const item = fill.shelfItem as (ShelfItem & { id?: string }) | null;
    if (item?.id) used.add(item.id);
  }
  const events = state.shelf.filter((s) => used.has(s.id)).map((s) => ({ ...recordEvent(s, 'used', today), templateId: suggestion.templateId }));
  return {
    ...state,
    shelf: state.shelf.filter((s) => !used.has(s.id)),
    events: [...state.events, ...events],
    picks: { ...state.picks, [suggestion.templateId]: (state.picks[suggestion.templateId] ?? 0) + 1 },
    recentFamilies: [suggestion.family, ...state.recentFamilies].slice(0, 7),
    cooked: [...state.cooked, { at: today, templateId: suggestion.templateId }],
  };
}

/** "Made extra": leftovers are kept with the short life the household confirmed. */
export function addLeftover(state: AppState, name: string, templateId: string, useBy: IsoDate, today: IsoDate): AppState {
  return { ...state, leftovers: [...state.leftovers, { id: newId(), name, templateId, useBy, addedOn: today }] };
}

export function resolveLeftover(state: AppState, id: string, type: 'used' | 'binned', today: IsoDate): AppState {
  const left = state.leftovers.find((l) => l.id === id);
  if (!left) return state;
  const days = daysBetween(today, left.useBy);
  const event: ShelfEvent = { type, foodId: `leftover:${left.templateId}`, at: today, rescued: type === 'used' && days >= 0 && days <= 2 };
  return { ...state, leftovers: state.leftovers.filter((l) => l.id !== id), events: [...state.events, event] };
}

// --- Shopping list -------------------------------------------------------

/** Adds to the list, unless the same food or text is already waiting there. */
export function addListItem(state: AppState, entry: { foodId?: string; text: string; note?: string }, today: IsoDate): AppState {
  const text = entry.text.trim();
  if (!text) return state;
  const key = (i: { foodId?: string; text: string }) => i.foodId ?? i.text.trim().toLowerCase();
  if (state.list.some((i) => !i.tickedOn && key(i) === key({ ...entry, text }))) return state;
  const item: ListItem = { id: newId(), text, addedOn: today };
  if (entry.foodId) item.foodId = entry.foodId;
  if (entry.note?.trim()) item.note = entry.note.trim();
  return { ...state, list: [...state.list, item] };
}

export function removeListItem(state: AppState, id: string): AppState {
  return { ...state, list: state.list.filter((i) => i.id !== id) };
}

/**
 * What ticking a food does to the shelf: nothing for staples, dry goods and free text;
 * a shelf item with the sourced date when the pack has one; otherwise ask for the pack date.
 */
export type ShelfPlan = { kind: 'none' } | { kind: 'auto'; storage: Storage; useBy: IsoDate } | { kind: 'ask'; storage: Storage };

export function shelfPlan(food: Food | undefined, staples: string[], today: IsoDate, perishable: (f: Food) => boolean): ShelfPlan {
  if (!food || staples.includes(food.id) || !perishable(food)) return { kind: 'none' };
  let storage: Storage = 'fridge';
  try { storage = defaultStorage(food); } catch { /* no sourced life: fridge, and ask for the date */ }
  const days = food.shelfLifeDays[storage];
  return days === undefined ? { kind: 'ask', storage } : { kind: 'auto', storage, useBy: addDays(today, days) };
}

/** Ticks an item off. With a shelf entry, the food goes onto the shelf in the same step. */
export function tickListItem(state: AppState, id: string, today: IsoDate, toShelf?: { storage: Storage; useBy: IsoDate }): AppState {
  const item = state.list.find((i) => i.id === id);
  if (!item || item.tickedOn) return state;
  let next = state;
  let shelfItemId: string | undefined;
  if (toShelf && item.foodId) {
    shelfItemId = newId();
    next = { ...next, shelf: [...next.shelf, { foodId: item.foodId, storage: toShelf.storage, amount: 'full', useBy: toShelf.useBy, origin: 'list', addedOn: today, id: shelfItemId }] };
  }
  const ticked: ListItem = { ...item, tickedOn: today };
  if (shelfItemId) ticked.shelfItemId = shelfItemId;
  return { ...next, list: next.list.map((i) => (i.id === id ? ticked : i)) };
}

/** Unticks, and takes back the shelf item the tick made if it is still there. */
export function untickListItem(state: AppState, id: string): AppState {
  const item = state.list.find((i) => i.id === id);
  if (!item?.tickedOn) return state;
  const { tickedOn: _t, shelfItemId, ...rest } = item;
  return {
    ...state,
    shelf: shelfItemId ? state.shelf.filter((s) => s.id !== shelfItemId) : state.shelf,
    list: state.list.map((i) => (i.id === id ? rest : i)),
  };
}

export function clearTicked(state: AppState): AppState {
  return { ...state, list: state.list.filter((i) => !i.tickedOn) };
}

/** "Just shopped": foods tapped on the grid go straight onto the shelf. */
export function justShopped(state: AppState, entries: { foodId: string; storage: Storage; useBy: IsoDate }[], today: IsoDate): AppState {
  const added = entries.map((e) => ({ ...e, amount: 'full' as const, origin: 'just_shopped' as const, addedOn: today, id: newId() }));
  return { ...state, shelf: [...state.shelf, ...added] };
}

/** Days left on the soonest shelf item of this food, for a "you have some" hint. */
export function onShelf(state: AppState, foodId: string, today: IsoDate): number | null {
  const days = state.shelf.filter((s) => s.foodId === foodId).map((s) => daysBetween(today, s.useBy));
  return days.length ? Math.min(...days) : null;
}

/** Quick pick: the foods tapped become stand-in shelf items that need using today. */
export function quickPickShelf(foodIds: string[], today: IsoDate): ShelfItem[] {
  return foodIds.map((foodId) => ({ foodId, storage: 'fridge', amount: 'full', useBy: today, origin: 'quick_pick' }));
}

/** Items that have sat on the shelf a long time get a gentle "still got this?" instead of a guilt screen. */
export function staleItems(state: AppState, today: IsoDate, days = 14): string[] {
  return state.shelf.filter((s) => s.addedOn && addDays(s.addedOn, days) <= today && s.storage !== 'freezer').map((s) => s.id);
}

export function exportData(state: AppState, now: Date = new Date()): string {
  return JSON.stringify({ app: 'half-onion', exportedAt: now.toISOString(), state }, null, 2);
}

export function importData(text: string): AppState {
  const data = JSON.parse(text) as { app?: string; state?: unknown };
  if (data.app !== 'half-onion' || !data.state) throw new Error('not a Half Onion export');
  const state = parseState(JSON.stringify(data.state));
  if (!state.setupDone && (data.state as AppState).setupDone) throw new Error('export is from a newer version');
  return state;
}
