import { test } from 'node:test';
import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { DIETS, suggestDinners, type Household } from '@half-onion/core';
import { REGIONS, buildPack, validateFoods, validatePack } from '../src/index.ts';

for (const id of Object.keys(REGIONS)) {
  test(`${id} pack is valid`, () => {
    const pack = buildPack(id);
    assert.deepEqual(validatePack(pack), []);
    assert.ok(pack.templates.length >= 25, 'at least 25 templates');
    assert.equal(new Set(pack.foods.map((f) => f.id)).size, pack.foods.length);
  });

  test(`${id} pack offers dinners for every diet`, () => {
    const pack = buildPack(id);
    for (const diet of [...DIETS, null]) {
      const household: Household = { allergens: [], diets: diet ? [diet] : [], exclusions: [],
        equipment: ['hob', 'oven'], staples: pack.foods.map((f) => f.id) };
      const result = suggestDinners({ shelf: [], foods: pack.foods, templates: pack.templates, household, today: '2026-12-11', limit: 3 });
      assert.equal(result.length, 3, `diet ${diet}`);
    }
  });
}

test('a shelf life without a source fails validation', () => {
  const errors = validateFoods([{ id: 'x', name: 'X', role: 'veg', category: 'veg', tags: [], allergens: [],
    dateType: 'use_by', shelfLifeDays: { fridge: 3 }, shelfLifeSource: '' }]);
  assert.deepEqual(errors, ['food x: shelf life has no source']);
});

test('pack files stay inside the 1 MB budget', () => {
  let bytes = 0;
  for (const f of ['packs/base/foods.json', 'packs/base/templates.json', 'packs/gb/manifest.json',
    'packs/za/manifest.json', 'sources/foodkeeper-map.json', 'sources/foodkeeper-extract.json']) {
    bytes += statSync(new URL(`../${f}`, import.meta.url)).size;
  }
  assert.ok(bytes < 1_000_000, `${bytes} bytes`);
});
