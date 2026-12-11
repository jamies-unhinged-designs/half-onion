// The blind relay (ARCHITECTURE.md §5). It stores and forwards sealed household
// data it cannot read. NOT REVIEWED and NOT DEPLOYED: see AI/PLANS/SYNC_THREAT_MODEL.md.
//
// What it knows: a household id, a hash of each household's relay token, how
// many sealed updates there are, their sizes and when they arrived, and the
// network addresses of connected devices. It never sees the household key.
import { createHash, timingSafeEqual } from 'node:crypto';
import { LIMITS, type ClientMessage, type RelayMessage } from '@half-onion/sync/protocol';

export interface Conn { send(text: string): void; close(): void }

interface Sealed { seq: number; d: string }
interface HouseholdRecord {
  authHash: Buffer;
  seq: number;
  snapshot: Sealed | null;
  updates: Sealed[];
  lastActive: number;
  members: Set<Conn>;
}
interface ConnState { household?: string; windowStart: number; count: number }

const HEX_ID = /^[0-9a-f]{32}$/;
const B64URL = /^[A-Za-z0-9_-]*$/;

function b64Bytes(text: string): number {
  return Math.floor((text.length * 3) / 4);
}

export class Relay {
  readonly households = new Map<string, HouseholdRecord>();
  private readonly conns = new Map<Conn, ConnState>();
  private readonly limits: typeof LIMITS;
  private readonly now: () => number;

  constructor(limits: Partial<typeof LIMITS> = {}, now: () => number = Date.now) {
    this.limits = { ...LIMITS, ...limits };
    this.now = now;
  }

  connect(conn: Conn): void {
    this.conns.set(conn, { windowStart: this.now(), count: 0 });
  }

  disconnect(conn: Conn): void {
    const state = this.conns.get(conn);
    if (state?.household) this.households.get(state.household)?.members.delete(conn);
    this.conns.delete(conn);
  }

  message(conn: Conn, text: string): void {
    const state = this.conns.get(conn);
    if (!state) return;
    if (this.now() - state.windowStart > 60_000) { state.windowStart = this.now(); state.count = 0; }
    if (++state.count > this.limits.messagesPerMinute) return this.fail(conn, 'slow');
    let msg: ClientMessage;
    try { msg = JSON.parse(text) as ClientMessage; } catch { return this.fail(conn, 'bad'); }
    if (!msg || typeof msg !== 'object') return this.fail(conn, 'bad');
    if (msg.t === 'hello') return this.hello(conn, state, msg);
    const home = state.household ? this.households.get(state.household) : undefined;
    if (!home) return this.fail(conn, 'bad');
    home.lastActive = this.now();
    if (msg.t === 'up') return this.update(conn, home, msg.d);
    if (msg.t === 'snap') return this.snapshot(conn, home, msg.upTo, msg.d);
    this.fail(conn, 'bad');
  }

  /** Forgets households nobody has touched for the idle period. */
  sweep(): number {
    const cutoff = this.now() - this.limits.idleDays * 86_400_000;
    let dropped = 0;
    for (const [id, home] of this.households) {
      if (home.lastActive < cutoff && home.members.size === 0) { this.households.delete(id); dropped++; }
    }
    return dropped;
  }

  private hello(conn: Conn, state: ConnState, msg: Extract<ClientMessage, { t: 'hello' }>): void {
    if (state.household || msg.v !== 1 || typeof msg.h !== 'string' || !HEX_ID.test(msg.h)
      || typeof msg.auth !== 'string' || !B64URL.test(msg.auth) || !Number.isInteger(msg.since) || msg.since < 0) {
      return this.fail(conn, 'bad');
    }
    const token = Buffer.from(msg.auth, 'base64url');
    if (token.length !== 32) return this.fail(conn, 'bad');
    const authHash = createHash('sha256').update(token).digest();
    let home = this.households.get(msg.h);
    if (!home) {
      if (this.households.size >= this.limits.households) return this.fail(conn, 'later');
      // First use pins the token's hash: later devices must show the same token.
      home = { authHash, seq: 0, snapshot: null, updates: [], lastActive: this.now(), members: new Set() };
      this.households.set(msg.h, home);
    } else if (!timingSafeEqual(home.authHash, authHash)) {
      return this.fail(conn, 'auth');
    }
    state.household = msg.h;
    home.members.add(conn);
    home.lastActive = this.now();
    let from = msg.since;
    if (home.snapshot && msg.since < home.snapshot.seq) {
      this.send(conn, { t: 'snap', ...home.snapshot });
      from = home.snapshot.seq;
    }
    for (const u of home.updates) if (u.seq > from) this.send(conn, { t: 'up', ...u });
    this.send(conn, { t: 'welcome', seq: home.seq });
  }

  private update(conn: Conn, home: HouseholdRecord, d: unknown): void {
    if (typeof d !== 'string' || !d || !B64URL.test(d)) return this.fail(conn, 'bad');
    if (b64Bytes(d) > this.limits.updateBytes) return this.send(conn, { t: 'err', code: 'big' });
    if (home.updates.length >= this.limits.updatesBeforeSnapshot) return this.send(conn, { t: 'err', code: 'full' });
    const sealed = { seq: ++home.seq, d };
    home.updates.push(sealed);
    for (const other of home.members) if (other !== conn) this.send(other, { t: 'up', ...sealed });
    this.send(conn, { t: 'ack', seq: sealed.seq });
  }

  private snapshot(conn: Conn, home: HouseholdRecord, upTo: unknown, d: unknown): void {
    if (typeof d !== 'string' || !d || !B64URL.test(d) || !Number.isInteger(upTo)) return this.fail(conn, 'bad');
    if (b64Bytes(d) > this.limits.snapshotBytes) return this.send(conn, { t: 'err', code: 'big' });
    const seq = upTo as number;
    // Only a snapshot that covers more than the current one, and nothing that hasn't happened yet.
    if (seq < 0 || seq > home.seq || seq <= (home.snapshot?.seq ?? -1)) return;
    home.snapshot = { seq, d };
    home.updates = home.updates.filter((u) => u.seq > seq);
  }

  private send(conn: Conn, msg: RelayMessage): void {
    try { conn.send(JSON.stringify(msg)); } catch { /* the connection has gone */ }
  }

  private fail(conn: Conn, code: Extract<RelayMessage, { t: 'err' }>['code']): void {
    this.send(conn, { t: 'err', code });
    this.disconnect(conn);
    try { conn.close(); } catch { /* already closed */ }
  }
}
