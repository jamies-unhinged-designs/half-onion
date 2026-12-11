// Bridges household state and the region pack to the core engine.
import { suggestDinners, type Household, type IsoDate, type ShelfItem, type Suggestion } from '@half-onion/core';
import type { Pack } from '@half-onion/data';
import type { AppState } from './state.ts';

export function householdOf(state: AppState): Household {
  const s = state.setup;
  return { allergens: s.allergens, diets: s.diets, exclusions: s.exclusions, equipment: s.equipment, staples: s.staples };
}

export function tonight(state: AppState, pack: Pack, today: IsoDate, shelf: ShelfItem[] = state.shelf, limit = 3): Suggestion[] {
  return suggestDinners({
    shelf,
    foods: pack.foods,
    templates: pack.templates,
    household: householdOf(state),
    today,
    limit,
    nudges: state.setup.nudges,
    history: { picks: state.picks, recentFamilies: state.recentFamilies },
  });
}

/** Foods worth offering in quick pick and on the shelf: perishables, not dry goods. */
export function perishables(pack: Pack) {
  const dry = new Set(['grain', 'tin', 'jar', 'pantry']);
  return pack.foods.filter((f) => !dry.has(f.category) || f.tags.includes('cooked'));
}

/** Staples offered at setup: the cupboard basics templates lean on. */
export const STAPLE_CHOICES = [
  'rice', 'pasta', 'noodles', 'potatoes', 'bread', 'maize_meal', 'eggs', 'onions', 'garlic',
  'tinned_tomatoes', 'red_lentils', 'chickpeas', 'kidney_beans', 'stock', 'soy_sauce', 'curry_paste', 'cheddar', 'peas_frozen',
];
