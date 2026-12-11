// Region packs: the shared base pack plus a region's names, prices, foods and templates.
import type { Food, Template } from '@half-onion/core';
import baseFoods from '../packs/base/foods.json' with { type: 'json' };
import baseTemplates from '../packs/base/templates.json' with { type: 'json' };
import baseManifest from '../packs/base/manifest.json' with { type: 'json' };
import gb from '../packs/gb/manifest.json' with { type: 'json' };
import za from '../packs/za/manifest.json' with { type: 'json' };
import type { PackContent } from './validate.ts';

export * from './validate.ts';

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
  const foods = raw.map((f) => ({
    ...f,
    name: region.names[f.id as string] ?? f.name,
    shelfLifeDays: f.shelfLifeDays ?? {},
    shelfLifeSource: f.shelfLifeSource ?? '',
  }) as Food);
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
    leftovers: region.leftovers,
  };
}
