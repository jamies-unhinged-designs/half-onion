// Core entities for the Half Onion engine. Plain data, safe to serialise.

export const ROLES = ['base', 'veg', 'protein', 'flavour'] as const;
export type Role = (typeof ROLES)[number];

export const STORAGES = ['fridge', 'freezer', 'pantry'] as const;
export type Storage = (typeof STORAGES)[number];

export const DATE_TYPES = ['use_by', 'best_before'] as const;
export type DateType = (typeof DATE_TYPES)[number];

export const AMOUNTS = ['full', 'half', 'a_little'] as const;
export type Amount = (typeof AMOUNTS)[number];

export type Urgency = 'green' | 'amber' | 'red';

/** The 14 allergens UK and EU law requires food businesses to declare. */
export const ALLERGENS = [
  'celery', 'gluten', 'crustaceans', 'eggs', 'fish', 'lupin', 'milk',
  'molluscs', 'mustard', 'peanuts', 'sesame', 'soya', 'sulphites', 'tree_nuts',
] as const;
export type Allergen = (typeof ALLERGENS)[number];

export const DIETS = ['vegetarian', 'vegan', 'halal', 'kosher', 'gluten_free'] as const;
export type Diet = (typeof DIETS)[number];

/** ISO calendar date, YYYY-MM-DD. */
export type IsoDate = string;

export interface Food {
  id: string;
  name: string;
  role: Role;
  category: string;
  tags: string[];
  allergens: string[];
  dateType: DateType;
  /** Days of safe life by storage. Every value must be backed by shelfLifeSource. */
  shelfLifeDays: Partial<Record<Storage, number>>;
  shelfLifeSource: string;
  /** Where the food usually goes when added, if not the first storage with a life. */
  defaultStorage?: Storage;
  /** Rough price of a typical portion, 1 (cheap) to 3 (dear). Optional. */
  priceBand?: 1 | 2 | 3;
}

export interface TemplateSlot {
  role: Role;
  required: boolean;
  acceptedTags?: string[];
  /** Short label for the slot, used in method steps as {key}. */
  key?: string;
}

export interface Template {
  id: string;
  name: string;
  family: string;
  slots: TemplateSlot[];
  equipment: string[];
  tags: string[];
  /** Pantry basics the method assumes, by food ID or free text. */
  staplesNeeded?: string[];
  timeMinutes?: number;
  /** Method steps; {key} is replaced with the food filling that slot. */
  steps?: string[];
}

export interface ShelfItem {
  id?: string;
  foodId: string;
  storage: Storage;
  amount: Amount;
  useBy: IsoDate;
  addedOn?: IsoDate;
  origin?: 'list' | 'just_shopped' | 'manual' | 'leftover' | 'quick_pick';
}

export interface Household {
  allergens: string[];
  diets: string[];
  /** Free-form labels to avoid, matched against food tags, allergens and category. */
  exclusions: string[];
  equipment: string[];
  staples: string[];
}

/** How often this household has been shown and has picked each template. */
export interface History {
  picks?: Record<string, number>;
  /** Template families cooked recently, most recent first. */
  recentFamilies?: string[];
}
