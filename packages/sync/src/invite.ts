// The join code a member shares, shown as a link (and later a QR code). It holds
// the household id, the key and the relay address. It goes in the part of a link
// after "#", which browsers never send to any server.
import { fromB64, toB64, type Household } from './crypto.ts';

export interface Invite { household: Household; relay: string }

const PREFIX = 'ho1';

/** Only secure WebSocket addresses, except a local relay for development. */
export function isAllowedRelay(url: string): boolean {
  try {
    const u = new URL(url);
    if (u.username || u.password || u.hash) return false;
    if (u.protocol === 'wss:') return true;
    return u.protocol === 'ws:' && (u.hostname === 'localhost' || u.hostname === '127.0.0.1');
  } catch {
    return false;
  }
}

export function encodeInvite(invite: Invite): string {
  if (!isAllowedRelay(invite.relay)) throw new Error('relay must be a wss:// address');
  const relay = toB64(new TextEncoder().encode(invite.relay));
  return [PREFIX, toB64(invite.household.id), toB64(invite.household.key), relay].join('.');
}

/** Accepts the bare code or a link with the code after "#join=". Returns null if it is not valid. */
export function decodeInvite(text: string): Invite | null {
  const code = text.trim().replace(/^.*#join=/, '');
  const parts = code.split('.');
  if (parts.length !== 4 || parts[0] !== PREFIX) return null;
  try {
    const id = fromB64(parts[1]);
    const key = fromB64(parts[2]);
    const relay = new TextDecoder('utf-8', { fatal: true }).decode(fromB64(parts[3]));
    if (id.length !== 16 || key.length !== 32 || !isAllowedRelay(relay)) return null;
    return { household: { id, key }, relay };
  } catch {
    return null;
  }
}
