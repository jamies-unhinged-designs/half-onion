"""Pure, deterministic Tonight suggestions.

Slots require the same role and, when specified, at least one accepted tag.
Required slots are filled before optional slots, with all shelf fills before
staples. Shelf ties use food ID and storage; staples use food ID. Each shelf
entry and each staple can fill at most one slot. A staple is a food ID.

The score gives 30 points for completeness, 10/6/3 points for each shelf
item with 0/1/2 days remaining, and 1 point for a later item. A best-before
item past its date receives no urgency points. A fill containing a vegetable
or a food tagged or categorised as pulse earns a disclosed 2-point bonus.
"""

from dataclasses import dataclass
from typing import Tuple

from .models import DateType, Role
from .safety import (days_remaining, filter_safe_shelf_items,
                     food_allowed_for_household, template_allowed_for_household)


@dataclass(frozen=True)
class Suggestion:
    template_id: str
    template_name: str
    family: str
    matched_food_ids: Tuple[str, ...]
    missing_roles: Tuple[Role, ...]
    score: int
    reason: str


def _matches(food, slot):
    tags = {tag.strip().casefold() for tag in food.tags}
    accepted = {tag.strip().casefold() for tag in slot.accepted_tags}
    return food.role == slot.role and (not accepted or bool(tags & accepted))


def suggest_dinners(shelf_items, foods_by_id, templates, household, today, limit=3):
    """Return ranked suggestions, using at most one template per family."""
    if limit <= 0:
        return []
    safe_items = filter_safe_shelf_items(shelf_items, foods_by_id, household)
    safe_items = [item for item in safe_items
                  if not (foods_by_id[item.food_id].date_type == DateType.USE_BY
                          and days_remaining(item, today) < 0)]
    safe_items.sort(key=lambda item: (days_remaining(item, today), item.food_id,
                                      item.storage.value, item.amount.value))
    staples = [foods_by_id[food_id] for food_id in sorted(household.staples)
               if food_id in foods_by_id
               and food_allowed_for_household(foods_by_id[food_id], household)]
    candidates = []
    for template in templates:
        if not template_allowed_for_household(template, household):
            continue
        slots = sorted(enumerate(template.slots), key=lambda pair: (not pair[1].required, pair[0]))
        fills = {}
        used_items = set()
        used_staples = set()
        for index, slot in slots:
            for item_index, item in enumerate(safe_items):
                if item_index not in used_items and _matches(foods_by_id[item.food_id], slot):
                    fills[index] = (foods_by_id[item.food_id], item)
                    used_items.add(item_index)
                    break
        for index, slot in slots:
            if index in fills:
                continue
            for food in staples:
                if food.id not in used_staples and _matches(food, slot):
                    fills[index] = (food, None)
                    used_staples.add(food.id)
                    break
        missing = tuple(slot.role for index, slot in enumerate(template.slots)
                        if slot.required and index not in fills)
        if len(missing) > 1:
            continue
        ordered = [fills[index] for index in sorted(fills)]
        score = 30 if not missing else 0
        shelf_fills = [(food, item) for food, item in ordered if item is not None]
        for _, item in shelf_fills:
            days = days_remaining(item, today)
            score += {0: 10, 1: 6, 2: 3}.get(days, 1 if days > 2 else 0)
        bonus = any(food.role == Role.VEG or food.category.strip().casefold() == 'pulse'
                    or 'pulse' in {tag.strip().casefold() for tag in food.tags}
                    for food, _ in ordered)
        if bonus:
            score += 2
        if shelf_fills:
            food, item = min(shelf_fills, key=lambda pair: (days_remaining(pair[1], today), pair[0].id))
            days = days_remaining(item, today)
            if days < 0:
                reason = 'uses {}, past best-before; check before use'.format(food.name)
            else:
                reason = 'uses {}, {} day{} left'.format(food.name, days, '' if days == 1 else 's')
        elif ordered:
            reason = 'uses staple {}'.format(ordered[0][0].name)
        else:
            reason = 'no matching food on hand'
        if bonus:
            reason += '; includes veg or pulse (+2 points)'
        candidates.append(Suggestion(template.id, template.name, template.family,
                                     tuple(food.id for food, _ in ordered), missing,
                                     score, reason))
    candidates.sort(key=lambda suggestion: (-suggestion.score, suggestion.template_id))
    result = []
    families = set()
    for candidate in candidates:
        if candidate.family not in families:
            result.append(candidate)
            families.add(candidate.family)
            if len(result) == limit:
                break
    return result
