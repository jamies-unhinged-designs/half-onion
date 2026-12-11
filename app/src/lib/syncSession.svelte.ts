// The app's one household link, if any. Imported only when SYNC_ENABLED is true.
import { decodeInvite, encodeInvite, newHousehold, ready } from '@half-onion/sync';
import { HOUSEHOLD_KEY, HouseholdLink, type LinkStatus, type SavedHousehold, type SocketLike } from './householdSync.ts';
import { store } from './store.svelte.ts';
import { RELAY_URL } from './syncFlag.ts';

class SyncSession {
  status = $state<LinkStatus | 'none'>('none');
  joinLink = $state('');
  private link: HouseholdLink | null = null;
  private unwatch: (() => void) | null = null;

  private readSaved(): SavedHousehold | null {
    try {
      const raw = localStorage.getItem(HOUSEHOLD_KEY);
      return raw ? (JSON.parse(raw) as SavedHousehold) : null;
    } catch {
      return null;
    }
  }

  private open(code: string, saved: SavedHousehold | null): boolean {
    const invite = decodeInvite(code);
    if (!invite) return false;
    this.close();
    const link = new HouseholdLink({
      invite, saved,
      get: () => $state.snapshot(store.state),
      set: (s) => store.replace(s),
      persist: (s) => { try { localStorage.setItem(HOUSEHOLD_KEY, JSON.stringify(s)); } catch { /* storage full */ } },
      // Our handlers ignore the event argument, so a browser WebSocket fits SocketLike.
      socket: (url) => new WebSocket(url) as unknown as SocketLike,
      onStatus: (s) => { this.status = s; },
    });
    this.link = link;
    this.unwatch = store.watch((prev, next) => link.localChange(prev, next));
    this.joinLink = `${location.origin}${location.pathname}#join=${link.joinCode}`;
    link.start();
    return true;
  }

  private close(): void {
    this.unwatch?.();
    this.unwatch = null;
    this.link?.stop();
    this.link = null;
  }

  /** Carry on with a household saved on this device. */
  async resume(): Promise<void> {
    await ready();
    const saved = this.readSaved();
    if (saved) this.open(saved.code, saved);
  }

  /** Make a new household from this device's list and shelf. */
  async create(): Promise<void> {
    await ready();
    this.open(encodeInvite({ household: newHousehold(), relay: RELAY_URL }), null);
  }

  /** Join with a link or code. This device's items are merged in, not replaced. */
  async join(text: string): Promise<boolean> {
    await ready();
    return this.open(text, null);
  }

  /** Stop sharing on this device. What is on this device stays here. */
  leave(): void {
    this.close();
    try { localStorage.removeItem(HOUSEHOLD_KEY); } catch { /* ignore */ }
    this.status = 'none';
    this.joinLink = '';
  }
}

export const session = new SyncSession();
