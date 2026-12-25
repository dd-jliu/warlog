"""Verify the frozen public configuration for Murphy's ordinary base barrier."""
import argparse, importlib.util, io, json, re, sys, zipfile
from pathlib import Path
from unittest.mock import patch
sys.dont_write_bytecode=True
sp=importlib.util.spec_from_file_location('gold17_source',Path(__file__).with_name('gold17-ew-carry-audit.py'))
g=importlib.util.module_from_spec(sp);sp.loader.exec_module(g)
def validate(archive,locale):
    g.check(g.digest(archive.read_bytes())==g.ARCHIVE,'archive digest')
    raw=locale.read_bytes();g.check(g.digest(raw)==g.LOCALE,'locale digest');en=json.loads(raw)
    with zipfile.ZipFile(archive) as z:
        def table(n):
            data=z.read('tables_lua/'+n+'.lua');g.check(g.digest(data)==g.TABLES[n],n)
            with patch('builtins.open',return_value=io.StringIO(data.decode())): return g.load_table(n)
        h,w,s,e,b=[table(n) for n in ('lw_hero','lw_hero_unique_weapon','lw_hero_skill','lw_hero_skill_effect_pvp','lw_buff')]
    hero=g.row(h,50006)
    g.check(hero['skills']=={1:500600,2:500610,3:500620,4:500630},'base carry')
    g.check(hero['skills_unlock_lv']=={1:1,2:5,3:21,4:31} and hero['skills_unlock_rank']=={1:1,2:1,3:1,4:21} and hero['max_rank']==26,'unlock ranges')
    for lv in range(1,31):
        carries=set(map(int,g.row(w,50006000+lv)['skillist'].split(';')))
        g.check((500610 in carries)==(lv<10) and (500650 in carries)==(lv>=10),'replacement stage')
    result=[]
    for i,(cap,window) in enumerate(zip([1,1,5,10,20,30],[5000,6000,6000,7000,7000,8000])):
        sid=500610+i;r=g.row(s,sid);effect=g.row(e,sid*10);marker=g.row(b,sid)
        para='76051;'+('0.15' if i<2 else '0.2')+';0.003'
        g.check(r['group']==500610 and r['star']==i and int(r['need_rank'])==1+5*i and r['maxLevel']==cap,'base star')
        g.check(r['actionType']==2 and r['triggerType']==0 and not r['pvp_triggerType'] and int(r['pre_cd'])==10000 and int(r['attack_interval'])==10000,'nominal clock')
        g.check(r['effect_pvp']=={1:sid*10} and effect['pvp_actionType']==2 and effect['target_type']=={1:4} and int(effect['pvp_pos_condition'])==(5 if i<4 else 0) and effect['pvp_buff_ID']==str(sid),'grant')
        g.check(effect['pvp_cast_count']==1 and effect['pvp_bullet']==effect['pvp_buff_bullet']==effect['damage_delay']==0,'no projectile/delay')
        g.check(marker['para']==para and marker['buff_time']=={1:window,2:0} and marker['max_level']==1,'owned marker')
        result.append({'skill':sid,'effect':sid*10,'marker':sid,'star':i,'cap':cap,'windowMs':window,'property':para})
    expected=['Effect duration increased to 6s','+5% Physical Damage Reduction','Effect duration increased to 7s','Damage Reduction effect applies to the whole team','Effect duration increased to 8s']
    previews=g.row(s,500610)['enhance_desc_pre']
    g.check([en[str(previews[k])] for k in range(1,6)]==expected,'localized preview')
    g.check('Physical Damage Reduction' in en['1500610'],'base description')
    # Check the exact runtime allowlist against direct source rows and existing fitted owners.
    root=Path(__file__).resolve().parents[1]
    src=(root/'src/sim41-murphy-base-barrier.js').read_text().split('const physicalBySkill=new Map([',1)[1].split('])',1)[0]
    pairs=[tuple(map(int,m)) for m in re.findall(r'\[(\d+),(\d+)\]',src)]
    model=json.JSONDecoder().raw_decode((root/'src/dict/skillmodel.js').read_text().split('export const skillModel = ')[1])[0]
    g.check(len(pairs)==18 and len(set(pairs))==len(pairs),'exact scope')
    for sid,owner in pairs:
        row=g.row(s,sid);effect=g.row(e,sid*10)
        g.check(row.get('effect_pvp')=={1:sid*10} and row['actionType']==1 and effect['pvp_actionType']==1 and effect['pvp_damage_type']==0 and effect['pvp_cast_count']==1 and effect['pvp_buff_ID'] in (None,'0','',0),'physical '+str(sid))
        fitted=model[str(sid)]
        g.check(fitted['heroes']==[owner] and fitted['damageOverAttack']['median']>0,'exact fitted owner '+str(sid))
    return {'version':'1.0.328','archive':g.ARCHIVE,'locale':g.LOCALE,'base':result,'physicalSkillCount':len(pairs),'reportVerified':False}
if __name__=='__main__':
    a=argparse.ArgumentParser(description=__doc__);a.add_argument('--archive',required=True,type=Path);a.add_argument('--locale',required=True,type=Path);x=a.parse_args();print(json.dumps(validate(x.archive,x.locale),sort_keys=True))
