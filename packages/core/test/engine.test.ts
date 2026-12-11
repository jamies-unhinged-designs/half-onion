import { test } from 'node:test';
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { renderSteps, suggestDinners, type Food, type Household, type Template } from '../src/index.ts';

const h: Household = { allergens: [], diets: [], exclusions: [], equipment: ['hob'], staples: ['eggs'] };
const foods: Food[] = [
  { id: 'spinach', name: 'Spinach', role: 'veg', category: 'veg', tags: ['leaf'], allergens: [], dateType: 'use_by', shelfLifeDays: { fridge: 5 }, shelfLifeSource: 't' },
  { id: 'eggs', name: 'Eggs', role: 'protein', category: 'egg', tags: ['egg'], allergens: ['eggs'], dateType: 'best_before', shelfLifeDays: { fridge: 21 }, shelfLifeSource: 't' },
];
const frittata: Template = {
  id: 'frittata', name: 'Frittata', family: 'egg', equipment: ['hob'], tags: [], timeMinutes: 20,
  slots: [{ role: 'protein', required: true, acceptedTags: ['egg'], key: 'egg' }, { role: 'veg', required: true, key: 'veg' }],
  steps: ['Wilt the {veg} in a pan.', 'Pour over beaten {egg} and cook gently.'],
};

test('history adds taste points and spaces out a family cooked recently', () => {
  const pasta: Template = { ...frittata, id: 'pasta', family: 'pasta' };
  const shelf = [{ foodId: 'spinach', storage: 'fridge' as const, amount: 'full' as const, useBy: '2026-11-16' }];
  const base = suggestDinners({ shelf, foods, templates: [frittata, pasta], household: h, today: '2026-11-15' });
  assert.equal(base[0].templateId, 'frittata'); // tie broken by ID
  const withHistory = suggestDinners({ shelf, foods, templates: [frittata, pasta], household: h, today: '2026-11-15',
    history: { picks: { pasta: 5 }, recentFamilies: ['egg'] } });
  assert.equal(withHistory[0].templateId, 'pasta');
  assert.equal(withHistory[0].score - base[0].score, 3);
});

test('method steps name the foods that filled each slot', () => {
  const shelf = [{ foodId: 'spinach', storage: 'fridge' as const, amount: 'full' as const, useBy: '2026-11-16' }];
  const [s] = suggestDinners({ shelf, foods, templates: [frittata], household: h, today: '2026-11-15' });
  assert.deepEqual(renderSteps(frittata, s, foods), ['Wilt the spinach in a pan.', 'Pour over beaten eggs and cook gently.']);
  assert.equal(s.fills[0].shelfItem, null); // eggs came from staples
});

test('a few hundred candidates take well under 50 ms', () => {
  const many: Template[] = Array.from({ length: 300 }, (_, i) => ({ ...frittata, id: `t${i}`, family: `f${i % 40}` }));
  const shelf = Array.from({ length: 15 }, (_, i) => ({ foodId: i % 2 ? 'spinach' : 'eggs', storage: 'fridge' as const, amount: 'full' as const, useBy: '2026-11-17' }));
  const start = performance.now();
  for (let i = 0; i < 20; i++) suggestDinners({ shelf, foods, templates: many, household: h, today: '2026-11-15' });
  assert.ok((performance.now() - start) / 20 < 50);
});

test('dinner names fill their slots and drop empty ones', async () => {
  const { renderName } = await import('../src/index.ts');
  const t: Template = { ...frittata, name: '{veg} frittata with {egg}' };
  const shelf = [{ foodId: 'spinach', storage: 'fridge' as const, amount: 'full' as const, useBy: '2026-11-16' }];
  const [s] = suggestDinners({ shelf, foods, templates: [t], household: h, today: '2026-11-15' });
  assert.equal(renderName(t, s, foods), 'Spinach frittata with eggs');
  const lone: Template = { ...frittata, name: 'Jacket potatoes with {missing}' , slots: [...frittata.slots, { role: 'base', required: false, key: 'missing' }] };
  const [s2] = suggestDinners({ shelf, foods, templates: [lone], household: h, today: '2026-11-15' });
  assert.equal(renderName(lone, s2, foods), 'Jacket potatoes');
});
