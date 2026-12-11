// Hard safety rules. These are constraints, never preferences.
import { daysBetween } from './dates.ts';
import type { Food, Household, IsoDate, ShelfItem, Template, Urgency } from './types.ts';

export function norm(value: string): string {
  return value.trim().toLowerCase();
}

function normSet(values: Iterable<string>): Set<string> {
  const out = new Set<string>();
  for (const v of values) out.add(norm(v));
  return out;
}

function intersects(a: Set<string>, b: Set<string>): boolean {
  for (const v of a) if (b.has(v)) return true;
  return false;
}

export function daysRemaining(item: ShelfItem, today: IsoDate): number {
  return daysBetween(today, item.useBy);
}

export function urgency(item: ShelfItem, today: IsoDate): Urgency {
  const days = daysRemaining(item, today);
  if (days <= 1) return 'red';
  if (days <= 3) return 'amber';
  return 'green';
}

/** A rescue counts only when the item is used in its last two days. */
export function isRescueEligible(item: ShelfItem, today: IsoDate): boolean {
  const days = daysRemaining(item, today);
  return days >= 0 && days <= 2;
}

/** True once a use-by item has passed its date. Best-before items are never expired, only "check". */
export function isExpired(item: ShelfItem, food: Food, today: IsoDate): boolean {
  return food.dateType === 'use_by' && daysRemaining(item, today) < 0;
}

/**
 * Food tags and allergens each diet forbids. Conservative by design; any
 * change here needs a human or independent review (ARCHITECTURE.md §7, §8).
 *
 * Halal and kosher cannot be verified from a food name: the household is
 * trusted to buy suitable meat. These rules remove what is never allowed.
 */
export const DIET_RULES: Record<string, { tags: string[]; allergens: string[] }> = {
  vegetarian: {
    tags: ['meat', 'poultry', 'pork', 'fish', 'shellfish', 'gelatin', 'animal_rennet'],
    allergens: ['fish', 'crustaceans', 'molluscs'],
  },
  vegan: {
    tags: ['meat', 'poultry', 'pork', 'fish', 'shellfish', 'gelatin', 'animal_rennet',
      'dairy', 'egg', 'honey', 'animal_product'],
    allergens: ['fish', 'crustaceans', 'molluscs', 'milk', 'eggs'],
  },
  halal: { tags: ['pork', 'alcohol', 'gelatin', 'blood'], allergens: [] },
  kosher: { tags: ['pork', 'shellfish', 'blood'], allergens: ['crustaceans', 'molluscs'] },
  gluten_free: { tags: ['gluten'], allergens: ['gluten'] },
};

/** Diets whose rules this engine does not know are refused, never ignored. */
export function unknownDiets(household: Household): string[] {
  return household.diets.filter((d) => !(norm(d) in DIET_RULES));
}

export function foodAllowed(food: Food, household: Household): boolean {
  const allergens = normSet(food.allergens);
  if (intersects(allergens, normSet(household.allergens))) return false;
  const tags = normSet(food.tags);
  for (const diet of household.diets) {
    const rule = DIET_RULES[norm(diet)];
    if (!rule) return false; // unknown diet: refuse rather than guess
    if (intersects(tags, normSet(rule.tags)) || intersects(allergens, normSet(rule.allergens))) {
      return false;
    }
  }
  const labels = new Set([...tags, ...allergens, norm(food.category)]);
  return !intersects(labels, normSet(household.exclusions));
}

export function templateAllowed(template: Template, household: Household): boolean {
  const have = normSet(household.equipment);
  for (const e of template.equipment) if (!have.has(norm(e))) return false;
  const excluded = normSet(household.exclusions);
  for (const diet of household.diets) {
    const rule = DIET_RULES[norm(diet)];
    if (rule) for (const t of rule.tags) excluded.add(norm(t));
  }
  return !intersects(normSet(template.tags), excluded);
}

/** Kosher: a single dish may not combine meat or poultry with dairy. */
export function combinationAllowed(foods: Food[], household: Household): boolean {
  if (!household.diets.some((d) => norm(d) === 'kosher')) return true;
  let meat = false;
  let dairy = false;
  for (const f of foods) {
    const tags = normSet(f.tags);
    if (tags.has('meat') || tags.has('poultry')) meat = true;
    if (tags.has('dairy') || normSet(f.allergens).has('milk')) dairy = true;
  }
  return !(meat && dairy);
}

export function safeShelf(items: ShelfItem[], foods: Map<string, Food>, household: Household): ShelfItem[] {
  return items.filter((item) => {
    const food = foods.get(item.foodId);
    return food !== undefined && foodAllowed(food, household);
  });
}
