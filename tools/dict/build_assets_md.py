#!/usr/bin/env python3
"""Write docs/ASSETS-NEEDED.md: the asset names the dictionaries reference but the repo lacks.

Usage: python3 tools/dict/build_assets_md.py
"""
import json
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
DICT = os.path.join(ROOT, 'src', 'dict')

GORILLA_SKILL_ICONS = ['ljq_zhuzai_jineng_xingxing_%02d' % i for i in range(1, 6)]


def load(name):
    src = open(os.path.join(DICT, name + '.js'), encoding='utf-8').read()
    return json.loads(src[src.index('{'): src.rindex('}') + 1])


def main():
    icons = load('icons')
    heroes = load('heroes')
    portraits = load('portraits')

    missing = {}
    for name in ('equipment', 'chips', 'science'):
        for rid, entry in load(name).items():
            icon = entry.get('icon')
            if isinstance(icon, str) and icon not in icons:
                missing.setdefault(icon, []).append('%s %s' % (name, rid))

    wanted = sorted({v.get('icon') for v in heroes.values() if isinstance(v.get('icon'), str)})
    absent = [name for name in wanted if name not in portraits]

    lines = [
        '# Assets still needed',
        '',
        'Asset names the dictionaries reference but the repo does not ship yet. Icons live in',
        'assets/icons (inlined by src/dict/icons.js) and hero portraits in assets/portraits',
        '(inlined by src/dict/portraits.js). Rerun tools/dict/build_assets_md.py after changing',
        'the dictionaries.',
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
        '## Hero portraits referenced but not shipped (%d of %d)' % (len(absent), len(wanted)),
        '',
        'The asset names come from the icon field of src/dict/heroes.js. Awaken and unique',
        'variants fall back to the base portrait when their own file is absent.',
        '',
    ]
    if absent:
        lines.append('```')
        lines += absent
        lines.append('```')
    else:
        lines.append('None.')

    lines += [
        '',
        '## Gorilla skill icons',
        '',
        'The asset pack ships %d gorilla skill icons, mapped by skill slot:' % len(GORILLA_SKILL_ICONS),
        '',
        '```',
    ]
    lines += ['%s  %s' % (name, 'shipped' if name in portraits else 'missing') for name in GORILLA_SKILL_ICONS]
    lines += ['```', '']

    path = os.path.join(ROOT, 'docs', 'ASSETS-NEEDED.md')
    open(path, 'w', encoding='utf-8').write('\n'.join(lines))
    print('wrote %s (missing icons %d, missing portraits %d of %d)' % (
        os.path.relpath(path, ROOT), len(missing), len(absent), len(wanted)))


if __name__ == '__main__':
    main()
