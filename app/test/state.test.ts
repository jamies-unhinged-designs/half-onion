import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildPack } from '@half-onion/data';
import {
  addItem, addLeftover, addListItem, clearTicked, cook, exportData, importData, initialState, justShopped, onShelf,
  parseState, quickPickShelf, resolveItem, resolveLeftover, shelfPlan, staleItems, tickListItem, untickListItem, type AppState,
} from '../src/lib/state.ts';
import { isPerishable, tonight } from '../src/lib/suggest.ts';
import { planReminder } from '../src/lib/reminders.ts';
import { t, hasKey } from '../src/lib/i18n.ts';
import { reasonText } from '../src/lib/format.ts';

const TODAY = '2026-12-11';
const pack = buildPack('gb');

function setUp(): AppState {
  const s = initialState('gb');
  s.setupDone = true;
  s.setup.staples = ['rice', 'eggs', 'onions', 'tinned_tomatoes', 'chickpeas'];
  return s;
}

test('the design example: spinach, yoghurt and roast veg give three dinners led by the spinach', () => {
  let s = setUp();
  s = addItem(s, { foodId: 'spinach', storage: 'fridge', amount: 'full', useBy: '2026-12-12', origin: 'manual' }, TODAY);
  s = addItem(s, { foodId: 'yoghurt', storage: 'fridge', amount: 'half', useBy: '2026-12-13', origin: 'manual' }, TODAY);
  s = addItem(s, { foodId: 'roast_veg', storage: 'fridge', amount: 'a_little', useBy: '2026-12-13', origin: 'leftover' }, TODAY);
  const dinners = tonight(s, pack, TODAY);
  assert.equal(dinners.length, 3);
  for (const d of dinners) assert.ok(d.matchedFoodIds.includes('spinach'));
  assert.equal(reasonText(dinners[0].reason), 'uses spinach, 1 day left');
});

test('cooking marks used items as rescues and remembers the pick', () => {
  let s = setUp();
  s = addItem(s, { foodId: 'spinach', storage: 'fridge', amount: 'full', useBy: '2026-12-12', origin: 'manual' }, TODAY);
  const [first] = tonight(s, pack, TODAY);
  s = cook(s, first, TODAY);
  assert.equal(s.shelf.length, 0);
  assert.equal(s.events.length, 1);
  assert.equal(s.events[0].rescued, true);
  assert.equal(s.picks[first.templateId], 1);
  assert.deepEqual(s.recentFamilies, [first.family]);
});

test('quick pick works with nothing tracked', () => {
  const s = setUp();
  const dinners = tonight(s, pack, TODAY, quickPickShelf(['mushrooms', 'cream'], TODAY));
  assert.equal(dinners.length, 3);
  assert.ok(dinners.some((d) => d.matchedFoodIds.includes('mushrooms')));
});

test('a vegan household with milk on the shelf never gets it suggested', () => {
  let s = setUp();
  s.setup.diets = ['vegan'];
  s = addItem(s, { foodId: 'milk', storage: 'fridge', amount: 'full', useBy: TODAY, origin: 'manual' }, TODAY);
  for (const d of tonight(s, pack, TODAY)) {
    assert.ok(!d.matchedFoodIds.includes('milk'));
    assert.ok(!d.matchedFoodIds.includes('eggs'));
  }
});

test('freezing without a sourced freezer life needs a date; binning is not a rescue', () => {
  let s = setUp();
  s = addItem(s, { foodId: 'eggs', storage: 'fridge', amount: 'full', useBy: '2026-12-12', origin: 'manual' }, TODAY);
  const id = s.shelf[0].id;
  assert.equal(resolveItem(s, id, 'frozen', TODAY, pack.foods.find((f) => f.id === 'eggs')), s);
  const frozen = resolveItem(s, id, 'frozen', TODAY, undefined, '2027-02-01');
  assert.equal(frozen.shelf[0].storage, 'freezer');
  const binned = resolveItem(s, id, 'binned', TODAY, undefined);
  assert.equal(binned.shelf.length, 0);
  assert.equal(binned.events[0].rescued, false);
});

test('freezing with a sourced freezer life sets the date from it', () => {
  let s = setUp();
  s = addItem(s, { foodId: 'chicken', storage: 'fridge', amount: 'full', useBy: '2026-12-12', origin: 'manual' }, TODAY);
  const frozen = resolveItem(s, s.shelf[0].id, 'frozen', TODAY, pack.foods.find((f) => f.id === 'chicken'));
  assert.equal(frozen.shelf[0].storage, 'freezer');
  assert.equal(frozen.shelf[0].useBy, '2027-08-20');
});

test('leftovers are kept and resolved', () => {
  let s = addLeftover(setUp(), 'Chickpea curry', 'curry', '2026-12-12', TODAY);
  assert.equal(s.leftovers.length, 1);
  s = resolveLeftover(s, s.leftovers[0].id, 'used', TODAY);
  assert.equal(s.leftovers.length, 0);
  assert.equal(s.events[0].rescued, true);
});

test('stale items get a gentle check after two weeks', () => {
  const s = addItem(setUp(), { foodId: 'carrots', storage: 'fridge', amount: 'full', useBy: '2027-01-30', origin: 'manual' }, '2026-11-20');
  assert.deepEqual(staleItems(s, TODAY), [s.shelf[0].id]);
});

test('export and import round-trip; bad saved data falls back to a fresh start', () => {
  const s = addItem(setUp(), { foodId: 'leeks', storage: 'fridge', amount: 'full', useBy: '2026-12-15', origin: 'manual' }, TODAY);
  assert.deepEqual(importData(exportData(s)), s);
  assert.throws(() => importData('{"app":"other"}'));
  assert.equal(parseState('not json').setupDone, false);
});

test('one reminder, only when something is about to turn, at the chosen time', () => {
  let s = setUp();
  s.setup.reminders = true;
  s.setup.dinnerTime = '17:30';
  const morning = new Date(2026, 11, 11, 9, 0);
  assert.equal(planReminder(s, (id) => id, morning, TODAY), null);
  s = addItem(s, { foodId: 'spinach', storage: 'fridge', amount: 'full', useBy: '2026-12-12', origin: 'manual' }, TODAY);
  const plan = planReminder(s, () => 'Spinach', morning, TODAY);
  assert.equal(plan?.at.getHours(), 17);
  assert.equal(plan?.body, 'Spinach: 1 day left. Dinners ready.');
  assert.equal(planReminder(s, () => 'Spinach', new Date(2026, 11, 11, 18, 0), TODAY), null);
});

test('every key the components use exists in the message file', async () => {
  const { readdirSync, readFileSync } = await import('node:fs');
  const dir = new URL('../src/components/', import.meta.url);
  const missing: string[] = [];
  for (const file of readdirSync(dir)) {
    const text = readFileSync(new URL(file, dir), 'utf8');
    for (const [, key] of text.matchAll(/\bt\('([\w.]+)'/g)) if (!hasKey(key)) missing.push(`${file}: ${key}`);
  }
  assert.deepEqual(missing, []);
  assert.equal(t('days.n', { n: 3 }), '3 days left');
});

test('list: no duplicates while an item waits, free text allowed', () => {
  let s = addListItem(setUp(), { foodId: 'spinach', text: 'Spinach' }, TODAY);
  s = addListItem(s, { foodId: 'spinach', text: 'Spinach' }, TODAY);
  s = addListItem(s, { text: '  Kitchen roll ' }, TODAY);
  s = addListItem(s, { text: 'kitchen roll' }, TODAY);
  s = addListItem(s, { text: '   ' }, TODAY);
  assert.deepEqual(s.list.map((i) => i.text), ['Spinach', 'Kitchen roll']);
});

test('list: ticking a perishable puts it on the shelf with the sourced date; unticking takes it back', () => {
  let s = addListItem(setUp(), { foodId: 'spinach', text: 'Spinach' }, TODAY);
  const plan = shelfPlan(pack.foods.find((f) => f.id === 'spinach'), s.setup.staples, TODAY, isPerishable);
  assert.deepEqual(plan, { kind: 'auto', storage: 'fridge', useBy: '2026-12-14' });
  s = tickListItem(s, s.list[0].id, TODAY, plan.kind === 'auto' ? plan : undefined);
  assert.equal(s.shelf.length, 1);
  assert.equal(s.shelf[0].origin, 'list');
  assert.equal(onShelf(s, 'spinach', TODAY), 3);
  s = untickListItem(s, s.list[0].id);
  assert.equal(s.shelf.length, 0);
  assert.equal(s.list[0].tickedOn, undefined);
  s = tickListItem(s, s.list[0].id, TODAY);
  assert.equal(clearTicked(s).list.length, 0);
});

test('list: staples, dry goods and free text stay off the shelf; unsourced perishables ask for the date', () => {
  const s = setUp();
  const plan = (id: string) => shelfPlan(pack.foods.find((f) => f.id === id), s.setup.staples, TODAY, isPerishable);
  assert.equal(plan('eggs').kind, 'none', 'a staple');
  assert.equal(plan('pasta').kind, 'none', 'dry goods');
  assert.equal(shelfPlan(undefined, s.setup.staples, TODAY, isPerishable).kind, 'none');
  assert.deepEqual(plan('milk'), { kind: 'ask', storage: 'fridge' });
  assert.deepEqual(plan('tomatoes'), { kind: 'ask', storage: 'fridge' }, 'never the freezer by default');
  assert.equal((plan('bread') as { storage: string }).storage, 'pantry');
});

test('just shopped adds every tapped food to the shelf', () => {
  const s = justShopped(setUp(), [{ foodId: 'chicken', storage: 'fridge', useBy: '2026-12-12' },
    { foodId: 'milk', storage: 'fridge', useBy: '2026-12-16' }], TODAY);
  assert.deepEqual(s.shelf.map((i) => [i.foodId, i.origin]), [['chicken', 'just_shopped'], ['milk', 'just_shopped']]);
});
