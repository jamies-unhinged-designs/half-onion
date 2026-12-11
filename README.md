# Half Onion

**Dinner from what you already have.**

This project uses APCS; its declared version is in [AGENTS.md](./AGENTS.md).
Bounded work orders live in [`AI/PATCHES/`](./AI/PATCHES/), which is the
canonical task-state home.

## Overview

Half Onion helps households decide what to cook for dinner starting from the
perishable food that needs eating first. The overall architecture is recorded in
[AI/PLANS/ARCHITECTURE.md](./AI/PLANS/ARCHITECTURE.md).

Current status: **Stage 2, preview.** An offline web app (Svelte, TypeScript)
for one household: setup, three dinners from what needs using, quick pick, the
use-first shelf, leftovers, the shopping list, use-up night and a savings tally.
UK and South Africa packs. Household sync is built but switched off until it
has a security review ([threat model](./AI/PLANS/SYNC_THREAT_MODEL.md)). Recipes, allergens
and food data have not had their human safety review.

The Python package in `half_onion/` is the reference engine; the TypeScript
engine in `packages/core` is checked against it.

## Setup

- **Node.js** 22.18 or newer, and **Python** 3.8 or newer for the reference
  engine's tests.

```sh
npm ci
npm test        # every check
npm run dev     # run the app locally
```

See [CONTRIBUTING.md](./CONTRIBUTING.md) to add recipes, foods, regions or
translations, and [PRIVACY.md](./PRIVACY.md) for what the app stores.

## Project guidance

- Read [AGENTS.md](./AGENTS.md) before starting AI-assisted work.
- Read [AI/CURRENT_HANDOFF.md](./AI/CURRENT_HANDOFF.md) for current orientation.
- Stage 1 scope is defined in [AI/PLANS/STAGE_1_SCOPE.md](./AI/PLANS/STAGE_1_SCOPE.md)
  under [AI/DECISIONS/2026-11-15-owner-authorization.md](./AI/DECISIONS/2026-11-15-owner-authorization.md).
- See [AI/PLANS/README.md](./AI/PLANS/README.md) for plan documents and provenance.

## Credits

Shelf-life data from the USDA Food Safety and Inspection Service's FoodKeeper
(CC0 1.0), with UK figures from the Food Standards Agency (contains public
sector information licensed under the Open Government Licence v3.0). See
[packages/data/sources/README.md](packages/data/sources/README.md).

## Licence

MIT, see [LICENSE](LICENSE). Data from others keeps its own terms, listed in
[NOTICE.md](NOTICE.md). The project's promises (free, no ads, no tracking) are
in [CHARTER.md](CHARTER.md).
