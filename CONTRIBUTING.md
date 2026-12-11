# Contributing to Half Onion

Thank you for helping. Most of Half Onion is plain text, so cooks, dietitians
and translators can contribute without writing code.

Before anything is released, food-safety and allergen data needs a human
reviewer's sign-off (see `AI/PLANS/ARCHITECTURE.md` §7). Contributions land as
pull requests; the maintainer decides what is accepted.

## Set up

You need Node.js 22.18 or newer and Python 3.8 or newer.

```sh
npm ci
npm test        # every check: Python, TypeScript, types, Svelte, build
npm run dev     # the app at http://localhost:5173
```

## Add a recipe template

Templates live in `packages/data/packs/base/templates.json` (every region) or a
region's `manifest.json` (local dishes). A template is a shape of dinner, not a
fixed recipe:

```json
{"id": "frittata", "name": "{veg} frittata", "family": "egg",
 "slots": [
   {"role": "protein", "required": true, "key": "egg", "acceptedTags": ["egg"]},
   {"role": "veg", "required": true, "key": "veg"}],
 "equipment": ["hob"], "tags": [], "staplesNeeded": ["oil"], "timeMinutes": 20,
 "steps": ["Soften the {veg} in a little oil.", "Pour in the {egg} and cook until set."]}
```

- `role` is one of `base`, `veg`, `protein`, `flavour`. `acceptedTags` narrows
  which foods fit; leave it out to accept any food with that role.
- `{key}` in the name and steps is replaced by the food chosen for that slot.
- `family` groups similar dinners, so the app never offers two from one family.
- Give quantities per person, metric units and oven temperatures with the fan
  figure, for example "200°C (180°C fan)".
- Say when meat, poultry or fish must be cooked through.

## Add a food

Foods live in `packages/data/packs/base/foods.json` or a region's manifest:

```json
{"id": "spinach", "name": "Spinach", "role": "veg", "category": "veg",
 "tags": ["leaf", "green"], "allergens": [], "dateType": "use_by", "priceBand": 1}
```

- `allergens` uses the 14 declared allergens: `gluten`, `crustaceans`, `eggs`,
  `fish`, `peanuts`, `soya`, `milk`, `tree_nuts`, `celery`, `mustard`,
  `sesame`, `sulphites`, `lupin`, `molluscs`.
- Diet rules read tags, so add every one that applies: `meat`, `poultry`,
  `pork`, `fish`, `shellfish`, `dairy`, `egg`, `honey`, `gelatin`, `alcohol`,
  `animal_rennet`.
- Shelf lives come only from an official source. Map the food to a FoodKeeper
  product in `packages/data/sources/foodkeeper-map.json`, or add a sourced
  region override. Never type a shelf life from memory: if no source gives one,
  the app asks for the date on the pack. See `packages/data/sources/README.md`.

## Add a region

Copy `packages/data/packs/za/manifest.json`, set the currency and prices, add
local names (`"names": {"aubergine": "Brinjal"}`), local foods and templates,
and register it in `packages/data/src/index.ts`. Shelf-life overrides need a
cited local source and can only be shorter than the US figure.

## Translate

All interface text is in `app/src/lib/i18n.ts`. A test fails if a screen uses
a key that is missing.

## Code

- The engine in `packages/core` must stay deterministic and match the Python
  reference in `half_onion/` (`npm run parity:fixtures` regenerates the
  fixtures from Python).
- No analytics, ads, tracking or third-party SDKs.
- Keep the app shell under 300 KB compressed; the build checks it.
- No inline `style="…"` attributes or inline scripts: the built page's Content
  Security Policy blocks them. Use a class in the component's `<style>` block.
- Builds must stay reproducible (`npm run repro -w app`).
