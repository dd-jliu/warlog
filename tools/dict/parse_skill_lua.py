#!/usr/bin/env python3
"""Map every hero skill id to its icon sprite from the decompiled Lua table.

The JSON dump of lw_hero_skill loses the table's own vExt pool, and the icon
column is only an index into that pool, so an index taken from one table version
does not point at the same sprite in another one. The Lua file still carries the
pool, so this script resolves each skill id to the sprite file name directly and
the mapping stays valid across table versions.

Usage:
  python3 tools/dict/parse_skill_lua.py <lw_hero_skill.lua> tools/dict/skill-sprites.json
"""
import ast
import json
import os
import re
import sys

ASSIGN = re.compile(r'^(L\d+_1)\s*=\s*(.*)$')
INDEX_NUMBER = re.compile(r'^(L\d+_1)\[(\d+)\]\s*=\s*(.+)$')
INDEX_VARIABLE = re.compile(r'^(L\d+_1)\[(L\d+_1)\]\s*=\s*(.+)$')
FIELD = re.compile(r'^(L\d+_1)\.([A-Za-z_]+)\s*=\s*(.+)$')
ICON_COLUMN = 6


def value(token, env):
    """Evaluate one right-hand side: a literal, an empty table or a variable."""
    token = token.strip()
    if token == '{}':
        return {}
    if token in ('true', 'false'):
        return token == 'true'
    if token == 'nil':
        return None
    if token.startswith('L'):
        return env.get(token)
    if token[:1] in '"\'':
        try:
            return ast.literal_eval(token)
        except (ValueError, SyntaxError):
            return token.strip('"\'')
    try:
        return int(token)
    except ValueError:
        try:
            return float(token)
        except ValueError:
            return token


def load_table(path):
    """Replay the decompiled chunk and return its root table."""
    env = {}
    with open(path, encoding='utf-8', errors='replace') as handle:
        for line in handle:
            line = line.strip()
            if not line or line.startswith('local ') or line.startswith('return'):
                continue
            match = FIELD.match(line)
            if match:
                target = env.setdefault(match.group(1), {})
                if isinstance(target, dict):
                    target[match.group(2)] = value(match.group(3), env)
                continue
            match = INDEX_NUMBER.match(line)
            if match:
                env.setdefault(match.group(1), {})[int(match.group(2))] = value(match.group(3), env)
                continue
            match = INDEX_VARIABLE.match(line)
            if match:
                env.setdefault(match.group(1), {})[env.get(match.group(2))] = value(match.group(3), env)
                continue
            match = ASSIGN.match(line)
            if match:
                env[match.group(1)] = value(match.group(2), env)
    return env['L0_1']


def main():
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    source, out = sys.argv[1], sys.argv[2]
    root = load_table(source)
    data = root.get('data') or {}
    pool = root.get('vExt') or {}
    sprites = {index: path for index, path in pool.items()
               if isinstance(path, str) and '.png' in path}

    mapping = {}
    for skill_id, row in data.items():
        if not isinstance(row, dict):
            continue
        icon = row.get(ICON_COLUMN)
        if isinstance(icon, int) and icon in sprites:
            mapping[str(skill_id)] = os.path.basename(sprites[icon])[:-4]

    with open(out, 'w', encoding='utf-8') as handle:
        json.dump(mapping, handle, ensure_ascii=False, indent=0, sort_keys=True)
        handle.write('\n')
    print('wrote %s (%d skills, %d sprites)' % (out, len(mapping), len(sprites)))


if __name__ == '__main__':
    main()
