#!/usr/bin/env python3
"""Build src/dict/heroskills.js, the per-hero skill table, from the dumped hero tables.

Usage:
  python3 tools/dict/build_heroskills.py --hero dict/lw_hero.json --skill dict/lw_hero_skill.json

One entry per battle hero: what the hero row says about it, and every skill it owns, with the
fields that decide when a skill fires and what it is worth at a level. A skill belongs to the
hero whose id is its own prefix: 501545 is hero 50015's, because 501545 // 100 + 45000 = 50015.

Only the fields the table actually fills are written, so a skill with no trigger carries no
trigger key. The numbers a skill scales with its level are written as [base, growth]: the value
at level L is base + growth * (L - 1).
"""
import argparse
import ast
import json
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'src', 'dict', 'heroskills.js')

# The hero ids that own a 5xxxxx skill, worked out from the skill table rather than assumed.
HERO_OFFSET = 45000


def normalize(value):
    if isinstance(value, str) and value.startswith(("b'", 'b"')):
        return ast.literal_eval(value).decode('utf-8')
    return value


def load(path):
    """The dumped table, with its keys and its index read into plain names."""
    table = {normalize(k): v for k, v in json.loads(open(path, encoding='utf-8').read()).items()}
    columns = {normalize(k): (v[0] if isinstance(v, list) else v)
               for k, v in table['index'].items()}
    return table['data'], columns


def field(row, columns, name):
    """One cell, from a row that is either a list (1-based) or a dict keyed by position."""
    pos = columns.get(name)
    if not pos or row is None:
        return None
    if isinstance(row, dict):
        return normalize(row.get(str(pos), row.get(pos)))
    return normalize(row[pos - 1]) if len(row) >= pos else None


def number(value):
    if isinstance(value, bool):
        return None
    if isinstance(value, (int, float)):
        return value
    if isinstance(value, str):
        try:
            return float(value)
        except ValueError:
            return None
    return None


def set_if(out, key, value):
    """Write a key only when the table fills it; 0 and '' are the table's own empties."""
    if value is None or value == '' or value == 0 or value == '0':
        return
    out[key] = value


def triples(text):
    """'76050;0.14;0.001|76052;0.1' -> [[76050, 0.14, 0.001], [76052, 0.1, 0]]."""
    out = []
    if not text:
        return out
    for part in str(text).split('|'):
        bits = [number(b) for b in part.split(';')]
        if not bits or bits[0] is None:
            continue
        while len(bits) < 3:
            bits.append(None)
        out.append([bits[0], bits[1] if bits[1] is not None else 0, bits[2] if bits[2] is not None else 0])
    return out


def pairs(text):
    """'1,2.0868,0.0666|1,0.15' -> [[2.0868, 0.0666], [0.15, 0]]."""
    out = []
    if not text:
        return out
    for part in str(text).split('|'):
        bits = [number(b) for b in part.split(',')]
        if len(bits) < 2 or bits[1] is None:
            continue
        out.append([bits[1], bits[2] if len(bits) > 2 and bits[2] is not None else 0])
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--hero', required=True)
    ap.add_argument('--skill', required=True)
    args = ap.parse_args()

    hero_data, hero_cols = load(args.hero)
    skill_data, skill_cols = load(args.skill)

    skills = {}
    for sid, row in skill_data.items():
        sid = int(sid)
        skills[sid] = row

    # A skill whose id is the prefix of another is that skill's base: triggerParam names a base.
    group_of = {}
    for sid, row in skills.items():
        group_of[sid] = number(field(row, skill_cols, 'group'))

    heroes = {}
    for hid, row in hero_data.items():
        hid = int(hid)
        heroes[hid] = {
            'weapon': number(field(row, hero_cols, 'weapon')),
            'quality': number(field(row, hero_cols, 'quality')),
            'army': number(field(row, hero_cols, 'army_type')),
            'job': number(field(row, hero_cols, 'army_job')),
            'front': number(field(row, hero_cols, 'is_front')),
            'skills': [],
        }

    used = set()
    for sid in sorted(skills):
        row = skills[sid]
        if number(field(row, skill_cols, 'skill_cat')) != 0:
            continue
        prefix = sid // 100
        hid = prefix + HERO_OFFSET
        if hid not in heroes or not (500000 <= sid < 600000):
            continue
        used.add(sid)
        e = {'id': sid}
        set_if(e, 'g', number(field(row, skill_cols, 'group')))
        set_if(e, 's', number(field(row, skill_cols, 'star')))
        set_if(e, 'ml', number(field(row, skill_cols, 'maxLevel')))
        set_if(e, 'nr', number(field(row, skill_cols, 'need_rank')))
        set_if(e, 'tt', number(field(row, skill_cols, 'triggerType')))
        tp = number(field(row, skill_cols, 'triggerParam'))
        set_if(e, 'tp', tp)
        # The base a triggerParam names is rarely a skill the hero carries; its group is what matches.
        if tp is not None and tp in group_of and group_of[tp] is not None:
            e['tg'] = int(group_of[tp])
        set_if(e, 'at', number(field(row, skill_cols, 'actionType')))
        set_if(e, 'ap', field(row, skill_cols, 'actionParam'))
        set_if(e, 'apt', number(field(row, skill_cols, 'apType')))
        set_if(e, 'iv', number(field(row, skill_cols, 'attack_interval')))
        set_if(e, 'cd', number(field(row, skill_cols, 'pre_cd')))
        set_if(e, 'na', number(field(row, skill_cols, 'is_normal_attack')))
        set_if(e, 'dr', number(field(row, skill_cols, 'damage_ratio')))
        set_if(e, 'rg', number(field(row, skill_cols, 'attack_range')))
        set_if(e, 'ty', number(field(row, skill_cols, 'target_type')))
        set_if(e, 'pr', number(field(row, skill_cols, 'priority')))
        set_if(e, 'fc', number(field(row, skill_cols, 'is_focus')))
        set_if(e, 'dt', number(field(row, skill_cols, 'display_type')))
        set_if(e, 'bf', field(row, skill_cols, 'buff'))
        set_if(e, 'pc', field(row, skill_cols, 'pos_condition'))
        set_if(e, 'pn', field(row, skill_cols, 'pos_num'))
        set_if(e, 'tc', field(row, skill_cols, 'troop_condition'))
        set_if(e, 'oc', field(row, skill_cols, 'other_condition'))
        set_if(e, 'op', field(row, skill_cols, 'other_condition_para'))
        set_if(e, 'bc', field(row, skill_cols, 'buff_condition'))
        set_if(e, 'bp', field(row, skill_cols, 'buff_param'))
        set_if(e, 'cc', number(field(row, skill_cols, 'cast_count')))
        set_if(e, 'ci', number(field(row, skill_cols, 'cast_interval')))
        set_if(e, 'pv', number(field(row, skill_cols, 'pvp_triggerType')))
        pp = triples(field(row, skill_cols, 'property'))
        if pp:
            e['pp'] = pp
        ob = field(row, skill_cols, 'property_out_of_battle')
        set_if(e, 'ob', ob)
        dp = pairs(field(row, skill_cols, 'desc_para'))
        if dp:
            e['dp'] = dp
        heroes[hid]['skills'].append(e)

    table = {str(hid): h for hid, h in sorted(heroes.items()) if h['skills']}

    with open(OUT, 'w', encoding='utf-8') as f:
        f.write('// Generated by tools/dict/build_heroskills.py from the hero and hero-skill tables. '
                'Do not edit by hand.\n')
        f.write('// One entry per battle hero, keyed by hero id, with every skill it owns.\n')
        f.write('// Skill keys: id, g group, s star, ml maxLevel, nr need_rank, tt triggerType, tp triggerParam,\n')
        f.write('// tg the group triggerParam names, at actionType, ap actionParam, apt apType, iv attack_interval,\n')
        f.write('// cd pre_cd, na is_normal_attack, dr damage_ratio, rg attack_range, ty target_type, pr priority,\n')
        f.write('// fc is_focus, dt display_type, bf buff, pc pos_condition, pn pos_num, tc troop_condition,\n')
        f.write('// oc other_condition, op other_condition_para, bc buff_condition, bp buff_param, cc cast_count,\n')
        f.write('// ci cast_interval, pv pvp_triggerType, ob property_out_of_battle.\n')
        f.write('// pp is the in-battle property and dp the description parameters, both as [base, growth] pairs:\n')
        f.write('// the value at level L is base + growth * (L - 1).\n')
        f.write('export const heroSkills = ' + json.dumps(table, separators=(',', ':')) + '\n')

    count = sum(len(h['skills']) for h in table.values())
    print('wrote %s (%d heroes, %d skills, %.1f KB)' % (
        os.path.relpath(OUT, ROOT), len(table), count, os.path.getsize(OUT) / 1024))


if __name__ == '__main__':
    main()
