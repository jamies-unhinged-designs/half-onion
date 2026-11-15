---
id: PATCH_001
title: Define core food, shelf, template, and household models
status: done
created: 2026-11-15
base_commit: 31ca4f431ff555c8d40aee6dead6b844b0c3c7a7
base_branch: main
risk: low
depends_on: []
---

## Goal and authority

Implement pure-Python 3.8+ standard-library data models and validation helpers in `half_onion/models.py` with unit tests in `tests/test_models.py`, covering the core entities from [ARCHITECTURE.md](../PLANS/ARCHITECTURE.md) §4 (Food, ShelfItem, TemplateSlot, Template, Household) and enforcing the §8 rule that every shelf-life value carries an explicit source.

This task is drafted under [Stage 1 scope](../PLANS/STAGE_1_SCOPE.md) and was approved on 2026-11-15 by the planning chat under the owner's 2026-11-15 authorization ([decision](../DECISIONS/2026-11-15-owner-authorization.md)).

## Context and relevant decisions

- [Stage 1 scope](../PLANS/STAGE_1_SCOPE.md)
- [Owner authorization](../DECISIONS/2026-11-15-owner-authorization.md)
- [Architecture](../PLANS/ARCHITECTURE.md)
- [AGENTS](../../AGENTS.md)
- Currently only `half_onion/__init__.py` and `tests/test_smoke.py` exist.

## In scope

- `half_onion/models.py`
- `tests/test_models.py`

## Out of scope

Everything except the two listed paths: `half_onion/__init__.py`, `tests/test_smoke.py`, urgency calculations, dietary filtering, suggestion ranking, network calls, UI, external packages, secrets, and Git mutations.

## Acceptance criteria and checks

1. Define enums or validated string constants for `Role` (`base`, `veg`, `protein`, `flavour`), `StorageType` (`fridge`, `freezer`, `pantry`), `DateType` (`use_by`, `best_before`), `ShelfAmount` (`full`, `half`, `a_little`), and `UrgencyState` (`green`, `amber`, `red`).
2. Define immutable dataclasses (`frozen=True`) for `Food`, `ShelfItem`, `TemplateSlot`, `Template`, and `Household`, using only Python 3.8+ standard-library types (`dataclasses`, `datetime.date`, `enum`, `typing`).
3. Include at least these fields, because PATCH_002 and PATCH_003 depend on them and cannot edit this file: `Food` (`id`, `name`, `role`, `category`, `tags`, `allergens`, `date_type`, `shelf_life_days_by_storage`, `shelf_life_source`); `ShelfItem` (`food_id`, `storage`, `amount`, `estimated_use_by`); `TemplateSlot` (`role`, `required`); `Template` (`id`, `name`, `family`, `slots`, `equipment`, `tags`); `Household` (`allergens`, `exclusions`, `equipment`, `staples`). Collections are tuples or frozensets so the dataclasses stay hashable and immutable.
4. Define `ValidationError(ValueError)` and `validate_food(food)` (also enforced on `Food` construction or validation helper) requiring non-empty `id` and `name`, valid `Role` and `DateType`, non-empty `shelf_life_source`, non-empty `shelf_life_days_by_storage` keys in `StorageType`, and non-negative integer shelf-life day values.
5. Add unit tests in `tests/test_models.py` covering valid construction of every model, immutability, and rejection of missing/blank `shelf_life_source`, invalid roles/storage/date types, and negative shelf-life days.
6. Change only `half_onion/models.py` and `tests/test_models.py`, using only the Python 3.8+ standard library (no network, no UI, no secrets).
7. `python -S -B -m unittest discover -s tests -t .` passes.

## Result

- Guarded commits `552201f59f6bcf0e311163b14c26f7cf4844dbd0`
- Check passed with exit code 0.
- Review `20261115T130224Z-dabfbf` with receipt SHA-256 `059a33306b741fbd498f200011bb49611af655d70dd463a350fb446800ebef09`.
- Repair rounds used 0.
- Builder seat `codex-terra` and reviewer seat `copilot-reviewer`.
