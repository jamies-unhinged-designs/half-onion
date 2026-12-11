import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { WebSocket } from 'ws';
import * as Y from 'yjs';
import { SyncClient, newHousehold, read, ready, seed, writeChange, type Household, type Shared } from '@half-onion/sync';
import { Relay, startRelay, type Conn } from '../src/index.ts';

before(ready);
const empty = (): Shared => ({ list: [], shelf: [], leftovers: [], events: [], cooked: [] });

/** A device wired straight to an in-memory relay. */
function device(relay: Relay, household: Household, options: { since?: number; snapshotEvery?: number } = {}, doc = new Y.Doc()) {
  const errors: string[] = [];
  let client: SyncClient;
  const conn: Conn = { send: (text) => client.receive(text), close: () => {} };
  client = new SyncClient(doc, household, { send: (text) => relay.message(conn, text), close: () => relay.disconnect(conn) },
    { ...options, onError: (e) => errors.push(e) });
  relay.connect(conn);
  return { doc, client, errors, conn, start: () => client.start() };
}

test('two devices share the list through the relay, and a third catches up later', () => {
  const relay = new Relay();
  const h = newHousehold();
  const a = device(relay, h); a.start();
  const b = device(relay, h); b.start();
  const s1 = { ...empty(), list: [{ id: 'l1', text: 'Milk', addedOn: '2026-12-11' }] };
  writeChange(a.doc, empty(), s1);
  assert.deepEqual(read(b.doc).list.map((i) => i.text), ['Milk']);
  const s2 = { ...s1, list: [...s1.list, { id: 'l2', text: 'Eggs', addedOn: '2026-12-11' }] };
  writeChange(b.doc, read(b.doc), s2);
  assert.deepEqual(read(a.doc).list.map((i) => i.text), ['Milk', 'Eggs']);
  const c = device(relay, h); c.start();
  assert.deepEqual(read(c.doc), read(a.doc));
  assert.deepEqual([a.errors, b.errors, c.errors], [[], [], []]);
});

test('the relay stores nothing it can read', () => {
  const relay = new Relay();
  const h = newHousehold();
  const a = device(relay, h); a.start();
  writeChange(a.doc, empty(), { ...empty(), list: [{ id: 'l1', text: 'Secret pickles', addedOn: '2026-12-11' }] });
  a.client.snapshot();
  const stored = JSON.stringify([...relay.households.values()].map((r) => [r.snapshot, r.updates]));
  assert.ok(!stored.includes('pickles'));
  assert.ok(!stored.includes(Buffer.from('Secret pickles').toString('base64url')));
});

test('a device with the wrong token is turned away', () => {
  const relay = new Relay();
  const h = newHousehold();
  device(relay, h).start();
  const intruder = device(relay, { id: h.id, key: newHousehold().key });
  intruder.start();
  assert.deepEqual(intruder.errors, ['auth']);
});

test('snapshots trim the log, and a device that was away gets the snapshot then what followed', () => {
  const relay = new Relay();
  const h = newHousehold();
  const a = device(relay, h, { snapshotEvery: 3 }); a.start();
  let state = empty();
  for (let i = 0; i < 5; i++) {
    const next = { ...state, list: [...state.list, { id: `l${i}`, text: `Item ${i}`, addedOn: '2026-12-11' }] };
    writeChange(a.doc, state, next);
    state = next;
  }
  const home = [...relay.households.values()][0];
  assert.equal(home.snapshot?.seq, 3);
  assert.deepEqual(home.updates.map((u) => u.seq), [4, 5]);
  const late = device(relay, h); late.start();
  assert.deepEqual(read(late.doc).list.length, 5);
  assert.equal(late.client.seq, 5);
});

test('a returning device sends what it changed offline and receives only what it missed', () => {
  const relay = new Relay();
  const h = newHousehold();
  const a = device(relay, h); a.start();
  seed(a.doc, { ...empty(), list: [{ id: 'l1', text: 'Milk', addedOn: '2026-12-10' }] });
  const bDoc = new Y.Doc();
  const b1 = device(relay, h, {}, bDoc); b1.start();
  const seenSeq = b1.client.seq;
  b1.client.stop();
  // b goes offline and adds bread; a adds eggs meanwhile.
  const before = Y.encodeStateVector(bDoc);
  writeChange(bDoc, read(bDoc), { ...read(bDoc), list: [...read(bDoc).list, { id: 'l2', text: 'Bread', addedOn: '2026-12-11' }] }, 'offline');
  writeChange(a.doc, read(a.doc), { ...read(a.doc), list: [...read(a.doc).list, { id: 'l3', text: 'Eggs', addedOn: '2026-12-11' }] });
  const b2 = device(relay, h, { since: seenSeq }, bDoc);
  b2.client.start(Y.encodeStateAsUpdate(bDoc, before));
  assert.deepEqual(read(a.doc), read(bDoc));
  assert.deepEqual(read(a.doc).list.map((i) => i.text), ['Milk', 'Bread', 'Eggs']);
});

test('limits: oversize, a full log, bad messages and floods', () => {
  const sent: string[] = [];
  const conn: Conn = { send: (t) => sent.push(t), close: () => {} };
  const relay = new Relay({ updatesBeforeSnapshot: 2, updateBytes: 30, messagesPerMinute: 10 });
  relay.connect(conn);
  relay.message(conn, JSON.stringify({ t: 'hello', v: 1, h: 'a'.repeat(32), auth: Buffer.alloc(32, 1).toString('base64url'), since: 0 }));
  relay.message(conn, JSON.stringify({ t: 'up', d: 'x'.repeat(100) }));
  relay.message(conn, JSON.stringify({ t: 'up', d: 'abc' }));
  relay.message(conn, JSON.stringify({ t: 'up', d: 'abd' }));
  relay.message(conn, JSON.stringify({ t: 'up', d: 'abe' }));
  const codes = sent.map((s) => JSON.parse(s)).map((m) => m.code ?? m.t);
  assert.deepEqual(codes, ['welcome', 'big', 'ack', 'ack', 'full']);
  for (let i = 0; i < 10; i++) relay.message(conn, JSON.stringify({ t: 'snap', upTo: 0, d: 'abc' }));
  assert.equal(JSON.parse(sent[sent.length - 1]).code, 'slow', 'more than 10 messages a minute');

  const other: string[] = [];
  const c2: Conn = { send: (t) => other.push(t), close: () => {} };
  relay.connect(c2);
  relay.message(c2, JSON.stringify({ t: 'hello', v: 1, h: 'not-hex', auth: 'x', since: 0 }));
  assert.equal(JSON.parse(other[0]).code, 'bad');
});

test('idle households are forgotten after the idle period', () => {
  let now = 0;
  const relay = new Relay({ idleDays: 1 }, () => now);
  const h = newHousehold();
  const a = device(relay, h); a.start();
  a.client.stop();
  now = 2 * 86_400_000;
  assert.equal(relay.sweep(), 1);
  assert.equal(relay.households.size, 0);
});

test('end to end over WebSockets on this machine', async () => {
  const { port, close } = await startRelay(0);
  const h = newHousehold();
  const open = (doc: Y.Doc) => new Promise<SyncClient>((resolve) => {
    const ws = new WebSocket(`ws://127.0.0.1:${port}`);
    const client = new SyncClient(doc, h, { send: (t) => ws.send(t), close: () => ws.close() });
    ws.on('message', (data) => client.receive(data.toString()));
    ws.on('open', () => { client.start(); resolve(client); });
  });
  const one = new Y.Doc();
  const two = new Y.Doc();
  const c1 = await open(one);
  const c2 = await open(two);
  const changed = new Promise<void>((resolve) => two.on('update', () => resolve()));
  writeChange(one, empty(), { ...empty(), list: [{ id: 'l1', text: 'Milk', addedOn: '2026-12-11' }] });
  await changed;
  assert.deepEqual(read(two).list.map((i) => i.text), ['Milk']);
  c1.stop(); c2.stop();
  await close();
});
