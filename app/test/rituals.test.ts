import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildPack } from '@half-onion/data';
import { addItem, cook, initialState, resolveItem, type AppState } from '../src/lib/state.ts';
import { isUseUpNight, nextShoppingDay, shopLighter, useUpDinner, weekday, weeklyRecap } from '../src/lib/rituals.ts';
import { tonight } from '../src/lib/suggest.ts';

const pack = buildPack('gb');
const FRIDAY = '2026-12-11';

function household(shoppingDay: number | null): AppState {
  const s = initialState('gb');
  s.setupDone = true;
  s.setup.staples = ['rice', 'eggs', 'onions', 'tinned_tomatoes', 'chickpeas'];
  s.setup.shoppingDay = shoppingDay;
  return s;
}

test('weekdays', () => {
  assert.equal(weekday('2026-12-11'), 5);
  assert.equal(weekday('2026-12-13'), 0);
  assert.equal(weekday('1970-01-01'), 4);
});

test('use-up night is the evening before shopping day', () => {
  assert.equal(nextShoppingDay(household(6), FRIDAY), '2026-12-12');
  assert.equal(nextShoppingDay(household(5), FRIDAY), FRIDAY);
  assert.equal(isUseUpNight(household(6), FRIDAY), true);
  assert.equal(isUseUpNight(household(5), FRIDAY), false);
  assert.equal(isUseUpNight(household(null), FRIDAY), false);
});

test('the use-up dinner uses the most shelf items', () => {
  let s = household(6);
  for (const [foodId, useBy] of [['spinach', '2026-12-12'], ['peppers', '2026-12-13'], ['mushrooms', '2026-12-12']] as const) {
    s = addItem(s, { foodId, storage: 'fridge', amount: 'full', useBy, origin: 'manual' }, FRIDAY);
  }
  const all = tonight(s, pack, FRIDAY, s.shelf, 20);
  const best = useUpDinner(all);
  assert.ok(best);
  const count = (x: typeof best) => x!.fills.filter((f) => f.shelfItem).length;
  for (const other of all) assert.ok(count(best) >= count(other));
  assert.equal(useUpDinner([]), null);
});

test('shop lighter: what lasts past shopping day, and what keeps getting binned', () => {
  let s = household(6);
  s = addItem(s, { foodId: 'carrots', storage: 'fridge', amount: 'full', useBy: '2026-12-20', origin: 'manual' }, FRIDAY);
  s = addItem(s, { foodId: 'spinach', storage: 'fridge', amount: 'full', useBy: '2026-12-12', origin: 'manual' }, FRIDAY);
  for (const at of ['2026-11-20', '2026-12-04']) {
    s = addItem(s, { foodId: 'salad_leaves', storage: 'fridge', amount: 'full', useBy: at, origin: 'manual' }, at);
    s = resolveItem(s, s.shelf[s.shelf.length - 1].id, 'binned', at, undefined);
  }
  assert.deepEqual(shopLighter(s, FRIDAY), [
    { foodId: 'carrots', kind: 'still_have', days: 9 },
    { foodId: 'salad_leaves', kind: 'often_binned', times: 2 },
  ]);
});

test('weekly recap counts the last seven days only', () => {
  let s = household(6);
  s = addItem(s, { foodId: 'spinach', storage: 'fridge', amount: 'full', useBy: '2026-12-12', origin: 'manual' }, FRIDAY);
  s = cook(s, tonight(s, pack, FRIDAY)[0], FRIDAY);
  s = { ...s, cooked: [...s.cooked, { at: '2026-11-30', templateId: 'old' }] };
  const recap = weeklyRecap(s, pack, FRIDAY);
  assert.equal(recap.dinners, 1);
  assert.equal(recap.rescues, 1);
  assert.equal(recap.binned, 0);
  assert.ok(recap.aboutSaved >= 0);
});

test('use-up night sends the one reminder even with nothing about to turn', async () => {
  const { planReminder } = await import('../src/lib/reminders.ts');
  let s = household(6);
  s.setup.reminders = true;
  const morning = new Date(2026, 11, 11, 9, 0);
  assert.equal(planReminder(s, (id) => id, morning, FRIDAY), null, 'empty fridge: no reminder');
  s = addItem(s, { foodId: 'carrots', storage: 'fridge', amount: 'full', useBy: '2026-12-20', origin: 'manual' }, FRIDAY);
  assert.match(planReminder(s, (id) => id, morning, FRIDAY)?.body ?? '', /Use-up night/);
  s.setup.shoppingDay = 2;
  assert.equal(planReminder(s, (id) => id, morning, FRIDAY), null);
});
