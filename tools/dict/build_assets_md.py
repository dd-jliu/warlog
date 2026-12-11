#!/usr/bin/env python3
"""Write docs/ASSETS-NEEDED.md: the asset names the dictionaries reference but the repo lacks.

Usage: python3 tools/dict/build_assets_md.py
"""
import json
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
DICT = os.path.join(ROOT, 'src', 'dict')


def load(name):
    src = open(os.path.join(DICT, name + '.js'), encoding='utf-8').read()
    return json.loads(src[src.index('{'): src.rindex('}') + 1])


def main():
    icons = load('icons')
    heroes = load('heroes')

    missing = {}
    for name in ('equipment', 'chips', 'science'):
        for rid, entry in load(name).items():
            icon = entry.get('icon')
            if isinstance(icon, str) and icon not in icons:
                missing.setdefault(icon, []).append('%s %s' % (name, rid))

    portraits = sorted({v.get('icon') for v in heroes.values() if isinstance(v.get('icon'), str)})

    lines = [
        '# Assets still needed',
        '',
        'Icons the dictionaries reference but the repo does not ship yet. Everything else lives in',
        'assets/icons and is inlined by src/dict/icons.js. Rerun tools/dict/build_assets_md.py after',
        'changing the dictionaries.',
        '',
        '## Icons referenced but not shipped (%d)' % len(missing),
        '',
    ]
    if missing:
        lines.append('```')
        for icon in sorted(missing):
            lines.append('%s  (%s)' % (icon, ', '.join(missing[icon][:4])))
        lines.append('```')
    else:
        lines.append('None.')
    lines += [
        '',
        '## Hero portraits (%d asset names)' % len(portraits),
        '',
        'src/art.js still carries 16 inline portraits whose hero mapping was never verified. The',
        'authoritative asset names come from the icon field of src/dict/heroes.js:',
        '',
        '```',
    ]
    lines += portraits
    lines += ['```', '']

    path = os.path.join(ROOT, 'docs', 'ASSETS-NEEDED.md')
    open(path, 'w', encoding='utf-8').write('\n'.join(lines))
    print('wrote %s (missing icons %d, hero portraits %d)' % (
        os.path.relpath(path, ROOT), len(missing), len(portraits)))


if __name__ == '__main__':
    main()
