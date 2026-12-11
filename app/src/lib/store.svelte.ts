// The one reactive store. Every change goes through a pure function in state.ts.
import { localToday } from '@half-onion/core';
import { buildPack, type Pack } from '@half-onion/data';
import { setLocale } from './i18n.ts';
import { parseState, STORAGE_KEY, type AppState } from './state.ts';

function readSaved(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

class Store {
  state = $state<AppState>(parseState(readSaved()));
  today = $state(localToday());
  pack: Pack = $derived(buildPack(this.state.setup.region));

  constructor() {
    setLocale(this.pack.locale);
  }

  /** Called with the old and new state after every local change (household sync uses this). */
  private watchers: ((prev: AppState, next: AppState) => void)[] = [];

  update(change: (s: AppState) => AppState): void {
    const prev = $state.snapshot(this.state) as AppState;
    const next = change(structuredClone(prev));
    this.state = next;
    this.save();
    for (const watch of this.watchers) watch(prev, $state.snapshot(this.state) as AppState);
  }

  /** Swap in state that arrived from elsewhere (household sync), without telling watchers. */
  replace(next: AppState): void {
    this.state = next;
    this.save();
  }

  watch(fn: (prev: AppState, next: AppState) => void): () => void {
    this.watchers.push(fn);
    return () => { this.watchers = this.watchers.filter((w) => w !== fn); };
  }

  save(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify($state.snapshot(this.state)));
    } catch {
      // Storage full or blocked: the app keeps working for this session.
    }
  }

  refreshToday(): void {
    this.today = localToday();
  }

  food(id: string) {
    return this.pack.foods.find((f) => f.id === id);
  }
}

export const store = new Store();
