// Links this device's state to a household through the relay. Loaded only when
// the app is built with VITE_SYNC=on. NOT REVIEWED: see AI/PLANS/SYNC_THREAT_MODEL.md.
import {
  Doc, SyncClient, applyUpdate, encodeInvite, encodeStateAsUpdate, fromB64, read, seed, toB64, writeChange,
  type Invite, type Rec, type Shared,
} from '@half-onion/sync';
import type { AppState } from './state.ts';

export const HOUSEHOLD_KEY = 'half-onion:household';

/**
 * What a device keeps about its household: the join code (which holds the key),
 * the last relay sequence applied, the merged document, and whether it has
 * changes the relay has not confirmed.
 */
export interface SavedHousehold { code: string; since: number; doc: string; dirty: boolean }

export function sharedOf(state: AppState): Shared {
  return {
    list: state.list as unknown as Rec[],
    shelf: state.shelf as unknown as Rec[],
    leftovers: state.leftovers as unknown as Rec[],
    events: state.events,
    cooked: state.cooked,
  };
}

export function withShared(state: AppState, shared: Shared): AppState {
  return {
    ...state,
    list: shared.list as unknown as AppState['list'],
    shelf: shared.shelf as unknown as AppState['shelf'],
    leftovers: shared.leftovers as unknown as AppState['leftovers'],
    events: shared.events as AppState['events'],
    cooked: shared.cooked as AppState['cooked'],
  };
}

export interface SocketLike {
  send(text: string): void;
  close(): void;
  onopen: (() => void) | null;
  onmessage: ((e: { data: unknown }) => void) | null;
  onclose: (() => void) | null;
}

export type LinkStatus = 'connecting' | 'online' | 'offline' | 'refused';

export interface LinkOptions {
  invite: Invite;
  saved: SavedHousehold | null;
  get: () => AppState;
  set: (state: AppState) => void;
  persist: (saved: SavedHousehold) => void;
  socket: (url: string) => SocketLike;
  onStatus?: (status: LinkStatus) => void;
  /** Milliseconds before the first reconnect attempt; doubles up to a minute. */
  retryMs?: number;
}

export class HouseholdLink {
  readonly doc = new Doc();
  private client: SyncClient | null = null;
  private since: number;
  private dirty: boolean;
  private readonly code: string;
  private stopped = true;
  private retry: number;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private readonly opts: LinkOptions;

  constructor(opts: LinkOptions) {
    this.opts = opts;
    this.code = encodeInvite(opts.invite);
    this.since = opts.saved?.since ?? 0;
    this.dirty = opts.saved?.dirty ?? true;
    this.retry = opts.retryMs ?? 1000;
    if (opts.saved?.doc) applyUpdate(this.doc, fromB64(opts.saved.doc), 'restore');
    else seed(this.doc, sharedOf(opts.get())); // the first device, or a device joining with its own list
    this.doc.on('update', (_u: Uint8Array, origin: unknown) => {
      if (origin !== 'local') this.opts.set(withShared(this.opts.get(), read(this.doc)));
      this.save();
    });
    this.opts.set(withShared(this.opts.get(), read(this.doc)));
    this.save();
  }

  get joinCode(): string {
    return this.code;
  }

  start(): void {
    if (!this.stopped) return;
    this.stopped = false;
    this.connect();
  }

  stop(): void {
    this.stopped = true;
    if (this.timer) clearTimeout(this.timer);
    const c = this.client;
    this.client = null;
    c?.stop();
  }

  /** Every local change to the store passes through here. */
  localChange(prev: AppState, next: AppState): void {
    this.dirty = true;
    writeChange(this.doc, sharedOf(prev), sharedOf(next), 'local');
  }

  private connect(): void {
    if (this.stopped) return;
    this.opts.onStatus?.('connecting');
    const ws = this.opts.socket(this.opts.invite.relay);
    const client = new SyncClient(this.doc, this.opts.invite.household, { send: (t) => ws.send(t), close: () => ws.close() }, {
      since: this.since,
      onSeq: (seq) => {
        this.since = seq;
        if (client.unacked === 0) this.dirty = false;
        this.save();
      },
      onError: (code) => { if (code === 'auth') { this.opts.onStatus?.('refused'); this.stop(); } },
    });
    ws.onopen = () => {
      this.client = client;
      this.retry = this.opts.retryMs ?? 1000;
      // Anything the relay may not have yet goes up as one update; duplicates merge away.
      client.start(this.dirty ? encodeStateAsUpdate(this.doc) : undefined);
      this.opts.onStatus?.('online');
    };
    ws.onmessage = (e) => { if (typeof e.data === 'string') client.receive(e.data); };
    let closed = false;
    ws.onclose = () => {
      if (closed) return;
      closed = true;
      if (this.client === client) { this.client = null; client.stop(); }
      if (this.stopped) return;
      this.opts.onStatus?.('offline');
      this.timer = setTimeout(() => this.connect(), this.retry);
      this.retry = Math.min(this.retry * 2, 60_000);
    };
  }

  private save(): void {
    this.opts.persist({ code: this.code, since: this.since, doc: toB64(encodeStateAsUpdate(this.doc)), dirty: this.dirty });
  }
}
