// Engine end-to-end proof of the Adam base Counter Defense counter-attack
// (src/sim41-core.js). Every fixture is deterministic: one run, a fixed model
// seed, real compiled lineups from src/sim4.js and the real projection from
// src/sim41-adam-counter-defense-low-star.js.
//
// The counter-enabled and counter-disabled arms differ in exactly one thing:
// the counterMarkers field of the projected row. Removing that field from the
// compiled row is what "counter disabled" means, so a projection that adds a
// cast, a buff and a random draw is identical in both arms.
import test from 'node:test'
import assert from 'node:assert/strict'
import {heroSkills} from '../src/dict/heroskills.js'
import {lineUp4,supportOf} from '../src/sim4.js'
import {simulate4 as runCore} from '../src/sim41-core.js'
import {simulate4WithEngine} from '../src/sim41.js'
import {projectV41AdamCounterDefenseLowStar,isAdamCounterDefenseLowStarReceipt,
  adamCounterDefenseLowStarCounterMarkersOf} from '../src/sim41-adam-counter-defense-low-star.js'

const HERO=50022,STAT=76050
const NORMAL={50022:502205,50013:501305,50014:501405,50015:501505,50016:501605,
  50006:500645,50007:500705,50008:500845,50009:500945,50010:501005}
const MISSILE=[50013,50014,50015,50016],TANK=[50006,50007,50008,50009,50010]
const rowOf=id=>heroSkills[HERO].skills.find(s=>s.id===id)
const carry=(skillId,skillLv,slot)=>({skillId,skillLv,slot})
const raw=(id,skills=[],fields={})=>({id,unitType:1,hp:1e9,soldiers:100,gear:[],level:150,star:26,weapon:0,
  effects:[{effectId:50015,value:10000}],skills,...fields})
// The Adam carrier: the fitted five-star normal in slot 1 (its compiled row is
// the counter's na === 1 row) and the base Counter Defense tier in slot 2.
const adam=(tierId,fields={})=>{const row=rowOf(tierId);return raw(HERO,
  [carry(NORMAL[HERO],30,1),carry(tierId,row.ml,2)],{star:row.nr,...fields})}
const plain=id=>raw(id,[carry(NORMAL[id],30,1)])
const sideA=(carrier,slot=1,others=MISSILE,fields={})=>({heroes:[0,1,2,3,4].map(k=>k===slot-1?carrier:plain(others[k<slot-1?k:k-1])),...fields})
const sideB=(fields={})=>({heroes:TANK.map(id=>plain(id)),...fields})
const model={rate:1,defScale:0,counter:0.2,spread:0.2,cap:20,buffs:1,shields:1,scale:1,drone:1,seed:1397,hero:{}}
const NEVER=1e9
const silent=unit=>({...unit,skills:unit.skills.map(sk=>({...sk,at:NEVER,every:NEVER}))})
// One cast at `at`, then never again, landing on exactly the listed slots.
const caster=(unit,at,slots,{gorilla=0,every=NEVER}={})=>({...unit,skills:unit.skills.map(sk=>({...sk,at,every,
  enemyCount:slots.length+(gorilla?1:0),rule:null,gorilla,
  slots:Object.fromEntries(slots.map(s=>[s,1]))}))})
// A permanent 76050 = 1 marker on every hero of the side: takenModifier gives
// 1 - 1 = 0 and stateScale returns 0, so a hit on such a unit is exactly zero.
const ZERO_TAKEN={id:990001,at:0,every:NEVER,ratio:0,enemyCount:0,slots:{},gorilla:0,rule:null,
  state:{dealt:1,taken:1,staticDealt:1,countered:0},shield:null,
  buffs:[{id:990002,every:Infinity,count:5,onEnemy:false,selfWeight:1,
    slots:new Map([[1,1],[2,1],[3,1],[4,1],[5,1]]),effects:new Map([[STAT,1]])}]}
const withZeroTaken=unit=>({...unit,skills:[...unit.skills,ZERO_TAKEN]})
// The projected row with its counterMarkers field removed: the counter is off
// and nothing else differs.
const withoutMarkers=unit=>({...unit,skills:unit.skills.map(sk=>{
  const {counterMarkers,...rest}=sk;return rest})})
// The projection is applied to the already-patched unit, so the fixture's
// cast times survive it.
const project=(roster,unit,k,markers=true)=>{
  const out=projectV41AdamCounterDefenseLowStar(roster.heroes[k],unit,k)
  assert.equal(out.reason,null,'projection '+out.reason)
  return markers?out.unit:withoutMarkers(out.unit)
}
const counters=res=>res.trace.filter(e=>e.modeledTrigger==='adam-counter-defense')
const mainLine=res=>res.trace.filter(e=>e.modeledTrigger!=='adam-counter-defense')
const stripCounter=res=>{
  const out={...res,trace:mainLine(res)}
  if(out.engineRules){const {adamCounterDefense,...rest}=out.engineRules;out.engineRules=Object.keys(rest).length?rest:undefined}
  if(out.engineRules===undefined)delete out.engineRules
  return out
}
// aUnits / bUnits are keyed by unit INDEX (0 is slot 1); the slots a caster
// lands on are 1-based slot numbers.
const battle=(a,b,{projectA=null,projectB=null,aUnits={},bUnits={},opts={},markers=true,model:mdl=model}={})=>{
  const A=lineUp4(a).map((u,k)=>aUnits[k]?aUnits[k](u):silent(u))
  const B=lineUp4(b).map((u,k)=>bUnits[k]?bUnits[k](u):silent(u))
  if(projectA!==null)A[projectA]=project(a,A[projectA],projectA,markers)
  if(projectB!==null)B[projectB]=project(b,B[projectB],projectB,markers)
  return runCore(a,b,mdl,1,{trace:true,taken:true,demoLineups:[A,B],...opts})
}
// A natural-clock 5v5: no unit is silenced or retimed, the projection is the
// real one, and the carrier stands in the back row (slot 3).
const natural=(tier,slot,seed=model.seed)=>{
  const a=sideA(adam(tier),slot),b=sideB()
  const A=lineUp4(a),B=lineUp4(b)
  A[slot-1]=project(a,A[slot-1],slot-1)
  const res=runCore(a,b,{...model,seed},1,{trace:true,taken:true,demoLineups:[A,B]})
  const ev=counters(res)
  const times=ev.map(e=>e.t).sort((x,y)=>x-y)
  let rolling=0
  for(let i=0;i<times.length;i++){let n=0;for(let j=i;j<times.length&&times[j]-times[i]<1000;j++)n++;rolling=Math.max(rolling,n)}
  const sideADamage=res.damage[0].reduce((x,y)=>x+y,0)
  return {res,ev,rolling,sideADamage,
    share:(res.engineRules?.adamCounterDefense?.counterDamageBySide?.[0]??0)/sideADamage,
    frontShare:ev.length?ev.filter(e=>e.slot<=2).length/ev.length:0}
}

test('a unit carrying the family type-8 marker counters when it takes damage, and a unit without one never does',()=>{
  const a=sideA(adam(502210),1),b=sideB()
  const hit={0:u=>caster(u,11000,[1])}
  const off=battle(a,b,{projectA:0,markers:false,bUnits:hit})
  const on=battle(a,b,{projectA:0,bUnits:hit})
  // The disabled arm has the same projected cast, buff and random draws.
  assert.equal(off.trace.some(e=>e.heroId===HERO&&e.skillId===502210),true)
  assert.equal(counters(off).length,0)
  assert.equal(off.engineRules?.adamCounterDefense,undefined)
  // The enabled arm: one counter, from the marker carrier, on its own na === 1 row.
  const ev=counters(on)
  assert.equal(ev.length,1)
  const [e]=ev
  assert.deepEqual([e.t,e.side,e.slot,e.heroId,e.skillId,e.counterDepth,e.counterTrigger,
    e.counterMarkerId,e.counterTuple,e.counterTargetRule,e.counterTargetSide,e.counterTargetSlot],
    [11000,0,1,HERO,NORMAL[HERO],1,'hit',502210,0.7,'earliest-attacker-in-window',1,1])
  assert.ok(e.hits[0].damage>0,'the counter deals damage')
  assert.equal(e.hits[0].slot,1)
  const rules=on.engineRules.adamCounterDefense
  assert.deepEqual(rules.counterHitsBySide,[1,0])
  assert.equal(rules.counterDamageBySide[0],e.hits[0].damage)
  assert.equal(rules.cooldownGate,false)
  assert.equal(rules.targetWindowMs,1500)
  assert.equal(rules.skippedWithoutNormalAttack,0)
  // Accounting: the counter is damage dealt by the responder and taken by the
  // attacker, and it is not a cast.
  // (the two sums are accumulated in floating point; the counter's own value
  // is exact, the difference of two long sums is not)
  assert.ok(Math.abs((on.taken[1][0]-off.taken[1][0])-e.hits[0].damage)<=Math.abs(e.hits[0].damage)*1e-9)
  assert.ok(Math.abs((on.damage[0][0]-off.damage[0][0])-e.hits[0].damage)<=Math.abs(e.hits[0].damage)*1e-9)
  assert.deepEqual(on.trace.filter(x=>x.modeledTrigger!=='adam-counter-defense').map(x=>[x.t,x.side,x.slot,x.skillId,x.hits]),
    off.trace.map(x=>[x.t,x.side,x.slot,x.skillId,x.hits]))
  // A hit that lands on a unit without a marker arms nothing, even with the
  // projection on: the enemy hits the slot-2 ally, never the carrier.
  const noMarker=battle(a,b,{projectA:0,bUnits:{0:u=>caster(u,11000,[2])}})
  assert.equal(noMarker.trace.some(e=>e.heroId===HERO&&e.skillId===502210),true)
  assert.equal(counters(noMarker).length,0)
  assert.equal(noMarker.engineRules?.adamCounterDefense,undefined)
  // Without the projection there is no cast, no marker and no counter.
  const stock=battle(a,b,{bUnits:hit})
  assert.equal(stock.trace.some(e=>e.heroId===HERO&&e.skillId===502210),false)
  assert.equal(counters(stock).length,0)
  // The engine reads the module's own shape reader: a stock row has no field.
  assert.equal(adamCounterDefenseLowStarCounterMarkersOf(lineUp4(a)[0]),null)
})

test('the counter targets the earliest attacker within 1500 ms, else the responder own last target, else any attacker',()=>{
  // 1. Earliest attacker inside the window. X hits at 11000, Y at 12000: the
  // counter Y's hit triggers must land on X, not on Y.
  const a=sideA(adam(502210),1),b=sideB()
  const res=battle(a,b,{projectA:0,
    bUnits:{0:u=>caster(u,11000,[1]),1:u=>caster(u,12000,[1])}})
  const ev=counters(res)
  assert.deepEqual(ev.map(e=>[e.t,e.counterTargetSlot,e.counterTargetRule]),[[11000,1,'earliest-attacker-in-window'],[12000,1,'earliest-attacker-in-window']])
  // 2. The responder's own last target, when no attacker in the window is
  // alive. Two responders are hit by X (1 hit point) at 11000; the slot-1
  // responder's counter kills X, so the slot-2 responder falls back.
  const a4=sideA(adam(502214),1),b4=sideB()
  const res2=battle(a4,b4,{projectA:0,
    aUnits:{1:u=>caster(u,10500,[3])},
    bUnits:{0:u=>({...caster(u,11000,[1,2]),hp:1})}})
  const ev2=counters(res2)
  assert.deepEqual(ev2.map(e=>[e.slot,e.counterTargetSlot,e.counterTargetRule]),
    [[1,1,'earliest-attacker-in-window'],[2,3,'own-last-target']])
  // 3. Any attacker, when the window holds no living attacker and the
  // responder has no last target of its own. Z hit the responder at 5000,
  // before the marker existed; X (1 hit point) hits both responders at 11000.
  const res3=battle(a4,b4,{projectA:0,
    bUnits:{0:u=>({...caster(u,11000,[1,2]),hp:1}),2:u=>caster(u,5000,[1,2])}})
  const ev3=counters(res3)
  assert.deepEqual(ev3.map(e=>[e.slot,e.counterTargetSlot,e.counterTargetRule]),
    [[1,1,'earliest-attacker-in-window'],[2,3,'any-attacker']])
  // An attacker outside the window is never preferred to one inside it: X hit
  // at 11000 and Y at 13000, so Y's trigger can only see Y.
  const res4=battle(a,b,{projectA:0,bUnits:{0:u=>caster(u,11000,[1]),1:u=>caster(u,13000,[1])}})
  assert.deepEqual(counters(res4).map(e=>[e.t,e.counterTargetSlot]),[[11000,1],[13000,2]])
})

test('a counter never triggers a counter',()=>{
  const a=sideA(adam(502210),1),b=sideB()
  b.heroes[0]=adam(502210)
  const res=battle(a,b,{projectA:0,projectB:0,
    aUnits:{0:u=>caster(u,11000,[1],{every:1000})},
    bUnits:{0:u=>caster(u,11500,[1],{every:1000})}})
  const ev=counters(res)
  assert.ok(ev.some(e=>e.side===0),'side A counters')
  assert.ok(ev.some(e=>e.side===1),'side B counters')
  assert.ok(ev.every(e=>e.counterDepth===1&&e.counterTrigger==='hit'))
  assert.equal(ev.filter(e=>e.counterTrigger==='counter').length,0)
  // Every counter hit went through the recorder and was refused there.
  const rules=res.engineRules.adamCounterDefense
  assert.equal(rules.recursionSuppressed,ev.length)
  assert.ok(rules.recursionSuppressed>0)
  // One counter per triggering cast per responder: never more counters than
  // the main-line casts that landed a hit.
  const hitting=mainLine(res).filter(e=>e.hits.length).length
  assert.ok(hitting>0)
  assert.ok(ev.length<=hitting)
})

test('there is no cooldown gate: one responder counters twice inside one second',()=>{
  const a=sideA(adam(502210),1),b=sideB()
  const res=battle(a,b,{projectA:0,bUnits:{0:u=>caster(u,11000,[1]),1:u=>caster(u,11400,[1])}})
  const ev=counters(res)
  assert.deepEqual(ev.map(e=>[e.t,e.counterTargetSlot,e.counterTargetRule]),
    [[11000,1,'earliest-attacker-in-window'],[11400,1,'earliest-attacker-in-window']])
  assert.ok(ev[1].t-ev[0].t<1000,'the two counters are 400 ms apart')
  assert.equal(res.engineRules.adamCounterDefense.cooldownGate,false)
})

test('the main-line hits are bit-identical with the counter enabled and disabled',()=>{
  const a=sideA(adam(502210),1),b=sideB()
  // Every enemy hero carries a permanent 76050 = 1 marker, so every counter
  // hit is exactly zero; the enemies keep casting on a 1000 ms clock with
  // spread, crit and weighted target draws after the first counter.
  const units={0:u=>({...caster(u,11000,[1,2,3,4,5],{every:1000}),skills:[...u.skills,ZERO_TAKEN]}),
    1:u=>({...caster(u,11050,[1,2,3,4,5],{every:1000}),skills:[...u.skills,ZERO_TAKEN]}),
    2:u=>({...caster(u,11100,[1,2,3,4,5],{every:1000}),skills:[...u.skills,ZERO_TAKEN]}),
    3:u=>({...caster(u,11150,[1,2,3,4,5],{every:1000}),skills:[...u.skills,ZERO_TAKEN]}),
    4:u=>({...caster(u,11200,[1,2,3,4,5],{every:1000}),skills:[...u.skills,ZERO_TAKEN]})}
  const on=battle(a,b,{projectA:0,bUnits:units})
  const off=battle(a,b,{projectA:0,markers:false,bUnits:units})
  const ev=counters(on)
  assert.ok(ev.length>0,'counters fired')
  assert.ok(ev.every(e=>e.hits[0].damage===0),'every counter hit is exactly zero')
  assert.ok(on.engineRules.adamCounterDefense.counterHitsBySide[0]>0)
  // The counter consumed draws (marker grants, crit and spread) and still moved
  // nothing: every main-line cast, hit, damage roll, hit point and outcome is
  // bit-identical.
  assert.deepEqual(stripCounter(on),off)
  assert.ok(mainLine(on).length>20,'the main line kept casting after the first counter')
  // The dedicated stream is independent of the shared one: a different counter
  // seed cannot change the main line either.
  const other=battle(a,b,{projectA:0,bUnits:units,opts:{adamCounterStreamSeed:987654321}})
  assert.ok(counters(other).length>0)
  assert.deepEqual(stripCounter(other),off)
  // A real, damaging counter does change hit points, and so the later main
  // line; before the first counter the two arms are identical.
  const liveUnits={0:u=>caster(u,11000,[1]),1:u=>caster(u,12000,[1])}
  const live=battle(a,b,{projectA:0,bUnits:liveUnits})
  const liveOff=battle(a,b,{projectA:0,markers:false,bUnits:liveUnits})
  const first=counters(live)[0].t
  assert.deepEqual(live.trace.filter(e=>e.t<first),liveOff.trace.filter(e=>e.t<first))
  assert.ok(counters(live).every(e=>e.hits[0].damage>0))
})

test('a 0-3 star carrier arms only itself; a 4 star carrier also arms the front row, capped at 3',()=>{
  const b=sideB()
  const hitAll={0:u=>caster(u,11000,[1,2,3,4],{gorilla:1})}
  // 0 stars, carrier in slot 3, a Gorilla on the carrier's side.
  const a0=sideA(adam(502210),3)
  a0.gorilla={id:1000000,hp:5e6,maxHp:5e6,skills:[],effects:[],soldiers:200}
  const res0=battle(a0,b,{projectA:2,bUnits:hitAll})
  const ev0=counters(res0)
  assert.deepEqual(ev0.map(e=>[e.slot,e.counterMarkerId,e.counterTuple]),[[3,502210,0.7]])
  assert.equal(res0.engineRules.adamCounterDefense.skippedWithoutNormalAttack,0)
  // 4 stars, carrier in slot 3: the caster plus the front row (slots 1 and 2).
  // The back-row slot 4 and the Gorilla are hit too and never arm.
  const a4=sideA(adam(502214),3)
  a4.gorilla={id:1000000,hp:5e6,maxHp:5e6,skills:[],effects:[],soldiers:200}
  const res4=battle(a4,b,{projectA:2,bUnits:hitAll})
  const ev4=counters(res4)
  assert.deepEqual(ev4.map(e=>[e.slot,e.counterMarkerId,e.counterTuple]),
    [[1,502234,0.85],[2,502234,0.85],[3,502214,0.85]])
  assert.ok(ev4.filter(e=>e.slot<=2).length<=3,'the front row is capped at 3')
  assert.equal(ev4.some(e=>e.slot===4),false)
  assert.equal(res4.engineRules.adamCounterDefense.skippedWithoutNormalAttack,0)
  // The responder set is the marker set, never the scope helper's superset: a
  // unit with no marker produces no trigger and no skip, even when it is a
  // front-row candidate with no normal attack.
  assert.equal(res4.engineRules.adamCounterDefense.noTarget,0)
})

test('the whole path is wired: simulate4WithEngine projects, schedules and counters',()=>{
  const a=sideA(adam(502213),3),b=sideB()
  const res=simulate4WithEngine(a,b,model,1,{engineVersion:'v4.1',trace:true,taken:true})
  const rc=res.engineExperiment.applied.find(isAdamCounterDefenseLowStarReceipt)
  assert.ok(rc,'the projection receipt is applied')
  assert.deepEqual([rc.skillId,rc.star,rc.counterWired,rc.counterScheduled,rc.counterCooldownGate],
    [502213,3,true,true,false])
  const casts=res.trace.filter(e=>e.heroId===HERO&&e.skillId===502213)
  assert.deepEqual(casts.slice(0,2).map(e=>e.t),[10000,20000])
  const ev=counters(res)
  assert.ok(ev.length>0,'counters fired through the full wiring')
  assert.ok(ev.every(e=>e.counterMarkerId===502213&&e.counterTuple===0.85&&e.slot===3))
  assert.ok(ev.every(e=>e.skillId===NORMAL[HERO]))
  // Exclusive weapon 10 replaces the base family: nothing is projected, cast or
  // counted.
  const a10=sideA(adam(502213,{weapon:10}),3)
  const res10=simulate4WithEngine(a10,b,model,1,{engineVersion:'v4.1',trace:true,taken:true})
  assert.equal(res10.engineExperiment.applied.some(isAdamCounterDefenseLowStarReceipt),false)
  assert.equal(res10.trace.some(e=>e.heroId===HERO&&e.skillId===502213),false)
  assert.equal(counters(res10).length,0)
})

test('the counter is deterministic and its dedicated stream does not touch the shared one',()=>{
  const a=sideA(adam(502212),1),b=sideB()
  const units={0:u=>caster(u,11000,[1,2],{every:1500}),1:u=>caster(u,11300,[1,2],{every:1500})}
  const one=battle(a,b,{projectA:0,bUnits:units})
  const two=battle(a,b,{projectA:0,bUnits:units})
  assert.deepEqual(one,two)
  const ev=counters(one)
  assert.ok(ev.length>1)
  assert.deepEqual(ev.map(e=>e.counterTuple),ev.map(()=>0.85))
})

test('a counter hit is the responder own normal attack times the per-tier tuple factor',()=>{
  // The two random terms are pinned to 1 (model spread 0, responder crit rate
  // 0), so the counter hit and the responder's own normal attack on the same
  // target are rolled under the same deterministic conditions and can differ
  // only by the tuple factor.
  const flat={...model,spread:0}
  const noCrit=unit=>({...unit,critRate:0})
  const enemy={0:u=>caster(u,11000,[1])}
  const relative=(a,b)=>Math.abs(a-b)<=Math.abs(b)*1e-12
  for(const [tier,factor] of [[502210,0.7],[502213,0.85]]){
    const a=sideA(adam(tier),1),b=sideB()
    // Reference: the responder's own normal attack lands on enemy slot 1 at
    // 11000 with the counter disabled.
    const ref=battle(a,b,{projectA:0,markers:false,model:flat,bUnits:enemy,
      aUnits:{0:u=>noCrit(caster(u,11000,[1]))}})
    const own=ref.trace.find(e=>e.t===11000&&e.side===0&&e.heroId===HERO&&e.skillId===NORMAL[HERO])
    assert.ok(own&&own.hits.length===1,tier+' reference normal hit')
    assert.equal(own.hits[0].slot,1)
    // Counter: the same enemy cast triggers one counter on the same target.
    const on=battle(a,b,{projectA:0,model:flat,bUnits:enemy,aUnits:{0:noCrit}})
    const ev=counters(on)
    assert.equal(ev.length,1,tier+' one counter')
    assert.equal(ev[0].counterTuple,factor)
    assert.equal(ev[0].counterTargetSlot,1)
    assert.ok(own.hits[0].damage>0)
    assert.ok(relative(ev[0].hits[0].damage,factor*own.hits[0].damage),
      tier+' counter '+ev[0].hits[0].damage+' must be '+factor+' x '+own.hits[0].damage)
    // The same battle with the tuple removed from the engine would give the
    // unscaled normal damage; the ratio pins the factor itself.
    assert.ok(Math.abs(ev[0].hits[0].damage/own.hits[0].damage-factor)<=1e-12)
  }
  // 4 stars: a front-row ally that received 502234 counters with the 4-star
  // factor 0.85 on its own normal row.
  const a4=sideA(adam(502214),3),b4=sideB()
  // Slot 2 of that lineup is hero 50014; it received 502234 from the 4-star
  // front-row clause. The enemy hits slot 2; the ally's own reference normal
  // attack lands on enemy slot 1.
  const allyHero=a4.heroes[1].id,ally=NORMAL[allyHero]
  const enemy4={0:u=>caster(u,11000,[2])}
  const ref4=battle(a4,b4,{projectA:2,markers:false,model:flat,bUnits:enemy4,
    aUnits:{1:u=>noCrit(caster(u,11000,[1]))}})
  const own4=ref4.trace.find(e=>e.t===11000&&e.side===0&&e.heroId===allyHero&&e.skillId===ally)
  assert.ok(own4&&own4.hits.length===1,'4-star reference normal hit')
  assert.equal(own4.hits[0].slot,1)
  const on4=battle(a4,b4,{projectA:2,model:flat,bUnits:enemy4,aUnits:{1:noCrit}})
  const ev4=counters(on4).filter(e=>e.slot===2)
  assert.equal(ev4.length,1)
  assert.deepEqual([ev4[0].counterMarkerId,ev4[0].counterTuple,ev4[0].skillId,ev4[0].counterTargetSlot],
    [502234,0.85,ally,1])
  assert.ok(relative(ev4[0].hits[0].damage,0.85*own4.hits[0].damage),
    '4-star ally counter '+ev4[0].hits[0].damage+' must be 0.85 x '+own4.hits[0].damage)
  // The 1.0 factor of the five-star row has no fixture: that row is the
  // module's donor and is never projected, and the base family is replaced at
  // exclusive weapon 10.
  const five=sideA(adam(502214),1)
  five.heroes[0].skills[1]={skillId:502215,skillLv:30,slot:2}
  const team=lineUp4(five)
  assert.equal(projectV41AdamCounterDefenseLowStar(five.heroes[0],team[0],0).reason,
    'missing-or-competing-adam-counter-defense-low-star-parent')
  assert.equal(projectV41AdamCounterDefenseLowStar(adam(502214,{weapon:10}),team[0],0).reason,
    'unverified-adam-counter-defense-low-star-weapon')
})

test('the 4-star counter damage share stays inside its stated band',()=>{
  // Natural clocks, the real projection, 5v5, carrier in the back row, one
  // fixed seed, so the measured value is exact and the band can be tight. At
  // the pinned values the 4-star tier gives 23 counters in 20 s and 18.37% of
  // side-A damage, 21 of the 23 from the front-row allies. Re-tuning the marker
  // duration moves it out of the band in both directions: x0.5 gives 12
  // counters and 10.54%, x0.75 gives 18 and 15.01%, x1.25 and above saturate at
  // 27 and 20.98% (the 10 s cast cadence re-grants the marker). A re-tune of
  // the target window does not move this fixture's count or share (500 ms and
  // 3000 ms both give 23 and 18.37%); window changes are guarded by the target
  // tests above, not by this band. The band is the midpoint between the pinned
  // share and the nearest re-tune on each side, rounded outward to whole
  // points: 18.37 with 15.01 and 20.98 gives 16.69 and 19.68. It was re-derived
  // on the counter-isolated dictionary, where the lineup's 501305 / 501405 /
  // 500645 / 500845 / 500945 / 501005 rows changed; the same construction on the
  // previous dictionary (16.91 with 13.28 and 18.77) gave the 15-18 band.
  const four=natural(502214,3)
  assert.ok(four.ev.length>=21&&four.ev.length<=25,'4-star counters in 20 s: '+four.ev.length)
  assert.ok(four.share>=0.16&&four.share<=0.20,'4-star counter share of side-A damage: '+(four.share*100).toFixed(2)+'%')
  assert.ok(four.frontShare>=0.6,'front-row allies carry most 4-star counters: '+(four.frontShare*100).toFixed(1)+'%')
  assert.ok(four.rolling<=8,'at most 8 counters by the whole side in a rolling second: '+four.rolling)
  // The 0-3 star tiers are an order of magnitude smaller with the same lineup.
  for(const tier of [502210,502213]){
    const low=natural(tier,3)
    assert.ok(low.ev.length<=5,tier+' counters in 20 s: '+low.ev.length)
    assert.ok(low.share<=0.05,tier+' counter share of side-A damage: '+(low.share*100).toFixed(2)+'%')
    assert.ok(low.share<four.share/3,tier+' is far below the 4-star share')
    assert.equal(low.frontShare,0,'a 0-3 star carrier arms only itself')
  }
})
