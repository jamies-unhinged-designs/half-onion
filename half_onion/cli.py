"""Print Tonight suggestions from JSON files.

Foods is an array of objects with id, name, role, category, tags, allergens,
date_type, shelf_life_days_by_storage (object mapping storage to days), and
shelf_life_source. Templates is an array of objects with id, name, family,
slots (objects with role, required, and optional accepted_tags), equipment,
and tags. Shelf is an array of objects with food_id, storage, amount, and
estimated_use_by (YYYY-MM-DD). Household is an object with allergens,
exclusions, equipment, and staples (food IDs). All tag, allergen, equipment,
exclusion and staple fields are arrays of strings; roles and other enum values
use the lowercase values defined in models.py. Data is supplied by the caller.
"""

import argparse
import json
import sys
from datetime import date

from .engine import suggest_dinners
from .models import Food, Household, ShelfItem, Template, TemplateSlot


class InputError(ValueError):
    pass


def _object(value):
    if not isinstance(value, dict):
        raise ValueError('expected an object')
    return value


def _array(value):
    if not isinstance(value, list):
        raise ValueError('expected an array')
    return value


def _strings(value):
    if not isinstance(value, list) or any(not isinstance(x, str) for x in value):
        raise ValueError('expected an array of strings')
    return value


def _fields(obj, fields):
    for field in fields:
        if not isinstance(obj[field], str):
            raise ValueError('{} must be a string'.format(field))


def _date(value):
    if not isinstance(value, str) or len(value) != 10:
        raise ValueError('expected date YYYY-MM-DD')
    try:
        result = date.fromisoformat(value)
    except ValueError:
        raise ValueError('invalid date {!r}; expected YYYY-MM-DD'.format(value))
    if result.isoformat() != value:
        raise ValueError('invalid date {!r}; expected YYYY-MM-DD'.format(value))
    return result


def _food(value):
    obj = dict(_object(value))
    _fields(obj, ('id', 'name', 'role', 'category', 'date_type', 'shelf_life_source'))
    for field in ('tags', 'allergens'):
        _strings(obj[field])
    _object(obj['shelf_life_days_by_storage'])
    return Food(**obj)


def _template(value):
    obj = dict(_object(value))
    _fields(obj, ('id', 'name', 'family'))
    for field in ('equipment', 'tags'):
        _strings(obj[field])
    slots = []
    for value in _array(obj['slots']):
        slot = dict(_object(value))
        _fields(slot, ('role',))
        if not isinstance(slot['required'], bool):
            raise ValueError('required must be a boolean')
        if 'accepted_tags' in slot:
            _strings(slot['accepted_tags'])
        slots.append(TemplateSlot(**slot))
    obj['slots'] = slots
    return Template(**obj)


def _shelf_item(value):
    obj = dict(_object(value))
    _fields(obj, ('food_id', 'storage', 'amount'))
    obj['estimated_use_by'] = _date(obj['estimated_use_by'])
    return ShelfItem(**obj)


def _household(value):
    obj = dict(_object(value))
    for field in ('allergens', 'exclusions', 'equipment', 'staples'):
        _strings(obj[field])
    return Household(**obj)


def _load(path, convert):
    try:
        with open(path, encoding='utf-8') as stream:
            return convert(json.load(stream))
    except (OSError, UnicodeError, ValueError, TypeError, KeyError) as exc:
        problem = str(exc).replace('\n', ' ').replace('\r', ' ')
        raise InputError('{}: {}'.format(path, problem)) from exc


def _parser():
    parser = argparse.ArgumentParser(description='Suggest dinners from a shelf')
    commands = parser.add_subparsers(dest='command', required=True)
    suggest = commands.add_parser('suggest')
    for name in ('foods', 'templates', 'shelf', 'household'):
        suggest.add_argument('--' + name, required=True)
    suggest.add_argument('--today')
    suggest.add_argument('--limit', type=int, default=3)
    suggest.add_argument('--json', action='store_true')
    return parser


def main(argv=None):
    args = _parser().parse_args(argv)
    try:
        foods = _load(args.foods, lambda data: [_food(x) for x in _array(data)])
        foods_by_id = {food.id: food for food in foods}
        if len(foods_by_id) != len(foods):
            raise InputError('{}: duplicate food id'.format(args.foods))
        templates = _load(args.templates, lambda data: [_template(x) for x in _array(data)])
        shelf = _load(args.shelf, lambda data: [_shelf_item(x) for x in _array(data)])
        for item in shelf:
            if item.food_id not in foods_by_id:
                raise InputError('{}: unknown food id {!r}'.format(args.shelf, item.food_id))
        household = _load(args.household, _household)
        try:
            today = _date(args.today) if args.today is not None else date.today()
        except ValueError as exc:
            raise InputError('--today: {}'.format(exc)) from exc
        suggestions = suggest_dinners(shelf, foods_by_id, templates, household, today, args.limit)
    except InputError as exc:
        print('error: {}'.format(exc), file=sys.stderr)
        return 2
    if args.json:
        print(json.dumps([{'name': s.template_name, 'family': s.family,
                           'score': s.score, 'reason': s.reason,
                           'missing_roles': [role.value for role in s.missing_roles]}
                          for s in suggestions]))
    elif not suggestions:
        print('No suggestions')
    else:
        for index, suggestion in enumerate(suggestions):
            if index:
                print()
            print('Name: {}\nFamily: {}\nScore: {}\nReason: {}'.format(
                suggestion.template_name, suggestion.family, suggestion.score, suggestion.reason))
            if suggestion.missing_roles:
                print('Missing roles: {}'.format(', '.join(role.value for role in suggestion.missing_roles)))
    return 0
