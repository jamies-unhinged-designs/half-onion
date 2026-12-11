import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { decodeInvite, encodeInvite, newHousehold, ready } from '@half-onion/sync';
import { Relay, type Conn } from '@half-onion/relay';
import { HouseholdLink, type SavedHousehold, type SocketLike } from '../src/lib/householdSync.ts';
import { addListItem, initialState, type AppState } from '../src/lib/state.ts';

before(ready);
const TODAY = '2026-12-11';

/** A socket wired to an in-memory relay; `online` decides whether it connects. */
function network(relay: Relay) {
  let online = true;
  const sockets: SocketLike[] = [];
  const socket = (): SocketLike => {
    const s: SocketLike = { send: () => {}, close: () => {}, onopen: null, onmessage: null, onclose: null };
    const conn: Conn = { send: (t) => s.onmessage?.({ data: t }), close: () => s.onclose?.() };
    s.send = (t) => relay.message(conn, t);
    s.close = () => { relay.disconnect(conn); s.onclose?.(); };
    sockets.push(s);
    queueMicrotask(() => { if (online) { relay.connect(conn); s.onopen?.(); } else s.onclose?.(); });
    return s;
  };
  return { socket, setOnline: (v: boolean) => { online = v; if (!v) for (const s of sockets.splice(0)) s.close(); } };
}

function phone(relay: Relay, net: ReturnType<typeof network>, code: string, start: AppState = initialState('gb')) {
  let state = start;
  let saved: SavedHousehold | null = null;
  const link = new HouseholdLink({
    invite: decodeInvite(code)!, saved: null, get: () => state, set: (s) => { state = s; },
    persist: (s) => { saved = s; }, socket: net.socket, retryMs: 1,
  });
  const update = (fn: (s: AppState) => AppState) => { const prev = state; state = fn(state); link.localChange(prev, state); };
  return { link, update, get state() { return state; }, get saved() { return saved; } };
}

const tick = () => new Promise((r) => setTimeout(r, 5));

test('two phones in one household share the shopping list', async () => {
  const relay = new Relay();
  const net = network(relay);
  const code = encodeInvite({ household: newHousehold(), relay: 'wss://relay.example' });
  const a = phone(relay, net, code);
  a.update((s) => addListItem(s, { text: 'Milk' }, TODAY));
  a.link.start();
  await tick();
  const b = phone(relay, net, code, addListItem(initialState('gb'), { text: 'Bread' }, TODAY));
  b.link.start();
  await tick();
  assert.deepEqual(a.state.list.map((i) => i.text).sort(), ['Bread', 'Milk']);
  assert.deepEqual(b.state.list.map((i) => i.text).sort(), ['Bread', 'Milk']);
  b.update((s) => addListItem(s, { text: 'Eggs' }, TODAY));
  await tick();
  assert.ok(a.state.list.some((i) => i.text === 'Eggs'));
  assert.equal(a.state.setup.region, 'gb', 'setup stays on each device');
});

test('changes made offline reach the household after reconnecting', async () => {
  const relay = new Relay();
  const net = network(relay);
  const code = encodeInvite({ household: newHousehold(), relay: 'wss://relay.example' });
  const a = phone(relay, net, code); a.link.start();
  const b = phone(relay, net, code); b.link.start();
  await tick();
  net.setOnline(false);
  a.update((s) => addListItem(s, { text: 'Rice' }, TODAY));
  assert.equal(a.saved?.dirty, true);
  await tick();
  net.setOnline(true);
  await new Promise((r) => setTimeout(r, 50));
  assert.ok(b.state.list.some((i) => i.text === 'Rice'));
  assert.equal(a.saved?.dirty, false, 'the relay confirmed it');
});

test('a restored phone carries on from its saved document without duplicating history', async () => {
  const relay = new Relay();
  const net = network(relay);
  const code = encodeInvite({ household: newHousehold(), relay: 'wss://relay.example' });
  const a = phone(relay, net, code);
  a.update((s) => ({ ...s, events: [...s.events, { type: 'used', foodId: 'milk', at: TODAY, rescued: true }] }));
  a.link.start();
  await tick();
  const saved = a.saved!;
  a.link.stop();
  let state = initialState('gb');
  const again = new HouseholdLink({ invite: decodeInvite(code)!, saved, get: () => state, set: (s) => { state = s; },
    persist: () => {}, socket: net.socket, retryMs: 1 });
  again.start();
  await tick();
  assert.equal(state.events.length, 1);
  again.stop();
});
