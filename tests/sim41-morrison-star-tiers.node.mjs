import test from 'node:test'
import assert from 'node:assert/strict'
import {heroSkills} from '../src/dict/heroskills.js'
import {skillOf} from '../src/skillmodel.js'
import {skillName} from '../src/dict/skillnames.js'
import {builtinModel4,loadoutOf,lineUp4,simulate4} from '../src/sim4.js'
import {simulate4WithEngine} from '../src/sim41.js'
import {isMorrisonLowStarReceipt,morrisonLowStarNotes,morrisonLowStarFactor,projectV41MorrisonLowStar,hasMorrisonFittedDamageModel} from '../src/sim41-morrison-low-star.js'
import {simulationScheduleStatus,v41MorrisonLowStarNotes} from '../src/sim41-basic-star-output.js'
import {simulationRulePresentation} from '../src/simulator-rule-notes.js'

const HERO=50020,FIVE=502015,FIVE_DR=2.2,FIVE_RATIO=1.0361,DONOR_CLOCK=9090,CLOCK=10000
const NORMAL=502000,EW_TACTIC=502050,EW_CHILD_10=502090,EW_CHILD_30=502091,CATALOG_CHILD=502099
const sourceRows=heroSkills[HERO].skills
const rowOf=id=>sourceRows.find(s=>s.id===id)
const TIERS={}
for(const id of [502010,502011,502012,502013,502014,502015]){
 const r=rowOf(id)
 TIERS[r.s??0]={rank:r.nr,parent:id,lv:r.ml,ml:r.ml,dr:r.dr}
}
const near=(a,b)=>Math.abs(a-b)<=1e-12
const model={...builtinModel4,buffs:1,shields:1,counter:0,defScale:0,scale:0,spread:0,seed:1397,cap:40}

// A synthetic selected roster, never a report: the projection reads only the
// selected hero's own declared rank, weapon level and carried rows.
const hero=(o={})=>{
 const t=o.tier??4
 return {id:HERO,unitType:1,hp:100_000_000,soldiers:100,gear:[],level:150,
  star:o.rank??TIERS[t].rank,weapon:o.weapon??0,
  effects:[{effectId:50015,value:10000}],
  skills:o.skills??[{skillId:NORMAL,slot:1,skillLv:30},{skillId:TIERS[t].parent,slot:2,skillLv:TIERS[t].lv}],
  ...(o.extra??{})}
}
const roster=h=>({heroes:[h]})
const unitOf=h=>lineUp4(roster(h))[0]
const project=(h,unit=unitOf(h),index=0)=>projectV41MorrisonLowStar(h,unit,index)
const foe=roster({id:50010,unitType:1,hp:100_000_000,soldiers:100,gear:[],level:150,star:26,weapon:0,
  effects:[{effectId:50015,value:10000}],skills:[{skillId:501005,slot:1,skillLv:30},{skillId:501015,slot:2,skillLv:30}]})
const run=(h,opts={})=>simulate4WithEngine(roster(h),foe,model,1,{engineVersion:'v4.1',trace:true,...opts})
const receiptOf=res=>res.engineExperiment?.applied?.find(t=>t.kind==='morrison-low-star-tactic')
const events=(res,skillId,side=0)=>res.trace.filter(e=>e.side===side&&e.heroId===HERO&&e.skillId===skillId)
const castDamage=(res,skillId)=>events(res,skillId)[0]?.hits?.[0]?.damage

test('declared dictionary rows give real base tactic tiers; 502015 is the fitted donor and 502050 the weapon replacement',()=>{
 assert.equal(rowOf(FIVE).dr,FIVE_DR)
 assert.deepEqual(Object.keys(TIERS).map(Number).sort((a,b)=>a-b),[0,1,2,3,4,5])
 for(const [star,t] of Object.entries(TIERS)){
  const r=rowOf(t.parent)
  assert.equal(r.g,502010,String(t.parent))
  assert.equal(r.s??0,Number(star))
  assert.equal(r.nr,t.rank);assert.equal(r.ml,t.ml);assert.equal(r.dr,t.dr)
  assert.equal(r.at,1);assert.equal(r.iv,CLOCK);assert.equal(r.cd,CLOCK)
  assert.equal(r.rg,40);assert.equal(r.pr,2);assert.equal(r.dt,1);assert.equal(r.oc,'4')
  // A base tactic, not a normal attack: no na, no damage parameter, no child.
  assert.equal(r.na,undefined);assert.equal(r.dp,undefined);assert.equal(r.tt,undefined)
  assert.equal(r.tp,undefined);assert.equal(r.pp,undefined);assert.equal(r.ob,undefined)
  // Every tier links its own defense-down marker; the projection discloses it.
  assert.equal(r.bf,String(t.parent));assert.equal(r.bc,'1')
 }
 assert.deepEqual([...new Set(Object.values(TIERS).map(t=>t.dr))].sort((a,b)=>a-b),[1,1.3,1.7,2.2])
 assert.equal(TIERS[4].parent,502014);assert.equal(TIERS[4].rank,21);assert.equal(TIERS[4].lv,20)
 assert.equal(TIERS[5].parent,FIVE);assert.equal(TIERS[5].rank,26);assert.equal(TIERS[5].lv,30)
 assert.equal(skillName(502012,'en'),'Armor-Piercing Shot')
 assert.equal(skillName(502012,'zh'),'穿甲射击')
 assert.equal(skillName(502012,'de'),'Panzerbrechender Schuss')
 // The exclusive-weapon replacement the weapon gate rests on.
 assert.equal(rowOf(EW_TACTIC).g,EW_TACTIC);assert.equal(rowOf(EW_TACTIC).bf,String(FIVE))
 assert.equal(rowOf(EW_CHILD_10).tp,EW_TACTIC);assert.equal(rowOf(EW_CHILD_30).tp,EW_TACTIC)
 assert.equal(rowOf(CATALOG_CHILD).tp,502010);assert.equal(rowOf(CATALOG_CHILD).tg,502010)
 const measured=skillOf(FIVE)
 assert.deepEqual(measured.heroes,[HERO])
 assert.equal(measured.damageOverAttack.median,FIVE_RATIO)
 for(const id of [502010,502011,502012,502013,502014])assert.equal(hasMorrisonFittedDamageModel(id),false)
 assert.equal(hasMorrisonFittedDamageModel(FIVE),true)
 const donor=loadoutOf({id:HERO,skills:[{skillId:FIVE,skillLv:30}]})[0]
 assert.equal(donor.id,FIVE);assert.equal(donor.ratio,FIVE_RATIO)
 assert.equal(donor.at,DONOR_CLOCK);assert.equal(donor.every,DONOR_CLOCK);assert.equal(donor.enemyCount,1)
 assert.equal(donor.rule,null);assert.equal(donor.shield,null);assert.deepEqual(donor.buffs,[])
 assert.deepEqual(donor.slots,{1:4,2:10,3:2,4:3,5:4});assert.equal(donor.gorilla,8)
 assert.deepEqual(donor.state,{dealt:1.3105,taken:0.3939,staticDealt:1.2505,countered:0.0329})
 // The five-star is never a low-star tier: no factor, no receipt.
 assert.equal(morrisonLowStarFactor(FIVE),null)
 assert.equal(morrisonLowStarFactor(502050),null)
 assert.equal(morrisonLowStarFactor(502005),null)
 assert.equal(morrisonLowStarFactor(undefined),null)
 for(const [star,t] of Object.entries(TIERS)){
  if(Number(star)===5)continue
  assert.ok(near(morrisonLowStarFactor(t.parent),t.dr/FIVE_DR),star)
 }
})

test('five-star 502015 is untouched: no low-star receipt, V4.1 equals V4',()=>{
 const h=hero({tier:5,skills:[{skillId:NORMAL,slot:1,skillLv:30},{skillId:FIVE,slot:2,skillLv:30}]})
 const v41=run(h),v4=run(h,{engineVersion:'v4'})
 assert.equal(receiptOf(v41),undefined)
 assert.equal(v41.engineExperiment.applied.some(isMorrisonLowStarReceipt),false)
 assert.deepEqual(v41.trace,v4.trace)
 // The stock five-star keeps its fitted 9090 ms clock.
 assert.deepEqual(events(v41,FIVE).slice(0,2).map(e=>e.t),[DONOR_CLOCK,2*DONOR_CLOCK])
})

const fiveStarDamage=castDamage(run(hero({tier:5,skills:[{skillId:NORMAL,slot:1,skillLv:30},{skillId:FIVE,slot:2,skillLv:30}]})),FIVE)

for(const star of [0,1,2,3,4])test('tier '+star+': real rank, declared 10000 ms clock, tier-replaced ratio, real damage, no child',()=>{
 const t=TIERS[star],h=hero({tier:star})
 assert.equal(h.star,t.rank)
 const out=project(h)
 assert.equal(out.reason,null)
 assert.equal(out.receipt.skillId,t.parent)
 const res=run(h),rc=receiptOf(res)
 assert.ok(rc,'expected low-star receipt')
 assert.equal(isMorrisonLowStarReceipt(rc),true)
 assert.equal(rc.skillId,t.parent);assert.equal(rc.star,star);assert.equal(rc.skillLv,t.lv)
 assert.equal(rc.slot,1);assert.equal(rc.weapon,0);assert.equal(rc.donorRatio,FIVE_RATIO);assert.equal(rc.clockMs,CLOCK)
 assert.equal(rc.parentScheduled,true)
 assert.equal(rc.evidence,'skill-table-estimate');assert.equal(rc.reportVerified,false)
 assert.equal(rc.sourceVersion,'1.0.328')
 assert.match(rc.sourceNote,/fitted five-star 502015 damageOverAttack median 1\.0361 \* \(declared dr \/ donor dr 2\.2\)/)
 assert.match(rc.sourceNote,/10000 ms declared source clock for the first cast and every repeat/)
 assert.match(rc.sourceNote,/9090 ms first cast and repeat stay scoped to the five-star 502015/)
 assert.match(rc.sourceNote,/weapon level 10 replaces the base tactic with the 502050 family/)
 assert.match(rc.sourceNote,/defense-down marker through bf \(own id\) and bc 1; that marker is not projected/)
 assert.match(rc.sourceNote,/502099 child/)
 assert.match(rc.sourceNote,/hit counts 10\/10\/15\/15\/20\/20/)
 assert.match(rc.sourceNote,/Not independently cross-checked against the 1\.0\.328 tables_lua archive/)
 assert.match(rc.sourceNote,/Skill-table estimate, not report-confirmed/)
 assert.ok(near(rc.damageRatioFactor,t.dr/FIVE_DR),'tier factor '+rc.damageRatioFactor)
 assert.ok(Math.abs(rc.damageRatio-FIVE_RATIO*t.dr/FIVE_DR)<=Math.max(1,Math.abs(FIVE_RATIO*t.dr/FIVE_DR))*1e-12)
 // Explicitly not an accumulated tier: 4-star is 1.7/2.2, not (1+1.3+1.3+1.7)/2.2.
 if(star===4)assert.ok(rc.damageRatioFactor<(1+1.3+1.3+1.7)/FIVE_DR)
 // Real scheduling: the tier really casts on the declared clock.
 const parents=events(res,t.parent)
 assert.ok(parents.length>=2)
 assert.deepEqual(parents.slice(0,2).map(e=>e.t),[CLOCK,2*CLOCK])
 // Real damage: the projected cast deals the five-star cast damage times the factor.
 const dmg=castDamage(res,t.parent)
 assert.ok(Number.isFinite(dmg)&&dmg>0)
 assert.ok(Math.abs(dmg-fiveStarDamage*rc.damageRatioFactor)<=Math.abs(fiveStarDamage*rc.damageRatioFactor)*1e-9,
  'tier '+star+' damage '+dmg+' vs five-star '+fiveStarDamage)
 // The donor's fitted 9090 ms first cast is never extended to a lower tier.
 assert.equal(parents.some(e=>e.t===DONOR_CLOCK),false)
 assert.equal(res.trace.some(e=>e.heroId===HERO&&e.skillId===FIVE),false,'502015 is never borrowed for a low-star parent')
 assert.equal(res.trace.some(e=>e.heroId===HERO&&[EW_TACTIC,EW_CHILD_10,EW_CHILD_30,CATALOG_CHILD].includes(e.skillId)),false,
  'no weapon replacement or child event may be projected')
 assert.equal(res.trace.filter(e=>e.heroId===HERO).every(e=>e.skillId===t.parent||e.skillId===NORMAL),true,
  'no buff, marker or child event may be projected')
})

test('the source hit-count limit is real: 502011 and 502012 share a ratio, 502013 and 502014 share a ratio',()=>{
 const r1=project(hero({tier:1})).receipt,r2=project(hero({tier:2})).receipt
 const r3=project(hero({tier:3})).receipt,r4=project(hero({tier:4})).receipt
 assert.equal(r1.damageRatio,r2.damageRatio)
 assert.equal(r3.damageRatio,r4.damageRatio)
 assert.ok(r3.damageRatio>r2.damageRatio)
})

test('unverified low-star casts abstain to the stock forecast with explicit reasons',()=>{
 const t2=TIERS[2]
 const cases=[
  ['weapon-10',{weapon:10},'unverified-morrison-low-star-weapon'],
  ['weapon-30',{weapon:30},'unverified-morrison-low-star-weapon'],
  ['weapon-31',{weapon:31},'unverified-morrison-low-star-weapon'],
  ['weapon-missing',{extra:{weapon:undefined}},'unverified-morrison-low-star-weapon'],
  ['weapon-fraction',{weapon:1.5},'unverified-morrison-low-star-weapon'],
  ['weapon-string',{weapon:'0'},'unverified-morrison-low-star-weapon'],
  ['rank-low',{tier:2,rank:10},'unverified-morrison-low-star-rank'],
  ['rank-high',{tier:2,rank:16},'unverified-morrison-low-star-rank'],
  ['rank-zero',{tier:0,rank:0},'unverified-morrison-low-star-rank'],
  ['rank-missing',{tier:2,extra:{star:undefined}},'unverified-morrison-low-star-rank'],
  ['level-above-cap',{tier:2,skills:[{skillId:NORMAL,slot:1,skillLv:30},{skillId:t2.parent,slot:2,skillLv:t2.ml+1}]},'unverified-morrison-low-star-skill-level'],
  ['wrong-slot',{tier:2,skills:[{skillId:NORMAL,slot:1,skillLv:30},{skillId:t2.parent,slot:3,skillLv:t2.lv}]},'unverified-morrison-low-star-carry'],
  ['slot-zero',{tier:2,skills:[{skillId:NORMAL,slot:1,skillLv:30},{skillId:t2.parent,slot:0,skillLv:t2.lv}]},'unverified-morrison-low-star-carry'],
  ['slot-nine',{tier:2,skills:[{skillId:NORMAL,slot:1,skillLv:30},{skillId:t2.parent,slot:9,skillLv:t2.lv}]},'unverified-morrison-low-star-carry'],
  ['duplicate-slot',{tier:2,skills:[{skillId:NORMAL,slot:2,skillLv:30},{skillId:t2.parent,slot:2,skillLv:t2.lv}]},'unverified-morrison-low-star-carry'],
  ['duplicate-parent',{tier:2,skills:[{skillId:t2.parent,slot:2,skillLv:t2.lv},{skillId:TIERS[3].parent,slot:3,skillLv:TIERS[3].lv}]},'missing-or-competing-morrison-low-star-parent'],
  ['low-plus-five',{tier:2,skills:[{skillId:t2.parent,slot:2,skillLv:t2.lv},{skillId:FIVE,slot:3,skillLv:30}]},'missing-or-competing-morrison-low-star-parent'],
  ['five-only',{tier:5,skills:[{skillId:FIVE,slot:2,skillLv:30}]},'missing-or-competing-morrison-low-star-parent'],
  ['no-parent',{tier:2,skills:[{skillId:NORMAL,slot:1,skillLv:30}]},'missing-or-competing-morrison-low-star-parent'],
  ['unknown-carry',{tier:2,skills:[{skillId:t2.parent,slot:2,skillLv:t2.lv},{skillId:999999,slot:3,skillLv:1}]},'unverified-morrison-low-star-carry'],
  ['zero-skill-level',{tier:2,skills:[{skillId:t2.parent,slot:2,skillLv:0}]},'unverified-morrison-low-star-carry'],
  ['empty-carry',{tier:2,skills:[]},'unverified-morrison-low-star-carry'],
  // Exclusive-weapon boundary: the 502050 replacement and its Shell children
  // contradict a carried base tactic, at any weapon level the gate still allows.
  ['ew10-tactic-carried',{tier:2,skills:[{skillId:NORMAL,slot:1,skillLv:30},{skillId:t2.parent,slot:2,skillLv:t2.lv},{skillId:EW_TACTIC,slot:3,skillLv:1}]},'missing-or-competing-morrison-low-star-parent'],
  ['ew-child-10-carried',{tier:2,skills:[{skillId:NORMAL,slot:1,skillLv:30},{skillId:t2.parent,slot:2,skillLv:t2.lv},{skillId:EW_CHILD_10,slot:3,skillLv:1}]},'missing-or-competing-morrison-low-star-parent'],
  ['ew-child-30-carried',{tier:2,skills:[{skillId:NORMAL,slot:1,skillLv:30},{skillId:t2.parent,slot:2,skillLv:t2.lv},{skillId:EW_CHILD_30,slot:3,skillLv:1}]},'missing-or-competing-morrison-low-star-parent'],
  ['ew-tactic-instead-of-base',{tier:2,skills:[{skillId:NORMAL,slot:1,skillLv:30},{skillId:EW_TACTIC,slot:2,skillLv:1}]},'missing-or-competing-morrison-low-star-parent'],
  ['level-zero',{tier:2,extra:{level:0}},'unverified-morrison-low-star-actor'],
  ['level-missing',{tier:2,extra:{level:undefined}},'unverified-morrison-low-star-actor'],
  ['wrong-hero',{tier:2,extra:{id:50015}},'unverified-morrison-low-star-actor'],
  ['unit-type',{tier:2,extra:{unitType:4}},'unverified-morrison-low-star-actor'],
  ['dead',{tier:2,extra:{hp:0}},'unverified-morrison-low-star-actor']
 ]
 for(const [label,patch,reason] of cases){
  const h=hero(patch),u=unitOf(h),before=structuredClone(u)
  const out=project(h,u)
  assert.equal(out.reason,reason,label)
  assert.equal(out.receipt,null,label)
  assert.equal(out.unit,u,label)
  assert.deepEqual(u,before,label)
 }
})

test('an equipped Morrison below weapon level 10 keeps the projection; the engine schedules nothing for the EW cases',()=>{
 for(const weapon of [0,1,9]){
  const out=project(hero({tier:2,weapon}))
  assert.equal(out.reason,null,'weapon '+weapon)
  assert.equal(out.receipt.weapon,weapon)
 }
 // End to end: the abstaining weapon cases never reach the engine receipt list.
 for(const weapon of [10,30]){
  const res=run(hero({tier:2,weapon}))
  assert.equal(receiptOf(res),undefined,'weapon '+weapon)
  assert.equal(events(res,TIERS[2].parent).length,0,'weapon '+weapon)
 }
 const ew=run(hero({tier:2,skills:[{skillId:NORMAL,slot:1,skillLv:30},{skillId:TIERS[2].parent,slot:2,skillLv:TIERS[2].lv},{skillId:EW_TACTIC,slot:3,skillLv:1}]}))
 assert.equal(receiptOf(ew),undefined)
 assert.equal(events(ew,TIERS[2].parent).length,0)
})

test('a second projection never double-schedules an already scheduled low-star parent',()=>{
 const h=hero({tier:3}),first=project(h)
 assert.equal(first.reason,null)
 const again=project(h,first.unit)
 assert.equal(again.receipt,null)
 assert.equal(again.reason,'morrison-low-star-parent-already-scheduled')
})

test('receipt math is exact: a forged five-star or tampered receipt never renders a note',()=>{
 const h=hero({tier:4}),rc={...project(h).receipt,side:0}
 assert.equal(isMorrisonLowStarReceipt(rc),true)
 for(const [label,patch] of [
  ['factor',{damageRatioFactor:99}],
  ['ratio',{damageRatio:rc.damageRatio*1.01}],
  ['donor',{donorRatio:1.036}],
  ['clock',{clockMs:DONOR_CLOCK}],
  ['weapon-10',{weapon:10}],
  ['weapon-30',{weapon:30}],
  ['star',{star:3}],
  ['level',{skillLv:21}],
  ['skill-five',{skillId:FIVE}],
  ['skill-five-star-5',{skillId:FIVE,star:5,skillLv:30,damageRatioFactor:1,damageRatio:FIVE_RATIO}],
  ['skill-ew',{skillId:EW_TACTIC}],
  ['skill-unknown',{skillId:502099}],
  ['slot',{slot:6}],
  ['side',{side:2}],
  ['hero',{heroId:50014}],
  ['verified',{reportVerified:true}],
  ['evidence',{evidence:'report-confirmed'}],
  ['version',{sourceVersion:'1.0.329'}],
  ['note',{sourceNote:'tampered'}],
  ['scheduled',{parentScheduled:false}]
 ]){
  const bad={...rc,...patch}
  assert.equal(isMorrisonLowStarReceipt(bad),false,label)
  assert.deepEqual(morrisonLowStarNotes([bad],'en'),[],label)
  assert.deepEqual(v41MorrisonLowStarNotes([bad],'en'),[],label)
 }
})

test('rule notes, schedule status and the three display surfaces all name the projected tier',()=>{
 const h=hero({tier:4}),res=run(h),rc=receiptOf(res)
 assert.ok(rc)
 for(const [lang,needle] of [
  ['en','Star 4 base tactic (skill Lv.20): 77.27% of the five-star damage ratio'],
  ['de','Basistaktik mit 4 Sternen (Skill-Stufe 20): 77.27 % des 5-Sterne-Schadensverhältnisses'],
  ['zh','4星基础战技（技能等级20）：五星伤害系数的77.27%']
 ]){
  const notes=v41MorrisonLowStarNotes(res.engineExperiment.applied,lang)
  assert.equal(notes.length,1,lang)
  assert.ok(notes[0].startsWith('A '),lang)
  assert.ok(notes[0].includes(needle),lang+' '+notes[0])
  assert.ok(notes[0].includes('Morrison')||notes[0].includes('莫里森'),lang)
  // The rule-notes surface renders the same line in every language.
  const rules=simulationRulePresentation({engineApplied:res.engineExperiment.applied},lang)
  assert.equal(rules.hasUnlisted,false,lang)
  assert.ok(rules.sides[0].some(line=>line.includes(needle)),lang+' rule notes '+JSON.stringify(rules.sides))
 }
 assert.equal(morrisonLowStarNotes([rc],'fr').length,1,'unknown language falls back to English')
 assert.ok(morrisonLowStarNotes([rc],'fr')[0].includes('Star 4 base tactic'))
 // Schedule status: the projected parent counts as scheduled, nothing omitted for it.
 const status=simulationScheduleStatus([roster(h),foe],{effective:'v4.1',applied:res.engineExperiment.applied})
 assert.equal(status[0][0].scheduled,true)
 assert.equal(status[0][0].omitted.includes(502014),false)
 const stock=simulationScheduleStatus([roster(h),foe],{effective:'v4.1',applied:[]})
 assert.equal(stock[0][0].omitted.includes(502014),true,'without the receipt the tier stays omitted')
})

test('V4 keeps the stock forecast for every lower tier',()=>{
 for(const star of [0,1,2,3,4]){
  const h=hero({tier:star})
  const v4=simulate4(roster(h),foe,model,1,{trace:true})
  assert.equal(v4.trace.some(e=>e.heroId===HERO&&e.skillId===TIERS[star].parent),false,String(star))
 }
})
