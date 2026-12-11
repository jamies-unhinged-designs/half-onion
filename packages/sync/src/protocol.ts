// Messages between devices and the relay. Payloads are sealed and base64url-encoded;
// the relay sees only the household id, a hash of the relay token, sizes and times.
export type ClientMessage =
  | { t: 'hello'; v: 1; h: string; auth: string; since: number }
  | { t: 'up'; d: string }
  | { t: 'snap'; upTo: number; d: string };

export type RelayMessage =
  | { t: 'welcome'; seq: number }
  | { t: 'up'; seq: number; d: string }
  | { t: 'snap'; seq: number; d: string }
  | { t: 'ack'; seq: number }
  | { t: 'err'; code: 'auth' | 'bad' | 'full' | 'big' | 'slow' | 'later' };

export const LIMITS = {
  updateBytes: 64 * 1024,
  snapshotBytes: 1024 * 1024,
  updatesBeforeSnapshot: 5000,
  households: 10_000,
  messagesPerMinute: 600,
  idleDays: 90,
};
