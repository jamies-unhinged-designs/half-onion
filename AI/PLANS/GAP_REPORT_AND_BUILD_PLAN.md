# Gap report and build plan

Written 2026-12-11 against `main` @ `ce778a2`. Status: **proposal** — orientation
for the owner (J), not a specification.

## Assignment

J asked (in another channel, relayed by the project's coordinator session) for
the whole free app to be finished: "just finish the whole app essentially",
"it's a free app I want to put out to like help people". This plan turns that
into ordered, reviewable pieces. J decides acceptance and merges.

## What exists today (verified)

Checked by reading `half_onion/`, `tests/` and `AI/`, and running
`python -S -B -m unittest discover -s tests -t .` (25 tests, OK, Python 3.13).

| Area | State |
|---|---|
| Core models (`models.py`) | Done: Food, ShelfItem, Template, TemplateSlot, Household; enums for role, storage, date type, amount, urgency; shelf-life source required. |
| Urgency and safety (`safety.py`) | Done: days remaining, green/amber/red, rescue window (0–2 days), allergen and exclusion filters, equipment filter. |
| Suggestion engine (`engine.py`) | Done: hard filters, slot filling (shelf first, then staples), integer score, one per family, reason text. |
| CLI harness (`cli.py`) | Done: prints suggestions from caller-supplied JSON. |
| Food and template data | **None.** Tests use made-up foods; no sourced shelf lives, no templates. |
| App, UI, storage, list, sync | **None.** |

The architecture document in `AI/PLANS/ARCHITECTURE.md` matches the Drive copy
(`half-onion.md`, 19,962 bytes, same size; verified by metadata only).

## Gaps against the design (ARCHITECTURE.md §3, §4, §8)

1. **Stack.** The design calls for one TypeScript codebase (Svelte + Vite
   installable web app, wrapped with Capacitor). Stage 1 is Python. The Python
   engine is a good reference but cannot run in a phone app.
2. **Diet exclusions are matched by label only.** Excluding `vegetarian` today
   removes foods *tagged* `vegetarian`, which is the opposite of what a
   vegetarian wants. The design's hard settings (vegetarian, vegan, halal,
   kosher, gluten-free) need rules that map each diet to the food tags and
   allergens it forbids (verified by reading `safety.py`).
3. **Data.** No foods (~150 most-wasted), staples, templates (~25 in Phase 1,
   ~40 at MVP), substitution rules, method steps or tips.
4. **Shelf-life sources.** Every shelf life must cite an official source. The
   planned source, USDA FoodKeeper (CC0), could not be downloaded from this
   environment: the network settings block `catalog.data.gov`.
5. **App (Phase 2).** Onboarding, Tonight, quick pick, use-first shelf,
   used/froze/binned, leftovers, savings tally, local reminders, offline,
   data export, accessibility.
6. **List (Phase 3, part).** Shared shopping list, tick-to-shelf, "just
   shopped" grid, staples checklist.
7. **Rituals (Phase 4, part).** Use-up night, shop-lighter list, weekly recap.
8. **Household sync (Phase 3).** CRDT state, end-to-end encryption, blind relay,
   QR join. Needs independent security review before it ships.
9. **Release (Phase 5).** Store and F-Droid builds, licences, charter,
   contribution guide, second language.

## Build plan

Each piece is one coherent commit or PR with tests passing. The Python code stays
as the reference engine; the TypeScript engine is checked against it with
shared scenarios.

1. **Foundation.** npm workspace: `packages/core` (pure engine, no
   dependencies), `packages/data` (packs and validators), `app` (Svelte + Vite).
   CI runs Python tests, TypeScript tests, pack validation and size budgets.
2. **Core engine in TypeScript.** Port models, urgency, safety and suggestions;
   add diet rules (gap 2); parity tests against the Python engine; randomised
   test that no suggestion ever breaks an allergen or diet rule.
3. **Pack format and content.** Schema and validator (build fails on a shelf
   life without a source); templates with method steps and per-person ratios;
   foods and staples. Foods ship with shelf lives only from a cited source;
   until a source is available, the pack is marked demo and the app says so.
4. **Single-player app.** Onboarding (diet, staples, dinner time), Tonight with
   three cards and reasons, quick pick, shelf with colour plus label,
   used/froze/binned, leftovers, "about" savings tally, local storage, offline
   service worker, one-tap export, accessibility pass.
5. **List and staples.** Shopping list, tick-to-shelf, "just shopped" grid,
   staples checklist.
6. **Rituals.** Use-up night, shop-lighter list, weekly recap, one daily
   reminder at the chosen time when something is about to turn.
7. **Household sync.** Yjs document, libsodium encryption, relay service in one
   container, QR join. Held for human or independent review before release.
   *Built 11 Dec 2026, switched off (J: "Build it, switched off"): join link
   rather than QR for now, dev relay only, no hosting. See
   [SYNC_THREAT_MODEL.md](./SYNC_THREAT_MODEL.md).*
8. **Release prep.** Capacitor config for Android and iOS, licences, charter,
   contribution guide, reproducible build notes.
   *In progress: see [RELEASE_CHECKLIST.md](./RELEASE_CHECKLIST.md). Capacitor
   waits for J to choose the app id.*

## Decisions only J can make

- **Shelf-life data.** Answered 11 Dec 2026: J uploaded the FoodKeeper JSON.
  It is the US baseline; UK figures from the Food Standards Agency override it
  (packages/data/sources/README.md).
- **First region.** Answered 11 Dec 2026: UK and South Africa, maybe Australia
  later.
- **Food-safety reviewer.** The design requires a human sign-off on anything
  touching allergens, shelf lives or encryption.
- **Publishing and costs.** Google Play developer account (one-off fee), Apple
  developer account (yearly fee), F-Droid listing, where to host the web app
  and the relay, making the repository public, licences (the design names
  MPL-2.0, AGPL-3.0 and CC BY-SA), and the name and trademark.
