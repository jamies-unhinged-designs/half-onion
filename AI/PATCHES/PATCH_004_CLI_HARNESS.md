---
id: PATCH_004
title: Command-line harness that prints Tonight suggestions for a shelf
status: done
created: 2026-12-02
base_commit: c86d3ca8894417c47d5cf73c81c2061739360608
base_branch: main
risk: low
depends_on: []
---

## Goal and authority

Add the Phase 1 command-line harness from [ARCHITECTURE.md](../PLANS/ARCHITECTURE.md) §8: given a shelf, print the top suggestions from the existing engine (`half_onion/engine.py`). Approved by the owner (J) in the planning chat on 2026-12-02 ("I approve Patch 004 and envelope half onion s2 a") as the APC Stage 6B closing run (envelope `half-onion-s2-a`, branch publication on). Demo data only: real food data and shelf-life sources remain an owner decision for later.

## Context and relevant decisions

- [Stage 1 scope](../PLANS/STAGE_1_SCOPE.md) covers §8 Phase 1 "Data and engine, no interface", which includes the command-line harness; its rules apply (Python 3.8+ standard library only, no network, no UI, no secrets).
- [Owner authorization](../DECISIONS/2026-11-15-owner-authorization.md); this task was approved by the owner in chat on 2026-12-02.
- [AGENTS](../../AGENTS.md)
- Builds on `half_onion/models.py`, `half_onion/safety.py` and `half_onion/engine.py` (PATCH_001–003) without changing them.

## In scope

- `half_onion/cli.py`
- `half_onion/__main__.py`
- `tests/test_cli.py`

## Out of scope

Everything else, including changes to `models.py`, `safety.py` or `engine.py`, real food datasets or shelf-life sources, any UI, network, packaging, external packages and Git operations.

## Acceptance criteria and checks

1. `python -m half_onion suggest --foods FOODS.json --templates TEMPLATES.json --shelf SHELF.json --household HOUSEHOLD.json [--today YYYY-MM-DD] [--limit N]` loads the four JSON files into the existing model classes and prints up to N (default 3) suggestions from `suggest_dinners`, one block per suggestion: name, family, score, reason, and any missing roles. `--today` defaults to the local date.
2. `--json` prints the same suggestions as a JSON list instead of text. With no suggestions it prints a clear "No suggestions" line (or `[]` with `--json`) and exits 0.
3. Invalid input (missing file, bad JSON, unknown enum value, a shelf item whose food is not in FOODS, invalid date) exits with status 2 and a one-line error naming the file and the problem; no traceback.
4. `half_onion/cli.py` exposes `main(argv=None) -> int`; `half_onion/__main__.py` only calls it. The JSON file formats are documented in the `cli.py` module docstring.
5. `tests/test_cli.py` builds a small demo data set in a temporary folder and covers: the text and JSON outputs, the default limit of 3, `--limit`, allergen/exclusion filtering visible in the output, an empty shelf, and each invalid-input case in 3.
6. Change only the three in-scope files, using only the Python 3.8+ standard library.
7. `python -S -B -m unittest discover -s tests -t .` passes.

## Result

- Guarded commits `d216657a6441425fc79fbe2828c50965e1594dcc`
- Check passed with exit code 0.
- Review `20261202T180604Z-663abd` with receipt SHA-256 `e25c953a4ad23729cc9ef5dbf24b389efaabc65407ad11885fe5d998b4addf9e`.
- Repair rounds used 0.
- Builder seat `codex-terra` and reviewer seat `copilot-reviewer`.
