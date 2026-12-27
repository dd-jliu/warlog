import test from 'node:test'
import assert from 'node:assert/strict'
import {heroSkills} from '../src/dict/heroskills.js'
import {skillOf} from '../src/skillmodel.js'
import {skillName} from '../src/dict/skillnames.js'
import {builtinModel4,loadoutOf,lineUp4,simulate4} from '../src/sim4.js'
import {simulate4WithEngine} from '../src/sim41.js'
import {isFionaLowStarReceipt,fionaLowStarNotes,fionaLowStarFactor,projectV41FionaLowStar,hasFionaFittedDamageModel} from '../src/sim41-fiona-low-star.js'
import {applyV41FionaTacticCadence} from '../src/sim41-fiona-tactic-clock.js'
import {simulationScheduleStatus,v41FionaLowStarNotes} from '../src/sim41-basic-star-output.js'

const HERO=50014,FIVE=501415,FIVE_DR=3.7,FIVE_RATIO=2.2439,CLOCK=10000
const sourceRows=heroSkills[HERO].skills
const rowOf=id=>sourceRows.find(s=>s.id===id)
const TIERS={}
for(const id of [501410,501411,501412,501413,501414,501415]){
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
  skills:o.skills??[{skillId:501405,slot:1,skillLv:30},{skillId:TIERS[t].parent,slot:2,skillLv:TIERS[t].lv}],
  ...(o.extra??{})}
}
const roster=h=>({heroes:[h]})
const unitOf=h=>lineUp4(roster(h))[0]
const project=(h,unit=unitOf(h),index=0)=>projectV41FionaLowStar(h,unit,index)
const foe=roster({id:50010,unitType:1,hp:100_000_000,soldiers:100,gear:[],level:150,star:26,weapon:0,
  effects:[{effectId:50015,value:10000}],skills:[{skillId:501005,slot:1,skillLv:30},{skillId:501015,slot:2,skillLv:30}]})
const run=(h,opts={})=>simulate4WithEngine(roster(h),foe,model,1,{engineVersion:'v4.1',trace:true,...opts})
const receiptOf=res=>res.engineExperiment?.applied?.find(t=>t.kind==='fiona-low-star-tactic')
const events=(res,skillId,side=0)=>res.trace.filter(e=>e.side===side&&e.heroId===HERO&&e.skillId===skillId)

test('declared dictionary rows give real base tactic tiers; 501415 is the fitted donor',()=>{
 assert.equal(rowOf(FIVE).dr,FIVE_DR)
 assert.deepEqual(Object.keys(TIERS).map(Number).sort((a,b)=>a-b),[0,1,2,3,4,5])
 for(const [star,t] of Object.entries(TIERS)){
  const r=rowOf(t.parent)
  assert.equal(r.g,501410,String(t.parent))
  assert.equal(r.s??0,Number(star))
  assert.equal(r.nr,t.rank);assert.equal(r.ml,t.ml);assert.equal(r.dr,t.dr)
  assert.equal(r.at,1);assert.equal(r.iv,CLOCK);assert.equal(r.cd,CLOCK)
  assert.equal(r.rg,20);assert.equal(r.pr,2);assert.equal(r.dt,1);assert.equal(r.oc,'4')
  // A base tactic, not a normal attack: no na, no damage parameter, no buff.
  assert.equal(r.na,undefined);assert.equal(r.dp,undefined);assert.equal(r.bf,undefined)
  assert.equal(r.tt,undefined);assert.equal(r.pp,undefined);assert.equal(r.ob,undefined)
 }
 assert.deepEqual([...new Set(Object.values(TIERS).map(t=>t.dr))].sort((a,b)=>a-b),[1,1.3,1.7,2.2,2.85,3.7])
 assert.equal(TIERS[4].parent,501414);assert.equal(TIERS[4].rank,21);assert.equal(TIERS[4].lv,20)
 assert.equal(TIERS[5].parent,FIVE);assert.equal(TIERS[5].rank,26);assert.equal(TIERS[5].lv,30)
 assert.equal(skillName(501412,'en'),'Atomic Blast')
 assert.equal(skillName(501412,'zh'),'核爆轰炸')
 const measured=skillOf(FIVE)
 assert.deepEqual(measured.heroes,[HERO])
 assert.equal(measured.casts,11);assert.equal(measured.casters,7)
 assert.equal(measured.intervalMs,9090);assert.equal(measured.firstCastMs,9090)
 assert.equal(measured.damageOverAttack.median,FIVE_RATIO)
 // 501414 has a statistics row without damage: never a donor, never a blocker.
 assert.equal(hasFionaFittedDamageModel(501414),false)
 for(const id of [501410,501411,501412,501413])assert.equal(hasFionaFittedDamageModel(id),false)
 assert.equal(hasFionaFittedDamageModel(FIVE),true)
 const donor=loadoutOf({id:HERO,skills:[{skillId:FIVE,skillLv:30}]})[0]
 assert.equal(donor.id,FIVE);assert.equal(donor.ratio,FIVE_RATIO)
 assert.equal(donor.at,9090);assert.equal(donor.every,CLOCK);assert.equal(donor.enemyCount,6)
 assert.equal(donor.rule,null);assert.equal(donor.shield,null);assert.deepEqual(donor.buffs,[])
 assert.deepEqual(donor.slots,{1:9,2:9,3:10,4:9,5:8});assert.equal(donor.gorilla,8)
 assert.deepEqual(donor.state,{dealt:1.3054,taken:0.4895,staticDealt:1.2463,countered:0.5484})
 assert.equal(fionaLowStarFactor(FIVE),null)
 assert.equal(fionaLowStarFactor(501405),null)
 assert.equal(fionaLowStarFactor(501455),null)
 assert.equal(fionaLowStarFactor(undefined),null)
 for(const [star,t] of Object.entries(TIERS)){
  if(Number(star)===5)continue
  assert.ok(near(fionaLowStarFactor(t.parent),t.dr/FIVE_DR),star)
 }
})

test('five-star 501415 is untouched: no low-star receipt, V4.1 equals V4, cadence rule unchanged',()=>{
 const h=hero({tier:5,skills:[{skillId:501405,slot:1,skillLv:30},{skillId:FIVE,slot:2,skillLv:30}]})
 const v41=run(h),v4=run(h,{engineVersion:'v4'})
 assert.equal(receiptOf(v41),undefined)
 assert.equal(v41.engineExperiment.applied.some(isFionaLowStarReceipt),false)
 assert.deepEqual(v41.trace,v4.trace)
 // The existing exact +10% opening-speed recurrence rule still owns 501415 only.
 const fast={...h,effects:[{effectId:50015,value:10000},{effectId:75750,value:Math.fround(.1)}]}
 const cadence=applyV41FionaTacticCadence(fast,unitOf(fast))
 assert.equal(cadence.applied?.repeatMs,9090)
 const low=hero({tier:4,extra:{effects:[{effectId:50015,value:10000},{effectId:75750,value:Math.fround(.1)}]}})
 assert.equal(applyV41FionaTacticCadence(low,unitOf(low)).applied,null)
})

for(const star of [0,1,2,3,4])test('tier '+star+': real rank, declared 10000 ms clock, tier-replaced ratio, no child',()=>{
 const t=TIERS[star],h=hero({tier:star})
 assert.equal(h.star,t.rank)
 const out=project(h)
 assert.equal(out.reason,null)
 assert.equal(out.receipt.skillId,t.parent)
 const res=run(h),rc=receiptOf(res)
 assert.ok(rc,'expected low-star receipt')
 assert.equal(isFionaLowStarReceipt(rc),true)
 assert.equal(rc.skillId,t.parent);assert.equal(rc.star,star);assert.equal(rc.skillLv,t.lv)
 assert.equal(rc.slot,1);assert.equal(rc.weapon,0);assert.equal(rc.donorRatio,FIVE_RATIO);assert.equal(rc.clockMs,CLOCK)
 assert.equal(rc.parentScheduled,true)
 assert.equal(rc.evidence,'skill-table-estimate');assert.equal(rc.reportVerified,false)
 assert.equal(rc.sourceVersion,'1.0.328')
 assert.match(rc.sourceNote,/fitted 5-star 501415 ratio 2\.2439 \* \(declared dr \/ 5-star dr 3\.7\)/)
 assert.match(rc.sourceNote,/10000 ms declared source clock for the first cast and every repeat/)
 assert.match(rc.sourceNote,/9090 ms first cast and the exact \+10% opening tactic-cooldown recurrence rule stay scoped to the five-star 501415/)
 assert.match(rc.sourceNote,/EW10 replaces the base tactic with 501450 \(501460 at EW30\) and 501470 exists only at EW20\+/)
 assert.match(rc.sourceNote,/No child skill, buff, marker or weapon dispel is projected/)
 assert.match(rc.sourceNote,/Skill-table estimate, not report-confirmed/)
 assert.ok(near(rc.damageRatioFactor,t.dr/FIVE_DR),'tier factor '+rc.damageRatioFactor)
 assert.ok(Math.abs(rc.damageRatio-FIVE_RATIO*t.dr/FIVE_DR)<=Math.max(1,Math.abs(FIVE_RATIO*t.dr/FIVE_DR))*1e-12)
 // Explicitly not an accumulated tier: 4-star is 2.85/3.7, not (1+1.3+1.7+2.2)/3.7.
 if(star===4)assert.ok(rc.damageRatioFactor<(1+1.3+1.7+2.2)/FIVE_DR)
 const parents=events(res,t.parent)
 assert.ok(parents.length>=2)
 assert.deepEqual(parents.slice(0,2).map(e=>e.t),[CLOCK,2*CLOCK])
 // The donor's fitted 9090 ms first cast is never extended to a lower tier.
 assert.equal(parents.some(e=>e.t===9090),false)
 assert.equal(res.trace.some(e=>e.heroId===HERO&&e.skillId===FIVE),false,'501415 is never borrowed for a low-star parent')
 assert.equal(res.trace.filter(e=>e.heroId===HERO).every(e=>e.skillId===t.parent||e.skillId===501405),true,
  'no buff, marker or child event may be projected')
})

test('unverified low-star casts abstain to the stock forecast with explicit reasons',()=>{
 const t2=TIERS[2]
 const cases=[
  ['weapon-10',{weapon:10},'unverified-fiona-low-star-weapon'],
  ['weapon-31',{weapon:31},'unverified-fiona-low-star-weapon'],
  ['weapon-missing',{extra:{weapon:undefined}},'unverified-fiona-low-star-weapon'],
  ['weapon-fraction',{weapon:1.5},'unverified-fiona-low-star-weapon'],
  ['weapon-string',{weapon:'0'},'unverified-fiona-low-star-weapon'],
  ['rank-low',{tier:2,rank:10},'unverified-fiona-low-star-rank'],
  ['rank-high',{tier:2,rank:16},'unverified-fiona-low-star-rank'],
  ['rank-zero',{tier:0,rank:0},'unverified-fiona-low-star-rank'],
  ['rank-missing',{tier:2,extra:{star:undefined}},'unverified-fiona-low-star-rank'],
  ['level-above-cap',{tier:2,skills:[{skillId:501405,slot:1,skillLv:30},{skillId:t2.parent,slot:2,skillLv:t2.ml+1}]},'unverified-fiona-low-star-skill-level'],
  ['wrong-slot',{tier:2,skills:[{skillId:501405,slot:1,skillLv:30},{skillId:t2.parent,slot:3,skillLv:t2.lv}]},'unverified-fiona-low-star-carry'],
  ['slot-zero',{tier:2,skills:[{skillId:501405,slot:1,skillLv:30},{skillId:t2.parent,slot:0,skillLv:t2.lv}]},'unverified-fiona-low-star-carry'],
  ['slot-nine',{tier:2,skills:[{skillId:501405,slot:1,skillLv:30},{skillId:t2.parent,slot:9,skillLv:t2.lv}]},'unverified-fiona-low-star-carry'],
  ['duplicate-slot',{tier:2,skills:[{skillId:501405,slot:2,skillLv:30},{skillId:t2.parent,slot:2,skillLv:t2.lv}]},'unverified-fiona-low-star-carry'],
  ['duplicate-parent',{tier:2,skills:[{skillId:t2.parent,slot:2,skillLv:t2.lv},{skillId:TIERS[3].parent,slot:3,skillLv:TIERS[3].lv}]},'missing-or-competing-fiona-low-star-parent'],
  ['low-plus-five',{tier:2,skills:[{skillId:t2.parent,slot:2,skillLv:t2.lv},{skillId:FIVE,slot:3,skillLv:30}]},'missing-or-competing-fiona-low-star-parent'],
  ['five-only',{tier:5,skills:[{skillId:FIVE,slot:2,skillLv:30}]},'missing-or-competing-fiona-low-star-parent'],
  ['no-parent',{tier:2,skills:[{skillId:501405,slot:1,skillLv:30}]},'missing-or-competing-fiona-low-star-parent'],
  ['unknown-carry',{tier:2,skills:[{skillId:t2.parent,slot:2,skillLv:t2.lv},{skillId:999999,slot:3,skillLv:1}]},'unverified-fiona-low-star-carry'],
  ['zero-skill-level',{tier:2,skills:[{skillId:t2.parent,slot:2,skillLv:0}]},'unverified-fiona-low-star-carry'],
  ['empty-carry',{tier:2,skills:[]},'unverified-fiona-low-star-carry'],
  ['ew10-tactic-carried',{tier:2,skills:[{skillId:t2.parent,slot:2,skillLv:t2.lv},{skillId:501455,slot:3,skillLv:30}]},'missing-or-competing-fiona-low-star-parent'],
  ['ew30-tactic-carried',{tier:2,skills:[{skillId:t2.parent,slot:2,skillLv:t2.lv},{skillId:501465,slot:3,skillLv:30}]},'missing-or-competing-fiona-low-star-parent'],
  ['ew20-specialist-carried',{tier:2,skills:[{skillId:t2.parent,slot:2,skillLv:t2.lv},{skillId:501470,slot:3,skillLv:1}]},'missing-or-competing-fiona-low-star-parent'],
  ['level-zero',{tier:2,extra:{level:0}},'unverified-fiona-low-star-actor'],
  ['level-missing',{tier:2,extra:{level:undefined}},'unverified-fiona-low-star-actor'],
  ['wrong-hero',{tier:2,extra:{id:50015}},'unverified-fiona-low-star-actor'],
  ['unit-type',{tier:2,extra:{unitType:4}},'unverified-fiona-low-star-actor'],
  ['dead',{tier:2,extra:{hp:0}},'unverified-fiona-low-star-actor']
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

test('a second projection never double-schedules an already scheduled low-star parent',()=>{
 const h=hero({tier:3}),first=project(h)
 assert.equal(first.reason,null)
 const again=project(h,first.unit)
 assert.equal(again.receipt,null)
 assert.equal(again.reason,'fiona-low-star-parent-already-scheduled')
})

test('receipt math is exact: a tampered factor or ratio never renders a note',()=>{
 const h=hero({tier:4}),rc={...project(h).receipt,side:0}
 assert.equal(isFionaLowStarReceipt(rc),true)
 for(const [label,patch] of [
  ['factor',{damageRatioFactor:99}],
  ['ratio',{damageRatio:rc.damageRatio*1.01}],
  ['donor',{donorRatio:2.2438}],
  ['clock',{clockMs:9090}],
  ['weapon',{weapon:10}],
  ['star',{star:3}],
  ['level',{skillLv:21}],
  ['skill',{skillId:501415}],
  ['slot',{slot:6}],
  ['side',{side:2}],
  ['verified',{reportVerified:true}],
  ['evidence',{evidence:'report-confirmed'}],
  ['version',{sourceVersion:'1.0.329'}],
  ['note',{sourceNote:'tampered'}],
  ['scheduled',{parentScheduled:false}]
 ]){
  const bad={...rc,...patch}
  assert.equal(isFionaLowStarReceipt(bad),false,label)
  assert.deepEqual(fionaLowStarNotes([bad],'en'),[],label)
  assert.deepEqual(v41FionaLowStarNotes([bad],'en'),[],label)
 }
})

test('rule notes, schedule status and the progress surface all name the projected tier',()=>{
 const h=hero({tier:4}),res=run(h),rc=receiptOf(res)
 assert.ok(rc)
 for(const [lang,needle] of [
  ['en','Star 4 base tactic (skill Lv.20): 77.03% of the five-star damage ratio'],
  ['de','Basistaktik mit 4 Sternen (Skill-Stufe 20): 77.03 % des 5-Sterne-Schadensverhältnisses'],
  ['zh','4星基础战技（技能等级20）：五星伤害系数的77.03%']
 ]){
  const notes=v41FionaLowStarNotes(res.engineExperiment.applied,lang)
  assert.equal(notes.length,1,lang)
  assert.ok(notes[0].startsWith('A '),lang)
  assert.ok(notes[0].includes(needle),lang+' '+notes[0])
  assert.ok(notes[0].includes('Fiona')||notes[0].includes('菲欧娜'),lang)
 }
 assert.deepEqual(fionaLowStarNotes([rc],'fr').length,1,'unknown language falls back to English')
 // Schedule status: the projected parent counts as scheduled, nothing omitted for it.
 const status=simulationScheduleStatus([roster(h),foe],{effective:'v4.1',applied:res.engineExperiment.applied})
 assert.equal(status[0][0].scheduled,true)
 assert.equal(status[0][0].omitted.includes(501414),false)
 const stock=simulationScheduleStatus([roster(h),foe],{effective:'v4.1',applied:[]})
 assert.equal(stock[0][0].omitted.includes(501414),true,'without the receipt the tier stays omitted')
})

test('V4 keeps the stock forecast for every lower tier',()=>{
 for(const star of [0,1,2,3,4]){
  const h=hero({tier:star})
  const v4=simulate4(roster(h),foe,model,1,{trace:true})
  assert.equal(v4.trace.some(e=>e.heroId===HERO&&e.skillId===TIERS[star].parent),false,String(star))
 }
})
