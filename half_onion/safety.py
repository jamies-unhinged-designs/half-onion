"""Deterministic shelf urgency and household safety filters."""

from datetime import date
from typing import Iterable, List, Mapping

from .models import Food, Household, ShelfItem, Template, UrgencyState


def _normalized(values):
    return {value.strip().casefold() for value in values}


def days_remaining(item: ShelfItem, today: date) -> int:
    return (item.estimated_use_by - today).days


def urgency_state(item: ShelfItem, today: date) -> UrgencyState:
    days = days_remaining(item, today)
    if days <= 1:
        return UrgencyState.RED
    if days <= 3:
        return UrgencyState.AMBER
    return UrgencyState.GREEN


def is_rescue_eligible(item: ShelfItem, today: date) -> bool:
    return 0 <= days_remaining(item, today) <= 2


def food_allowed_for_household(food: Food, household: Household) -> bool:
    allergens = _normalized(food.allergens)
    if allergens & _normalized(household.allergens):
        return False
    food_labels = _normalized(food.tags) | allergens | _normalized((food.category,))
    return not bool(food_labels & _normalized(household.exclusions))


def filter_safe_shelf_items(
    items: Iterable[ShelfItem], foods_by_id: Mapping[str, Food], household: Household
) -> List[ShelfItem]:
    safe = []
    for item in items:
        food = foods_by_id.get(item.food_id)
        if food is not None and food_allowed_for_household(food, household):
            safe.append(item)
    return safe


def template_allowed_for_household(template: Template, household: Household) -> bool:
    return (_normalized(template.equipment) <= _normalized(household.equipment)
            and not (_normalized(template.tags) & _normalized(household.exclusions)))
