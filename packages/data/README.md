# @half-onion/data

Plain-text food and template packs, so cooks, dietitians and translators can
contribute without touching code.

- `packs/base/` — foods and templates shared by every region.
- `packs/gb/`, `packs/za/` — region names, prices, local foods and templates.

Rules, checked by `npm test`:

- Every shelf life needs a `shelfLifeSource` naming the official source. No
  shelf lives are included yet; until they are, the app asks for the date on the
  pack instead of guessing.
- Allergens use the 14 declared allergens (`gluten`, `milk`, `eggs`, ...).
- Diet rules match food tags such as `meat`, `poultry`, `pork`, `fish`,
  `shellfish`, `dairy`, `egg`, `honey`, `gelatin`, `alcohol` and
  `animal_rennet`, so tag foods with every one that applies.
- Template names and steps use `{key}` for the food filling a slot.

Status: **unreviewed.** Allergens, date types and recipes were drafted by an AI
agent and need human review before public release.
