// Use-first shelf operations and the conservative savings tally (ARCHITECTURE.md §3, §6).
import { addDays } from './dates.ts';
import { isRescueEligible } from './safety.ts';
import type { Amount, Food, IsoDate, ShelfItem, Storage } from './types.ts';

/**
 * Where a food goes by default: its stated storage, else fridge, then pantry.
 * The freezer is never a default unless the food says so (frozen peas): fresh food
 * with only a freezer life still goes in the fridge, with the date from the pack.
 */
export function defaultStorage(food: Food): Storage {
  if (food.defaultStorage && food.shelfLifeDays[food.defaultStorage] !== undefined) return food.defaultStorage;
  for (const s of ['fridge', 'pantry'] as const) {
    if (food.shelfLifeDays[s] !== undefined) return s;
  }
  throw new RangeError(`food ${food.id} has no shelf life`);
}

export function newShelfItem(
  food: Food,
  today: IsoDate,
  options: { storage?: Storage; amount?: Amount; origin?: ShelfItem['origin']; id?: string } = {},
): ShelfItem {
  const storage = options.storage ?? defaultStorage(food);
  const days = food.shelfLifeDays[storage];
  if (days === undefined) throw new RangeError(`food ${food.id} has no ${storage} shelf life`);
  return {
    id: options.id,
    foodId: food.id,
    storage,
    amount: options.amount ?? 'full',
    useBy: addDays(today, days),
    addedOn: today,
    origin: options.origin ?? 'manual',
  };
}

/** Move an item to the freezer; its new date comes from the food's sourced freezer life. */
export function freezeItem(item: ShelfItem, food: Food, today: IsoDate): ShelfItem | null {
  const days = food.shelfLifeDays.freezer;
  if (days === undefined) return null;
  return { ...item, storage: 'freezer', useBy: addDays(today, days) };
}

/**
 * Learning may shorten a shelf life but never extend it (ARCHITECTURE.md §7).
 * Returns the adjusted number of days.
 */
export function adjustedShelfLife(sourcedDays: number, learnedDays: number | undefined): number {
  if (learnedDays === undefined || !Number.isFinite(learnedDays)) return sourcedDays;
  return Math.max(0, Math.min(sourcedDays, Math.floor(learnedDays)));
}

export type EventType = 'used' | 'frozen' | 'shared' | 'binned';

export interface ShelfEvent {
  type: EventType;
  foodId: string;
  at: IsoDate;
  /** True when used in its last two days (the only thing that counts as a rescue). */
  rescued: boolean;
  templateId?: string;
  reason?: string;
}

export function recordEvent(item: ShelfItem, type: EventType, today: IsoDate, templateId?: string): ShelfEvent {
  return {
    type,
    foodId: item.foodId,
    at: today,
    rescued: (type === 'used' || type === 'frozen' || type === 'shared') && isRescueEligible(item, today),
    templateId,
  };
}

/** Pounds (or local currency units) per price band, supplied by the region pack. */
export type PriceTable = Record<1 | 2 | 3, number>;

export interface Tally {
  rescues: number;
  binned: number;
  /** Conservative "about" saving: half the value of rescued items until trial data exists. */
  aboutSaved: number;
}

export function tally(events: ShelfEvent[], foods: Map<string, Food>, prices: PriceTable): Tally {
  let rescues = 0;
  let binned = 0;
  let value = 0;
  for (const e of events) {
    if (e.type === 'binned') binned++;
    if (!e.rescued) continue;
    rescues++;
    const band = foods.get(e.foodId)?.priceBand ?? 1;
    value += prices[band];
  }
  return { rescues, binned, aboutSaved: Math.floor(value / 2) };
}
