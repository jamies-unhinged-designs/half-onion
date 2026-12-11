// Turns USDA FSIS FoodKeeper product rows into Half Onion shelf lives.
//
// Rules, chosen to stay conservative (ARCHITECTURE.md §7):
// - For each storage, every listed time counts: from date of purchase, general,
//   and after opening. The shortest one wins.
// - Only the minimum of each range is used.
// - Weeks are 7 days, months 28 and years 336, so conversions never round up.
// - "Package use-by date", "When ripe", "Not recommended" and "Indefinitely"
//   give no default: the household enters the date on the pack.
import type { Storage } from '@half-onion/core';

export type FoodKeeperRow = Record<string, string | number | null>;

const UNIT_DAYS: Record<string, number> = { days: 1, weeks: 7, months: 28, years: 336 };

const COLUMNS: Record<Storage, string[]> = {
  pantry: ['DOP_Pantry', 'Pantry', 'Pantry_After_Opening'],
  fridge: ['DOP_Refrigerate', 'Refrigerate', 'Refrigerate_After_Opening'],
  freezer: ['DOP_Freeze', 'Freeze'],
};

export function toDays(min: unknown, metric: unknown): number | null {
  if (typeof min !== 'number' || !Number.isFinite(min) || min < 0 || typeof metric !== 'string') return null;
  const unit = UNIT_DAYS[metric.trim().toLowerCase()];
  return unit === undefined ? null : Math.floor(min * unit);
}

export function shelfLifeFor(row: FoodKeeperRow, storage: Storage): number | null {
  let best: number | null = null;
  for (const prefix of COLUMNS[storage]) {
    const days = toDays(row[`${prefix}_Min`], row[`${prefix}_Metric`]);
    if (days !== null && (best === null || days < best)) best = days;
  }
  return best;
}

export function productLabel(row: FoodKeeperRow): string {
  const name = String(row.Name ?? '').trim();
  const sub = String(row.Name_subtitle ?? '').trim();
  return sub ? `${name}, ${sub}` : name;
}

export function sourceText(row: FoodKeeperRow, version: string): string {
  return `USDA FSIS FoodKeeper data ${version}, product ${row.ID} (${productLabel(row)}); shortest listed time`;
}

export function deriveShelfLife(row: FoodKeeperRow, storages: readonly Storage[] = ['fridge', 'pantry', 'freezer']): Partial<Record<Storage, number>> {
  const out: Partial<Record<Storage, number>> = {};
  for (const s of storages) {
    const days = shelfLifeFor(row, s);
    if (days !== null) out[s] = days;
  }
  return out;
}
