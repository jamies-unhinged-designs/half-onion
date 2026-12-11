// Household encryption (ARCHITECTURE.md §5). NOT YET REVIEWED: an independent
// security review is required before this ships (AI/PLANS/SYNC_THREAT_MODEL.md).
//
// One random 32-byte household key lives only on members' devices. Two keys are
// derived from it with libsodium's KDF:
// - the update key, which seals every change with XChaCha20-Poly1305;
// - the relay token, which proves to the relay that a device belongs to the
//   household. The relay only ever sees a hash of it and cannot derive the key.
import sodium from 'libsodium-wrappers';

export const PROTOCOL = 1;
const CONTEXT = 'HalfOnio'; // libsodium KDF contexts are exactly 8 bytes
const SUBKEY_UPDATES = 1;
const SUBKEY_RELAY = 2;

export interface Household {
  /** 16 random bytes, shown to the relay as hex. Not secret, but unguessable. */
  id: Uint8Array;
  /** 32 random bytes. Never leaves members' devices. */
  key: Uint8Array;
}

export type Kind = 'update' | 'snapshot';

let readyDone = false;
/** libsodium loads WebAssembly; call this once before anything else. */
export async function ready(): Promise<void> {
  await sodium.ready;
  readyDone = true;
}

function lib(): typeof sodium {
  if (!readyDone) throw new Error('call ready() first');
  return sodium;
}

export function newHousehold(): Household {
  const s = lib();
  return { id: s.randombytes_buf(16), key: s.crypto_kdf_keygen() };
}

export function householdHex(h: Household): string {
  return lib().to_hex(h.id);
}

function subkey(h: Household, id: number): Uint8Array {
  return lib().crypto_kdf_derive_from_key(32, id, CONTEXT, h.key);
}

/** The token a device shows the relay. The relay pins a hash of it on first use. */
export function relayToken(h: Household): string {
  return toB64(subkey(h, SUBKEY_RELAY));
}

function additionalData(h: Household, kind: Kind): Uint8Array {
  // Binds each ciphertext to this protocol version, household and kind, so the
  // relay cannot replay a snapshot as an update or move data between households.
  return lib().from_string(`half-onion/v${PROTOCOL}/${kind}/${householdHex(h)}`);
}

/** version byte || 24-byte random nonce || ciphertext and tag */
export function seal(h: Household, kind: Kind, plaintext: Uint8Array): Uint8Array {
  const s = lib();
  const nonce = s.randombytes_buf(s.crypto_aead_xchacha20poly1305_ietf_NPUBBYTES);
  const box = s.crypto_aead_xchacha20poly1305_ietf_encrypt(plaintext, additionalData(h, kind), null, nonce, subkey(h, SUBKEY_UPDATES));
  const out = new Uint8Array(1 + nonce.length + box.length);
  out[0] = PROTOCOL;
  out.set(nonce, 1);
  out.set(box, 1 + nonce.length);
  return out;
}

/** Throws if the data was changed, sealed for another household or kind, or is from another version. */
export function open(h: Household, kind: Kind, sealed: Uint8Array): Uint8Array {
  const s = lib();
  const n = s.crypto_aead_xchacha20poly1305_ietf_NPUBBYTES;
  if (sealed.length < 1 + n + s.crypto_aead_xchacha20poly1305_ietf_ABYTES || sealed[0] !== PROTOCOL) {
    throw new Error('unreadable sync data');
  }
  return s.crypto_aead_xchacha20poly1305_ietf_decrypt(null, sealed.subarray(1 + n), additionalData(h, kind), sealed.subarray(1, 1 + n), subkey(h, SUBKEY_UPDATES));
}

export function toB64(bytes: Uint8Array): string {
  return lib().to_base64(bytes, sodium.base64_variants.URLSAFE_NO_PADDING);
}

export function fromB64(text: string): Uint8Array {
  return lib().from_base64(text, sodium.base64_variants.URLSAFE_NO_PADDING);
}
