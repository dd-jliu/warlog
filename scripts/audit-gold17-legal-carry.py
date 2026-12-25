#!/usr/bin/env python3
"""Read pinned repo catalog and game tables only; preserve all 718 source IDs."""
import argparse, collections, hashlib, importlib.util, io, json, pathlib, sys, zipfile
from unittest.mock import patch
if not __debug__:
    raise RuntimeError('Run without -O: source integrity assertions must be active.')
sys.dont_write_bytecode=True
ROOT=pathlib.Path(__file__).resolve().parents[1]
BASE="8a79c161a9d1b8ed9271cb9a094271d0acc0a932"
def digest(b): return hashlib.sha256(b).hexdigest()
catalog=(ROOT/"docs/v41-alpha17/skill-gaps.json").read_bytes()
audit=(ROOT/"scripts/gold17-ew-carry-audit.py").read_bytes()
assert digest(catalog)=="369d9263022d215987f10e1773a2bb2689dc7e149e7c18de66102608b088c050", "catalog snapshot drift"
assert digest(audit)=="2689959f8fdd294d290e174e748903e2cbd56e7937a0dafa65cb71f505265f4c", "source helper drift"
spec=importlib.util.spec_from_file_location("g",ROOT/"scripts/gold17-ew-carry-audit.py")
g=importlib.util.module_from_spec(spec);spec.loader.exec_module(g)
ap=argparse.ArgumentParser(description=__doc__)
ap.add_argument("--archive",required=True,type=pathlib.Path)
ap.add_argument("--locale",required=True,type=pathlib.Path)
args=ap.parse_args();archive=args.archive;locale=args.locale
assert digest(archive.read_bytes())==g.ARCHIVE, "archive mismatch"
assert digest(locale.read_bytes())==g.LOCALE, "English locale mismatch"
T={}
with zipfile.ZipFile(archive) as z:
    for name,hsh in g.TABLES.items():
        raw=z.read('tables_lua/'+name+'.lua');assert digest(raw)==hsh
        with patch('builtins.open',return_value=io.StringIO(raw.decode())): T[name]=g.load_table(name)
H,W,S,PVP,B=(T[k] for k in g.TABLES)
loc=json.loads(locale.read_bytes()); data=json.loads(catalog)
assert len(data['groups'])==168
assert sum(len(x['variants']) for x in data['groups'])==718
rows=[];groups=[];perHero={}; roles=collections.Counter();stageRows=0
for hero in g.IDS:
    heroGroups=[x for x in data['groups'] if x['heroId']==hero]
    base=set(g.values(g.row(H,hero)['skills']))
    have=set(base);delta=set();retired=set();ewStages={};mismatch=set()
    stagesByGroup=collections.defaultdict(list)
    for ew in range(0,31):
        if ew:
            w=g.row(W,hero*1000+ew)
            if not w: continue
            stageRows+=1;assert w['hero']==hero and w['lv']==ew
            change=w['skill_change'];add=w['skill_add']
            for old,new in change.items():
                assert old in have
                retired.add(old);have.remove(old);have.add(new);delta.add(new)
            have.update(add);delta.update(add)
            ordered=set(map(int,w['skillist'].split(';')))
            assert have==ordered or hero==50007 and have-ordered=={500780} and ordered-have=={507780}
            mismatch.update(have^ordered)
            ewStages[ew]={'explicit':sorted(have),'ordered':sorted(ordered)}
            for G in have:stagesByGroup[G].append(ew)
        else:
            for G in base:stagesByGroup[G].append(0)
    cnt=collections.Counter();roleCounts=collections.Counter()
    for grp in heroGroups:
        G=grp['groupId'];compact=grp['variants']
        assert len({v['skillId'] for v in compact})==len(compact)
        raw=[g.row(S,v['skillId']) for v in compact]
        assert all(q['group']==G and q['id']==v['skillId'] and q['star']==v['compact'].get('s',0)
            and (int(q['need_rank']) if q['need_rank'] is not None else None)==v['compact'].get('nr')
            and q['maxLevel']==v['compact'].get('ml') for q,v in zip(raw,compact)),G
        role=('base-replaced' if G in retired else 'base-retained') if G in base else 'direct-EW' if G in delta else 'non-direct'
        exactStar=role=='direct-EW' and len(raw)==6 and [q['star'] for q in raw]==list(range(6)) and all(q['maxStar']==5 for q in raw) and [int(q['need_rank']) for q in raw]==[1,6,11,16,21,26]
        if role=='direct-EW' and len(raw)>1:
            assert exactStar or G in (501680,501780)
        gRows=[]
        for q,v in zip(raw,compact):
            sid=v['skillId'];reason=None
            if role=='non-direct':
                bucket='unknown-or-auxiliary'
                reason=('summon-dependent separate actor' if sid in (501964,501965) else 'no base/EW direct grant; activation owner unproven')
            elif role=='direct-EW' and (G in mismatch or G in (501680,501780)):
                bucket='unknown-or-auxiliary'
                reason='ordered EW list 507780 conflicts with explicit addition 500780' if G in mismatch else 'six maxStar=0/nr=1 Specialist definitions; exact carry resolver unproven'
            elif exactStar and q['star']<5:
                bucket='inactive-sub-five-star-EW'
                reason='explicit EW-only replacement/addition + exact ordinary rank variant below unlock tier'
            elif role=='direct-EW' and hero in g.DEFER:
                bucket='season-deferred-EW'
                reason='user S4-to-S5 server clarification; exclude only additional non-low-star EW definitions'
            else:
                bucket='residual-definition'
                reason='base family or direct EW role not ruled out by the two scope gates; not unique cast or runtime verification'
            row={'heroId':hero,'hero':grp['hero'],'groupId':G,'skillId':sid,'sourceRole':role,'sourceStar':q['star'],
                 'maxStar':q['maxStar'],'needRank':q['need_rank'],'maxLevel':q['maxLevel'],'actionType':q['actionType'],
                 'triggerType':q['triggerType'],'triggerParameter':q['triggerParam'],'pvpEffectIds':g.values(q['effect_pvp']),
                 'explicitStages':stagesByGroup[G],'bucket':bucket,'reason':reason}
            if sid in range(502720,502726):row['runtimeRoleCaution']='monster-only property, not PvP cast'
            elif G in base and grp["variants"][0]["names"].get("en")=="Super Sensing":
                row["runtimeRoleCaution"]="opening/passive, not extra scheduled cast"
            rows.append(row);gRows.append(row);cnt[bucket]+=1;roleCounts[role]+=1;roles[role]+=1
        groups.append({'hero':grp['hero'],'heroId':hero,'groupId':G,'role':role,'ids':[r['skillId'] for r in gRows],
                       'exactOrdinaryStarFamily':exactStar,'counts':dict(collections.Counter(r['bucket'] for r in gRows))})
    perHero[grp['hero']]={'baseGroupsReplaced':sorted(base&retired),'baseGroupsRetained':sorted(base-retired),'roles':dict(roleCounts),'buckets':dict(cnt),'ewDirectGroups':sorted(delta-base),'orderedMismatch':sorted(mismatch),'stageMilestones':{str(k):v for k,v in ewStages.items() if k in (1,10,20,30)}}
assert len({r['skillId'] for r in rows})==718
counts=collections.Counter(r['bucket'] for r in rows)
assert counts=={'inactive-sub-five-star-EW':200,'season-deferred-EW':17,'unknown-or-auxiliary':32,'residual-definition':469},counts
assert roles=={'base-replaced':186,'base-retained':222,'direct-EW':291,'non-direct':19},roles
assert sum(x['exactOrdinaryStarFamily'] for x in groups)==40 and stageRows==450
assert len([r for r in rows if r.get('runtimeRoleCaution')=='opening/passive, not extra scheduled cast'])==102
assert len([r for r in rows if r.get('runtimeRoleCaution')=='monster-only property, not PvP cast'])==6
special= [r['skillId'] for r in rows if r['reason'].startswith('six maxStar')]
assert len(special)==12
assert sum(r['bucket']=='inactive-sub-five-star-EW' and r['heroId'] in g.DEFER for r in rows)==40
# Unique exact source identifiers, all kept in the source inventory.
buckets={k:sorted(r["skillId"] for r in rows if r["bucket"]==k) for k in sorted(counts)}
unknown={str(r["skillId"]):r["reason"] for r in rows if r["bucket"]=="unknown-or-auxiliary"}
opening=sorted(r["skillId"] for r in rows if r.get("runtimeRoleCaution")=="opening/passive, not extra scheduled cast")
monster=sorted(r["skillId"] for r in rows if r.get("runtimeRoleCaution")=="monster-only property, not PvP cast")
assert set(opening+monster)<=set(buckets["residual-definition"])
assert not set(opening)&set(monster)
print(json.dumps({
 "schema":"warlog/gold17-legal-carry-census-v1",
 "source":{"sourceVersion":"1.0.328","catalogSnapshot":BASE,"catalogSha256":digest(catalog),"auditHelperSha256":digest(audit),
           "archiveSha256":g.ARCHIVE,"localeSha256":g.LOCALE,"tablesSha256":g.TABLES,
           "localeReleaseAssociationVerified":False},
 "scope":{"sourceDefinitions":718,"sourceGroups":168,"ordinaryStarEwFamilies":40,"ewStageRows":450,
          "seasonDeferral":{"userReportedS4ToS5HeroIds":sorted(g.DEFER),"alreadyInactiveSubFive":40},
          "currentServerVerified":False,"runtimeCoverage":False,"independentCastCount":False},
 "localeUnlockKeys":{k:loc[k] for k in ["hero_unique_weapon_tips1","activity_hero_change_unique_weapon_lock_tips","activity_hero_change_cofirm_unique_weapon_tips_2"]},
 "sourceRoleCounts":dict(roles),"bucketCounts":dict(counts),"bucketIds":buckets,
 "residualSubclasses":{"superSensingOpeningStat":opening,"monsterOnly":monster},
 "unknownOrAuxiliaryReasons":unknown,
 "groups":groups,"perHero":perHero
},indent=2,ensure_ascii=False))
