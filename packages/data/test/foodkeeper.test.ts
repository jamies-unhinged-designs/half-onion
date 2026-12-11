import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildPack, baselineLeftovers, baselineShelfLife, deriveShelfLife, shelfLifeFor, toDays } from '../src/index.ts';

test('units convert without rounding up', () => {
  assert.equal(toDays(3, 'Days'), 3);
  assert.equal(toDays(2, 'Weeks'), 14);
  assert.equal(toDays(1, 'Months'), 28);
  assert.equal(toDays(1, 'Years'), 336);
  assert.equal(toDays(1.5, 'Days'), 1);
});

test('no default for package dates, ripeness, not recommended or indefinite', () => {
  for (const metric of ['Package use-by date', 'When Ripe', 'Not Recommended', 'Indefinitely']) {
    assert.equal(toDays(1, metric), null, metric);
  }
  assert.equal(toDays(null, 'Days'), null);
  assert.equal(toDays(-1, 'Days'), null);
});

test('the shortest listed time in a storage wins', () => {
  const row = { Refrigerate_Min: 2, Refrigerate_Metric: 'Weeks', DOP_Refrigerate_Min: 5, DOP_Refrigerate_Metric: 'Days',
    Refrigerate_After_Opening_Min: 3, Refrigerate_After_Opening_Metric: 'Days' };
  assert.equal(shelfLifeFor(row, 'fridge'), 3);
  assert.deepEqual(deriveShelfLife(row), { fridge: 3 });
});

test('packs carry sourced FoodKeeper lives', () => {
  for (const id of ['gb', 'za']) {
    const pack = buildPack(id);
    assert.equal(pack.shelfLivesPending, false);
    const chicken = pack.foods.find((f) => f.id === 'chicken');
    assert.equal(chicken?.shelfLifeDays.fridge, 1);
    assert.match(chicken?.shelfLifeSource ?? '', /FoodKeeper data v128 .*product 117/);
    const milk = pack.foods.find((f) => f.id === 'milk');
    assert.equal(milk?.shelfLifeDays.fridge, undefined, 'milk follows the date on the pack');
    const eggs = pack.foods.find((f) => f.id === 'eggs');
    assert.equal(eggs?.shelfLifeDays.freezer, undefined, 'freezing eggs in shell is not recommended');
    assert.equal(pack.foods.find((f) => f.id === 'bread')?.defaultStorage, 'pantry');
    for (const f of pack.foods) {
      if (Object.keys(f.shelfLifeDays).length) assert.ok(f.shelfLifeSource.trim(), f.id);
    }
  }
});

test('leftovers: three days on the US baseline, two in the UK', () => {
  assert.equal(baselineLeftovers().fridgeDays, 3);
  assert.equal(buildPack('za').leftovers?.fridgeDays, 3);
  assert.equal(buildPack('gb').leftovers?.fridgeDays, 2);
  assert.match(buildPack('gb').leftovers?.source ?? '', /Food Standards Agency/);
});

test('UK overrides replace the baseline storage by storage', () => {
  const rice = buildPack('gb').foods.find((f) => f.id === 'cooked_rice');
  assert.equal(rice?.shelfLifeDays.fridge, 1);
  assert.equal(rice?.shelfLifeDays.freezer, 168, 'freezer keeps the FoodKeeper figure');
  assert.match(rice?.shelfLifeSource ?? '', /Food Standards Agency.*freezer: USDA FSIS FoodKeeper/);
  assert.equal(buildPack('za').foods.find((f) => f.id === 'cooked_rice')?.shelfLifeDays.fridge, 4);
});

test('a region override is never longer than the baseline it replaces', () => {
  for (const id of ['gb', 'za']) {
    for (const f of buildPack(id).foods) {
      const base = baselineShelfLife(f.id);
      if (!base) continue;
      for (const [s, days] of Object.entries(f.shelfLifeDays)) {
        const b = base.days[s as keyof typeof base.days];
        if (b !== undefined) assert.ok((days as number) <= b, `${id} ${f.id} ${s}`);
      }
    }
  }
});
