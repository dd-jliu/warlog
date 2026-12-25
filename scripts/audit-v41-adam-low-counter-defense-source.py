#!/usr/bin/env python3
"""Read version-pinned Adam rows only; no reports, outcomes, writes, Fit or simulation."""
import argparse
import importlib.util
import io
import json
from pathlib import Path
import sys
import zipfile
from unittest.mock import patch

sys.dont_write_bytecode = True
S = importlib.util.spec_from_file_location('carry_source', Path(__file__).with_name('gold17-ew-carry-audit.py'))
source = importlib.util.module_from_spec(S)
S.loader.exec_module(source)
# This includes the previously assessed three-star control, separately from WL453's four ranks.
SPECS = [(0,1,1,'0.025',5000,'0.7'), (1,6,1,'0.04',6000,'0.7'),
         (2,11,5,'0.055',6000,'0.85'), (3,16,10,'0.07',7000,'0.85'),
         (4,21,20,'0.085',7000,'0.85')]


def audit(archive, locale):
    check = source.check
    check(source.digest(archive.read_bytes()) == source.ARCHIVE, 'archive hash mismatch')
    raw_locale = locale.read_bytes()
    check(source.digest(raw_locale) == source.LOCALE, 'locale hash mismatch')
    loc = json.loads(raw_locale)
    tables = {}
    with zipfile.ZipFile(archive) as z:
        for name in ('lw_hero_skill', 'lw_hero_skill_effect_pvp', 'lw_buff'):
            raw = z.read('tables_lua/' + name + '.lua')
            check(source.digest(raw) == source.TABLES[name], name + ' hash mismatch')
            with patch('builtins.open', return_value=io.StringIO(raw.decode())):
                tables[name] = source.load_table(name)
    skills, pvp, buffs = tables.values()
    out = []
    for star, rank, cap, base, window, counter_factor in SPECS:
        aid = 502210+star
        mid = aid+10
        skill = source.row(skills, aid)
        check((skill['star'], int(skill['need_rank']), skill['maxLevel'], source.values(skill['effect_pvp'])) ==
              (star,rank,cap,[aid*10]), 'skill identity')
        check(tuple(int(skill[k]) for k in ('actionType','attack_interval','pre_cd')) == (2,10000,10000), 'nominal source cadence')
        effect = source.row(pvp,aid*10)
        expanded = ([4,4], '1|1','1|1','0|2',f'{aid}|{mid}') if star < 4 else (
              [4,4,4,4], '7|7|1|1','3|3|1|1','0|2|0|0',f'{aid+20}|{mid}|{aid}|{mid}')
        check((source.values(effect['target_type']),effect['pvp_pos_condition'],effect['pvp_pos_num'],
              effect['pvp_troop_condition'],effect['pvp_buff_ID']) == expanded and effect['pvp_actionType']==2,
              'expanded PvP writer matrix')
        marker = source.row(buffs,mid)
        counter = source.row(buffs,aid)
        check((marker['type'],marker['sub_type'],marker['para'],source.values(marker['buff_time']),
          marker['additive_type'],marker['max_level'],marker['group']) ==
          (1,1,f'76050;{base};0.001',[window,60],1,1,502220),'numeric marker')
        check((counter['type'],counter['para'],source.values(counter['buff_time']),counter['additive_type'],
              counter['max_level'],counter['group']) == (8,f'{counter_factor};1000',[window,60],1,1,502210),'counter marker')
        if star == 4:
            ally=source.row(buffs,aid+20)
            check((ally['type'],ally['para'],source.values(ally['buff_time']),ally['group']) ==
               (8,f'{counter_factor};1000',[window,60],502230),'separate ally counter marker')
        # Do not assume the numeric property is the entire opening passive or that its
        # name makes every writer interchangeable. Enumerate source producers by exact ID.
        writers = []
        for eid in sorted(pvp['data']):
            r=source.row(pvp,eid)
            ids=str(r.get('pvp_buff_ID') or '').split('|')
            if str(mid) in ids:
                writers.append(eid)
        check(writers == ([aid*10,(aid+40)*10] if star<4 else [aid*10]), 'exact PvP writers')
        out.append({'firstMs':10000,'repeatMs':10000,'skillId':aid,'rankFloor':rank,'maxLevel':cap,'markerId':mid,
            'selfValueTuple':marker['para'],'durationTupleMs':source.values(marker['buff_time']),
            'pvpTargets':expanded,'counterMarkerId':aid,'counterTuple':counter['para'],
            'sourcePvPWriters':writers,'starEnhancement':loc.get(str(skill['level_up_desc'])),
            'starEnhancementParameters':skill['level_up_desc_param']})
    return {'version':'1.0.328','archiveSha256':source.ARCHIVE,'localeSha256':source.LOCALE,
            'tables':{k:source.TABLES[k] for k in tables},'reportVerified':False,
            'sourceRowsOnly':True,'rows':out}


if __name__ == '__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--archive',type=Path,required=True)
    p.add_argument('--en',type=Path,required=True)
    a=p.parse_args()
    print(json.dumps(audit(a.archive,a.en),sort_keys=True,indent=2))
