// A device's sync connection: sends each local change sealed, applies sealed
// changes from other members, and now and then uploads a sealed snapshot so the
// relay can drop the old changes.
import * as Y from 'yjs';
import { fromB64, householdHex, open, relayToken, seal, toB64, type Household } from './crypto.ts';
import type { ClientMessage, RelayMessage } from './protocol.ts';

export interface Transport { send(text: string): void; close(): void }

export interface ClientOptions {
  /** The last relay sequence number this device has applied (saved between sessions). */
  since?: number;
  /** Upload a snapshot after this many acknowledged changes. */
  snapshotEvery?: number;
  onSeq?: (seq: number) => void;
  onError?: (code: string) => void;
}

export class SyncClient {
  readonly doc: Y.Doc;
  private readonly household: Household;
  private readonly transport: Transport;
  private readonly options: ClientOptions;
  private lastSeq: number;
  private sinceSnapshot = 0;
  private sentNotAcked = 0;
  private readonly onUpdate = (update: Uint8Array, origin: unknown) => {
    if (origin === this) return; // came from the relay
    this.sentNotAcked++;
    this.send({ t: 'up', d: toB64(seal(this.household, 'update', update)) });
  };

  constructor(doc: Y.Doc, household: Household, transport: Transport, options: ClientOptions = {}) {
    this.doc = doc;
    this.household = household;
    this.transport = transport;
    this.options = options;
    this.lastSeq = options.since ?? 0;
  }

  /** Call once the transport is open. Changes made while offline are sent as one update. */
  start(offlineChanges?: Uint8Array): void {
    this.send({ t: 'hello', v: 1, h: householdHex(this.household), auth: relayToken(this.household), since: this.lastSeq });
    if (offlineChanges && offlineChanges.length > 2) this.onUpdate(offlineChanges, 'offline');
    this.doc.on('update', this.onUpdate);
  }

  stop(): void {
    this.doc.off('update', this.onUpdate);
    this.transport.close();
  }

  get seq(): number {
    return this.lastSeq;
  }

  /** Changes sent that the relay has not yet confirmed storing. */
  get unacked(): number {
    return this.sentNotAcked;
  }

  receive(text: string): void {
    let msg: RelayMessage;
    try {
      msg = JSON.parse(text) as RelayMessage;
    } catch {
      this.options.onError?.('bad');
      return;
    }
    switch (msg.t) {
      case 'up':
      case 'snap':
        try {
          const data = open(this.household, msg.t === 'up' ? 'update' : 'snapshot', fromB64(msg.d));
          Y.applyUpdate(this.doc, data, this);
        } catch {
          this.options.onError?.('unreadable');
          return;
        }
        this.advance(msg.seq);
        break;
      case 'ack':
        this.sentNotAcked = Math.max(0, this.sentNotAcked - 1);
        this.advance(msg.seq);
        if (++this.sinceSnapshot >= (this.options.snapshotEvery ?? 100)) this.snapshot();
        break;
      case 'welcome':
        this.advance(msg.seq);
        break;
      case 'err':
        if (msg.code === 'big' || msg.code === 'full') this.sentNotAcked = Math.max(0, this.sentNotAcked - 1);
        this.options.onError?.(msg.code);
        if (msg.code === 'full') this.snapshot();
        break;
    }
  }

  /** Seals the whole document and asks the relay to replace its log with it. */
  snapshot(): void {
    this.sinceSnapshot = 0;
    const state = Y.encodeStateAsUpdate(this.doc);
    this.send({ t: 'snap', upTo: this.lastSeq, d: toB64(seal(this.household, 'snapshot', state)) });
  }

  private advance(seq: number): void {
    if (Number.isInteger(seq) && seq > this.lastSeq) {
      this.lastSeq = seq;
      this.options.onSeq?.(seq);
    }
  }

  private send(msg: ClientMessage): void {
    this.transport.send(JSON.stringify(msg));
  }
}
