# Stage 1 scope — Half Onion

**Status:** APPROVED by owner 2026-11-15 — foundation setup, Stage 1 pure-Python core/data scope, and drafting initial tasks (`PATCH_001`–`PATCH_003` as `draft`).

Stage 1 covers the pure-Python 3.8+ standard-library foundation derived from [ARCHITECTURE.md](./ARCHITECTURE.md) (§4 Data model and Suggestion engine, §7 Risk 2 food-safety and allergen constraints, and §8 Phase 1 — Data and engine, no interface). Work in this stage builds the deterministic core models, shelf-life urgency and hard dietary/allergen filters, and the dinner suggestion engine in `half_onion/` with `unittest` coverage in `tests/` (verified via `python -S -B -m unittest discover -s tests -t .`). Pure code only: no network, no secrets, no third-party dependencies, and no UI. Individual PATCH records remain `draft` until explicitly approved by the owner.
