/**
 * Pure, deterministic Tonight suggestions (ARCHITECTURE.md §4).
 *
 * Mirrors the Python reference engine in half_onion/engine.py; the parity
 * test runs both on the same scenarios.
 *
 * Slots need the same role and, when given, at least one accepted tag.
 * Required slots fill before optional ones, and every shelf fill comes before
 * staples. Shelf ties break on food ID, storage, then amount; staples on food
 * ID. Each shelf entry and each staple fills at most one slot.
 *
 * Score: 30 for completeness; 10/6/3 per shelf item with 0/1/2 days left and
 * 1 for a later one; a best-before item past its date gets nothing. A fill
 * with a vegetable or a pulse gets a disclosed 2-point bonus. With history:
 * up to 3 points for templates this household picks, and 4 points off a
 * family cooked in the last two meals. One suggestion per family.
 */
import { combinationAllowed, daysRemaining, foodAllowed, norm, safeShelf, templateAllowed, isExpired } from './safety.ts';
import type { Food, History, Household, IsoDate, Role, ShelfItem, Template, TemplateSlot } from './types.ts';

export interface Fill {
  slotIndex: number;
  foodId: string;
  /** The shelf item used, or null when a staple filled the slot. */
  shelfItem: ShelfItem | null;
}

export type Reason =
  | { kind: 'shelf'; foodId: string; foodName: string; days: number }
  | { kind: 'staple'; foodId: string; foodName: string }
  | { kind: 'none' };

export interface Suggestion {
  templateId: string;
  templateName: string;
  family: string;
  fills: Fill[];
  matchedFoodIds: string[];
  missingRoles: Role[];
  score: number;
  reason: Reason;
  /** True when the disclosed veg-or-pulse bonus applied. */
  vegOrPulseBonus: boolean;
}

export interface SuggestInput {
  shelf: ShelfItem[];
  foods: Food[] | Map<string, Food>;
  templates: Template[];
  household: Household;
  today: IsoDate;
  limit?: number;
  history?: History;
  /** The disclosed veg-or-pulse nudge; households can switch it off. Default on. */
  nudges?: boolean;
}

const URGENCY_POINTS: Record<number, number> = { 0: 10, 1: 6, 2: 3 };
export const COMPLETE_POINTS = 30;
export const VEG_PULSE_BONUS = 2;
export const TASTE_MAX = 3;
export const VARIETY_PENALTY = 4;

function cmp(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function matches(food: Food, slot: TemplateSlot): boolean {
  if (food.role !== slot.role) return false;
  const accepted = (slot.acceptedTags ?? []).map(norm);
  if (accepted.length === 0) return true;
  const tags = new Set(food.tags.map(norm));
  return accepted.some((t) => tags.has(t));
}

function isVegOrPulse(food: Food): boolean {
  return food.role === 'veg' || norm(food.category) === 'pulse' || food.tags.some((t) => norm(t) === 'pulse');
}

export function toFoodMap(foods: Food[] | Map<string, Food>): Map<string, Food> {
  return foods instanceof Map ? foods : new Map(foods.map((f) => [f.id, f]));
}

export function suggestDinners(input: SuggestInput): Suggestion[] {
  const limit = input.limit ?? 3;
  if (limit <= 0) return [];
  const { household, today } = input;
  const foods = toFoodMap(input.foods);
  const food = (id: string) => foods.get(id) as Food;

  const safe = safeShelf(input.shelf, foods, household)
    .filter((item) => !isExpired(item, food(item.foodId), today))
    .map((item) => ({ item, days: daysRemaining(item, today) }))
    .sort((a, b) => a.days - b.days || cmp(a.item.foodId, b.item.foodId)
      || cmp(a.item.storage, b.item.storage) || cmp(a.item.amount, b.item.amount));

  const staples = [...new Set(household.staples)].sort(cmp)
    .map((id) => foods.get(id))
    .filter((f): f is Food => f !== undefined && foodAllowed(f, household));

  const candidates: Suggestion[] = [];
  for (const template of input.templates) {
    if (!templateAllowed(template, household)) continue;
    const order = template.slots.map((slot, index) => ({ slot, index }))
      .sort((a, b) => Number(!a.slot.required) - Number(!b.slot.required) || a.index - b.index);
    const fills = new Map<number, Fill>();
    const usedItems = new Set<number>();
    const usedStaples = new Set<string>();
    for (const { slot, index } of order) {
      for (let i = 0; i < safe.length; i++) {
        if (!usedItems.has(i) && matches(food(safe[i].item.foodId), slot)) {
          fills.set(index, { slotIndex: index, foodId: safe[i].item.foodId, shelfItem: safe[i].item });
          usedItems.add(i);
          break;
        }
      }
    }
    for (const { slot, index } of order) {
      if (fills.has(index)) continue;
      for (const s of staples) {
        if (!usedStaples.has(s.id) && matches(s, slot)) {
          fills.set(index, { slotIndex: index, foodId: s.id, shelfItem: null });
          usedStaples.add(s.id);
          break;
        }
      }
    }
    const missingRoles = template.slots.filter((slot, i) => slot.required && !fills.has(i)).map((s) => s.role);
    if (missingRoles.length > 1) continue;
    const ordered = [...fills.values()].sort((a, b) => a.slotIndex - b.slotIndex);
    const filledFoods = ordered.map((f) => food(f.foodId));
    if (!combinationAllowed(filledFoods, household)) continue;

    let score = missingRoles.length === 0 ? COMPLETE_POINTS : 0;
    const shelfFills = ordered.filter((f) => f.shelfItem !== null);
    for (const f of shelfFills) {
      const days = daysRemaining(f.shelfItem as ShelfItem, today);
      score += URGENCY_POINTS[days] ?? (days > 2 ? 1 : 0);
    }
    const bonus = (input.nudges ?? true) && filledFoods.some(isVegOrPulse);
    if (bonus) score += VEG_PULSE_BONUS;
    if (input.history) {
      score += Math.min(TASTE_MAX, input.history.picks?.[template.id] ?? 0);
      if ((input.history.recentFamilies ?? []).slice(0, 2).includes(template.family)) score -= VARIETY_PENALTY;
    }

    let reason: Reason = { kind: 'none' };
    if (shelfFills.length > 0) {
      let best = shelfFills[0];
      let bestDays = daysRemaining(best.shelfItem as ShelfItem, today);
      for (const f of shelfFills.slice(1)) {
        const d = daysRemaining(f.shelfItem as ShelfItem, today);
        if (d < bestDays || (d === bestDays && f.foodId < best.foodId)) {
          best = f;
          bestDays = d;
        }
      }
      reason = { kind: 'shelf', foodId: best.foodId, foodName: food(best.foodId).name, days: bestDays };
    } else if (ordered.length > 0) {
      reason = { kind: 'staple', foodId: ordered[0].foodId, foodName: food(ordered[0].foodId).name };
    }

    candidates.push({
      templateId: template.id,
      templateName: template.name,
      family: template.family,
      fills: ordered,
      matchedFoodIds: ordered.map((f) => f.foodId),
      missingRoles,
      score,
      reason,
      vegOrPulseBonus: bonus,
    });
  }

  candidates.sort((a, b) => b.score - a.score || cmp(a.templateId, b.templateId));
  const result: Suggestion[] = [];
  const families = new Set<string>();
  for (const c of candidates) {
    if (families.has(c.family)) continue;
    result.push(c);
    families.add(c.family);
    if (result.length === limit) break;
  }
  return result;
}

/** English reason text, identical to the Python reference engine. */
export function formatReason(s: Suggestion): string {
  let text: string;
  const r = s.reason;
  if (r.kind === 'shelf') {
    text = r.days < 0
      ? `uses ${r.foodName}, past best-before; check before use`
      : `uses ${r.foodName}, ${r.days} day${r.days === 1 ? '' : 's'} left`;
  } else if (r.kind === 'staple') {
    text = `uses staple ${r.foodName}`;
  } else {
    text = 'no matching food on hand';
  }
  if (s.vegOrPulseBonus) text += '; includes veg or pulse (+2 points)';
  return text;
}

/** The dinner's name with its slots filled, e.g. "Spinach soup". */
export function renderName(template: Template, suggestion: Suggestion, foods: Food[] | Map<string, Food>): string {
  const map = toFoodMap(foods);
  const names = new Map<string, string>();
  for (const f of suggestion.fills) {
    const key = template.slots[f.slotIndex]?.key;
    const name = map.get(f.foodId)?.name;
    if (key && name) names.set(key, name);
  }
  let text = template.name.replace(/(\s+(?:with|and)\s+)?\{(\w+)\}/g, (_, joiner: string | undefined, key: string) => {
    const name = names.get(key);
    return name ? `${joiner ?? ''}${name.toLowerCase()}` : '';
  }).replace(/\s{2,}/g, ' ').trim();
  text = text.replace(/^(?:with|and)\s+/i, '');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Method steps with each {key} replaced by the food that filled that slot. */
export function renderSteps(template: Template, suggestion: Suggestion, foods: Food[] | Map<string, Food>): string[] {
  const map = toFoodMap(foods);
  const names = new Map<string, string>();
  for (const f of suggestion.fills) {
    const key = template.slots[f.slotIndex]?.key;
    const name = map.get(f.foodId)?.name;
    if (key && name) names.set(key, name.toLowerCase());
  }
  template.slots.forEach((slot) => {
    if (slot.key && !names.has(slot.key)) names.set(slot.key, slot.required ? `a ${slot.role}` : '');
  });
  return (template.steps ?? []).map((step) =>
    step.replace(/\{(\w+)\}/g, (_, key: string) => names.get(key) ?? key).replace(/\s{2,}/g, ' ').trim());
}
