import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ALLERGENS, DIET_RULES, DIETS, combinationAllowed, foodAllowed, suggestDinners, templateAllowed,
  type Food, type Household, type ShelfItem, type Template,
} from '../src/index.ts';

const household = (h: Partial<Household> = {}): Household => ({
  allergens: [], diets: [], exclusions: [], equipment: ['hob', 'oven'], staples: [], ...h,
});
const food = (id: string, f: Partial<Food> = {}): Food => ({
  id, name: id, role: 'protein', category: 'other', tags: [], allergens: [], dateType: 'use_by',
  shelfLifeDays: { fridge: 3 }, shelfLifeSource: 'test', ...f,
});

test('vegetarian removes meat and fish, keeps a food merely tagged vegetarian', () => {
  const h = household({ diets: ['vegetarian'] });
  assert.equal(foodAllowed(food('chicken', { tags: ['poultry'] }), h), false);
  assert.equal(foodAllowed(food('prawns', { allergens: ['crustaceans'] }), h), false);
  assert.equal(foodAllowed(food('halloumi', { tags: ['dairy', 'vegetarian'], allergens: ['milk'] }), h), true);
});

test('vegan also removes dairy, egg and honey', () => {
  const h = household({ diets: ['Vegan'] });
  for (const f of [food('yoghurt', { allergens: ['milk'] }), food('egg', { tags: ['egg'] }), food('honey', { tags: ['honey'] })]) {
    assert.equal(foodAllowed(f, h), false, f.id);
  }
  assert.equal(foodAllowed(food('chickpeas', { tags: ['pulse'] }), h), true);
});

test('gluten-free, halal and allergens', () => {
  assert.equal(foodAllowed(food('bread', { allergens: ['gluten'] }), household({ diets: ['gluten_free'] })), false);
  assert.equal(foodAllowed(food('bacon', { tags: ['pork', 'meat'] }), household({ diets: ['halal'] })), false);
  assert.equal(foodAllowed(food('satay', { allergens: [' PEANUTS '] }), household({ allergens: ['peanuts'] })), false);
});

test('an unknown diet refuses every food instead of being ignored', () => {
  assert.equal(foodAllowed(food('rice', { role: 'base' }), household({ diets: ['paleo'] })), false);
});

test('diet tags also remove templates tagged with them', () => {
  const t: Template = { id: 't', name: 't', family: 'f', slots: [], equipment: [], tags: ['meat'] };
  assert.equal(templateAllowed(t, household({ diets: ['vegetarian'] })), false);
  assert.equal(templateAllowed({ ...t, equipment: ['blender'] }, household()), false);
});

test('kosher never combines meat and dairy in one dish', () => {
  const h = household({ diets: ['kosher'] });
  const beef = food('beef', { tags: ['meat'] });
  const cheese = food('cheese', { role: 'flavour', tags: ['dairy'], allergens: ['milk'] });
  assert.equal(combinationAllowed([beef, cheese], h), false);
  const t: Template = { id: 'pasta', name: 'Pasta', family: 'pasta', equipment: [], tags: [],
    slots: [{ role: 'protein', required: true }, { role: 'flavour', required: false }] };
  const shelf: ShelfItem[] = [
    { foodId: 'beef', storage: 'fridge', amount: 'full', useBy: '2026-11-16' },
    { foodId: 'cheese', storage: 'fridge', amount: 'full', useBy: '2026-11-16' },
  ];
  assert.deepEqual(suggestDinners({ shelf, foods: [beef, cheese], templates: [t], household: h, today: '2026-11-15' }), []);
});

// ARCHITECTURE.md §8 Phase 1: 100,000 randomised shelves, zero allergen or diet violations.
test('100,000 random shelves never suggest a food the household must avoid', () => {
  let seed = 12345;
  const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  const pick = <T>(xs: readonly T[]): T => xs[Math.floor(rand() * xs.length)];
  const tags = ['meat', 'poultry', 'pork', 'fish', 'shellfish', 'dairy', 'egg', 'honey', 'gelatin', 'alcohol', 'pulse', 'leaf', 'gluten'];
  const roles = ['base', 'veg', 'protein', 'flavour'] as const;
  const foods: Food[] = Array.from({ length: 60 }, (_, i) => food(`f${i}`, {
    role: pick(roles), tags: [pick(tags), pick(tags)], allergens: rand() < 0.5 ? [pick(ALLERGENS)] : [],
  }));
  const byId = new Map(foods.map((f) => [f.id, f]));
  const templates: Template[] = Array.from({ length: 30 }, (_, i) => ({
    id: `t${i}`, name: `t${i}`, family: `fam${i % 10}`, equipment: [], tags: rand() < 0.2 ? [pick(tags)] : [],
    slots: Array.from({ length: 1 + Math.floor(rand() * 4) }, () => ({ role: pick(roles), required: rand() < 0.6 })),
  }));
  let suggestions = 0;
  for (let n = 0; n < 100_000; n++) {
    const h = household({
      allergens: rand() < 0.5 ? [pick(ALLERGENS)] : [],
      diets: rand() < 0.7 ? [pick(DIETS)] : [],
      staples: [pick(foods).id, pick(foods).id],
    });
    const shelf: ShelfItem[] = Array.from({ length: Math.floor(rand() * 10) }, () => ({
      foodId: pick(foods).id, storage: 'fridge', amount: 'full', useBy: `2026-11-${10 + Math.floor(rand() * 10)}`,
    }));
    for (const s of suggestDinners({ shelf, foods: byId, templates, household: h, today: '2026-11-15' })) {
      suggestions++;
      const used = s.matchedFoodIds.map((id) => byId.get(id) as Food);
      for (const f of used) {
        assert.ok(!f.allergens.some((a) => h.allergens.includes(a)), 'allergen');
        for (const d of h.diets) {
          const rule = DIET_RULES[d];
          assert.ok(!f.tags.some((t) => rule.tags.includes(t)) && !f.allergens.some((a) => rule.allergens.includes(a)), `diet ${d}`);
        }
      }
      assert.ok(combinationAllowed(used, h), 'kosher combination');
    }
  }
  assert.ok(suggestions > 50_000, `only ${suggestions} suggestions; the test is not exercising the engine`);
});
