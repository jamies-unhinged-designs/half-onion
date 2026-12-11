// Region packs: the shared base pack plus a region's names, prices, foods and templates.
import type { Food, Storage, Template } from '@half-onion/core';
import baseFoods from '../packs/base/foods.json' with { type: 'json' };
import baseTemplates from '../packs/base/templates.json' with { type: 'json' };
import baseManifest from '../packs/base/manifest.json' with { type: 'json' };
import gb from '../packs/gb/manifest.json' with { type: 'json' };
import za from '../packs/za/manifest.json' with { type: 'json' };
import fkMap from '../sources/foodkeeper-map.json' with { type: 'json' };
import fkExtract from '../sources/foodkeeper-extract.json' with { type: 'json' };
import type { PackContent } from './validate.ts';
import { deriveShelfLife, sourceText, type FoodKeeperRow } from './foodkeeper.ts';

export * from './validate.ts';
export * from './foodkeeper.ts';

interface MapEntry { product: number; storages?: Storage[]; defaultStorage?: Storage }

/** A region's own sourced shelf life for a food, replacing the US baseline. */
export interface ShelfLifeOverride { days: Partial<Record<Storage, number>>; source: string }

const FK_VERSION = `v${Number(fkExtract.dataVersion)} (${fkExtract.modified})`;
const FK_ROWS = new Map<number, FoodKeeperRow>(
  (fkExtract.products as unknown as FoodKeeperRow[]).map((r) => [Number(r.ID), r]),
);

function fkRow(product: number): FoodKeeperRow {
  const row = FK_ROWS.get(product);
  if (!row) throw new RangeError(`FoodKeeper product ${product} is not in the extract`);
  return row;
}

/** US baseline from FoodKeeper for one food, or null when the map has no entry. */
export function baselineShelfLife(foodId: string): (ShelfLifeOverride & { defaultStorage?: Storage }) | null {
  const entry = (fkMap.foods as Record<string, MapEntry>)[foodId];
  if (!entry) return null;
  const row = fkRow(entry.product);
  return { days: deriveShelfLife(row, entry.storages), source: sourceText(row, FK_VERSION), defaultStorage: entry.defaultStorage };
}

/**
 * A region's sourced lives replace the baseline storage by storage; storages the
 * region does not cover keep the baseline, and both sources are cited.
 */
export function mergeLife(
  base: (ShelfLifeOverride & { defaultStorage?: Storage }) | null,
  local: ShelfLifeOverride | undefined,
): (ShelfLifeOverride & { defaultStorage?: Storage }) | null {
  if (!local) return base;
  if (!base) return local;
  const kept = Object.keys(base.days).filter((s) => !(s in local.days));
  const source = kept.length ? `${local.source}. ${kept.join(', ')}: ${base.source}` : local.source;
  return { days: { ...base.days, ...local.days }, source, defaultStorage: base.defaultStorage };
}

/** How long cooked leftovers keep in the fridge, from FoodKeeper. */
export function baselineLeftovers(): { fridgeDays: number; source: string } {
  const row = fkRow(fkMap.leftovers.product);
  const fridgeDays = deriveShelfLife(row, ['fridge']).fridge;
  if (fridgeDays === undefined) throw new RangeError('leftovers product has no fridge life');
  return { fridgeDays, source: sourceText(row, FK_VERSION) };
}

export interface RegionManifest {
  id: string;
  version: string;
  region: string;
  locale: string;
  currency: string;
  currencySymbol: string;
  pricePerBand: Record<string, number>;
  names: Record<string, string>;
  foods: Food[];
  templates: Template[];
  leftovers?: { fridgeDays: number; source: string };
  /** Sourced local shelf lives that replace the US baseline for named foods. */
  shelfLives?: Record<string, ShelfLifeOverride>;
  review: { status: string; note?: string };
}

export interface Pack extends PackContent {
  region: string;
  locale: string;
  currency: string;
  currencySymbol: string;
  prices: Record<1 | 2 | 3, number>;
  version: string;
  reviewed: boolean;
  /** True while no food in the pack carries a sourced shelf life. */
  shelfLivesPending: boolean;
}

export const REGIONS: Record<string, RegionManifest> = {
  gb: gb as unknown as RegionManifest,
  za: za as unknown as RegionManifest,
};

export function buildPack(regionId: string): Pack {
  const region = REGIONS[regionId];
  if (!region) throw new RangeError(`unknown region ${regionId}`);
  const raw = [...(baseFoods as unknown as Partial<Food>[]), ...(region.foods as Partial<Food>[])];
  const foods = raw.map((f) => {
    const id = f.id as string;
    const life = mergeLife(baselineShelfLife(id), region.shelfLives?.[id]);
    const food = {
      ...f,
      name: region.names[id] ?? f.name,
      shelfLifeDays: life?.days ?? f.shelfLifeDays ?? {},
      shelfLifeSource: life?.source ?? f.shelfLifeSource ?? '',
    } as Food;
    const storage = (life as { defaultStorage?: Storage } | null)?.defaultStorage;
    if (storage) food.defaultStorage = storage;
    return food;
  });
  const templates = [...(baseTemplates as unknown as Template[]), ...region.templates];
  const prices = region.pricePerBand;
  return {
    region: region.region,
    locale: region.locale,
    currency: region.currency,
    currencySymbol: region.currencySymbol,
    prices: { 1: prices['1'], 2: prices['2'], 3: prices['3'] },
    version: `${baseManifest.version}+${region.id}.${region.version}`,
    reviewed: baseManifest.review.status === 'reviewed' && region.review.status === 'reviewed',
    shelfLivesPending: !foods.some((f) => Object.keys(f.shelfLifeDays).length > 0),
    foods,
    templates,
    leftovers: region.leftovers ?? baselineLeftovers(),
  };
}
