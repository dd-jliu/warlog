#!/usr/bin/env python3
"""Read pinned game tables/locale only; print a deterministic roster, never a battle simulation."""
import argparse
import hashlib
import io
import json
import re
import sys
import zipfile
from pathlib import Path
from unittest.mock import patch

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools/dict"))
from parse_skill_lua import load_table

ARCHIVE = 'f53659712df444fcf97f50e13ab9a6426bb3618ee258b37871f10e3a89e4486f'
LOCALE = 'cea34a24d1fd0e70c3e6cdf604181bc53aa55df39733169886cb37add2f9072d'
TABLES = {
    'lw_hero': 'aeeb35c7c215e10d6117e5979336876165acb92fb6b922a793e18cfcb2f59d05',
    'lw_hero_unique_weapon': 'edf10249df323a79e5d7619d2c0aade9a292057ffb63e5498a09d003cbfd20bc',
    'lw_hero_skill': '8dfe281cbd63960bd9635f9d1ffa76716a18c2ca90ce84076f4539d44f3152f5',
    'lw_hero_skill_effect_pvp': '5043a8953061a3d9b1c6f1121a9373af0a86a416cf963b36dfdbb4cf673d0a1a',
    'lw_buff': '9c52e9374da41f516d161c3c13b1e53b4af847938df9497eb8dc8b21869601d8',
}
IDS = [50006,50007,50008,50009,50010,50013,50014,50015,50016,50017,50018,50019,50020,50021,50022,50026,50027]
DEFER = {50010, 50014, 50020}
def check(ok, label):
    if not ok: raise ValueError(label)
def digest(b): return hashlib.sha256(b).hexdigest()
def values(m): return [v for k,v in sorted(m.items())]
def row(t, i):
    d=t['data'].get(i)
    if d is None: return {}
    return {key: t['vExt'].get(d.get(col[1])) if col.get(3) and d.get(col[1]) is not None else d.get(col[1])
            for key,col in t['index'].items()}
def build(archive, locale):
    check(digest(archive.read_bytes())==ARCHIVE, 'archive hash mismatch')
    b=locale.read_bytes()
    check(digest(b)==LOCALE, 'locale hash mismatch')
    loc=json.loads(b); tables={}
    with zipfile.ZipFile(archive) as z:
        for n,sha in TABLES.items():
            raw=z.read('tables_lua/'+n+'.lua')
            check(digest(raw)==sha, n+' hash mismatch')
            with patch('builtins.open',return_value=io.StringIO(raw.decode())):
                tables[n]=load_table(n)
    h,w,s,p,b=(tables[k] for k in TABLES)
    def label(g):
        r=row(s,g);key=str(r.get('name',''))
        val=loc.get(key)
        return re.sub('<[^>]*>','',val) if val else None
    heroes=[]
    for i in IDS:
        hr=row(h,i);base=values(hr['skills']);have=set(base);stages=[];levels=[];prev=None
        lvl=values(hr['skills_unlock_lv']);rank=values(hr['skills_unlock_rank'])
        check(lvl==[1,5,21,31] and rank==[1,1,1,21] and len(base)==4, 'base unlock '+str(i))
        for lv in range(1,31):
            wk=i*1000+lv;wr=row(w,wk)
            if not wr: continue
            check(wr['hero']==i and wr['lv']==lv,'EW owner/level')
            add=wr['skill_add'];change=wr['skill_change'];groups=[int(x) for x in wr['skillist'].split(';')]
            for old,new in change.items():
                check(old in have, 'delta does not replace a carried group');have.remove(old);have.add(new)
            have.update(add)
            missing=sorted(have-set(groups));extra=sorted(set(groups)-have)
            check((missing,extra)==(([500780],[507780]) if i==50007 else ([],[])), 'unexpected delta/list difference')
            labels=[label(g) for g in groups]
            out={'level':lv,'row':wk,'orderedSkillist':groups,'labels':labels,'change':change,'add':add,
                 'unmatchedDelta':missing,'unmatchedSkillist':extra,'skillLevelCap':wr['skill_level']}
            levels.append(out)
            if tuple(groups)!=prev: stages.append(out)
            prev=tuple(groups)
        check(len(levels)==(0 if i in [50026,50027] else 30),'EW levels')
        check([x['level'] for x in stages]==([] if not levels else [1,10,20,30]),'stage transitions')
        heroes.append({'id':i,'name':loc[str(hr['first_name'])],'base':base,'baseNames':[label(g) for g in base],
                       'baseUnlockLevel':lvl,'baseUnlockRank':rank,'deferredForUser':i in DEFER,'stages':stages,'levels':levels})
    swift=next(x for x in heroes if x['id']==50015)
    check(swift['levels'][-1]['orderedSkillist']==[501540,501550,501520,501530,501562,501560,501561],'Swift30')
    check(row(s,501540)['is_normal_attack']=='1' and row(s,501550)['is_normal_attack']=='0','Swift attack/tactic')
    check(row(s,501561)['name']==row(s,501562)['name'] and row(s,501561)['desc']==row(s,501562)['desc'],'Swift label')
    check(all(row(s,i)['triggerParam']=='501550' and row(s,i)['triggerType']==6 for i in [501561,501562]),'Swift link')
    check(row(p,5015610)['pvp_actionType']==1 and row(p,5015610)['pvp_other_condition_para']=='501520','Swift attack')
    check(row(s,501561)['bullet_damage_rate']=={1:'0;0',2:'8;0'},'Swift rate')
    check(row(p,5015620)['pvp_actionType']==2 and row(p,5015620)['pvp_buff_ID']=='501515|501521','Swift state')
    check(row(b,501515)['para']=='75151;0.1;0' and row(b,501521)['para']=='76050;0.05;0','Swift two states')
    check(row(s,507780)=={} and row(s,500780) and label(502091) is None,'unresolved sources')
    check(sum(len(h['levels']) for h in heroes)==450,'450 EW rows')
    return {'version':'1.0.328','archive':ARCHIVE,'locale':LOCALE,'tables':TABLES,'heroes':heroes}
def md(data):
    print("""# Gold17: which skills an exclusive weapon replaces or adds

A hero does **not** have a fixed ceiling of three gameplay skills plus Super Sensing. Exclusive-weapon (EW) levels can replace the normal attack, tactic or passive, add troop-type and tactics boosts, or add internal components with the same displayed name. A carried family is not necessarily a cast.

## How to read the census

All 17 base hero records list four groups. Their slot unlock **hero levels** are 1 / 5 / 21 / 31 and required **hero ranks** are 1 / 1 / 1 / 21. These are base-slot gates, not a four-record limit at EW30. The EW table contains 30 consecutive levels per regular Gold hero. Its ordered family list changes at EW1 / 10 / 20 / 30; levels in between retain the same list (not necessarily the same level cap or strength). Family IDs are not necessarily exact star-variant cast IDs. The serialized list can reorder skills; use explicit replacement mappings rather than assigning a canonical slot by array position.

Read `A→B` as a replacement in `skill_change`; `+X` as a supplemental entry in `skill_add`. The latter field's stored flag is preserved in the JSON export and is not interpreted here as a display or cast flag. At EW30, “IDs / labels” counts raw entries / distinct **resolved English labels**: not verified game UI rows for every hero, effects, schedules or coverage. “?” denotes unresolved entries. All counts include Super Sensing. The three EW tracks marked † are present in this client but deferred for the user's pre-S5 server, not blockers for its release. Base tracks are still in scope.

| Hero | Base family IDs | EW1 | EW10 | EW20 | EW30 | EW30 IDs / labels |
|---|---|---|---|---|---|---|""")
    for h in data['heroes']:
        stages=h['stages'];cells=[]
        for t in stages:
            cells.append(', '.join([str(k)+'→'+str(v) for k,v in t['change'].items()]+['+'+str(k) for k in t['add']]))
        if stages:
            final=stages[-1];known={x for x in final['labels'] if x is not None};unknown=final['labels'].count(None)
            count=f"{len(final['orderedSkillist'])} / {len(known)}"+(f" + {unknown}?" if unknown else '')
        else:cells=['—']*4;count='No EW row'
        print('| '+' | '.join([h['name']+(' †' if h['deferredForUser'] else ''),', '.join(map(str,h['base'])),*cells,count])+' |')
    print("""
## EW30 label cross-check

Parentheses list all IDs sharing that English label. A shared label is **not** proof that two components fire twice, are interchangeable, or are deduplicated by the game's UI. Unresolved IDs are never silently corrected. For promoted Gold Scarlett and Sarah the table below shows base skills only: their absence from this EW table does not prove they will never receive a weapon.
""")
    for h in data['heroes']:
        f=h['stages'][-1] if h['stages'] else {'orderedSkillist':h['base'],'labels':h['baseNames']}
        names={}
        for g,l in zip(f['orderedSkillist'], f['labels']):names.setdefault(l or 'unresolved English label',[]).append(str(g))
        print('- **'+h['name']+':** '+'; '.join(l+' ('+', '.join(gs)+')' for l,gs in names.items())+'.')
    print("""
## Swift: six player-facing labels, two different pursuit components

The player observed six labels at EW30. The source accounts for all six using seven listed groups. In `lw_hero_unique_weapon.lua`, rows `50015001` (line 5893), `50015010` (6244), `50015020` (6634), and `50015030` (7024) are the four transition rows:

| Player-facing label | Source and meaning |
|---|---|
| Targeted Strike II | EW1 replaces base 501500 with 501540 family (star variants 501540–545). The skill table marks it as the **normal attack**. Description selects the lowest remaining HP percentage. No extra ordinary attack is added alongside it. |
| Weakness Targeting II | EW10 replaces 501510 with 501550 family (501550–555). A tactic, not a second ordinary attack. PvP effect 5015500 declares three targets. |
| Precise Guidance | Retained base 501520 family: in-battle crit-rate property. A Burn marker with the same number is a separate entity. |
| Super Sensing | Retained base 501530 family: outside-battle properties, not another scheduled cast. |
| Missile Specialist | EW20 adds 501560, listing +7.5% HP, attack and defense. Do not separately reapply an opening property already present in imported combat stats. |
| Winning Pursuit | EW10 already adds self-state component 501562; EW30 **adds** attack component 501561 and retains 501562. Both share the exact same name **and** description key. The existence of the EW10 self-state is not evidence that the EW30 bonus attack is available early. |

Both pursuit rows point to trigger type 6 and parent group 501550. The attack row 501561 is action type 1, with an 8.0 coefficient in its source bullet-rate data; PvP child 5015610 names one target with condition 7 keyed to Burn 501520. The English text identifies the enemy with the most Burn stacks. In contrast, 501562 is action type 2: child 5015620 specifies two self entries, markers 501515 and 501521. Their source properties are 75151 +0.10 and 76050 +0.05, respectively. Do not turn the attack's shared name/description into a second 800% hit or use the common 90000-ms table interval as the parent's cadence. There is no live-battle validation here of tie-breaking, no-Burn behavior, proc order, actual grant/expiry or stacking.

**What the engine actually does at the audited revision:** a synthetic EW30 roster carrying both components produced a zero-hit state event (501562) and a one-hit attack (501561) at 9.090 and 18.180 seconds in both V4 and V4.1. In a separate deliberately incomplete fixture, both events still fired without the parent skill present. That is a timer proxy, not a verified trigger. EW10/20 fixtures carrying only 501562 produced the zero-hit state event, not the extra attack. These are isolated compiler/simulator observations, not live battle data.

**Runtime follow-up:** the existing [Swift queue](v41-alpha17/queue.md#swift--50015) separates two fitted 9.09-second approximations from the true parent condition. Check after each relevant model-owned parent event: EW9 has neither supplement; EW10/19 has the state only; EW20/29 also carries Specialist; EW30 carries the state and the attack. Prove trigger ordering, enemy Burn ownership/consumption and positive/abstention cases separately. Preserve V4 and avoid counting Specialist or Super Sensing twice. This is a source inventory, not a new simulation or percentage of complete skills.

## Boundaries that must not be papered over

- **Williams:** EW1 add explicitly names **500780**, but all 30 ordered EW lists spell **507780**. No `lw_hero_skill` row exists for 507780. Preserve both fields; do not silently alias them or schedule two attacks. A same-version authoritative correction, or an exact ordinary opening showing the added carry and independently attributable trigger, is needed before changing eligibility. Classifying fitted 500780 is distinct from canonically mapping 507780.
- **Schuyler:** 501861 has the English *Missile Specialist* label and description. Its PvP troop filter is 3, also used by DVA's *Aircraft Specialist*. Do not infer the eligible troop from the owner's type, English label, or numeric code alone. Check matched opening attributes on a mixed squad before attributing a grant. See [the aircraft target audit](V41-AIRCRAFT-ALL-SKILL-TARGETS.md).
- **Morrison:** the pinned English locale has no value for `hero_skil_equip_name_502091`. Preserve the source key or mark it unresolved. The user-confirmed current-season deferral also covers Fiona and Stetmann EW (not their base skills).
- **Different kinds of changes:** at EW1 Carlie replaces a passive (501920→501940), not her basic; Adam replaces both the normal and Spike Armor families. At EW30 Williams/Lucius/Fiona contain replacements rather than an obligatory new standalone attack. Two equal labels on Murphy, DVA, Marshall, McGregor, Tesla, Carlie, Adam or Swift cannot establish duplicate active casts.

## Reproduce

Run from the Warlog checkout with the pinned archive and locale already on disk. No game installation, live report, BIN, account data, network, Fit or database is required. The script reuses the repository's decompiled-Lua parser, verifies both inputs and five member digests, expands each table's own vExt pool, checks the explicit changes against every ordered list, and asserts the exact Swift parent, payload split and the Williams mismatch.

```sh
python3 scripts/gold17-ew-carry-audit.py --archive /path/to/LastWar_1.0.328_tables_lua.zip --locale /path/to/en.json --format markdown
python3 scripts/gold17-ew-carry-audit.py --archive /path/to/LastWar_1.0.328_tables_lua.zip --locale /path/to/en.json --format json
```

JSON includes all 450 stage-level rows with raw additions, replacements, ordered groups, labels, unresolved deltas and skill-level caps. The 17 heroes, 450 EW rows, 60 EW transitions and 718 exact definitions refer to **different denominators**. This document changes none of the runtime counts.
""")
    print('- Archive SHA-256: `'+data['archive']+'`')
    print('- English locale SHA-256: `'+data['locale']+'`')
    for n,h in data['tables'].items():print('- `tables_lua/'+n+'.lua` SHA-256: `'+h+'`')
if __name__=='__main__':
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--archive',type=Path,required=True)
    ap.add_argument('--locale',type=Path,required=True)
    ap.add_argument('--format',choices=['markdown','json'],default='markdown')
    args=ap.parse_args();d=build(args.archive,args.locale)
    if args.format=='json': print(json.dumps(d,ensure_ascii=False,indent=2))
    else: md(d)
