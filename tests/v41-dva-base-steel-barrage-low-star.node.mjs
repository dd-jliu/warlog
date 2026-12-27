// WL-409: DVA base Steel Barrage low-star tiers 501710-501714.
// The five-star 501715 donor, the 501760-501765 exclusive-weapon replacement and
// the catalog-only 501799 triggered attack are unchanged; the projected tiers
// are V4.1-only skill-table estimates. Counts and values below come from the
// pinned dictionary rows in src/dict/heroskills.js and the fitted 501715 model;
// the pinned 1.0.328 tables archive was not re-read for this change.
import test from 'node:test'
import assert from 'node:assert/strict'
import {builtinModel4,lineUp4} from '../src/sim4.js'
import {simulate4WithEngine} from '../src/sim41.js'
import {simulationRulePresentation} from '../src/simulator-rule-notes.js'
import {heroSkills} from '../src/dict/heroskills.js'
import {skillOf} from '../src/skillmodel.js'
import {isDvaSteelBarrageLowStarReceipt,dvaSteelBarrageLowStarNotes,dvaSteelBarrageLowStarFactor,projectV41DvaSteelBarrageLowStar} from '../src/sim41-dva-steel-barrage-low-star.js'

const DVA=50017,FIVE=501715
const ids=[501710,501711,501712,501713,501714,501715]
const caps=[1,1,5,10,20,30]
const ranks=[1,6,11,16,21,26]
const drs=[1,1.3,1.7,2.2,2.85,3.7]
const versions=['v4','v4.1']
const HP=100_000_000
const DONOR_RATIO=1.7707
const model={...builtinModel4,cap:25,seed:1397,spread:0,buffs:0,shields:0,scale:0}
const hero=(id,hp=HP)=>({id,hp,unitType:1,weapon:0,gear:[],effects:[{effectId:50015,value:50000}]})
const foe=(alive=[0,1,2,3,4],gorilla=true)=>({
  heroes:[50007,50006,50009,50016,50019].map((id,i)=>hero(id,alive.includes(i)?HP:0)),
  ...(gorilla?{gorilla:{id:150001,hp:HP,soldiers:500,skills:[],effects:[]}}:{})
})
const carryRow=i=>({skillId:ids[i],skillLv:caps[i],slot:2})
const projected=(i,overrides={})=>({heroes:[{...hero(DVA),level:150,star:ranks[i],skills:[carryRow(i)],...overrides}]})
const eventsOf=(res,i)=>res.trace.filter(e=>e.side===0&&e.heroId===DVA&&e.skillId===ids[i])
const run=(version,i,opts={},overrides={})=>eventsOf(
  simulate4WithEngine(projected(i,overrides),foe(opts.alive,opts.gorilla),{...model,...(opts.model??{})},1,
    {engineVersion:version,trace:true}),i)
const project=(i,overrides={})=>{
  const lineup=projected(i,overrides),raw=lineup.heroes[0]
  return projectV41DvaSteelBarrageLowStar(raw,lineUp4(lineup)[0],0)
}
const receiptOf=i=>{
  const trial=project(i)
  assert.ok(trial.receipt,'projection receipt for '+ids[i])
  return {...trial.receipt,side:0}
}

test('declared dictionary rows match the pinned source for 501710-501715',()=>{
  const source=heroSkills[DVA].skills
  for(const [i,id] of ids.entries()){
    const r=source.find(s=>s.id===id)
    assert.equal(r.g,501710,String(id))
    assert.equal(r.s??0,i,String(id))
    assert.equal(r.nr,ranks[i],String(id))
    assert.equal(r.ml,caps[i],String(id))
    assert.equal(r.dr,drs[i],String(id))
    assert.equal(r.at,1,String(id))
    assert.equal(r.iv,10000,String(id))
    assert.equal(r.cd,10000,String(id))
    assert.equal(r.rg,40,String(id))
    assert.equal(r.pr,2,String(id))
    assert.equal(r.dt,2,String(id))
    assert.equal(r.oc,'4',String(id))
    // The base family declares no basic attack, buff, marker or child.
    for(const k of ['na','bf','bc','dp','tt','tp','tg']) assert.equal(r[k],undefined,String(id)+' '+k)
  }
  const measured=skillOf(FIVE)
  assert.deepEqual(measured.heroes,[DVA])
  // The donor is a single sample: one cast, one caster, one damage observation.
  assert.equal(measured.casts,1)
  assert.equal(measured.casters,1)
  assert.equal(measured.castsWithDamage,1)
  assert.equal(measured.damageOverAttack.n,1)
  assert.equal(measured.damageOverAttack.median,DONOR_RATIO)
  assert.equal(measured.hits,6)
  assert.equal(measured.critHits,5)
  assert.equal(measured.intervalMs,null)
  assert.equal(measured.firstCastMs,9090)
  assert.equal(measured.burst,1)
  assert.equal(measured.targetRule,null)
  for(const id of ids.slice(0,5)) assert.equal(skillOf(id),null,String(id))
  // The EW10 replacement family and the catalog-only trigger are separate rows.
  const ew=source.find(s=>s.id===501760),child=source.find(s=>s.id===501799)
  assert.equal(ew.g,501760);assert.equal(ew.bf,'501742')
  assert.equal(child.g,501799);assert.equal(child.tp,501710);assert.equal(child.tg,501710)
})

test('only the fitted five-star carry compiles natively, and it keeps its single 9090 ms resolution',()=>{
  for(const [i,id] of ids.entries()){
    assert.equal(lineUp4(projected(i))[0].skills.filter(s=>s.id===id).length,i===5?1:0,String(id))
    const v4=run('v4',i)
    assert.deepEqual(v4.map(e=>e.t),i===5?[9090]:[],'v4 '+id)
    if(i===5){
      assert.deepEqual(run('v4.1',i).map(e=>e.t),[9090],'v4.1 '+id)
      assert.equal(run('v4.1',i)[0].hits.length,6,'the donor still reaches all six targets')
    }
  }
})

test('the projected tiers dispatch only in v4.1, on the declared 10000 ms source clock',()=>{
  for(const [i,id] of ids.entries()){
    if(i===5)continue
    assert.deepEqual(run('v4',i),[],'v4 '+id)
    assert.deepEqual(run('v4.1',i).map(e=>e.t),[10000,20000],'v4.1 '+id)
    assert.equal(run('v4.1',i).some(e=>e.t===9090),false,id+' never uses the donor clock')
  }
})

test('a projected tier deals the fitted donor damage times the declared dr ratio on every hit',()=>{
  const donor=new Map()
  for(const hit of run('v4.1',5)[0].hits) donor.set(hit.slot,hit.damage)
  assert.equal(donor.size,6,'the donor reaches all five regulars and Gorilla')
  for(const hit of donor.values()) assert.ok(hit>0)
  for(const [i,dr] of [[0,1],[1,1.3],[2,1.7],[3,2.2],[4,2.85]]){
    const casts=run('v4.1',i)
    assert.ok(casts.length>=1,String(ids[i])+' casts')
    for(const hit of casts[0].hits){
      const expected=donor.get(hit.slot)*dr/3.7
      assert.ok(Number.isFinite(expected)&&expected>0,String(ids[i])+' slot '+hit.slot+' has a donor hit')
      assert.ok(Math.abs(hit.damage-expected)<=Math.abs(expected)*1e-9,
        String(ids[i])+' slot '+hit.slot+' damage '+hit.damage+' vs '+expected)
    }
  }
  // Every tier declares its own dr, so no two tiers share a ratio.
  const damages=ids.slice(0,5).map((id,i)=>run('v4.1',i)[0].hits[0].damage)
  assert.equal(new Set(damages).size,5,'five distinct tier damages')
})

test('a projected tier reaches at most six distinct living targets and never a dead slot',()=>{
  for(const [i,id] of ids.entries()){
    if(i===5)continue
    for(const [alive,gorilla] of [[[0,1,2,3,4],true],[[0,1,2,3,4],false],[[2],false],[[0,4],true]]){
      const pool=alive.length+(gorilla?1:0)
      for(const cast of run('v4.1',i,{alive,gorilla})){
        const slots=cast.hits.map(h=>h.slot)
        assert.equal(slots.length,Math.min(6,pool),id+' pool '+pool)
        assert.equal(new Set(slots).size,slots.length,id+' distinct')
        for(const slot of slots){
          assert.ok(slot>=1&&slot<=6,id+' slot '+slot)
          assert.ok(alive.includes(slot-1)||slot===6,id+' never targets a dead regular')
          assert.ok(cast.hits.find(h=>h.slot===slot).damage>0,id+' real damage on slot '+slot)
        }
      }
    }
    // The full pool really does reach all five regulars and Gorilla.
    assert.deepEqual([...run('v4.1',i)[0].hits.map(h=>h.slot)].sort((a,b)=>a-b),[1,2,3,4,5,6],id)
  }
})

test('no buff, marker or child is projected: the compiled row carries none',()=>{
  const trial=project(2)
  assert.equal(trial.reason,null)
  const skill=trial.unit.skills.find(s=>s.id===501712)
  assert.ok(skill)
  assert.equal(skill.at,10000)
  assert.equal(skill.every,10000)
  assert.equal(skill.ratio,DONOR_RATIO*(1.7/3.7))
  assert.equal(skill.enemyCount,6)
  assert.equal(skill.gorilla,1)
  assert.equal(skill.rule,null)
  assert.deepEqual(skill.buffs,[])
  assert.equal(skill.shield,null)
  assert.deepEqual(skill.slots,{1:1,2:1,3:1,4:1,5:1})
  // The engine grants no 501742 marker and writes no child skill for the tier.
  const res=simulate4WithEngine(projected(2),foe(),model,1,{engineVersion:'v4.1',trace:true})
  assert.equal(res.trace.some(e=>e.side===0&&e.heroId===DVA&&e.skillId!==501712),false)
})

test('501714 is the four-star tier: rank 21-25, cap Lv.20, declared dr 2.85',()=>{
  const receipt=receiptOf(4)
  assert.deepEqual([receipt.skillId,receipt.star,receipt.skillLv,receipt.targetCount,receipt.clockMs],
    [501714,4,20,6,10000])
  assert.equal(receipt.damageRatio,DONOR_RATIO*(2.85/3.7))
  assert.equal(receipt.donorFitCasts,1)
  assert.equal(receipt.donorDamageSamples,1)
  for(const [overrides,reason] of [
    [{star:20},'unverified-dva-steel-barrage-low-star-rank'],
    [{star:26},'unverified-dva-steel-barrage-low-star-rank'],
    [{skills:[{skillId:501714,skillLv:21,slot:2}]},'unverified-dva-steel-barrage-low-star-skill-level']
  ]){
    const out=project(4,overrides)
    assert.equal(out.receipt,null,JSON.stringify(overrides))
    assert.equal(out.reason,reason,JSON.stringify(overrides))
  }
  for(const star of [21,22,23,24,25]) assert.ok(project(4,{star}).receipt,'star '+star)
})

test('the projected tiers are mutually exclusive with each other, the five-star row and the EW10 family',()=>{
  const competing=[
    [carryRow(0),{skillId:501712,skillLv:5,slot:3}],
    [carryRow(0),{skillId:FIVE,skillLv:30,slot:3}],
    [carryRow(0),{skillId:501760,skillLv:1,slot:3}],
    [carryRow(0),{skillId:501765,skillLv:30,slot:3}]
  ]
  for(const skills of competing){
    const out=project(0,{skills})
    assert.equal(out.receipt,null,JSON.stringify(skills))
    assert.equal(out.reason,'missing-or-competing-dva-steel-barrage-low-star-parent',JSON.stringify(skills))
    const res=simulate4WithEngine({heroes:[{...hero(DVA),level:150,star:1,skills}]},foe(),model,1,
      {engineVersion:'v4.1',trace:true})
    assert.equal(eventsOf(res,0).length,0,JSON.stringify(skills)+' does not dispatch')
  }
  const five=project(5)
  assert.equal(five.receipt,null)
  assert.equal(five.reason,'missing-or-competing-dva-steel-barrage-low-star-parent')
  // The five-star carry itself still dispatches exactly once.
  assert.deepEqual(run('v4.1',5).map(e=>e.t),[9090])
})

test('the base tactic is kept up to EW9: weapon 0..9 projects, EW10+ and malformed weapon values abstain',()=>{
  for(const weapon of [0,1,5,9]){
    const out=project(0,{weapon})
    assert.ok(out.receipt,'weapon '+weapon)
    assert.equal(out.receipt.weapon,weapon)
    assert.deepEqual(run('v4.1',0,{},{weapon}).map(e=>e.t),[10000,20000],'weapon '+weapon)
  }
  for(const weapon of [10,20,30,31,-1,1.5,'1',null,undefined]){
    const out=project(0,{weapon})
    assert.equal(out.receipt,null,'weapon '+String(weapon))
    assert.equal(out.reason,'unverified-dva-steel-barrage-low-star-weapon','weapon '+String(weapon))
    assert.deepEqual(run('v4.1',0,{},{weapon}),[],'weapon '+String(weapon)+' does not dispatch')
    assert.deepEqual(run('v4',0,{},{weapon}),[],'v4 weapon '+String(weapon))
  }
})

test('a contradictory actor, carry shape, level or star abstains',()=>{
  const cases=[
    [{level:0},'unverified-dva-steel-barrage-low-star-actor'],
    [{unitType:4},'unverified-dva-steel-barrage-low-star-actor'],
    [{id:50016},'unverified-dva-steel-barrage-low-star-actor'],
    [{star:26},'unverified-dva-steel-barrage-low-star-rank'],
    [{star:0},'unverified-dva-steel-barrage-low-star-rank'],
    [{skills:[{skillId:501710,skillLv:2,slot:2}]},'unverified-dva-steel-barrage-low-star-skill-level'],
    [{skills:[{skillId:501710,skillLv:1,slot:3}]},'unverified-dva-steel-barrage-low-star-carry'],
    [{skills:[{skillId:501710,skillLv:1,slot:1}]},'unverified-dva-steel-barrage-low-star-carry'],
    [{skills:[]},'unverified-dva-steel-barrage-low-star-carry'],
    [{skills:[{skillId:501710,skillLv:1,slot:2},{skillId:999999,skillLv:1,slot:3}]},'unverified-dva-steel-barrage-low-star-carry'],
    [{skills:[{skillId:501710,skillLv:1,slot:2},{skillId:501720,skillLv:1,slot:2}]},'unverified-dva-steel-barrage-low-star-carry']
  ]
  for(const [overrides,reason] of cases){
    const out=project(0,overrides)
    assert.equal(out.receipt,null,JSON.stringify(overrides))
    assert.equal(out.reason,reason,JSON.stringify(overrides))
  }
  // A tier only projects inside its own five ranks: 501711 needs rank 6-10.
  assert.equal(project(1,{star:5}).reason,'unverified-dva-steel-barrage-low-star-rank')
  assert.equal(project(1,{star:11}).reason,'unverified-dva-steel-barrage-low-star-rank')
  assert.ok(project(1,{star:6}).receipt)
  assert.ok(project(1,{star:10}).receipt)
})

test('a second call on the same unit abstains (idempotency)',()=>{
  const lineup=projected(2),raw=lineup.heroes[0],unit=lineUp4(lineup)[0]
  const first=projectV41DvaSteelBarrageLowStar(raw,unit,0)
  assert.equal(first.reason,null)
  const second=projectV41DvaSteelBarrageLowStar(raw,first.unit,0)
  assert.equal(second.receipt,null)
  assert.equal(second.reason,'dva-steel-barrage-low-star-parent-already-scheduled')
})

test('dvaSteelBarrageLowStarFactor scales the declared dr against the five-star dr',()=>{
  const expected={501710:1/3.7,501711:1.3/3.7,501712:1.7/3.7,501713:2.2/3.7,501714:2.85/3.7}
  for(const [id,factor] of Object.entries(expected)) assert.equal(dvaSteelBarrageLowStarFactor(Number(id)),factor)
  assert.equal(dvaSteelBarrageLowStarFactor(FIVE),null)
  assert.equal(dvaSteelBarrageLowStarFactor(501760),null)
  assert.equal(dvaSteelBarrageLowStarFactor(999),null)
})

test('isDvaSteelBarrageLowStarReceipt validates receipt shape and rejects tampered math',()=>{
  const valid=receiptOf(0)
  assert.equal(valid.skillId,501710)
  assert.equal(valid.damageRatio,DONOR_RATIO*(1/3.7))
  assert.equal(valid.targetCount,6)
  assert.equal(valid.donorFitCasts,1)
  assert.equal(valid.donorDamageSamples,1)
  assert.equal(isDvaSteelBarrageLowStarReceipt(valid),true)
  assert.equal(isDvaSteelBarrageLowStarReceipt({...valid,skillId:FIVE}),false)
  assert.equal(isDvaSteelBarrageLowStarReceipt({...valid,side:2}),false)
  assert.equal(isDvaSteelBarrageLowStarReceipt({...valid,damageRatioFactor:99}),false)
  assert.equal(isDvaSteelBarrageLowStarReceipt({...valid,damageRatio:valid.damageRatio*2}),false)
  assert.equal(isDvaSteelBarrageLowStarReceipt({...valid,donorRatio:2.5989}),false)
  assert.equal(isDvaSteelBarrageLowStarReceipt({...valid,targetCount:5}),false)
  assert.equal(isDvaSteelBarrageLowStarReceipt({...valid,donorFitCasts:4}),false)
  assert.equal(isDvaSteelBarrageLowStarReceipt({...valid,donorDamageSamples:4}),false)
  assert.equal(isDvaSteelBarrageLowStarReceipt({...valid,clockMs:9090}),false)
  assert.equal(isDvaSteelBarrageLowStarReceipt({...valid,weapon:10}),false)
  assert.equal(isDvaSteelBarrageLowStarReceipt({...valid,skillLv:2}),false)
  assert.equal(isDvaSteelBarrageLowStarReceipt({...valid,evidence:'report-verified'}),false)
  assert.equal(isDvaSteelBarrageLowStarReceipt({...valid,reportVerified:true}),false)
  assert.equal(isDvaSteelBarrageLowStarReceipt({...valid,sourceNote:'forged'}),false)
  assert.equal(isDvaSteelBarrageLowStarReceipt(null),false)
  // The engine's own applied row is a valid receipt.
  const res=simulate4WithEngine(projected(2),foe(),model,1,{engineVersion:'v4.1',trace:true})
  const applied=res.engineExperiment.applied.filter(r=>r.kind==='dva-steel-barrage-low-star-tactic')
  assert.equal(applied.length,1)
  assert.equal(isDvaSteelBarrageLowStarReceipt(applied[0]),true)
})

const LIMITS={
  en:['scaled linearly by the declared dr','single cast by a single caster','single-sample ratio','up to six distinct living targets','declared 10000 ms source clock','weapon 0-9','No buff, marker or child skill is projected'],
  zh:['按声明 dr 线性缩放','仅由单次施放、单名施放者拟合','单样本系数','最多 6 个不同的存活目标','声明的 10000 ms 源表时钟','专武 0–9 级','不投影任何增益、标记或子技能'],
  de:['linear mit dem deklarierten dr skaliert','aus einem einzigen Einsatz eines einzigen Zaubernden','Verhältnis aus einer einzigen Stichprobe','bis zu sechs verschiedene lebende Ziele','deklarierte Quell-Takt von 10000 ms','Waffe 0-9','Kein Bonus, Marker oder Kind-Skill wird projiziert']
}

test('dvaSteelBarrageLowStarNotes produces trilingual output with the tier percentage and the single-sample disclosure',()=>{
  const receipt=receiptOf(4)
  for(const [lang,heroName,expected] of [['en','DVA','77.03%'],['zh','DVA','77.03%'],['de','DVA','77.03 %']]){
    const notes=dvaSteelBarrageLowStarNotes([receipt],lang)
    assert.equal(notes.length,1,lang)
    assert.ok(notes[0].startsWith('A '+heroName+' · '),lang+': '+notes[0])
    assert.ok(notes[0].includes(expected),lang+': '+notes[0])
    for(const needle of LIMITS[lang]) assert.ok(notes[0].includes(needle),lang+': '+needle)
  }
  // The five-star row and the EW10 family are never low-star notes.
  assert.deepEqual(dvaSteelBarrageLowStarNotes([{...receipt,skillId:FIVE}],'en'),[])
  assert.deepEqual(dvaSteelBarrageLowStarNotes([{...receipt,skillId:501760}],'en'),[])
  assert.deepEqual(dvaSteelBarrageLowStarNotes(undefined,'en'),[])
})

test('the disclosure reaches the rendered simulator rule lists, not only the stored receipt',()=>{
  for(const lang of ['en','zh','de']){
    const note=simulationRulePresentation({engineApplied:[receiptOf(0)]},lang)
    const rendered=[...note.sides[0],...note.sides[1],...note.rest].join('\n')
    assert.equal(note.showScope,true,lang)
    for(const needle of LIMITS[lang]) assert.ok(rendered.includes(needle),lang+': '+needle)
  }
})

test('an EW10+ Steel Barrage II carry is untouched by the base projection',()=>{
  const h={...hero(DVA),level:150,star:26,weapon:10,
    skills:[{skillId:501755,skillLv:30,slot:1},{skillId:501765,skillLv:30,slot:2}]}
  const res=simulate4WithEngine({heroes:[h]},foe(),model,1,{engineVersion:'v4.1',trace:true})
  assert.equal(res.engineExperiment.applied.some(isDvaSteelBarrageLowStarReceipt),false)
  assert.equal(res.trace.some(e=>e.side===0&&e.heroId===DVA&&e.skillId===501765),true)
})
