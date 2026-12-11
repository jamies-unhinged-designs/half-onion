import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { decodeInvite, encodeInvite, isAllowedRelay, newHousehold, open, ready, relayToken, seal, toB64 } from '../src/index.ts';

before(ready);
const text = (s: string) => new TextEncoder().encode(s);

test('sealed data opens only with the same household and kind', () => {
  const h = newHousehold();
  const sealed = seal(h, 'update', text('spinach'));
  assert.equal(new TextDecoder().decode(open(h, 'update', sealed)), 'spinach');
  assert.throws(() => open(h, 'snapshot', sealed), 'kind is bound');
  assert.throws(() => open(newHousehold(), 'update', sealed), 'another household');
  assert.throws(() => open({ id: newHousehold().id, key: h.key }, 'update', sealed), 'household id is bound');
  const tampered = sealed.slice(); tampered[tampered.length - 1] ^= 1;
  assert.throws(() => open(h, 'update', tampered), 'tampering is caught');
  const future = sealed.slice(); future[0] = 2;
  assert.throws(() => open(h, 'update', future), 'unknown version');
  assert.throws(() => open(h, 'update', sealed.subarray(0, 10)));
});

test('the same change sealed twice looks different (random nonces)', () => {
  const h = newHousehold();
  assert.notDeepEqual(seal(h, 'update', text('x')), seal(h, 'update', text('x')));
});

test('the relay token is derived, not the key', () => {
  const h = newHousehold();
  assert.notEqual(relayToken(h), toB64(h.key));
  assert.equal(relayToken(h), relayToken({ id: h.id, key: h.key }));
});

test('invite codes round-trip and reject anything else', () => {
  const h = newHousehold();
  const code = encodeInvite({ household: h, relay: 'wss://relay.example' });
  const back = decodeInvite(`https://app.example/#join=${code}`);
  assert.deepEqual(back?.household.id, h.id);
  assert.deepEqual(back?.household.key, h.key);
  assert.equal(back?.relay, 'wss://relay.example');
  assert.equal(decodeInvite('nonsense'), null);
  assert.equal(decodeInvite(code.replace('ho1', 'ho2')), null);
  assert.equal(decodeInvite(code.slice(0, -3)), null);
  assert.throws(() => encodeInvite({ household: h, relay: 'ws://relay.example' }));
  assert.equal(isAllowedRelay('ws://localhost:8787'), true);
  assert.equal(isAllowedRelay('https://relay.example'), false);
  assert.equal(isAllowedRelay('wss://user:pw@relay.example'), false);
});
