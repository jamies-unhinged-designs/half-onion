import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as Y from 'yjs';
import { read, seed, writeChange, type Shared } from '../src/doc.ts';

const empty = (): Shared => ({ list: [], shelf: [], leftovers: [], events: [], cooked: [] });

test('local changes write into the document and read back', () => {
  const doc = new Y.Doc();
  const a = { ...empty(), list: [{ id: 'l1', text: 'Milk', addedOn: '2026-12-11' }] };
  writeChange(doc, empty(), a);
  const b = { ...a, list: [{ ...a.list[0], tickedOn: '2026-12-11' }], events: [{ type: 'used', foodId: 'milk' }] };
  writeChange(doc, a, b);
  assert.deepEqual(read(doc), b);
  writeChange(doc, b, { ...b, list: [] });
  assert.deepEqual(read(doc).list, []);
  assert.equal(read(doc).events.length, 1);
});

test('two phones editing offline merge without losing either change', () => {
  const one = new Y.Doc();
  const two = new Y.Doc();
  const start = { ...empty(), list: [{ id: 'l1', text: 'Milk', addedOn: '2026-12-10' }] };
  seed(one, start);
  Y.applyUpdate(two, Y.encodeStateAsUpdate(one));
  // Offline: one ticks milk and adds bread; two adds eggs and bins spinach.
  writeChange(one, start, { ...start, list: [{ ...start.list[0], tickedOn: '2026-12-11' }, { id: 'l2', text: 'Bread', addedOn: '2026-12-11' }] });
  writeChange(two, start, { ...start, list: [...start.list, { id: 'l3', text: 'Eggs', addedOn: '2026-12-11' }], events: [{ type: 'binned', foodId: 'spinach' }] });
  Y.applyUpdate(two, Y.encodeStateAsUpdate(one));
  Y.applyUpdate(one, Y.encodeStateAsUpdate(two));
  assert.deepEqual(read(one), read(two));
  assert.deepEqual(read(one).list.map((i) => i.text), ['Milk', 'Bread', 'Eggs']);
  assert.equal(read(one).list[0].tickedOn, '2026-12-11');
  assert.equal(read(one).events.length, 1);
});
