# Current handoff

Last verified: 2026-11-15 @ 0b9ac9eacd6f8ac500dd058528e69868d2f03fbe

## Current state

- **Project:** Half Onion ("Dinner from what you already have.").
- **Authorization & scope:** Foundation, Stage 1 scope, and initial task drafting authorised 2026-11-15 ([decision](./DECISIONS/2026-11-15-owner-authorization.md), [Stage 1 scope](./PLANS/STAGE_1_SCOPE.md)).
- **Architecture source:** [AI/PLANS/ARCHITECTURE.md](./PLANS/ARCHITECTURE.md) is an unchanged copy of `C:\Users\jamie\OneDrive\Documents\AI\AI Projects\Half-Onion\half-onion.md` ([plans README](./PLANS/README.md)).
- **Code & checks:** Minimal Python 3.8+ standard-library skeleton in `half_onion/` with passing smoke test in `tests/test_smoke.py`; no Stage 1 feature code is implemented yet. Check command: `python -S -B -m unittest discover -s tests -t .`.
- **Tasks (`AI/PATCHES/`):** `PATCH_001` (core models), `PATCH_002` (shelf urgency and hard safety filters, `depends_on: [PATCH_001]`), and `PATCH_003` (deterministic suggestion engine, `depends_on: [PATCH_002]`) are `status: draft`, `risk: low`, pure Python only.

## Next step

Owner review and approval of `PATCH_001` (or `PATCH_001`–`PATCH_003`) before implementation begins.

## Key pointers

- [AGENTS.md](../AGENTS.md) — APCS v1.2 instructions, governance, working rules, and checks.
- [README.md](../README.md) — setup and usage overview.
