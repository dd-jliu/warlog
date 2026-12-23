#!/usr/bin/env python3
"""Check only pinned game skill/marker tables and the two local UI dictionaries (no reports)."""
import argparse
import hashlib
import io
import json
from pathlib import Path
import re
import runpy
import sys
import zipfile
from unittest.mock import patch

sys.dont_write_bytecode = True
audit = runpy.run_path(str(Path(__file__).with_name('gold17-ew-carry-audit.py')))
p = argparse.ArgumentParser(description=__doc__)
for name in ('archive','en','zh'):
    p.add_argument(name, type=Path)
args = p.parse_args()
def same(actual, expected, what):
    if actual != expected:
        raise ValueError(f'{what}: source mismatch')
same(hashlib.sha256(args.archive.read_bytes()).hexdigest(), audit['ARCHIVE'], 'archive')
with zipfile.ZipFile(args.archive) as z:
    def get(table, key):
        blob = z.read('tables_lua/' + table + '.lua')
        same(hashlib.sha256(blob).hexdigest(), audit['TABLES'][table], table)
        with patch('builtins.open', return_value=io.StringIO(blob.decode())):
            return audit['row'](audit['load_table'](table), key)
    parent = get('lw_hero_skill',501555)
    child = get('lw_hero_skill',501562)
    effect = get('lw_hero_skill_effect_pvp',5015620)
    marker = get('lw_buff',501521)
same((parent['star'],parent['group']), (5,501550), 'parent')
same((child['group'],child['triggerType'],child['triggerParam'],child['pvp_triggerType']), (501562,6,'501550','6'), 'trigger')
same((effect['target_type'],effect['pvp_actionType'],effect['pvp_pos_num'],effect['pvp_buff_ID']), ({1:3,2:3},2,'1|1','501515|501521'), 'self writers')
same((marker['type'],marker['group'],marker['para'],marker['buff_time'],marker['max_level']), (1,501521,'76050;0.05;0',{1:-1,2:0},1), 'marker')
for path, digest, phrase in ((args.en,audit['LOCALE'],'5%'),(args.zh,'81e8eb73e59719b50fe8679e9165c072ee661e58a7ca4bd9221a907a45477b1b','降低自身受到的所有伤害5%')):
    blob = path.read_bytes()
    same(hashlib.sha256(blob).hexdigest(),digest,'UI dictionary')
    labels = json.loads(blob)
    for key in ('hero_equip_desc_501550','hero_equip_skill_desc_501550'):
        # The two English locale entries differ grammatically, not in ownership or magnitude.
        text = re.sub('<[^>]*>','',labels[key])
        same(phrase in text,True,key)
        if path == args.en:
            same(all(term in text for term in ('reduce all damage','this hero','5%')),True,key)
print(json.dumps({'source':'1.0.328','parent':501555,'self_state':501562,'marker':501521,'property':76050,
                  'amount':0.05,'raw_duration':[-1,0],'max_level':1,'bilingual_tooltips':4,'reports_read':0},sort_keys=True))
