// Murphy base Cannon Fire 500600-500604: dedicated checks of the V4.1-only
// table projection (2026-12-29 fixed-formula ruling). Sources, formula, clock,
// compiled values, guards, V4 / buffs-off abstention, donor and dictionary
// drift, idempotency, receipt tampering and trilingual notes.
import test from 'node:test'
import assert from 'node:assert/strict'
import {heroSkills} from '../src/dict/heroskills.js'
import {heroes} from '../src/dict/heroes.js'
import {skillModel} from '../src/dict/skillmodel.js'
import {skillOf} from '../src/skillmodel.js'
import {builtinModel4,lineUp4,loadoutOf,simulate4} from '../src/sim4.js'
import {simulate4WithEngine} from '../src/sim41.js'
import {projectV41MurphyBaseNormalLowStar,isMurphyBaseNormalLowStarReceipt,
  murphyBaseNormalLowStarNotes,murphyBaseNormalLowStarFactor,
  hasMurphyBaseNormalFittedDamageModel} from '../src/sim41-murphy-base-normal-low-star.js'
import {isMurphyLowStarReceipt} from '../src/sim41-murphy-low-star.js'
import {v41MurphyBaseNormalLowStarNotes,simulationScheduleStatus} from '../src/sim41-basic-star-output.js'
import {simulationRulePresentation} from '../src/simulator-rule-notes.js'

const HERO=50006,DONOR=500645,FIVE=500605,FIVE_DR=3.7,FIVE_RATIO=1.2207
const rowOf=id=>heroSkills[HERO].skills.find(s=>s.id===id)
const TIERS=[500600,500601,500602,500603,500604].map(id=>rowOf(id))
const hero=(skills=[],fields={})=>({id:HERO,unitType:1,hp:100_000_000,soldiers:100,gear:[],level:150,
  star:1,weapon:0,effects:[{effectId:50015,value:10000}],skills,...fields})
const carry=(skillId,skillLv,slot=1)=>({skillId,skillLv,slot})
const foe={heroes:[{id:50010,unitType:1,hp:100_000_000,soldiers:100,gear:[],level:150,star:26,weapon:0,
  effects:[{effectId:50015,value:10000}],skills:[carry(501005,30,1),carry(501015,30,2)]}]}
const model={...builtinModel4,buffs:1,shields:0,counter:0,defScale:0,scale:0,spread:0,seed:1397,cap:40}
const run=(h,opts={},m=model)=>simulate4WithEngine({heroes:[h]},foe,m,1,{engineVersion:'v4.1',trace:true,...opts})
const unitOf=h=>lineUp4({heroes:[h]})[0]
const project=(h,unit=unitOf(h))=>projectV41MurphyBaseNormalLowStar(h,unit,0)
const casts=(res,id)=>res.trace.filter(e=>e.heroId===HERO&&e.skillId===id)
const receipts=res=>res.engineExperiment?.applied?.filter(isMurphyBaseNormalLowStarReceipt)??[]
const tierHero=(row,fields={})=>hero([carry(row.id,row.ml)],{star:row.nr,...fields})
const near=(a,b)=>Math.abs(a-b)<=Math.max(1,Math.abs(b))*1e-10

test('the declared dictionary rows match the pinned source for 500600-500605; 500645 is the fitted EW donor',()=>{
  for(const row of TIERS){
    assert.equal(row.g,500600);assert.equal(row.at,1);assert.equal(row.iv,1600);assert.equal(row.cd,1600)
    assert.equal(row.na,1);assert.equal(row.rg,40);assert.equal(row.pr,1);assert.equal(row.dt,1);assert.equal(row.oc,'1')
    for(const k of ['dp','bf','pp','bc','tt','pv'])assert.equal(row[k],undefined,row.id+' '+k)
    assert.equal(skillOf(row.id),null,String(row.id))
    assert.equal(hasMurphyBaseNormalFittedDamageModel(row.id),false,String(row.id))
  }
  assert.deepEqual(TIERS.map(r=>[r.s??0,r.ml,r.nr,r.dr]),[[0,1,1,1],[1,1,6,1.3],[2,5,11,1.7],[3,10,16,2.2],[4,20,21,2.85]])
  const top=rowOf(FIVE)
  assert.deepEqual([top.g,top.s,top.ml,top.nr,top.dr,top.iv],[500600,5,30,26,3.7,1600])
  assert.equal(skillOf(FIVE),null);assert.equal(hasMurphyBaseNormalFittedDamageModel(FIVE),false)
  assert.equal(rowOf(500640).g,500640);assert.equal(rowOf(DONOR).g,500640)
  const donor=skillOf(DONOR)
  assert.deepEqual(donor.heroes,[HERO]);assert.equal(donor.intervalMs,1600);assert.equal(donor.firstCastMs,1600)
  assert.equal(donor.damageOverAttack.median,FIVE_RATIO);assert.equal(donor.targetRule.accuracy,0.67)
  assert.deepEqual(donor.enemySlots,{1:383,2:236,3:39,4:31,5:9,gorilla:294})
  assert.equal(murphyBaseNormalLowStarFactor(500605),null)
  assert.equal(murphyBaseNormalLowStarFactor(500640),null)
  assert.equal(murphyBaseNormalLowStarFactor(undefined),null)
  for(const row of TIERS)assert.equal(murphyBaseNormalLowStarFactor(row.id),row.dr/FIVE_DR)
})

test('each tier copies the donor template, scales the ratio by declared dr and casts on the 1600 ms clock',()=>{
  const donor=loadoutOf({id:HERO,skills:[{skillId:DONOR,skillLv:30}]})[0]
  const donorSnapshot=structuredClone({...donor,state:donor.state,slots:donor.slots})
  for(const row of TIERS){
    const h=tierHero(row),out=project(h)
    assert.equal(out.reason,null,String(row.id))
    const ps=out.unit.skills.at(-1),factor=row.dr/FIVE_DR
    assert.equal(ps.id,row.id);assert.equal(ps.at,1600);assert.equal(ps.every,1600)
    assert.equal(ps.ratio,FIVE_RATIO*factor);assert.equal(ps.enemyCount,1);assert.equal(ps.rule,null)
    assert.equal(ps.shield,null);assert.deepEqual(ps.buffs,[])
    assert.deepEqual(ps.slots,donor.slots);assert.equal(ps.gorilla,donor.gorilla);assert.deepEqual(ps.state,donor.state)
    assert.notEqual(ps.slots,donor.slots);assert.notEqual(ps.state,donor.state)
    // The donor template itself is never mutated.
    assert.deepEqual({...donor,state:donor.state,slots:donor.slots},donorSnapshot)
    const rc=out.receipt
    assert.equal(isMurphyBaseNormalLowStarReceipt({...rc,side:0}),true)
    assert.deepEqual([rc.kind,rc.skillId,rc.star,rc.skillLv,rc.weapon,rc.clockMs,rc.donorRatio,rc.donorSkillId,
      rc.parentScheduled,rc.evidence,rc.reportVerified,rc.sourceVersion],
      ['murphy-base-normal-low-star',row.id,row.s??0,row.ml,0,1600,FIVE_RATIO,DONOR,true,'skill-table-estimate',false,'1.0.328'])
    assert.equal(rc.damageRatioFactor,factor);assert.equal(rc.damageRatio,FIVE_RATIO*factor)
    // Real scheduling and real damage in the engine.
    const res=run(h),events=casts(res,row.id)
    assert.deepEqual(events.slice(0,4).map(e=>e.t),[1600,3200,4800,6400],String(row.id))
    assert.ok(events.every(e=>e.hits.length===1&&e.hits[0].damage>0),String(row.id))
    assert.equal(res.trace.some(e=>e.heroId===HERO&&e.skillId===DONOR),false)
    assert.equal(res.trace.some(e=>e.heroId===HERO&&e.skillId===FIVE),false)
    assert.equal(receipts(res).length,1)
    assert.deepEqual(receipts(res)[0].damageRatio,rc.damageRatio)
    const status=simulationScheduleStatus([{heroes:[h]},foe],res.engineExperiment)[0][0]
    assert.ok(status.scheduled&&!status.omitted.includes(row.id))
  }
  // The projected damage is the fitted donor damage scaled by the tier factor.
  const five=run(hero([carry(DONOR,30)],{weapon:30,star:26}))
  const fiveDamage=casts(five,DONOR)[0].hits[0].damage
  assert.ok(fiveDamage>0)
  for(const row of TIERS){
    const damage=casts(run(tierHero(row)),row.id)[0].hits[0].damage
    assert.ok(near(damage,fiveDamage*row.dr/FIVE_DR),row.id+' damage '+damage)
  }
})

test('actor, weapon, carry, parent, rank, level and already-compiled guards abstain with their reasons',()=>{
  const row=TIERS[2],h=tierHero(row),u=unitOf(h)
  const cases=[
    ['weapon 1 (EW1 replaces the base family)',{...h,weapon:1},u,'unverified-murphy-base-normal-low-star-weapon'],
    ['weapon 30',{...h,weapon:30},u,'unverified-murphy-base-normal-low-star-weapon'],
    ['weapon missing',(()=>{const {weapon,...rest}=h;return rest})(),u,'unverified-murphy-base-normal-low-star-weapon'],
    ['weapon string',{...h,weapon:'0'},u,'unverified-murphy-base-normal-low-star-weapon'],
    ['wrong hero',{...h,id:50007},u,'unverified-murphy-base-normal-low-star-actor'],
    ['unitType 4',{...h,unitType:4},u,'unverified-murphy-base-normal-low-star-actor'],
    ['level 0',{...h,level:0},u,'unverified-murphy-base-normal-low-star-actor'],
    ['level missing',(()=>{const {level,...rest}=h;return rest})(),u,'unverified-murphy-base-normal-low-star-actor'],
    ['hp mismatch',h,{...u,hp:u.hp+1},'unverified-murphy-base-normal-low-star-actor'],
    ['attack 0',h,{...u,attack:0},'unverified-murphy-base-normal-low-star-actor'],
    ['gorilla unit',h,{...u,gorilla:true},'unverified-murphy-base-normal-low-star-actor'],
    ['target false',h,{...u,target:false},'unverified-murphy-base-normal-low-star-actor'],
    ['air army',h,{...u,army:'air'},'unverified-murphy-base-normal-low-star-actor'],
    ['slot mismatch',h,{...u,slot:2},'unverified-murphy-base-normal-low-star-actor'],
    ['skill level above cap',{...h,skills:[carry(row.id,row.ml+1)]},u,'unverified-murphy-base-normal-low-star-skill-level'],
    ['rank below band',{...h,star:row.nr-1},u,'unverified-murphy-base-normal-low-star-rank'],
    ['rank above band',{...h,star:row.nr+5},u,'unverified-murphy-base-normal-low-star-rank'],
    ['rank missing',(()=>{const {star,...rest}=h;return rest})(),u,'unverified-murphy-base-normal-low-star-rank'],
    ['unknown carry',{...h,skills:[carry(row.id,row.ml),carry(999999,1,2)]},u,'unverified-murphy-base-normal-low-star-carry'],
    ['duplicate slot',{...h,skills:[carry(row.id,row.ml),carry(500660,1,1)]},u,'unverified-murphy-base-normal-low-star-carry'],
    ['duplicate skill',{...h,skills:[carry(row.id,row.ml),carry(row.id,row.ml,2)]},u,'unverified-murphy-base-normal-low-star-carry'],
    ['zero skill level',{...h,skills:[carry(row.id,0)]},u,'unverified-murphy-base-normal-low-star-carry'],
    ['no parent',{...h,skills:[carry(500660,1)]},u,'missing-or-competing-murphy-base-normal-low-star-parent'],
    ['parent in slot 2',{...h,skills:[carry(row.id,row.ml,2)]},u,'unverified-murphy-base-normal-low-star-carry'],
    ['EW replacement carried',{...h,skills:[carry(row.id,row.ml),carry(500642,5,2)]},u,'missing-or-competing-murphy-base-normal-low-star-parent'],
    ['second base parent',{...h,skills:[carry(row.id,row.ml),carry(500603,10,2)]},u,'missing-or-competing-murphy-base-normal-low-star-parent'],
    ['top row only',{...h,skills:[carry(FIVE,30)],star:26},u,'missing-or-competing-murphy-base-normal-low-star-parent'],
    ['already projected',h,{...u,skills:[{id:row.id}]},'murphy-base-normal-low-star-parent-already-scheduled'],
    ['donor compiled',h,{...u,skills:[{id:DONOR}]},'murphy-base-normal-low-star-parent-already-scheduled'],
    ['top compiled',h,{...u,skills:[{id:FIVE}]},'murphy-base-normal-low-star-parent-already-scheduled'],
    ['EW row compiled',h,{...u,skills:[{id:500642}]},'murphy-base-normal-low-star-parent-already-scheduled'],
  ]
  for(const [name,raw,unit,reason] of cases){
    const out=projectV41MurphyBaseNormalLowStar(raw,unit,0)
    assert.equal(out.receipt,null,name);assert.equal(out.unit,unit,name);assert.equal(out.reason,reason,name)
  }
  // Idempotency: a second call on the projected unit abstains.
  const first=project(h)
  const again=projectV41MurphyBaseNormalLowStar(h,first.unit,0)
  assert.equal(again.receipt,null);assert.equal(again.reason,'murphy-base-normal-low-star-parent-already-scheduled')
  assert.equal(again.unit,first.unit)
})

test('V4, buffs-off and the EW family are untouched',()=>{
  for(const row of TIERS){
    const h=tierHero(row)
    assert.deepEqual(casts(simulate4({heroes:[h]},foe,model,1,{trace:true}),row.id),[])
    assert.deepEqual(receipts(run(h,{engineVersion:'v4'})),[])
    assert.deepEqual(receipts(run(h,{},{...model,buffs:0})),[])
    assert.deepEqual(casts(run(h,{},{...model,buffs:0}),row.id),[])
  }
  // The EW family still projects through its own module at weapon 1..30 and
  // never produces a base receipt.
  for(const [id,lv,star,weapon] of [[500640,1,1,1],[500642,5,11,10],[500644,20,21,30]]){
    const res=run(hero([carry(id,lv)],{star,weapon}))
    assert.equal(res.engineExperiment.applied.some(isMurphyLowStarReceipt),true,String(id))
    assert.equal(receipts(res).length,0,String(id))
  }
})

test('donor fit drift, a fitted lower row or dictionary drift fails closed and restores cleanly',()=>{
  const h=tierHero(TIERS[2])
  assert.equal(project(h).reason,null)
  const donor=skillOf(DONOR),savedMedian=donor.damageOverAttack.median,savedSlots=donor.enemySlots
  const dictRow=rowOf(500602),savedDr=dictRow.dr
  const had=Object.hasOwn(skillModel,'500602'),savedModel=skillModel['500602']
  try{
    donor.damageOverAttack.median=savedMedian+0.01
    assert.equal(project(h).reason,'unverified-murphy-base-normal-low-star-source')
    donor.damageOverAttack.median=savedMedian
    donor.enemySlots={...savedSlots,1:384}
    assert.equal(project(h).reason,'unverified-murphy-base-normal-low-star-source')
    donor.enemySlots=savedSlots
    assert.equal(project(h).reason,null)
    dictRow.dr=1.71
    assert.equal(project(h).reason,'unverified-murphy-base-normal-low-star-source')
    dictRow.dr=savedDr
    skillModel['500602']={...skillOf(DONOR),damageOverAttack:{n:10,p25:0.5,median:0.6,p75:0.7}}
    assert.equal(hasMurphyBaseNormalFittedDamageModel(500602),true)
    assert.equal(project(h).reason,'unverified-murphy-base-normal-low-star-source')
  } finally {
    donor.damageOverAttack.median=savedMedian;donor.enemySlots=savedSlots;dictRow.dr=savedDr
    if(had)skillModel['500602']=savedModel;else delete skillModel['500602']
  }
  assert.equal(project(h).reason,null)
  assert.equal(receipts(run(h)).length,1)
})

test('receipt validation rejects tampered math; the trilingual notes disclose the inherited donor limits',()=>{
  const h=tierHero(TIERS[4]),rc={...project(h).receipt,side:0}
  assert.equal(isMurphyBaseNormalLowStarReceipt(rc),true)
  const tampered=[
    {...rc,damageRatioFactor:99},{...rc,damageRatio:rc.damageRatio+1e-9},{...rc,damageRatio:0.5},
    {...rc,donorRatio:1.2208},{...rc,donorSkillId:500605},{...rc,weapon:1},{...rc,clockMs:9090},
    {...rc,star:3},{...rc,skillLv:21},{...rc,skillLv:0},{...rc,skillId:500605},{...rc,skillId:500640},
    {...rc,heroId:50007},{...rc,side:2},{...rc,slot:6},{...rc,slot:1.5},
    {...rc,parentScheduled:false},{...rc,evidence:'direct-report'},{...rc,reportVerified:true},
    {...rc,sourceVersion:'1.0.329'},{...rc,sourceNote:rc.sourceNote+' '},{...rc,kind:'murphy-low-star-normal'},
    null,undefined,42,'receipt'
  ]
  for(const bad of tampered)assert.equal(isMurphyBaseNormalLowStarReceipt(bad),false,JSON.stringify(bad))
  for(const lang of ['en','de','zh']){
    const [note]=murphyBaseNormalLowStarNotes([rc,{...rc,side:3},{...rc,skillId:500605}],lang)
    assert.ok(note.startsWith('A '+(heroes[HERO][lang]??heroes[HERO].name)+' · '),lang)
    assert.match(note,{en:/77\.03% of the donor damage ratio/,de:/77\.03 % des Donor-Schadensverhältnisses/,zh:/donor 伤害系数的77\.03%/}[lang])
    assert.match(note,{en:/inherited from the EW donor and was not validated for the base rows/,
      de:/stammt vom Donor und wurde für die Basiszeilen nicht validiert/,
      zh:/取自 EW donor，未针对基础行验证/}[lang])
    assert.match(note,{en:/no base native positive cohort exists/,de:/native positive Basis-Kohorte existiert nicht/,
      zh:/不存在基础原生正样本/}[lang])
    assert.match(note,{en:/Not report-confirmed\./,de:/Nicht durch Kampfberichte bestätigt\./,zh:/未经战报确认。/}[lang])
    assert.deepEqual(v41MurphyBaseNormalLowStarNotes([rc],lang),[note])
    const view=simulationRulePresentation({engineApplied:[rc]},lang)
    assert.deepEqual(view.sides[0],[note.slice(2)]);assert.equal(view.hasUnlisted,false)
  }
  assert.equal(murphyBaseNormalLowStarNotes([rc],'fr').length,1)
})
