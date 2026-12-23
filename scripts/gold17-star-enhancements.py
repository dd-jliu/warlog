#!/usr/bin/env python3
"""Offline Gold17 source census. No reports, Fit, simulator, network or file writes."""
import argparse
import csv
from collections import Counter, defaultdict
from decimal import Decimal
import importlib.util
import io
import json
from pathlib import Path
import re
import sys
import zipfile
from unittest.mock import patch

sys.dont_write_bytecode = True
HERE = Path(__file__).resolve().parent
S = importlib.util.spec_from_file_location('carry_source', HERE / 'gold17-ew-carry-audit.py')
source = importlib.util.module_from_spec(S)
S.loader.exec_module(source)
ZH_HASH = '81e8eb73e59719b50fe8679e9165c072ee661e58a7ca4bd9221a907a45477b1b'


def require(ok, label):
    if not ok:
        raise ValueError(label)


def localization(path, expected):
    b = path.read_bytes()
    require(source.digest(b) == expected, 'Unexpected locale: ' + path.name)
    return json.loads(b)


def render(values, key, params):
    s = str(key)
    if not key or not values.get(s):
        return None
    t = re.sub(r'<[^>]+>', '', values[s])
    missing = lambda m: str(params.get(int(m.group(1)) + 1, m.group()))
    t = re.sub(r'\{(\d+)\}', missing, t)
    require(not re.search(r'\{\d+\}', t), 'unbound parameter: ' + key)
    return t


def census(archive, en_path, zh_path=None):
    require(source.digest(archive.read_bytes()) == source.ARCHIVE, 'Unexpected archive')
    locales = {'en': localization(en_path, source.LOCALE)}
    if zh_path:
        locales['zh'] = localization(zh_path, ZH_HASH)
    tables = {}
    with zipfile.ZipFile(archive) as z:
        for t in ('lw_hero', 'lw_hero_unique_weapon', 'lw_hero_skill', 'lw_hero_skill_effect_pvp'):
            raw = z.read('tables_lua/' + t + '.lua')
            require(source.digest(raw) == source.TABLES[t], 'Unexpected table: ' + t)
            with patch('builtins.open', return_value=io.StringIO(raw.decode())):
                tables[t] = source.load_table(t)
    h, ew, skills, ps = tables.values()
    row = source.row
    corpus = defaultdict(list)
    for exact in sorted(skills['data']):
        owner = 50000 + (exact - 500000) // 100
        if owner in source.IDS:
            r = row(skills, exact)
            corpus[(owner, r['group'])].append(r)
    require(sum(map(len, corpus.values())) == 718 and len(corpus) == 168, 'Gold17 scope')
    counts = Counter()
    groups = []
    summary = {}
    for (owner, group), variants in sorted(corpus.items()):
        r = variants[0]
        hero = locales['en'][str(row(h, owner)['first_name'])]
        base = group in row(h, owner)['skills'].values()
        stages = []
        for lv in (1, 10, 20, 30):
            wr = row(ew, owner * 1000 + lv)
            if wr and group in map(int, wr['skillist'].split(';')):
                stages.append(lv)
        st = {v['star']: v for v in variants}
        cap = r['maxStar']
        require(len(st) == len(variants) and all(v['maxStar'] == cap and v['enhance_desc_pre'] == r['enhance_desc_pre'] for v in variants), 'inconsistent source family')
        counts['exactRows'] += len(variants)
        counts['families'] += 1
        counts['nonRankable' if not cap else 'rankable'] += 1
        if not cap:
            category = 'single-with-preview-not-five-unlocks' if r['enhance_desc_pre'] else 'multiple-rows-not-five-unlocks' if len(st) == 6 else 'fixed-or-internal'
            counts[category] += 1
        else:
            require(cap == 5 and set(st) == set(range(6)) and (base or stages), 'unexpected rankable track')
            category = 'base-rankable' if base else 'ew-rankable'
            counts[category] += 1
        c = summary.setdefault(hero, Counter())
        c['families'] += 1
        c['exactRows'] += len(variants)
        c['rankableFamilies'] += bool(cap)
        descriptions = []
        if cap or r['enhance_desc_pre']:
            for star in range(1, 6):
                v = st.get(star, {})
                preview = r['enhance_desc_pre'].get(star)
                key = v.get('level_up_desc')
                params = v.get('level_up_desc_param') or {}
                words, routes = {}, {}
                for lang, locale in locales.items():
                    a = render(locale, preview, {})
                    b = render(locale, key, params)
                    words[lang] = a or b
                    routes[lang] = 'both' if a and b else 'preview' if a else 'row' if b else 'none'
                if cap:
                    counts['en-' + routes['en']] += 1
                    counts[category + '-englishLines'] += bool(words['en'])
                    c['englishLines'] += bool(words['en'])
                    c['expectedSlots'] += 1
                descriptions.append({'star': star, 'exactId': v.get('id'), 'previewKey': preview, 'rowKey': key,
                                     'rowParams': params, 'resolution': routes, 'text': words})
        groups.append({'hero': hero, 'owner': owner, 'family': group, 'nameKey': r['name'],
                       'enName': render(locales['en'], r['name'], {}), 'category': category,
                       'maxStar': cap, 'orderedEWCheckpoints': stages, 'upgrades': descriptions,
                       'definitions': [{'id': v['id'], 'star': v['star'], 'maxSkillLevel': v['maxLevel'],
                                        'descriptionParameters': v['desc_para'], 'starRatio': v['damage_ratio'],
                                        'bulletRates': v['bullet_damage_rate'], 'PvPEffectIDs': source.values(v['effect_pvp']),
                                        'property': v['property'], 'outsideBattleProperty': v['property_out_of_battle']}
                                       for v in variants]})
    assert_scope = {'exactRows': 718, 'families': 168, 'rankable': 91, 'nonRankable': 77,
                    'base-rankable': 51, 'base-rankable-englishLines': 255, 'ew-rankable': 40,
                    'ew-rankable-englishLines': 195, 'en-both': 3, 'en-preview': 165, 'en-row': 282,
                    'en-none': 5, 'single-with-preview-not-five-unlocks': 3,
                    'multiple-rows-not-five-unlocks': 19, 'fixed-or-internal': 55}
    require(counts == assert_scope and len(summary) == 17, 'coverage differs from pinned inputs')
    holes = [(g['family'], s['star']) for g in groups if g['maxStar'] for s in g['upgrades'] if not s['text']['en']]
    require(holes == [(501770, n) for n in range(1, 6)], 'rank text exceptions changed')
    if 'zh' in locales:
        require(all(bool(s['text']['zh']) == bool(s['text']['en']) for g in groups if g['maxStar'] for s in g['upgrades']), 'locale coverage mismatch')
    # Distinguish DVA progression fields from an actual change in combat data.
    order_only = {'id', 'star', 'need_rank', 'enhance_fragment', 'maxLevel', 'effect_pvp'}
    dva = [row(skills, i) for i in range(501770, 501776)]
    require(all({k:v for k,v in x.items() if k not in order_only} == {k:v for k,v in dva[0].items() if k not in order_only} for x in dva), 'DVA parent combat variation')
    children = [row(ps, source.values(x['effect_pvp'])[0]) for x in dva]
    require(all(len(x['effect_pvp']) == 1 for x in dva) and all(x and {k:v for k,v in x.items() if k != 'id'} == {k:v for k,v in children[0].items() if k != 'id'} for x in children), 'DVA child combat variation')
    # At five stars Swift's display already includes 2.2, both constant and slope; no Fit claim.
    f = row(skills, 501555)
    a, b = [Decimal(v) for v in f['bullet_damage_rate'][2].split(';')]
    _, c, d = f['desc_para'].split(',')
    ratio = Decimal(str(f['damage_ratio']))
    require((a*ratio,b*ratio)==(Decimal(c),Decimal(d)) and (a+b*40)*ratio==Decimal('9.0354'), 'Swift Lv40 equivalence')
    return {'version': '1.0.328', 'archiveSha256': source.ARCHIVE, 'enSha256': source.LOCALE,
            'zhSha256': ZH_HASH if zh_path else None, 'counts': counts, 'heroes': summary, 'groups': groups}


def main():
    p = argparse.ArgumentParser(description=__doc__)
    for name in ('archive','en'):
        p.add_argument('--' + name, type=Path, required=True)
    p.add_argument('--zh', type=Path)
    p.add_argument('--format', choices=['summary','json','csv'], default='summary')
    a = p.parse_args()
    result = census(a.archive,a.en,a.zh)
    if a.format == 'csv':
        w=csv.writer(sys.stdout)
        w.writerow(['hero','family','name','track','star','exact_skill_id','preview_key','row_template_key','english','chinese'])
        for g in result['groups']:
            if not g['maxStar']:
                continue
            for s in g['upgrades']:
                w.writerow([g['hero'],g['family'],g['enName'],g['category'],s['star'],s['exactId'],s['previewKey'],s['rowKey'],s['text']['en'],s['text'].get('zh')])
    else:
        if a.format == 'summary':
            result.pop('groups')
        print(json.dumps(result,sort_keys=True,ensure_ascii=False,indent=2))


if __name__ == '__main__':
    main()
