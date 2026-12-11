# Current handoff

Last verified: 2026-11-15 @ 0b9ac9eacd6f8ac500dd058528e69868d2f03fbe

> **Update 2026-12-11 (branch `claude/project-thread-iw9bdl`, draft PR #1, not yet merged):**
> Stage 2 preview built in TypeScript (`packages/`, `app/`): engine matching the
> Python reference, UK and South Africa packs, FoodKeeper shelf lives with UK
> overrides, the single-player app, shopping list and weekly rituals. Run
> `npm ci && npm test`. Open items and decisions for J are in
> [PLANS/GAP_REPORT_AND_BUILD_PLAN.md](./PLANS/GAP_REPORT_AND_BUILD_PLAN.md).
> Household sync is built but switched off (`VITE_SYNC=on` builds only) and
> must have an independent security review: [PLANS/SYNC_THREAT_MODEL.md](./PLANS/SYNC_THREAT_MODEL.md).
> Release plan and J's steps: [PLANS/RELEASE_CHECKLIST.md](./PLANS/RELEASE_CHECKLIST.md).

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
