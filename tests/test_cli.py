import json
import os
import subprocess
import sys
import tempfile
import unittest
from datetime import date


class CliTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.data = {
            'foods': [
                {'id': 'veg', 'name': 'Carrot', 'role': 'veg', 'category': 'vegetable',
                 'tags': [], 'allergens': [], 'date_type': 'use_by',
                 'shelf_life_days_by_storage': {'fridge': 3}, 'shelf_life_source': 'demo'},
                {'id': 'nuts', 'name': 'Nuts', 'role': 'protein', 'category': 'nuts',
                 'tags': [], 'allergens': ['nuts'], 'date_type': 'best_before',
                 'shelf_life_days_by_storage': {'pantry': 10}, 'shelf_life_source': 'demo'},
            ],
            'templates': [
                {'id': str(i), 'name': 'Dinner {}'.format(i), 'family': 'Family {}'.format(i),
                 'slots': [{'role': 'veg', 'required': True}], 'equipment': [], 'tags': []}
                for i in range(4)
            ] + [
                {'id': 'nuts', 'name': 'Nut meal', 'family': 'Nuts',
                 'slots': [{'role': 'protein', 'required': True},
                           {'role': 'base', 'required': True}], 'equipment': [], 'tags': []},
                {'id': 'excluded', 'name': 'Excluded meal', 'family': 'Excluded',
                 'slots': [], 'equipment': [], 'tags': ['avoid']},
            ],
            'shelf': [
                {'food_id': 'veg', 'storage': 'fridge', 'amount': 'half', 'estimated_use_by': '2026-12-02'},
                {'food_id': 'nuts', 'storage': 'pantry', 'amount': 'full', 'estimated_use_by': '2026-12-02'},
            ],
            'household': {'allergens': ['nuts'], 'exclusions': ['avoid'], 'equipment': [], 'staples': []},
        }
        self.write_all()

    def path(self, name):
        return os.path.join(self.temp.name, name + '.json')

    def write_all(self):
        for name, value in self.data.items():
            with open(self.path(name), 'w', encoding='utf-8') as stream:
                json.dump(value, stream)

    def run_cli(self, *extra):
        args = [sys.executable, '-S', '-B', '-m', 'half_onion', 'suggest']
        for name in ('foods', 'templates', 'shelf', 'household'):
            args.extend(['--' + name, self.path(name)])
        return subprocess.run(args + list(extra), stdout=subprocess.PIPE,
                              stderr=subprocess.PIPE, universal_newlines=True)

    def test_text_json_limits_and_filters(self):
        text = self.run_cli('--today', '2026-12-02')
        self.assertEqual(text.returncode, 0, text.stderr)
        self.assertEqual(text.stdout.count('Name:'), 3)
        self.assertIn('Family: Family 0', text.stdout)
        self.assertIn('Score: 42', text.stdout)
        self.assertIn('Reason: uses Carrot', text.stdout)
        result = self.run_cli('--today', '2026-12-02', '--limit', '10', '--json')
        self.assertEqual(result.returncode, 0, result.stderr)
        suggestions = json.loads(result.stdout)
        self.assertEqual(len(suggestions), 4)
        self.assertNotIn('Nut meal', [s['name'] for s in suggestions])
        self.assertNotIn('Excluded meal', [s['name'] for s in suggestions])
        self.assertEqual(suggestions[0]['score'], 42)
        self.assertEqual(len(json.loads(self.run_cli('--limit', '1', '--json').stdout)), 1)
        self.data['household']['allergens'] = []
        self.data['household']['exclusions'] = []
        self.write_all()
        result = self.run_cli('--today', '2026-12-02', '--limit', '10', '--json')
        self.assertIn('Nut meal', [s['name'] for s in json.loads(result.stdout)])
        self.assertIn('Excluded meal', [s['name'] for s in json.loads(result.stdout)])

    def test_empty_shelf_and_no_suggestions(self):
        self.data['shelf'] = []
        self.data['templates'] = []
        self.write_all()
        self.assertEqual(self.run_cli().stdout, 'No suggestions\n')
        self.assertEqual(json.loads(self.run_cli('--json').stdout), [])

    def test_empty_shelf_can_suggest_missing_role(self):
        self.data['shelf'] = []
        self.write_all()
        result = self.run_cli('--limit', '1')
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn('Missing roles: veg', result.stdout)
        result = self.run_cli('--limit', '1', '--json')
        self.assertEqual(json.loads(result.stdout)[0]['missing_roles'], ['veg'])

    def assert_input_error(self, expected, *args):
        result = self.run_cli(*args)
        self.assertEqual(result.returncode, 2, result.stderr)
        self.assertIn(expected, result.stderr)
        self.assertEqual(len(result.stderr.splitlines()), 1)
        self.assertNotIn('Traceback', result.stderr)

    def test_missing_file(self):
        os.remove(self.path('foods'))
        self.assert_input_error(self.path('foods'))

    def test_bad_json(self):
        with open(self.path('templates'), 'w', encoding='utf-8') as stream:
            stream.write('{')
        self.assert_input_error(self.path('templates'))

    def test_unknown_enum(self):
        self.data['foods'][0]['role'] = 'unknown'
        self.write_all()
        self.assert_input_error(self.path('foods'))

    def test_unknown_food(self):
        self.data['shelf'][0]['food_id'] = 'unknown'
        self.write_all()
        self.assert_input_error(self.path('shelf'))

    def test_invalid_dates(self):
        self.assert_input_error('--today', '--today', '2026-02-30')
        self.data['shelf'][0]['estimated_use_by'] = '2026-02-30'
        self.write_all()
        self.assert_input_error(self.path('shelf'))

    def test_default_today(self):
        self.data['shelf'][0]['estimated_use_by'] = date.today().isoformat()
        self.write_all()
        self.assertIn('0 days left', self.run_cli().stdout)


if __name__ == '__main__':
    unittest.main()
