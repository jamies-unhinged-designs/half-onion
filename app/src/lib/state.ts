// Household state on this device, and the pure changes the app makes to it.
// Kept free of Svelte so it can be tested with node --test.
import {
  addDays, daysBetween, freezeItem, recordEvent, type Amount, type Food, type IsoDate, type ShelfEvent,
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
