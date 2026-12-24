"""Verify the frozen public configuration for Murphy's EW30 follow-ups. No battle or outcome input."""
import argparse, hashlib, importlib.util, io, json, sys, zipfile
from pathlib import Path
from unittest.mock import patch
sys.dont_write_bytecode=True
sp=importlib.util.spec_from_file_location('gold17_source',Path(__file__).with_name('gold17-ew-carry-audit.py'))
g=importlib.util.module_from_spec(sp);sp.loader.exec_module(g)
def validate(archive,local):
    def require(ok,label):
        if not ok: raise ValueError(label)
    sha=lambda b:hashlib.sha256(b).hexdigest()
    require(sha(archive.read_bytes())==g.ARCHIVE,'archive digest')
    loc=local.read_bytes();require(sha(loc)==g.LOCALE,'English locale digest');en=json.loads(loc)
    with zipfile.ZipFile(archive) as z:
        def table(n):
            data=z.read('tables_lua/'+n+'.lua');require(sha(data)==g.TABLES[n],n)
            with patch('builtins.open',return_value=io.StringIO(data.decode())): return g.load_table(n)
        w,s,e,b=[table(n) for n in ('lw_hero_unique_weapon','lw_hero_skill','lw_hero_skill_effect_pvp','lw_buff')]
    def ew(level):return g.row(w,50006000+level)
    c,n,p=(g.row(s,i) for i in [500663,500662,500655]);fc,fn,fp=(g.row(e,i) for i in [5006630,5006620,5006550])
    require(all((500663 in map(int,ew(l)['skillist'].split(';')))==(l==30) for l in range(1,31)),'carry stage')
    require(ew(30)['skill_change']=={500660:500662,500661:500663},'separate exact replacements')
    require(c['triggerType']==6 and int(c['pvp_triggerType'])==6 and c['triggerParam']=='500650' and not c.get('pvp_triggerParam'),'tactic parent')
    require(n['triggerType']==6 and int(n['pvp_triggerType'])==8 and n['triggerParam']=='500640','normal is not the same trigger')
    require(int(p['group'])==500650 and int(p['star'])==5 and int(p['actionType'])==2,'friendly five-star parent')
    require(list(c['effect_pvp'].values())==[5006630] and list(n['effect_pvp'].values())==[5006620] and list(p['effect_pvp'].values())==[5006550],'effect ownership')
    require(fc['target_type']=={1:4} and fc['pvp_actionType']==2 and int(fc['pvp_pos_condition'])==9 and int(fc['pvp_pos_num'])==3 and int(fc['pvp_other_condition'])==0 and fc['pvp_buff_ID']=='500641','tactic child selector/marker')
    require(fn['target_type']=={1:4} and int(fn['pvp_pos_condition'])==0 and int(fn['pvp_other_condition'])==2 and fn['pvp_buff_ID']=='500641','normal child selector')
    require(fp['pvp_buff_ID']=='500615' and g.row(b,500615)['para']=='76051;0.2;0.003','separate numeric parent grant')
    mark=g.row(b,500641);require(mark['para']=='1;0.75' and mark['max_level']==3 and mark['buff_time']=={1:-1,2:0},'charge metadata')
    require('3 random units' in en[str(p['desc'])] and '75%' in en[str(c['desc'])],'English descriptions')
    return {'version':'1.0.328','archive':g.ARCHIVE,'english':g.LOCALE,'EW30':{'500660':500662,'500661':500663},'fiveStarTactic':500655,
      'tacticSupplement':{'id':500663,'triggers':[6,6],'parentGroup':500650,'pvpEffect':5006630,'ownTeam':4,'positionCode':9,'count':3,'otherCondition':0,'marker':500641,'buffProjectile':fc['pvp_buff_bullet']},
      'normalSupplementExcluded':{'id':500662,'triggers':[6,8],'parentGroup':500640,'otherCondition':2},'parentGrant':{'marker':500615,'property':76051},
      'unchangedUnpaidCharge':{'marker':500641,'parameters':mark['para'],'maxLayers':mark['max_level']},'battleVerified':False}
if __name__=='__main__':
    a=argparse.ArgumentParser(description=__doc__);a.add_argument('--archive',required=True,type=Path);a.add_argument('--locale',required=True,type=Path);x=a.parse_args();print(json.dumps(validate(x.archive,x.locale),sort_keys=True))
