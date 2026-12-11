# Half Onion

**Dinner from what you already have.**

This project uses APCS; its declared version is in [AGENTS.md](./AGENTS.md).
Bounded work orders live in [`AI/PATCHES/`](./AI/PATCHES/), which is the
canonical task-state home.

## Overview

Half Onion helps households decide what to cook for dinner starting from the
perishable food that needs eating first. The overall architecture is recorded in
[AI/PLANS/ARCHITECTURE.md](./AI/PLANS/ARCHITECTURE.md).

Current status: **Stage 1 foundation** — pure-Python 3.8+ standard-library
skeleton (`half_onion/`) and `unittest` suite (`tests/`), with Stage 1 tasks
drafted as `PATCH_001`–`PATCH_003` (`status: draft`, awaiting owner approval).

## Setup

- **Python:** 3.8 or newer (standard library only; no third-party runtime or
  test dependencies).
- No network access, external services, or UI toolchain are required for Stage 1.

## Use

Run the test suite from the repository root:

```sh
python -S -B -m unittest discover -s tests -t .
```

## Project guidance

- Read [AGENTS.md](./AGENTS.md) before starting AI-assisted work.
- Read [AI/CURRENT_HANDOFF.md](./AI/CURRENT_HANDOFF.md) for current orientation.
- Stage 1 scope is defined in [AI/PLANS/STAGE_1_SCOPE.md](./AI/PLANS/STAGE_1_SCOPE.md)
  under [AI/DECISIONS/2026-11-15-owner-authorization.md](./AI/DECISIONS/2026-11-15-owner-authorization.md).
- See [AI/PLANS/README.md](./AI/PLANS/README.md) for plan documents and provenance.

## Credits

Shelf-life data from the USDA Food Safety and Inspection Service's FoodKeeper
(a US government work), with UK figures from the Food Standards Agency. See
[packages/data/sources/README.md](packages/data/sources/README.md).
