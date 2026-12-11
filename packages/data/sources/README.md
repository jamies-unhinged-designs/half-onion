# Shelf-life sources

Half Onion suggests a "use by" date only when an official source gives one.
Every figure in a pack names its source, and the build fails without one.

## US baseline: USDA FSIS FoodKeeper

- **What:** the FoodKeeper data published by the US Department of Agriculture's
  Food Safety and Inspection Service, workbook `FMA-Data-v128.xlsx`, data
  version 128, modified 6 September 2018 (converted to JSON).
- **Licence:** a work of the United States Government, so not subject to
  copyright in the US (17 U.S.C. 105). The catalog.data.gov listing, which is
  thought to mark it public domain, could not be opened from the build
  environment, so that listing has not been checked. US government works may
  still be protected in some other countries; a person should confirm the
  position before public release.
- **Credit:** "Shelf-life data from the USDA Food Safety and Inspection
  Service's FoodKeeper." USDA does not endorse Half Onion.
- **Files:** `foodkeeper-extract.json` holds the product rows Half Onion uses,
  unchanged. `foodkeeper-map.json` says which product each food uses. To
  rebuild the extract from a fresh FoodKeeper file:
  `python3 -I tools/extract_foodkeeper.py path/to/foodkeeper.json`.
- **How a figure is chosen** (`src/foodkeeper.ts`): for each storage, the
  shortest time listed (from purchase, general, or after opening), the lower end
  of the range, with weeks as 7 days, months as 28 and years as 336, so nothing
  rounds up. Items FoodKeeper lists as "package use-by date", "when ripe", "not
  recommended" or "indefinitely" get no default: the household enters the date.

## Region overrides

A region replaces the baseline storage by storage with its own sourced figure,
and a test checks that an override is never longer than the US figure it
replaces.

- **UK** (`packs/gb/manifest.json`): Food Standards Agency guidance on gov.uk,
  read on 11 December 2026. Leftovers within 48 hours, and cooked rice no more
  than one day in the fridge.
- **South Africa** (`packs/za/manifest.json`): no local source added yet, so the
  US baseline applies. Its leftovers figure (3 days) is longer than the UK's
  (2 days); a reviewer should decide whether South Africa follows the stricter
  one.

## Review

The food-to-product mapping was chosen by an AI agent. A food-safety reviewer
should check each mapping in `foodkeeper-map.json` before public release.
