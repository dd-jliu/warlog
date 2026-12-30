// Kimberly base Barrage Strike 500910-500914: dedicated checks of the V4.1-only
// bounded table projection (2026-12-29 fixed-formula ruling). Sources, formula,
// clock, packet expansion, target draw, guards, V4 / buffs-off abstention, donor
// and dictionary drift, idempotency, receipt tampering and trilingual notes.
import test from 'node:test'
import assert from 'node:assert/strict'
import {heroSkills} from '../src/dict/heroskills.js'
import {heroes} from '../src/dict/heroes.js'
import {skillModel} from '../src/dict/skillmodel.js'
import {skillOf} from '../src/skillmodel.js'
import {builtinModel4,lineUp4,loadoutOf,simulate4} from '../src/sim4.js'
import {simulate4WithEngine} from '../src/sim41.js'
import {projectV41KimberlyBaseBarrageLowStar,isKimberlyBaseBarrageLowStarReceipt,
  kimberlyBaseBarrageLowStarNotes,kimberlyBaseBarrageLowStarFactor,
  kimberlyBaseBarrageNominalOffsets,hasKimberlyBaseBarrageFittedDamageModel} from '../src/sim41-kimberly-base-barrage-low-star.js'
import {isV41KimberlyBarrageVolleyReceipt} from '../src/sim41-kimberly-barrage-volley.js'
import {v41KimberlyBaseBarrageLowStarNotes,simulationScheduleStatus} from '../src/sim41-basic-star-output.js'
import {simulationRulePresentation} from '../src/simulator-rule-notes.js'

const HERO=50009,DONOR=500955,FIVE=500915,DONOR_DR=2.2,DONOR_RATIO=0.0887,CLOCK_MS=10000
const rowOf=id=>heroSkills[HERO].skills.find(s=>s.id===id)
const TIERS=[500910,500911,500912,500913,500914].map(id=>rowOf(id))
const PACKETS=[8,8,12,12,16]
const hero=(skills=[],fields={})=>({id:HERO,unitType:1,hp:100_000_000,soldiers:100,gear:[],level:150,
  star:1,weapon:0,effects:[{effectId:50015,value:10000}],skills,...fields})
const carry=(skillId,skillLv,slot=2)=>({skillId,skillLv,slot})
const foeHero=id=>({id,unitType:1,hp:100_000_000,soldiers:100,gear:[],level:150,star:26,weapon:0,
  effects:[{effectId:50015,value:10000}],skills:[]})
const foe={heroes:[foeHero(50010)]}
const wideFoe={heroes:[50010,50011,50012,50013,50014].map(foeHero)}
const model={...builtinModel4,buffs:1,shields:0,counter:0,defScale:0,scale:0,spread:0,seed:1397,cap:40}
const run=(h,opts={},m=model,opponent=foe)=>simulate4WithEngine({heroes:[h]},opponent,m,1,{engineVersion:'v4.1',trace:true,...opts})
const unitOf=h=>lineUp4({heroes:[h]})[0]
const project=(h,unit=unitOf(h))=>projectV41KimberlyBaseBarrageLowStar(h,unit,0)
const casts=(res,id)=>res.trace.filter(e=>e.heroId===HERO&&e.skillId===id)
const receipts=res=>res.engineExperiment?.applied?.filter(isKimberlyBaseBarrageLowStarReceipt)??[]
const tierHero=(row,fields={})=>hero([carry(row.id,row.ml)],{star:row.nr,...fields})
const near=(a,b)=>Math.abs(a-b)<=Math.max(1,Math.abs(b))*1e-10

test('the declared dictionary rows match the pinned source for 500910-500915; 500955 is the fitted EW donor',()=>{
  for(const row of TIERS){
    assert.equal(row.g,500910);assert.equal(row.at,1);assert.equal(row.iv,CLOCK_MS);assert.equal(row.cd,CLOCK_MS)
    assert.equal(row.rg,35);assert.equal(row.pr,2);assert.equal(row.dt,2);assert.equal(row.oc,'4')
    for(const k of ['na','dp','bf','pp','bc','tt','pv'])assert.equal(row[k],undefined,row.id+' '+k)
    assert.equal(skillOf(row.id),null,String(row.id))
    assert.equal(hasKimberlyBaseBarrageFittedDamageModel(row.id),false,String(row.id))
  }
  assert.deepEqual(TIERS.map(r=>[r.s??0,r.ml,r.nr,r.dr]),[[0,1,1,1],[1,1,6,1.3],[2,5,11,1.3],[3,10,16,1.7],[4,20,21,1.7]])
  const top=rowOf(FIVE)
  assert.deepEqual([top.g,top.s,top.ml,top.nr,top.dr,top.iv,top.cd,top.at,top.rg,top.pr,top.dt,top.oc],
    [500910,5,30,26,2.2,CLOCK_MS,CLOCK_MS,1,35,2,2,'4'])
  assert.equal(skillOf(FIVE),null);assert.equal(hasKimberlyBaseBarrageFittedDamageModel(FIVE),false)
  assert.equal(rowOf(500950).g,500950);assert.equal(rowOf(DONOR).g,500950)
  const donor=skillOf(DONOR)
  assert.deepEqual(donor.heroes,[HERO]);assert.equal(donor.intervalMs,9090);assert.equal(donor.firstCastMs,9090)
  assert.equal(donor.damageOverAttack.median,DONOR_RATIO);assert.equal(donor.damageOverAttack.n,5487)
  assert.equal(donor.targetRule.accuracy,0.331)
  assert.deepEqual(donor.enemySlots,{1:24,2:31,3:21,4:29,5:25,gorilla:20})
  assert.deepEqual(Object.keys(donor.buffs),[])
  assert.equal(kimberlyBaseBarrageLowStarFactor(FIVE),null)
  assert.equal(kimberlyBaseBarrageLowStarFactor(500950),null)
  assert.equal(kimberlyBaseBarrageLowStarFactor(undefined),null)
  for(const row of TIERS)assert.equal(kimberlyBaseBarrageLowStarFactor(row.id),row.dr/DONOR_DR)
  // The configured packet counts of the pinned rows and their nominal offsets.
  assert.deepEqual(TIERS.map(r=>kimberlyBaseBarrageNominalOffsets(PACKETS[r.s??0]).length),PACKETS)
  assert.deepEqual([...kimberlyBaseBarrageNominalOffsets(8)],[0,200,400,600,800,1000,1200,1400])
  assert.equal(kimberlyBaseBarrageNominalOffsets(16).at(-1),3000)
  assert.equal(kimberlyBaseBarrageNominalOffsets(0),null)
  assert.equal(kimberlyBaseBarrageNominalOffsets(1.5),null)
})

test('each tier copies the donor template, scales the per-packet ratio by declared dr and expands one 10000 ms dispatch into its packet count',()=>{
  const donor=loadoutOf({id:HERO,skills:[{skillId:DONOR,skillLv:30}]})[0]
  const donorSnapshot=structuredClone({...donor,state:donor.state,slots:donor.slots})
  for(const row of TIERS){
    const h=tierHero(row),out=project(h)
    assert.equal(out.reason,null,String(row.id))
    const ps=out.unit.skills.at(-1),factor=row.dr/DONOR_DR,packets=PACKETS[row.s??0]
    assert.equal(ps.id,row.id);assert.equal(ps.at,CLOCK_MS);assert.equal(ps.every,CLOCK_MS)
    assert.equal(ps.ratio,DONOR_RATIO*factor);assert.equal(ps.enemyCount,1);assert.equal(ps.rule,null)
    assert.equal(ps.shield,null);assert.deepEqual(ps.buffs,[]);assert.equal(ps.volley,packets)
    assert.deepEqual(ps.slots,donor.slots);assert.equal(ps.gorilla,20);assert.deepEqual(ps.state,donor.state)
    assert.notEqual(ps.slots,donor.slots);assert.notEqual(ps.state,donor.state)
    // The donor template itself is never mutated.
    assert.deepEqual({...donor,state:donor.state,slots:donor.slots},donorSnapshot)
    const rc=out.receipt
    assert.equal(isKimberlyBaseBarrageLowStarReceipt({...rc,side:0}),true)
    assert.deepEqual([rc.kind,rc.skillId,rc.star,rc.skillLv,rc.weapon,rc.clockMs,rc.repeatMs,rc.donorRatio,
      rc.donorSkillId,rc.parentScheduled,rc.packetCount,rc.declaredTargets,rc.nominalPacketIntervalMs,
      rc.arrivalTimingSimulated,rc.targetGorillaWeight,rc.targetWeightTotal,rc.targetWeightsInheritedFrom,
      rc.evidence,rc.reportVerified,rc.sourceVersion],
      ['kimberly-base-barrage-low-star-tactic',row.id,row.s??0,row.ml,0,CLOCK_MS,CLOCK_MS,DONOR_RATIO,DONOR,true,
        packets,1,200,false,20,129,DONOR,'skill-table-estimate',false,'1.0.328'])
    assert.equal(rc.damageRatioFactor,factor);assert.equal(rc.damageRatio,DONOR_RATIO*factor)
    assert.equal(rc.perPacketRatio,rc.damageRatio)
    assert.deepEqual(rc.targetWeights,{1:24,2:31,3:21,4:29,5:25})
    assert.deepEqual([...rc.nominalPacketOffsetsMs],Array.from({length:packets},(_,k)=>k*200))
    // Real scheduling, real packets and real damage in the engine.
    const res=run(h),events=casts(res,row.id)
    assert.deepEqual(events.slice(0,4).map(e=>e.t),[10000,20000,30000,40000],String(row.id))
    assert.ok(events.every(e=>e.hits.length===packets&&e.hits.every(x=>x.damage>0)),String(row.id))
    // One living opponent: every packet lands on it, so the packets are drawn
    // independently with replacement, never as distinct declared targets.
    assert.ok(events.every(e=>e.hits.every(x=>x.slot===1)),String(row.id))
    assert.equal(res.trace.some(e=>e.heroId===HERO&&e.skillId===DONOR),false)
    assert.equal(res.trace.some(e=>e.heroId===HERO&&e.skillId===FIVE),false)
    assert.equal(receipts(res).length,1)
    assert.deepEqual(receipts(res)[0].damageRatio,rc.damageRatio)
    assert.equal(receipts(res)[0].packetCount,packets)
    const status=simulationScheduleStatus([{heroes:[h]},foe],res.engineExperiment)[0][0]
    assert.ok(status.scheduled&&!status.omitted.includes(row.id))
  }
})

test('per-packet damage is exactly the donor per-entry ratio scaled by declared dr, and packets reach non-front slots',()=>{
  // Same packet count and identical weights consume the identical draw sequence,
  // so the per-packet damage of two tiers is exactly their declared dr ratio.
  for(const [low,high] of [[500910,500911],[500912,500913]]){
    const a=casts(run(tierHero(rowOf(low))),low)[0].hits,b=casts(run(tierHero(rowOf(high))),high)[0].hits
    assert.equal(a.length,b.length)
    for(let k=0;k<a.length;k++)assert.ok(near(b[k].damage,a[k].damage*rowOf(high).dr/rowOf(low).dr),low+'/'+high+' packet '+k)
  }
  // Five living opponents: the inherited donor weights put packets on rear slots
  // as well, and a single dispatch can repeat a recipient.
  const res=run(tierHero(rowOf(500914)),{},model,wideFoe)
  const first=casts(res,500914)[0].hits.map(x=>x.slot)
  assert.equal(first.length,16)
  assert.ok(new Set(first).size<16,'replacement allows a repeated recipient')
  assert.ok(first.some(s=>s>=3),'inherited weights are not a front-only rule')
  const all=new Set(casts(res,500914).flatMap(e=>e.hits.map(x=>x.slot)))
  assert.ok(all.size>=4,'several distinct recipients across dispatches')
})

test('actor, weapon, carry, parent, rank, level and already-compiled guards abstain with their reasons',()=>{
  const row=TIERS[2],h=tierHero(row),u=unitOf(h)
  const cases=[
    ['weapon 10 (EW10 replaces the base tactic)',{...h,weapon:10},u,'unverified-kimberly-base-barrage-low-star-weapon'],
    ['weapon 30',{...h,weapon:30},u,'unverified-kimberly-base-barrage-low-star-weapon'],
    ['weapon missing',(()=>{const {weapon,...rest}=h;return rest})(),u,'unverified-kimberly-base-barrage-low-star-weapon'],
    ['weapon string',{...h,weapon:'0'},u,'unverified-kimberly-base-barrage-low-star-weapon'],
    ['weapon 1.5',{...h,weapon:1.5},u,'unverified-kimberly-base-barrage-low-star-weapon'],
    ['wrong hero',{...h,id:50007},u,'unverified-kimberly-base-barrage-low-star-actor'],
    ['unitType 4',{...h,unitType:4},u,'unverified-kimberly-base-barrage-low-star-actor'],
    ['level 0',{...h,level:0},u,'unverified-kimberly-base-barrage-low-star-actor'],
    ['level missing',(()=>{const {level,...rest}=h;return rest})(),u,'unverified-kimberly-base-barrage-low-star-actor'],
    ['hp mismatch',h,{...u,hp:u.hp+1},'unverified-kimberly-base-barrage-low-star-actor'],
    ['attack 0',h,{...u,attack:0},'unverified-kimberly-base-barrage-low-star-actor'],
    ['gorilla unit',h,{...u,gorilla:true},'unverified-kimberly-base-barrage-low-star-actor'],
    ['target false',h,{...u,target:false},'unverified-kimberly-base-barrage-low-star-actor'],
    ['air army',h,{...u,army:'air'},'unverified-kimberly-base-barrage-low-star-actor'],
    ['slot mismatch',h,{...u,slot:2},'unverified-kimberly-base-barrage-low-star-actor'],
    ['skill level above cap',{...h,skills:[carry(row.id,row.ml+1)]},u,'unverified-kimberly-base-barrage-low-star-skill-level'],
    ['rank below band',{...h,star:row.nr-1},u,'unverified-kimberly-base-barrage-low-star-rank'],
    ['rank above band',{...h,star:row.nr+5},u,'unverified-kimberly-base-barrage-low-star-rank'],
    ['rank missing',(()=>{const {star,...rest}=h;return rest})(),u,'unverified-kimberly-base-barrage-low-star-rank'],
    ['rank fractional',{...h,star:row.nr+0.5},u,'unverified-kimberly-base-barrage-low-star-rank'],
    ['unknown carry',{...h,skills:[carry(row.id,row.ml),carry(999999,1,1)]},u,'unverified-kimberly-base-barrage-low-star-carry'],
    ['duplicate slot',{...h,skills:[carry(row.id,row.ml),carry(500920,1,2)]},u,'unverified-kimberly-base-barrage-low-star-carry'],
    ['duplicate skill',{...h,skills:[carry(row.id,row.ml),carry(row.id,row.ml,1)]},u,'unverified-kimberly-base-barrage-low-star-carry'],
    ['zero skill level',{...h,skills:[carry(row.id,0)]},u,'unverified-kimberly-base-barrage-low-star-carry'],
    ['carry slot 9',{...h,skills:[carry(row.id,row.ml,9)]},u,'unverified-kimberly-base-barrage-low-star-carry'],
    ['no parent',{...h,skills:[carry(500920,1)]},u,'missing-or-competing-kimberly-base-barrage-low-star-parent'],
    ['parent in slot 1',{...h,skills:[carry(row.id,row.ml,1)]},u,'unverified-kimberly-base-barrage-low-star-carry'],
    ['EW replacement carried',{...h,skills:[carry(row.id,row.ml),carry(500952,5,1)]},u,'missing-or-competing-kimberly-base-barrage-low-star-parent'],
    ['second base parent',{...h,skills:[carry(row.id,row.ml),carry(500913,10,1)]},u,'missing-or-competing-kimberly-base-barrage-low-star-parent'],
    ['top row only',{...h,skills:[carry(FIVE,30)],star:26},u,'missing-or-competing-kimberly-base-barrage-low-star-parent'],
    ['already projected',h,{...u,skills:[{id:row.id}]},'kimberly-base-barrage-low-star-parent-already-scheduled'],
    ['donor compiled',h,{...u,skills:[{id:DONOR}]},'kimberly-base-barrage-low-star-parent-already-scheduled'],
    ['top compiled',h,{...u,skills:[{id:FIVE}]},'kimberly-base-barrage-low-star-parent-already-scheduled'],
    ['EW row compiled',h,{...u,skills:[{id:500952}]},'kimberly-base-barrage-low-star-parent-already-scheduled'],
    ['compiled skills missing',h,{...u,skills:null},'kimberly-base-barrage-low-star-parent-already-scheduled'],
  ]
  for(const [name,raw,unit,reason] of cases){
    const out=projectV41KimberlyBaseBarrageLowStar(raw,unit,0)
    assert.equal(out.receipt,null,name);assert.equal(out.unit,unit,name);assert.equal(out.reason,reason,name)
  }
  // A base normal and the base tactic can be carried together; the tactic
  // projection still requires its own slot-2 parent.
  const withNormal=hero([carry(500900,1,1),carry(row.id,row.ml,2)],{star:row.nr})
  assert.equal(project(withNormal).reason,null)
  // Idempotency: a second call on the projected unit abstains.
  const first=project(h)
  const again=projectV41KimberlyBaseBarrageLowStar(h,first.unit,0)
  assert.equal(again.receipt,null);assert.equal(again.reason,'kimberly-base-barrage-low-star-parent-already-scheduled')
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
  // The EW lower-star rows stay inactive (EW needs five stars), compile nothing
  // and never produce a base receipt.
  for(const [id,lv,star,weapon] of [[500950,30,1,10],[500952,30,11,20],[500954,30,21,30]]){
    const h=hero([carry(id,lv)],{star,weapon})
    assert.deepEqual(unitOf(h).skills,[])
    assert.equal(casts(run(h),id).length,0,String(id))
    assert.equal(receipts(run(h)).length,0,String(id))
  }
  const ew=run(hero([carry(DONOR,30)],{star:26,weapon:30}))
  assert.equal(ew.engineExperiment.applied.filter(isV41KimberlyBarrageVolleyReceipt).length,1)
  assert.equal(receipts(ew).length,0)
  assert.deepEqual(casts(ew,DONOR).slice(0,2).map(e=>e.t),[9090,18180])
})

test('donor fit drift, a fitted lower row or dictionary drift fails closed and restores cleanly',()=>{
  const h=tierHero(TIERS[2])
  assert.equal(project(h).reason,null)
  const donor=skillOf(DONOR),savedMedian=donor.damageOverAttack.median,savedSlots=donor.enemySlots
  const dictRow=rowOf(500912),savedDr=dictRow.dr,savedIv=dictRow.iv
  const had=Object.hasOwn(skillModel,'500912'),savedModel=skillModel['500912']
  try{
    donor.damageOverAttack.median=savedMedian+0.01
    assert.equal(project(h).reason,'unverified-kimberly-base-barrage-low-star-source')
    donor.damageOverAttack.median=savedMedian
    donor.enemySlots={...savedSlots,1:25}
    assert.equal(project(h).reason,'unverified-kimberly-base-barrage-low-star-source')
    donor.enemySlots=savedSlots
    assert.equal(project(h).reason,null)
    dictRow.dr=1.31
    assert.equal(project(h).reason,'unverified-kimberly-base-barrage-low-star-source')
    dictRow.dr=savedDr
    dictRow.iv=9090
    assert.equal(project(h).reason,'unverified-kimberly-base-barrage-low-star-source')
    dictRow.iv=savedIv
    assert.equal(project(h).reason,null)
    skillModel['500912']={...skillOf(DONOR),damageOverAttack:{n:10,p25:0.5,median:0.6,p75:0.7}}
    assert.equal(hasKimberlyBaseBarrageFittedDamageModel(500912),true)
    assert.equal(project(h).reason,'unverified-kimberly-base-barrage-low-star-source')
  } finally {
    donor.damageOverAttack.median=savedMedian;donor.enemySlots=savedSlots;dictRow.dr=savedDr;dictRow.iv=savedIv
    if(had)skillModel['500912']=savedModel;else delete skillModel['500912']
  }
  assert.equal(project(h).reason,null)
  assert.equal(receipts(run(h)).length,1)
})

test('receipt validation rejects tampered math; the trilingual notes disclose the inherited donor limits',()=>{
  const h=tierHero(TIERS[4]),rc={...project(h).receipt,side:0}
  assert.equal(isKimberlyBaseBarrageLowStarReceipt(rc),true)
  const tampered=[
    {...rc,damageRatioFactor:99},{...rc,damageRatio:rc.damageRatio+1e-9},{...rc,damageRatio:0.5},
    {...rc,perPacketRatio:rc.damageRatio+1e-9},{...rc,donorRatio:0.0888},{...rc,donorSkillId:500915},
    {...rc,weapon:10},{...rc,weapon:-1},{...rc,clockMs:9090},{...rc,repeatMs:9090},
    {...rc,packetCount:8},{...rc,packetCount:15},{...rc,declaredTargets:2},
    {...rc,nominalPacketIntervalMs:100},{...rc,nominalPacketOffsetsMs:rc.nominalPacketOffsetsMs.slice(1)},
    {...rc,nominalPacketOffsetsMs:[...rc.nominalPacketOffsetsMs.slice(0,15),3200]},
    {...rc,nominalPacketOffsetsMs:null},{...rc,arrivalTimingSimulated:true},
    {...rc,targetWeights:{...rc.targetWeights,1:25}},{...rc,targetWeights:{1:24,2:31,3:21,4:29}},
    {...rc,targetGorillaWeight:0},{...rc,targetWeightTotal:130},{...rc,targetWeightsInheritedFrom:500915},
    {...rc,star:3},{...rc,skillLv:21},{...rc,skillLv:0},{...rc,skillId:500915},{...rc,skillId:500950},
    {...rc,heroId:50007},{...rc,side:2},{...rc,slot:6},{...rc,slot:1.5},
    {...rc,parentScheduled:false},{...rc,evidence:'direct-report'},{...rc,reportVerified:true},
    {...rc,sourceVersion:'1.0.329'},{...rc,sourceNote:rc.sourceNote+' '},{...rc,kind:'kimberly-low-star-normal'},
    null,undefined,42,'receipt'
  ]
  for(const bad of tampered)assert.equal(isKimberlyBaseBarrageLowStarReceipt(bad),false,JSON.stringify(bad))
  for(const lang of ['en','de','zh']){
    const [note]=kimberlyBaseBarrageLowStarNotes([rc,{...rc,side:3},{...rc,skillId:500915}],lang)
    assert.ok(note.startsWith('A '+(heroes[HERO][lang]??heroes[HERO].name)+' · '),lang)
    assert.match(note,{en:/16 packets per cast, each at 77\.27% of the donor per-entry damage ratio/,
      de:/16 Pakete je Einsatz, jeweils mit 77\.27 % des Donor-Schadensverhältnisses je Eintrag/,
      zh:/每次施放 16 个弹包，每个为 donor 单条伤害系数的77\.27%/}[lang])
    assert.match(note,{en:/All packets settle at the dispatch clock/,de:/Alle Pakete werden zum Einsatzzeitpunkt/,
      zh:/所有弹包在施放时刻按当时的存活阵容结算/}[lang])
    assert.match(note,{en:/arrival timing is not simulated/,de:/Ankunftszeit wird nicht simuliert/,
      zh:/到达时序未模拟/}[lang])
    assert.match(note,{en:/Gorilla share 20\/129/,de:/Gorilla-Anteil 20\/129/,zh:/Gorilla 占比 20\/129/}[lang])
    assert.match(note,{en:/inherited from the EW donor 500955 and was not validated for the base rows/,
      de:/stammt vom EW-Donor 500955 und wurde für die Basiszeilen nicht validiert/,
      zh:/取自 EW donor 500955，未针对基础行验证/}[lang])
    assert.match(note,{en:/no base native positive cohort exists/,de:/native positive Basis-Kohorte existiert nicht/,
      zh:/不存在基础原生正样本/}[lang])
    assert.match(note,{en:/Weapon 0-9 only/,de:/Nur Waffe 0-9/,zh:/仅限专武 0–9 级/}[lang])
    assert.match(note,{en:/Not report-confirmed\./,de:/Nicht durch Kampfberichte bestätigt\./,zh:/未经战报确认。/}[lang])
    assert.deepEqual(v41KimberlyBaseBarrageLowStarNotes([rc],lang),[note])
    const view=simulationRulePresentation({engineApplied:[rc]},lang)
    assert.deepEqual(view.sides[0],[note.slice(2)]);assert.equal(view.hasUnlisted,false)
  }
  assert.equal(kimberlyBaseBarrageLowStarNotes([rc],'fr').length,1)
})
