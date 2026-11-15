---
id: PATCH_002
title: Implement shelf-life urgency calculation and hard dietary filters
status: done
created: 2026-11-15
base_commit: 31ca4f431ff555c8d40aee6dead6b844b0c3c7a7
base_branch: main
risk: low
depends_on: []
---

## Goal and authority

Implement deterministic shelf-life urgency calculation, rescue eligibility, and hard allergen/exclusion/equipment filtering in `half_onion/safety.py` with unit tests in `tests/test_safety.py`, using the core models from `PATCH_001` (`half_onion/models.py`).

This task is drafted under [Stage 1 scope](../PLANS/STAGE_1_SCOPE.md) and was approved on 2026-11-15 by the planning chat under the owner's 2026-11-15 authorization ([decision](../DECISIONS/2026-11-15-owner-authorization.md)).

## Context and relevant decisions

- **Order:** runs after PATCH_001 in the same APC envelope (`half-onion-s1-a`), which builds each task on the previous one. The formal `depends_on` is left empty because APC checks dependencies against `main` before the envelope starts.

- [Stage 1 scope](../PLANS/STAGE_1_SCOPE.md)
- [Owner authorization](../DECISIONS/2026-11-15-owner-authorization.md)
- [Architecture](../PLANS/ARCHITECTURE.md)
- [AGENTS](../../AGENTS.md)
- Depends on `PATCH_001` (`half_onion/models.py`).

## In scope

- `half_onion/safety.py`
- `tests/test_safety.py`

## Out of scope

Everything except the two listed paths: `half_onion/models.py`, `tests/test_models.py`, suggestion scoring/ranking, network calls, UI, external packages, secrets, and Git mutations.

## Acceptance criteria and checks

1. Implement `days_remaining(item: ShelfItem, today: date) -> int` returning `(item.estimated_use_by - today).days`.
2. Implement `urgency_state(item: ShelfItem, today: date) -> UrgencyState`: `RED` when `days_remaining <= 1`, `AMBER` when `2 <= days_remaining <= 3`, and `GREEN` when `days_remaining >= 4`.
3. Implement `is_rescue_eligible(item: ShelfItem, today: date) -> bool` returning `True` only when `0 <= days_remaining(item, today) <= 2` (used in its last two days, per Architecture §6).
4. Implement hard dietary and equipment constraints:
   - `food_allowed_for_household(food: Food, household: Household) -> bool` returns `False` if any allergen in `food.allergens` intersects `household.allergens`, or if any food tag/category/allergen matches `household.exclusions` (case-insensitive normalized comparison).
   - `filter_safe_shelf_items(items, foods_by_id, household)` excludes unknown `food_id`s and disallowed foods.
   - `template_allowed_for_household(template: Template, household: Household) -> bool` returns `False` if the household lacks any required equipment in `template.equipment` or if `template.tags` conflict with `household.exclusions`.
5. Add unit tests in `tests/test_safety.py` covering boundary days (expired `-1`, `0`, `1`, `2`, `3`, `4`), rescue window, hard allergen/exclusion rejection with zero leakage, and equipment filtering.
6. Change only `half_onion/safety.py` and `tests/test_safety.py`, using only the Python 3.8+ standard library (no network, no UI, no secrets).
7. `python -S -B -m unittest discover -s tests -t .` passes.

## Result

- Guarded commits `43babbf288c4de992f49af3f6556049ecb833ed1`
- Check passed with exit code 0.
- Review `20261115T130441Z-b7c8ae` with receipt SHA-256 `df3717b8dbca36b18bb8ec6c11513b4c991a950a59cc28061f141a708071f6c9`.
- Repair rounds used 0.
- Builder seat `codex-terra` and reviewer seat `copilot-reviewer`.
