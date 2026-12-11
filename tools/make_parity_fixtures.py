"""Write engine parity scenarios to stdout as JSON.

Each scenario is random but seeded, run through the Python reference engine
(half_onion/engine.py). The TypeScript engine must give the same answers.
Run from the repository root: npm run parity:fixtures
"""

import json
import os
import random
import sys
from datetime import date, timedelta

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from half_onion.engine import suggest_dinners  # noqa: E402
from half_onion.models import Food, Household, ShelfItem, Template, TemplateSlot  # noqa: E402

ROLES = ['base', 'veg', 'protein', 'flavour']
TAGS = ['leaf', 'root', 'pulse', 'grain', 'meat', 'dairy', 'herb', 'spice']
ALLERGENS = ['milk', 'eggs', 'gluten', 'peanuts', 'soya']
CATEGORIES = ['veg', 'pulse', 'dairy', 'meat', 'grain', 'other']
STORAGES = ['fridge', 'freezer', 'pantry']
AMOUNTS = ['full', 'half', 'a_little']
EQUIPMENT = ['hob', 'oven', 'blender']
TODAY = date(2026, 11, 15)


def sample(rng, values, most):
    return sorted(rng.sample(values, rng.randint(0, most)))


def scenario(rng):
    foods = []
    for i in range(rng.randint(3, 12)):
        foods.append({
            'id': 'f{:02d}'.format(i), 'name': 'Food {}'.format(i), 'role': rng.choice(ROLES),
            'category': rng.choice(CATEGORIES), 'tags': sample(rng, TAGS, 2),
            'allergens': sample(rng, ALLERGENS, 1),
            'dateType': rng.choice(['use_by', 'best_before']),
            'shelfLifeDays': {'fridge': 3}, 'shelfLifeSource': 'parity test'})
    templates = []
    for i in range(rng.randint(1, 8)):
        slots = [{'role': rng.choice(ROLES), 'required': rng.random() < 0.7,
                  'acceptedTags': sample(rng, TAGS, 2)} for _ in range(rng.randint(1, 4))]
        templates.append({'id': 't{:02d}'.format(i), 'name': 'Template {}'.format(i),
                          'family': 'fam{}'.format(rng.randint(0, 3)), 'slots': slots,
                          'equipment': sample(rng, EQUIPMENT, 1), 'tags': sample(rng, TAGS, 1)})
    shelf = [{'foodId': rng.choice(foods)['id'], 'storage': rng.choice(STORAGES),
              'amount': rng.choice(AMOUNTS),
              'useBy': (TODAY + timedelta(days=rng.randint(-2, 6))).isoformat()}
             for _ in range(rng.randint(0, 8))]
    household = {'allergens': sample(rng, ALLERGENS, 1), 'diets': [],
                 'exclusions': sample(rng, TAGS + CATEGORIES, 1),
                 'equipment': sample(rng, EQUIPMENT, 3),
                 'staples': sorted({f['id'] for f in foods if rng.random() < 0.3})}
    return {'today': TODAY.isoformat(), 'foods': foods, 'templates': templates,
            'shelf': shelf, 'household': household, 'limit': rng.randint(1, 4)}


def run(s):
    foods = {f['id']: Food(f['id'], f['name'], f['role'], f['category'], f['tags'], f['allergens'],
                           f['dateType'], f['shelfLifeDays'], f['shelfLifeSource']) for f in s['foods']}
    templates = [Template(t['id'], t['name'], t['family'],
                          [TemplateSlot(x['role'], x['required'], x['acceptedTags']) for x in t['slots']],
                          t['equipment'], t['tags']) for t in s['templates']]
    shelf = [ShelfItem(x['foodId'], x['storage'], x['amount'], date.fromisoformat(x['useBy']))
             for x in s['shelf']]
    h = s['household']
    household = Household(h['allergens'], h['exclusions'], h['equipment'], h['staples'])
    result = suggest_dinners(shelf, foods, templates, household, TODAY, s['limit'])
    return [{'templateId': r.template_id, 'matchedFoodIds': list(r.matched_food_ids),
             'missingRoles': [m.value for m in r.missing_roles], 'score': r.score,
             'reason': r.reason} for r in result]


def main():
    rng = random.Random(20261211)
    out = []
    for _ in range(200):
        s = scenario(rng)
        s['expected'] = run(s)
        out.append(s)
    json.dump(out, sys.stdout, indent=None, separators=(',', ':'))
    sys.stdout.write('\n')


if __name__ == '__main__':
    main()
