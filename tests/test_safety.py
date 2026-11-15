import unittest
from datetime import date, timedelta

from half_onion.models import (
    DateType, Food, Household, Role, ShelfAmount, ShelfItem, StorageType,
    Template, UrgencyState,
)
from half_onion.safety import (
    days_remaining, filter_safe_shelf_items, food_allowed_for_household,
    is_rescue_eligible, template_allowed_for_household, urgency_state,
)


def make_food(food_id, category="vegetable", tags=(), allergens=()):
    return Food(food_id, food_id, Role.VEG, category, tags, allergens,
                DateType.USE_BY, {StorageType.FRIDGE: 3}, "Example source")


def make_item(food_id, use_by):
    return ShelfItem(food_id, StorageType.FRIDGE, ShelfAmount.FULL, use_by)


class SafetyTests(unittest.TestCase):
    def test_urgency_and_rescue_boundaries(self):
        today = date(2026, 11, 15)
        cases = [(-1, UrgencyState.RED, False), (0, UrgencyState.RED, True),
                 (1, UrgencyState.RED, True), (2, UrgencyState.AMBER, True),
                 (3, UrgencyState.AMBER, False), (4, UrgencyState.GREEN, False)]
        for days, state, rescue in cases:
            with self.subTest(days=days):
                item = make_item("food", today + timedelta(days=days))
                self.assertEqual(days_remaining(item, today), days)
                self.assertEqual(urgency_state(item, today), state)
                self.assertEqual(is_rescue_eligible(item, today), rescue)

    def test_food_rejects_allergen_and_each_exclusion_field(self):
        household = Household({" MILK "}, {"Meat", " VEGAN-CONFLICT ", "Egg"},
                              set(), set())
        rejected = [make_food("allergen", allergens={"milk"}),
                    make_food("category", category=" meat "),
                    make_food("tag", tags={"vegan-conflict"}),
                    make_food("excluded_allergen", allergens={" EGG "})]
        for food in rejected:
            with self.subTest(food=food.id):
                self.assertFalse(food_allowed_for_household(food, household))
        self.assertTrue(food_allowed_for_household(make_food("safe"), household))

    def test_shelf_filter_excludes_unknown_and_all_disallowed_foods(self):
        household = Household({"milk"}, {"meat", "egg"}, set(), set())
        foods = [make_food("safe"), make_food("allergen", allergens={"MILK"}),
                 make_food("tag", tags={"MEAT"}),
                 make_food("category", category="Meat"),
                 make_food("excluded_allergen", allergens={"EGG"})]
        items = [make_item(food.id, date(2026, 11, 15)) for food in foods]
        items.insert(1, make_item("unknown", date(2026, 11, 15)))
        items.append(items[0])
        self.assertEqual(filter_safe_shelf_items(iter(items),
                         {food.id: food for food in foods}, household),
                         [items[0], items[0]])

    def test_template_requires_all_equipment_and_rejects_excluded_tags(self):
        household = Household(set(), {" MEAT "}, {" POT ", "Oven"}, set())
        def template(equipment=(), tags=()):
            return Template("id", "name", "family", (), equipment, tags)
        self.assertTrue(template_allowed_for_household(template({"pot", "oven"}), household))
        self.assertTrue(template_allowed_for_household(template(), household))
        self.assertFalse(template_allowed_for_household(template({"pot", "pan"}), household))
        self.assertFalse(template_allowed_for_household(template({"pot"}, {"meat"}), household))


if __name__ == "__main__":
    unittest.main()
