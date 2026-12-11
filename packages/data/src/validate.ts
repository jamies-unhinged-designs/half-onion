// Pack validation. The build fails on any error (ARCHITECTURE.md §8 ground rules).
import { ALLERGENS, DATE_TYPES, ROLES, STORAGES, type Food, type Template } from '@half-onion/core';

const ID = /^[a-z][a-z0-9_]*$/;
const TAG = /^[a-z][a-z0-9_]*$/;

export interface PackContent {
  foods: Food[];
  templates: Template[];
  leftovers?: { fridgeDays: number; source: string };
}

export function validateFoods(foods: unknown[], errors: string[] = []): string[] {
  const seen = new Set<string>();
  for (const [i, raw] of foods.entries()) {
    const f = raw as Partial<Food>;
    const at = `food ${typeof f.id === 'string' ? f.id : `#${i}`}`;
    if (typeof f.id !== 'string' || !ID.test(f.id)) errors.push(`${at}: id must be lowercase letters, digits and _`);
    else if (seen.has(f.id)) errors.push(`${at}: duplicate id`);
    else seen.add(f.id);
    if (typeof f.name !== 'string' || !f.name.trim()) errors.push(`${at}: name is required`);
    if (!ROLES.includes(f.role as never)) errors.push(`${at}: unknown role ${JSON.stringify(f.role)}`);
    if (typeof f.category !== 'string' || !f.category.trim()) errors.push(`${at}: category is required`);
    if (!DATE_TYPES.includes(f.dateType as never)) errors.push(`${at}: unknown date type ${JSON.stringify(f.dateType)}`);
    if (!Array.isArray(f.tags) || f.tags.some((t) => typeof t !== 'string' || !TAG.test(t))) errors.push(`${at}: tags must be lowercase words`);
    if (!Array.isArray(f.allergens) || f.allergens.some((a) => !ALLERGENS.includes(a as never))) {
      errors.push(`${at}: allergens must be from the list of 14`);
    }
    if (f.priceBand !== undefined && ![1, 2, 3].includes(f.priceBand)) errors.push(`${at}: priceBand must be 1, 2 or 3`);
    const lives = f.shelfLifeDays ?? {};
    if (typeof lives !== 'object' || Array.isArray(lives)) {
      errors.push(`${at}: shelfLifeDays must be an object`);
      continue;
    }
    const entries = Object.entries(lives);
    for (const [storage, days] of entries) {
      if (!STORAGES.includes(storage as never)) errors.push(`${at}: unknown storage ${storage}`);
      if (!Number.isInteger(days) || (days as number) < 0) errors.push(`${at}: ${storage} days must be a whole number`);
    }
    // Never invent food-safety data: a shelf life without a source fails the build.
    if (entries.length > 0 && (typeof f.shelfLifeSource !== 'string' || !f.shelfLifeSource.trim())) {
      errors.push(`${at}: shelf life has no source`);
    }
  }
  return errors;
}

export function validateTemplates(templates: unknown[], foods: Food[], errors: string[] = []): string[] {
  const seen = new Set<string>();
  for (const [i, raw] of templates.entries()) {
    const t = raw as Partial<Template>;
    const at = `template ${typeof t.id === 'string' ? t.id : `#${i}`}`;
    if (typeof t.id !== 'string' || !ID.test(t.id)) errors.push(`${at}: bad id`);
    else if (seen.has(t.id)) errors.push(`${at}: duplicate id`);
    else seen.add(t.id);
    if (typeof t.name !== 'string' || !t.name.trim()) errors.push(`${at}: name is required`);
    if (typeof t.family !== 'string' || !t.family.trim()) errors.push(`${at}: family is required`);
    if (!Array.isArray(t.equipment) || !Array.isArray(t.tags)) errors.push(`${at}: equipment and tags must be arrays`);
    if (!Array.isArray(t.slots) || t.slots.length === 0) {
      errors.push(`${at}: needs at least one slot`);
      continue;
    }
    const keys = new Set<string>();
    for (const slot of t.slots) {
      if (!ROLES.includes(slot.role)) errors.push(`${at}: slot role ${JSON.stringify(slot.role)}`);
      if (typeof slot.required !== 'boolean') errors.push(`${at}: slot.required must be true or false`);
      if (!slot.key || !ID.test(slot.key)) errors.push(`${at}: every slot needs a key`);
      else if (keys.has(slot.key)) errors.push(`${at}: duplicate slot key ${slot.key}`);
      else keys.add(slot.key);
      const accepted = slot.acceptedTags ?? [];
      const fits = foods.some((f) => f.role === slot.role && (accepted.length === 0 || accepted.some((a) => f.tags.includes(a))));
      if (!fits) errors.push(`${at}: no food can fill slot ${slot.key}`);
    }
    for (const text of [t.name, ...(t.steps ?? [])]) {
      for (const [, key] of String(text).matchAll(/\{(\w+)\}/g)) {
        if (!keys.has(key)) errors.push(`${at}: {${key}} is not a slot`);
      }
    }
    if (!Array.isArray(t.steps) || t.steps.length === 0) errors.push(`${at}: needs method steps`);
  }
  return errors;
}

export function validatePack(pack: PackContent): string[] {
  const errors = validateFoods(pack.foods);
  validateTemplates(pack.templates, pack.foods, errors);
  if (pack.leftovers && (!pack.leftovers.source?.trim() || !Number.isInteger(pack.leftovers.fridgeDays))) {
    errors.push('leftovers: needs whole days and a source');
  }
  return errors;
}
