import unittest
from dataclasses import FrozenInstanceError, replace
from datetime import date

from half_onion.models import (
    DateType, Food, Household, Role, ShelfAmount, ShelfItem, StorageType,
    Template, TemplateSlot, UrgencyState, ValidationError, validate_food,
)


def make_food(**changes):
    values = dict(id="spinach", name="Spinach", role=Role.VEG,
                  category="vegetable", tags={"leafy"}, allergens=set(),
                  date_type=DateType.USE_BY,
                  shelf_life_days_by_storage={StorageType.FRIDGE: 3},
                  shelf_life_source="Example source")
    values.update(changes)
    return Food(**values)


class ModelTests(unittest.TestCase):
    def test_models_are_immutable_and_hashable(self):
        food = make_food()
        item = ShelfItem("spinach", StorageType.FRIDGE, ShelfAmount.HALF,
                         date(2026, 11, 15))
        slot = TemplateSlot(Role.VEG, True, {"leafy"})
        template = Template("soup", "Soup", "soup", [slot], {"pot"}, {"veg"})
        household = Household({"milk"}, {"meat"}, {"pot"}, {"rice"})
        for model in (food, item, slot, template, household):
            with self.subTest(model=model):
                hash(model)
                with self.assertRaises(FrozenInstanceError):
                    model.__setattr__(next(iter(model.__dataclass_fields__)), None)
        self.assertEqual(food.shelf_life_days_by_storage, ((StorageType.FRIDGE, 3),))
        self.assertEqual(UrgencyState.RED.value, "red")
        self.assertIsNone(validate_food(food))

    def test_collection_inputs_are_copied(self):
        tags = {"leafy"}
        lives = {"fridge": 3}
        food = make_food(tags=tags, shelf_life_days_by_storage=lives)
        tags.add("changed")
        lives["fridge"] = 99
        self.assertEqual(food.tags, frozenset({"leafy"}))
        self.assertEqual(food.shelf_life_days_by_storage, ((StorageType.FRIDGE, 3),))

    def test_invalid_food_fields(self):
        invalid = [
            {"id": " "}, {"name": ""}, {"role": "unknown"},
            {"date_type": "unknown"}, {"shelf_life_source": ""},
            {"shelf_life_source": "  "}, {"shelf_life_source": None},
            {"shelf_life_days_by_storage": {}},
            {"shelf_life_days_by_storage": {"unknown": 1}},
            {"shelf_life_days_by_storage": {"fridge": -1}},
            {"shelf_life_days_by_storage": {"fridge": 1.5}},
            {"shelf_life_days_by_storage": {"fridge": True}},
            {"shelf_life_days_by_storage": [("fridge", 1), ("fridge", 2)]},
        ]
        for changes in invalid:
            with self.subTest(changes=changes), self.assertRaises(ValidationError):
                make_food(**changes)
        with self.assertRaises(ValidationError):
            Food("id", "name", Role.VEG, "veg", (), (), DateType.USE_BY,
                 ((StorageType.FRIDGE, 1),))
        with self.assertRaises(ValidationError):
            replace(make_food(), shelf_life_source=" ")

    def test_invalid_other_enum_values(self):
        with self.assertRaises(ValidationError):
            ShelfItem("x", "unknown", ShelfAmount.FULL, date.today())
        with self.assertRaises(ValidationError):
            ShelfItem("x", StorageType.FRIDGE, "unknown", date.today())
        with self.assertRaises(ValidationError):
            TemplateSlot("unknown", True)

    def test_zero_days_and_string_enum_values_are_valid(self):
        food = make_food(role="veg", date_type="best_before",
                         shelf_life_days_by_storage={"pantry": 0})
        self.assertEqual(food.role, Role.VEG)
        self.assertEqual(food.date_type, DateType.BEST_BEFORE)
        self.assertEqual(food.shelf_life_days_by_storage, ((StorageType.PANTRY, 0),))


if __name__ == "__main__":
    unittest.main()
