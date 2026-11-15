"""Immutable core entities and validation for the deterministic engine.

Shelf lives are stored as a tuple of (storage, days) pairs. A mapping or an
iterable of pairs can be supplied at construction; it is copied into a tuple.
"""

from dataclasses import dataclass
from datetime import date
from enum import Enum
from typing import FrozenSet, Tuple


class Role(str, Enum):
    BASE = "base"
    VEG = "veg"
    PROTEIN = "protein"
    FLAVOUR = "flavour"


class StorageType(str, Enum):
    FRIDGE = "fridge"
    FREEZER = "freezer"
    PANTRY = "pantry"


class DateType(str, Enum):
    USE_BY = "use_by"
    BEST_BEFORE = "best_before"


class ShelfAmount(str, Enum):
    FULL = "full"
    HALF = "half"
    A_LITTLE = "a_little"


class UrgencyState(str, Enum):
    GREEN = "green"
    AMBER = "amber"
    RED = "red"


class ValidationError(ValueError):
    """A model contains invalid data."""


def _enum_value(enum_type, value, field):
    try:
        return enum_type(value)
    except (ValueError, TypeError):
        raise ValidationError("invalid {}: {!r}".format(field, value))


@dataclass(frozen=True)
class Food:
    id: str
    name: str
    role: Role
    category: str
    tags: FrozenSet[str]
    allergens: FrozenSet[str]
    date_type: DateType
    shelf_life_days_by_storage: Tuple[Tuple[StorageType, int], ...]
    shelf_life_source: str = ""

    def __post_init__(self):
        object.__setattr__(self, "role", _enum_value(Role, self.role, "role"))
        object.__setattr__(self, "date_type", _enum_value(DateType, self.date_type, "date type"))
        object.__setattr__(self, "tags", frozenset(self.tags))
        object.__setattr__(self, "allergens", frozenset(self.allergens))
        lives = self.shelf_life_days_by_storage
        try:
            pairs = lives.items() if hasattr(lives, "items") else lives
            normalized = tuple((_enum_value(StorageType, key, "storage"), days)
                               for key, days in pairs)
        except (TypeError, ValueError) as exc:
            if isinstance(exc, ValidationError):
                raise
            raise ValidationError("shelf lives must be storage/day pairs") from exc
        object.__setattr__(self, "shelf_life_days_by_storage", normalized)
        validate_food(self)


def validate_food(food: Food) -> None:
    """Reject missing identity, provenance, or invalid shelf-life data."""
    for field in ("id", "name", "shelf_life_source"):
        value = getattr(food, field)
        if not isinstance(value, str) or not value.strip():
            raise ValidationError("{} must be non-empty".format(field))
    _enum_value(Role, food.role, "role")
    _enum_value(DateType, food.date_type, "date type")
    lives = food.shelf_life_days_by_storage
    if not lives:
        raise ValidationError("at least one shelf life is required")
    seen = set()
    for storage, days in lives:
        storage = _enum_value(StorageType, storage, "storage")
        if storage in seen:
            raise ValidationError("duplicate shelf-life storage")
        seen.add(storage)
        if isinstance(days, bool) or not isinstance(days, int) or days < 0:
            raise ValidationError("shelf-life days must be non-negative integers")


@dataclass(frozen=True)
class ShelfItem:
    food_id: str
    storage: StorageType
    amount: ShelfAmount
    estimated_use_by: date

    def __post_init__(self):
        object.__setattr__(self, "storage", _enum_value(StorageType, self.storage, "storage"))
        object.__setattr__(self, "amount", _enum_value(ShelfAmount, self.amount, "amount"))


@dataclass(frozen=True)
class TemplateSlot:
    role: Role
    required: bool
    accepted_tags: FrozenSet[str] = frozenset()

    def __post_init__(self):
        object.__setattr__(self, "role", _enum_value(Role, self.role, "role"))
        object.__setattr__(self, "accepted_tags", frozenset(self.accepted_tags))


@dataclass(frozen=True)
class Template:
    id: str
    name: str
    family: str
    slots: Tuple[TemplateSlot, ...]
    equipment: FrozenSet[str]
    tags: FrozenSet[str]

    def __post_init__(self):
        object.__setattr__(self, "slots", tuple(self.slots))
        object.__setattr__(self, "equipment", frozenset(self.equipment))
        object.__setattr__(self, "tags", frozenset(self.tags))


@dataclass(frozen=True)
class Household:
    allergens: FrozenSet[str]
    exclusions: FrozenSet[str]
    equipment: FrozenSet[str]
    staples: FrozenSet[str]

    def __post_init__(self):
        for field in ("allergens", "exclusions", "equipment", "staples"):
            object.__setattr__(self, field, frozenset(getattr(self, field)))
