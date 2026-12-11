import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addDays, adjustedShelfLife, dayNumber, defaultStorage, freezeItem, isIsoDate, newShelfItem, recordEvent, tally, urgency, type Food } from '../src/index.ts';

const milk: Food = { id: 'milk', name: 'Milk', role: 'flavour', category: 'dairy', tags: ['dairy'], allergens: ['milk'],
  dateType: 'use_by', shelfLifeDays: { fridge: 7, freezer: 90 }, shelfLifeSource: 't', priceBand: 2 };

test('dates', () => {
  assert.equal(addDays('2026-12-30', 3), '2027-01-02');
  assert.equal(isIsoDate('2026-02-30'), false);
  assert.throws(() => dayNumber('2026-1-1'));
});

test('new items take their date from the sourced shelf life; freezing resets it', () => {
  const item = newShelfItem(milk, '2026-11-15', { origin: 'list' });
  assert.equal(item.storage, 'fridge');
  assert.equal(item.useBy, '2026-11-22');
  assert.equal(urgency(item, '2026-11-21'), 'red');
  assert.equal(freezeItem(item, milk, '2026-11-20')?.useBy, '2027-02-18');
  assert.throws(() => newShelfItem(milk, '2026-11-15', { storage: 'pantry' }));
});

test('learning can shorten but never extend a shelf life', () => {
  assert.equal(adjustedShelfLife(7, 10), 7);
  assert.equal(adjustedShelfLife(7, 4), 4);
  assert.equal(adjustedShelfLife(7, undefined), 7);
});

test('only last-two-day uses count, and the saving is halved', () => {
  const item = newShelfItem(milk, '2026-11-15');
  const events = [recordEvent(item, 'used', '2026-11-21'), recordEvent(item, 'used', '2026-11-16'), recordEvent(item, 'binned', '2026-11-23')];
  assert.deepEqual(events.map((e) => e.rescued), [true, false, false]);
  assert.deepEqual(tally(events, new Map([['milk', milk]]), { 1: 1, 2: 2, 3: 4 }), { rescues: 1, binned: 1, aboutSaved: 1 });
});

test('the freezer is never a default unless the food says so', () => {
  const tomatoes: Food = { ...milk, id: 'tomatoes', shelfLifeDays: { freezer: 56 } };
  assert.throws(() => defaultStorage(tomatoes));
  assert.equal(defaultStorage({ ...tomatoes, defaultStorage: 'freezer' }), 'freezer');
  assert.equal(defaultStorage({ ...milk, shelfLifeDays: { pantry: 14, fridge: 14 }, defaultStorage: 'pantry' }), 'pantry');
  assert.equal(defaultStorage(milk), 'fridge');
});
