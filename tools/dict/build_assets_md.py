#!/usr/bin/env python3
"""Write docs/ASSETS-NEEDED.md from the generated dictionaries.

Usage: python3 tools/dict/build_assets_md.py
"""
import json
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
DICT = os.path.join(ROOT, 'src', 'dict')


def load(name):
    src = open(os.path.join(DICT, name + '.js'), encoding='utf-8').read()
    return json.loads(src[src.index('{'): src.rindex('}') + 1])


def icons(entries):
    return sorted({v.get('icon') for v in entries.values() if isinstance(v.get('icon'), str)})


def block(title, items, note):
    return ['## %s (%d)' % (title, len(items)), '', note, '', '```'] + items + ['```', '']


def main():
    heroes = load('heroes')
    equipment = load('equipment')
    chips = load('chips')

    lines = [
        '# Assets needed for the report dictionary',
        '',
        'Asset names come from the game data tables and are the names the client uses for its',
        'own icons. They live in the game asset bundles, so the practical way to obtain them is to',
        'extract them from the APK by name. Regenerate this file with',
        'tools/dict/build_assets_md.py after rebuilding the dictionaries.',
        '',
    ]
    lines += block('Hero portraits', icons(heroes),
                   'one per hero in src/dict/heroes.js, keyed by the hero appearance id.')
    lines += block('Equipment icons', icons(equipment),
                   'one per equipment id in src/dict/equipment.js.')
    lines += block('Drone chip icons', icons(chips),
                   'one per chip id in src/dict/chips.js.')
    lines += [
        '## Not listed yet',
        '',
        '- Hero skills: lw_hero_skill resolves every skill id in a report, but its icon column is a',
        '  numeric id that still needs an icon table, and its name column is a locale key.',
        '- Research tabs: a report names its tabs through the tab column of APS_science, but each tab',
        '  holds many research items, so the branch name and icon need the tab table, which does not',
        '  load yet.',
        '',
    ]

    path = os.path.join(ROOT, 'docs', 'ASSETS-NEEDED.md')
    open(path, 'w', encoding='utf-8').write('\n'.join(lines))
    print('wrote %s (heroes %d, equipment %d, chips %d)' % (
        os.path.relpath(path, ROOT), len(icons(heroes)), len(icons(equipment)), len(icons(chips))))


if __name__ == '__main__':
    main()
