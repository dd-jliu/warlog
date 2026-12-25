"""Reproduce the pinned source-only EW30 break conversion and speed-writer exclusion set."""
import argparse, hashlib, importlib.util, io, json, re, sys, zipfile
from pathlib import Path
from unittest.mock import patch
sys.dont_write_bytecode=True
sp=importlib.util.spec_from_file_location('gold17_source',Path(__file__).with_name('gold17-ew-carry-audit.py'))
g=importlib.util.module_from_spec(sp);sp.loader.exec_module(g)
def validate(archive,local):
    sha=lambda b:hashlib.sha256(b).hexdigest()
    g.check(sha(archive.read_bytes())==g.ARCHIVE,'archive digest')
    loc=local.read_bytes();g.check(sha(loc)==g.LOCALE,'English locale digest');en=json.loads(loc)
    with zipfile.ZipFile(archive) as z:
        def table(n):
            data=z.read('tables_lua/'+n+'.lua');g.check(sha(data)==g.TABLES[n],n)
            with patch('builtins.open',return_value=io.StringIO(data.decode())): return g.load_table(n)
        w,s,e,b=[table(n) for n in ('lw_hero_unique_weapon','lw_hero_skill','lw_hero_skill_effect_pvp','lw_buff')]
    for marker,ms,conversion in [(502120,8000,0),(502121,3000,0),(502122,8000,502124),(502123,3000,502124)]:
        row=g.row(b,marker)
        g.check(row['type']==9 and row['buff_time']=={1:ms,2:0} and row['remove_convert']==conversion,'shield '+str(marker))
    speed=g.row(b,502124)
    g.check(speed['type']==1 and speed['sub_type']==1 and speed['para']=='75650;0.06;0' and
        speed['buff_time']=={1:5000,2:0} and speed['additive_type']==2 and speed['max_level']==3 and
        speed['group']==502124,'single speed-source semantics')
    for skill,effect,marker in [(502155,5021550,502120),(502165,5021650,502122),(502180,5021451,502121),(502190,5021452,502123)]:
        row=g.row(s,skill)
        g.check(effect in row['effect_pvp'].values(),'source effect '+str(skill))
        g.check(str(marker) in str(g.row(e,effect)['pvp_buff_ID']).split('|'),'exact source marker '+str(skill))
    normal=g.row(s,502145)
    g.check(normal['is_normal_attack']=='1' and normal['pre_cd']=='1000' and normal['attack_interval']=='1000','base normal')
    for skill in [502165,502190]:
        text=en.get(str(g.row(s,skill)['desc']),'')
        if skill==502190:g.check('shield released by Lucius breaks' in text and 'Attack Speed boost' in text and 'stacking up' in text,'holder on shield break')
    marks={id for id in b['data'] if re.search(r'(?:^|,)75650;', str(g.row(b,id).get('para') or ''))}
    raw=set(marks)
    while True:
        extra={id for id in b['data'] if g.row(b,id).get('remove_convert') in marks}
        if extra<=marks: break
        marks|=extra
    expected=[2,5,101,102,103,104,105,106,107,108,200,201,207,1001,1004,1007,1010,1026,1027,1044,2003,501332,501742,502124,810020,810021,810022,810023,810024,810025,810026,810220,810221,810222,810223,810224,810225,810226,502122,502123]
    g.check(marks==set(expected),'complete source direct/converted marker list: '+str(sorted(marks)))
    return {'version':'1.0.328','archive':g.ARCHIVE,'english':g.LOCALE,'earlierNonconvertingShields':[502120,502121],
        'conversionShields':[502122,502123],'marker':502124,'effect':75650,'magnitude':.06,'durationMs':5000,'maxLayers':3,
        'directSpeedMarkers':sorted(raw),'competingMarkers':sorted(marks),'normalBaseMs':1000,'observedGameTimingVerifiedByThisAudit':False}
if __name__=='__main__':
    a=argparse.ArgumentParser(description=__doc__);a.add_argument('--archive',required=True,type=Path);a.add_argument('--locale',required=True,type=Path);x=a.parse_args();print(json.dumps(validate(x.archive,x.locale),sort_keys=True))
