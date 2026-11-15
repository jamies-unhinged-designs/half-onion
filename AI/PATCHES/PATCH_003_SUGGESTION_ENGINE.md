---
id: PATCH_003
title: Implement deterministic Tonight dinner suggestion engine
status: done
created: 2026-11-15
base_commit: 31ca4f431ff555c8d40aee6dead6b844b0c3c7a7
base_branch: main
risk: low
depends_on: []
---

## Goal and authority

Implement the pure deterministic dinner suggestion engine in `half_onion/engine.py` with unit tests in `tests/test_engine.py`, building on `half_onion/models.py` (`PATCH_001`) and `half_onion/safety.py` (`PATCH_002`).

This task is drafted under [Stage 1 scope](../PLANS/STAGE_1_SCOPE.md) and was approved on 2026-11-15 by the planning chat under the owner's 2026-11-15 authorization ([decision](../DECISIONS/2026-11-15-owner-authorization.md)).

## Context and relevant decisions

- **Order:** runs after PATCH_002 in the same APC envelope (`half-onion-s1-a`), which builds each task on the previous one. The formal `depends_on` is left empty because APC checks dependencies against `main` before the envelope starts.

- [Stage 1 scope](../PLANS/STAGE_1_SCOPE.md)
- [Owner authorization](../DECISIONS/2026-11-15-owner-authorization.md)
- [Architecture](../PLANS/ARCHITECTURE.md)
- [AGENTS](../../AGENTS.md)
- Depends on `PATCH_001` (`half_onion/models.py`) and `PATCH_002` (`half_onion/safety.py`).

## In scope

- `half_onion/engine.py`
- `tests/test_engine.py`

## Out of scope

Everything except the two listed paths: `half_onion/models.py`, `half_onion/safety.py`, CLI/UI rendering, household sync/encryption, network calls, external packages, secrets, and Git mutations.

## Acceptance criteria and checks

1. Define an immutable `Suggestion` dataclass in `half_onion/engine.py` holding `template_id`, `template_name`, `family`, `matched_food_ids`, `missing_roles`, `score` (integer), and `reason` (human-readable explanation string such as `"uses spinach, 1 day left"`).
2. Implement `suggest_dinners(shelf_items, foods_by_id, templates, household, today, limit=3)` using pure integer arithmetic:
   - Run hard filters first via `half_onion/safety.py` (allergens, exclusions, equipment).
   - Fill each allowed template's slots greedily with the most urgent compatible shelf items first, then household staples; allow at most one missing required slot (`missing one thing`), excluding templates with 2+ missing required slots.
   - Score candidates deterministically using integer weights for urgency rescued, completeness (0 missing > 1 missing), and a small disclosed bonus for `pulse` or `veg`-led fills.
   - Select up to `limit` top-scoring suggestions from distinct `template.family` values (deterministic tie-breaking by score desc, then `template.id` asc).
3. Add unit tests in `tests/test_engine.py` covering urgency-driven ranking, zero allergen/exclusion leakage, "missing one thing" slot handling, distinct template-family selection in top 3, empty-shelf behavior, and deterministic repeatability.
4. Change only `half_onion/engine.py` and `tests/test_engine.py`, using only the Python 3.8+ standard library (no network, no UI, no secrets).
5. `python -S -B -m unittest discover -s tests -t .` passes.

## Result

- Guarded commits `556b2372212b8934ac31dd6f1dd6f34787a534ea`
- Check passed with exit code 0.
- Review `20261115T132043Z-5db486` with receipt SHA-256 `9b8d38188dfdf3c54367d72c0185be504e03f8167c61f73511f3d9fa3b5fa6b3`.
- Repair rounds used 0.
- Builder seat `codex-terra` and reviewer seat `copilot-reviewer`.
