import unittest
from datetime import date, timedelta

from half_onion.engine import suggest_dinners
from half_onion.models import (DateType, Food, Household, Role, ShelfAmount,
                               ShelfItem, StorageType, Template, TemplateSlot)

TODAY = date(2026, 11, 15)


def food(id, role=Role.VEG, tags=(), allergens=(), category='other', date_type=DateType.USE_BY):
    return Food(id, id, role, category, frozenset(tags), frozenset(allergens),
                date_type, ((StorageType.FRIDGE, 3),), 'test source')


def item(id, days):
    return ShelfItem(id, StorageType.FRIDGE, ShelfAmount.FULL, TODAY + timedelta(days=days))


def template(id, family, *slots, equipment=(), tags=()):
    return Template(id, id, family, slots, frozenset(equipment), frozenset(tags))


def slot(role=Role.VEG, required=True, tags=()):
    return TemplateSlot(role, required, frozenset(tags))


class EngineTests(unittest.TestCase):
    def setUp(self):
        self.household = Household(frozenset(), frozenset(), frozenset(), frozenset())

    def suggest(self, shelf, foods, templates, household=None, limit=3):
        return suggest_dinners(shelf, {f.id: f for f in foods}, templates,
                               household or self.household, TODAY, limit)

    def test_urgency_and_tag_matching(self):
        foods = [food('spinach', tags=('leaf',)), food('carrot', tags=('root',))]
        templates = [template('carrot', 'a', slot(tags=('root',))),
                     template('spinach', 'b', slot(tags=('leaf',)))]
        result = self.suggest([item('carrot', 2), item('spinach', 1)], foods, templates)
        self.assertEqual([s.template_id for s in result], ['spinach', 'carrot'])
        self.assertIn('spinach, 1 day left', result[0].reason)
        self.assertIn('+2 points', result[0].reason)

    def test_safety_filters_shelf_staples_and_templates(self):
        foods = [food('milk', allergens=('DAIRY',)), food('meat', tags=('MEAT',)), food('safe')]
        household = Household({'dairy'}, {'meat', 'fried'}, {'oven'}, {'milk', 'meat', 'safe'})
        templates = [template('ok', 'a', slot()), template('pan', 'b', slot(), equipment=('pan',)),
                     template('fried', 'c', slot(), tags=('FRIED',))]
        result = self.suggest([item('milk', 0), item('meat', 0), item('safe', 1)], foods, templates, household)
        self.assertEqual([s.template_id for s in result], ['ok'])
        self.assertEqual(result[0].matched_food_ids, ('safe',))
        result = self.suggest([], foods, templates, household)
        self.assertEqual(result[0].matched_food_ids, ('safe',))

    def test_missing_slots_and_required_before_optional(self):
        foods = [food('veg')]
        templates = [template('one', 'a', slot(), slot(Role.BASE)),
                     template('two', 'b', slot(Role.BASE), slot(Role.PROTEIN)),
                     template('optional', 'c', slot(required=False), slot())]
        result = self.suggest([item('veg', 1)], foods, templates)
        by_id = {s.template_id: s for s in result}
        self.assertNotIn('two', by_id)
        self.assertEqual(by_id['one'].missing_roles, (Role.BASE,))
        self.assertEqual(by_id['optional'].missing_roles, ())
        self.assertEqual(by_id['optional'].matched_food_ids, ('veg',))
        self.assertGreater(by_id['optional'].score, by_id['one'].score)

    def test_distinct_families_ties_limit_and_repeatability(self):
        templates = [template('b', 'same', slot()), template('a', 'same', slot()),
                     template('c', 'other', slot()), template('d', 'third', slot()),
                     template('e', 'fourth', slot())]
        args = ([item('veg', 1)], [food('veg')], templates)
        result = self.suggest(*args)
        self.assertEqual([s.template_id for s in result], ['a', 'c', 'd'])
        self.assertEqual(result, self.suggest(*args))
        self.assertEqual(len(self.suggest(*args, limit=1)), 1)
        self.assertEqual(self.suggest(*args, limit=0), [])

    def test_empty_shelf_and_staples(self):
        templates = [template('one', 'a', slot()), template('two', 'b', slot(), slot(Role.BASE))]
        result = self.suggest([], [], templates)
        self.assertEqual([s.template_id for s in result], ['one'])
        self.assertEqual(result[0].missing_roles, (Role.VEG,))
        household = Household(set(), set(), set(), {'veg'})
        result = self.suggest([], [food('veg')], templates, household)
        self.assertEqual(result[0].matched_food_ids, ('veg',))
        self.assertIn('staple veg', result[0].reason)

    def test_expired_use_by_excluded_best_before_disclosed(self):
        foods = [food('expired'), food('best', date_type=DateType.BEST_BEFORE)]
        result = self.suggest([item('expired', -2), item('best', -1)], foods,
                              [template('meal', 'a', slot())])
        self.assertEqual(result[0].matched_food_ids, ('best',))
        self.assertIn('past best-before', result[0].reason)


if __name__ == '__main__':
    unittest.main()
