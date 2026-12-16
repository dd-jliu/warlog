#!/usr/bin/env python3
"""Build src/dict/dominator.js from the dumped Overlord training tables and the game locale.

Usage: python3 tools/dict/build_dominator.py --tables <dir> --locale <dir>

The Overlord trains four things and a report carries one level per training id.
Training 100000 is the bond rating: its level runs 0-120, and every level maps to a grade
inside a tier (grade_num 1-10 inside grade_order 1-12). The grade is the numeral the game
draws next to the tier's title, so the tier is what names the rating.

bondGrades is indexed by bond level:
  grade  the numeral the game shows, 1-10, or 0 for no rating
  tier   grade_order, which of the twelve titles the level falls under
  color  key_color, the game's own colour index for the tier
  key    the locale key of the title
  name/zh/de  the title in each language

dominatorTrains is keyed by training id and carries the level cap and, where the group
names the training, its title in each language.

dominatorRanks is keyed by Overlord group and lists the bands of ten rank levels the game
draws another portrait for: every band names the appearance the Overlord wears in it.
"""
import argparse
import json
import os
import re

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'src', 'dict', 'dominator.js')
LANGS = (('name', 'en.json'), ('zh', 'zh_CN.json'), ('de', 'de.json'))
BOND_GROUP = 100000


def clean(value):
    """The reverse-engineering dumps wrap keys and strings in b'...'; strip that."""
    if isinstance(value, str) and value.startswith("b'") and value.endswith("'"):
        return value[2:-1]
    return value


def columns(table):
    out = {}
    for key, spec in (table.get('index') or table.get("b'index'") or {}).items():
        name = clean(key)
        if isinstance(spec, list) and spec:
            out[name] = spec[0]
    return out


def rows_of(table):
    data = table.get('data') if 'data' in table else table.get("b'data'")
    if isinstance(data, dict):
        return data
    return {str(row[0]): row for row in (data or []) if isinstance(row, list) and row}


def field(row, cols, name):
    pos = cols.get(name)
    if isinstance(row, dict):
        return clean(row.get(str(pos)))
    if pos and pos - 1 < len(row):
        return clean(row[pos - 1])
    return None


def number(value):
    """The grade columns arrive as strings on some rows and numbers on others."""
    try:
        return int(value)
    except (TypeError, ValueError):
        return None


def strip_markup(text):
    """Locale strings may carry <link="key">...</link> around a term."""
    return re.sub(r'</?link[^>]*>', '', text).strip()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--tables', required=True)
    ap.add_argument('--locale', required=True)
    args = ap.parse_args()

    locale = {}
    for lang, filename in LANGS:
        path = os.path.join(args.locale, filename)
        if os.path.exists(path):
            locale[lang] = json.load(open(path, encoding='utf-8'))

    def titles(key):
        out = {}
        if not key:
            return out
        for lang, _ in LANGS:
            value = (locale.get(lang) or {}).get(key)
            if value:
                out[lang] = strip_markup(value)
        return out

    level_table = json.load(open(os.path.join(args.tables, 'dominator_train_level.json'), encoding='utf-8'))
    level_cols = columns(level_table)
    grades = {}
    for row in rows_of(level_table).values():
        if field(row, level_cols, 'level_group') != BOND_GROUP:
            continue
        level = field(row, level_cols, 'level_order')
        key = field(row, level_cols, 'grade_key')
        entry = {
            'level': level,
            'grade': number(field(row, level_cols, 'grade_num')),
            'tier': number(field(row, level_cols, 'grade_order')),
            'color': number(field(row, level_cols, 'key_color')),
            'key': key,
        }
        entry.update(titles(key))
        grades[level] = entry
    ordered = [grades[level] for level in sorted(grades)]

    group_table = json.load(open(os.path.join(args.tables, 'dominator_train_group.json'), encoding='utf-8'))
    group_cols = columns(group_table)
    trains = {}
    for row in rows_of(group_table).values():
        train_id = field(row, group_cols, 'id')
        entry = {'max': field(row, group_cols, 'max_level'), 'type': field(row, group_cols, 'type')}
        entry.update(titles(field(row, group_cols, 'train_key')))
        trains[str(train_id)] = entry

    rank_table = json.load(open(os.path.join(args.tables, 'dominator_rank_show.json'), encoding='utf-8'))
    rank_cols = columns(rank_table)
    ranks = {}
    for row in rows_of(rank_table).values():
        group = field(row, rank_cols, 'group_id')
        entry = {
            'star': number(field(row, rank_cols, 'star_level')),
            'maxLevel': number(field(row, rank_cols, 'max_level')),
            'previewLevel': number(field(row, rank_cols, 'rank_preview_level')),
            'appearance': number(field(row, rank_cols, 'dominator_appearance')),
        }
        ranks.setdefault(str(group), []).append(entry)
    for group in ranks:
        ranks[group].sort(key=lambda entry: entry['previewLevel'])

    with open(OUT, 'w', encoding='utf-8') as f:
        f.write('// Generated by tools/dict/build_dominator.py from the dominator_train_level and')
        f.write('\n')
        f.write('// dominator_train_group tables and the game locale.')
        f.write('\n')
        f.write('// Do not edit by hand; rerun the generator instead.')
        f.write('\n')
        f.write('export const bondGrades = ' + json.dumps(ordered, separators=(',', ':'), ensure_ascii=False) + '\n')
        f.write('export const dominatorTrains = ' + json.dumps(trains, separators=(',', ':'), ensure_ascii=False) + '\n')
        f.write('export const dominatorRanks = ' + json.dumps(ranks, separators=(',', ':'), ensure_ascii=False) + '\n')
    print('wrote %s (%d bond levels, %d trainings, %.1f KB)' % (
        os.path.relpath(OUT, ROOT), len(ordered), len(trains), os.path.getsize(OUT) / 1024))


if __name__ == '__main__':
    main()
