import test from 'node:test'
import assert from 'node:assert/strict'
import {marshallTopClockWire} from '../scripts/fixtures/marshall-top-clock.mjs'
import {builtinModel4,simulate4,lineUp4} from '../src/sim4.js'
import {applyV41MarshallTacticClock} from '../src/sim41-marshall-tactic-clock.js'
import {simulate4WithEngine,simulate4AsyncWithEngine} from '../src/sim41.js'
import {read} from '../src/read.js'
import {toPlayer} from '../src/players.js'
import {v41BrowserOpenedReport} from '../src/sim41-browser-opening.js'
import {originalOpeningWire,originalEwAdmissionActor} from '../src/opening-wire.js'
const H=50008,TOP=500855,model={...builtinModel4,cap:18,spread:0,scale:0,shields:0,counter:0,seed:1397}
function make(side,opts={}){
 const raw=marshallTopClockWire({side,...opts}),plain=read(raw),typed=read(raw,{openingWire:true}),players=[toPlayer(plain,0),toPlayer(plain,1)]
 const who={reportId:plain.id,side,slot:3,heroId:H}
 return {raw,plain,typed,players,who,side}
}
const options=(f,report,engineVersion='v4.1',swap=false)=>{const sources=[null,null];sources[swap?1-f.side:f.side]=report;return {engineVersion,trace:true,marshallOpenedReports:sources}}
const run=(f,report,swap=false,engineVersion='v4.1')=>simulate4WithEngine(...(swap?f.players.slice().reverse():f.players),model,1,options(f,report,engineVersion,swap))
const clocks=x=>x.engineExperiment.applied.filter(r=>r.kind==='marshall-observed-tactic-clock')
const times=(x,side)=>x.trace.filter(r=>r.side===side&&r.skillId===TOP).map(r=>r.t)
function expect(x,side,expected){assert.equal(clocks(x).length,Number(expected));assert.deepEqual(times(x,side),expected?[8450,16900]:[8474,16948]);if(expected)assert.equal(clocks(x)[0].side,side)}
for(const side of [0,1])test('normal cached explicit zero / omitted and legal stages, original side '+side,async()=>{
 for(const c of [{weapon:0,level:30,admit:false},{weapon:null,level:30,admit:true},{weapon:9,level:33,admit:false},{weapon:10,level:33,admit:true},{weapon:20,level:36,admit:true},{weapon:30,level:40,admit:true}]){
  const f=make(side,c),p=f.players[side],before=JSON.stringify(f.players),plainActor=originalEwAdmissionActor(f.plain,f.who),typedActor=originalOpeningWire(f.typed,f.who)
  assert.equal(originalOpeningWire(f.plain,f.who),null);assert.equal(p.heroes[2].weapon,c.weapon??0)
  assert.deepEqual(typedActor.weapon,c.weapon===null?{status:'absent'}:{status:'present',value:c.weapon})
  if(c.weapon===0){assert.equal(plainActor.weapon.value,0);assert.deepEqual(plainActor.skillCarry.rows,[{skillId:TOP,skillLv:30,slot:2}]);assert.ok(Object.isFrozen(plainActor.skillCarry.rows));assert.equal(plainActor.projection,undefined)}else assert.equal(plainActor,null)
  const opened=v41BrowserOpenedReport(p,f.plain,f.raw)
  assert.equal(opened===f.plain,c.weapon!==20&&c.weapon!==30)
  for(const swap of [false,true]){
   const j=swap?1-side:side,pair=swap?f.players.slice().reverse():f.players,x=run(f,opened,swap),y=run(f,f.typed,swap)
   expect(x,j,c.admit);expect(y,j,c.admit)
   // Explicit zero suppresses only the clock; other ordinary experimental rules are unchanged.
   if(c.weapon===0){assert.deepEqual(x,run(f,null,swap));assert.deepEqual(x,y)}
   assert.deepEqual(run(f,opened,swap,'v4'),simulate4(...pair,model,1,{trace:true}))
  }
  if(c.weapon===0||c.weapon===null)assert.deepEqual(await simulate4AsyncWithEngine(...f.players,model,1,options(f,opened),{pause:async()=>{}}),run(f,opened))
  assert.equal(JSON.stringify(f.players),before)
 }
})
for(const side of [0,1])test('unknown, omitted, malformed or non-standalone normal evidence never invents zero, side '+side,()=>{
 for(const c of [{weapon:null},{weapon:0,weaponEncoding:'duplicate'},{weapon:0,weaponEncoding:'wrong-wire'},{weapon:0,carryEncoding:'duplicate-level'},{weapon:0,combined:true}]) {
  const f=make(side,c);assert.equal(originalEwAdmissionActor(f.plain,f.who),null)
  assert.equal(originalOpeningWire(f.plain,f.who),null)
  expect(run(f,v41BrowserOpenedReport(f.players[side],f.plain,f.raw)),side,true)
 }
 const noTop=make(side,{skill:500815});assert.equal(originalEwAdmissionActor(noTop.plain,noTop.who),null);assert.equal(clocks(run(noTop,noTop.plain)).length,0)
 const other=make(side,{mode:24});assert.equal(originalEwAdmissionActor(other.plain,other.who),null);expect(run(other,other.plain),side,false)
})
for(const side of [0,1])test('exact own source/side/slot/carry binding; unknown edits do not add a negative witness, side '+side,()=>{
 const f=make(side),p=f.players[side],opened=f.plain,source=opened.sides[side].heroes[2],unit=opened.units.find(u=>u.index===side*5+3)
 const otherHero=opened.sides[side].heroes[1]
 assert.equal(originalEwAdmissionActor(opened,{...f.who,side:1-side}),null)
 assert.equal(originalEwAdmissionActor(opened,{...f.who,slot:2}),null)
 assert.equal(originalEwAdmissionActor(opened,{...f.who,heroId:otherHero.id}),null)
 assert.equal(originalOpeningWire(opened,f.who),null)
 assert.equal(originalEwAdmissionActor(opened,{...f.who,reportId:'different-authored-source'}),null)
 expect(run(f,opened),side,false)
 // A normalized copy is not the original typed source, and no new fallback is demanded.
 expect(run(f,structuredClone(opened)),side,true)
 const absent=run(f,null);expect(absent,side,false)
 const foreign=make(side,{id:1234567890123456790n});expect(run(f,foreign.plain),side,false)
 // Unchanged normal admission is stricter than a selected lineup-only edit.
 p.heroes[1].gear.push({equipId:1});expect(run(f,opened),side,false);p.heroes[1].gear.pop()
 // The own carry differs coherently in the mutable normalized views. The
 // negative witness no longer matches; leave the legacy clock intact.
 for(const h of [p.heroes[2],source,unit])h.skills[0].skillLv=31
 expect(run(f,opened),side,true)
 for(const h of [p.heroes[2],source,unit])h.skills[0].skillLv=30
 // Explicit original actor index is not recovered from a changed display.
 source.unitIndex+=1;expect(run(f,opened),side,true);source.unitIndex-=1
 // Existing negative stage guard remains authoritative for known nonzero stage.
 p.heroes[2].weapon=9;expect(run(f,opened),side,false)
})

for(const side of [0,1])test('full unchanged own carry is required; unrelated own companion drift retains legacy, side '+side,()=>{
 const f=make(side,{extraCarries:[[500845,30,1],[500825,30,3],[500835,1,4]]})
 const source=f.plain.sides[side].heroes[2],unit=f.plain.units.find(u=>u.index===side*5+3),raw=f.players[side].heroes[2]
 assert.equal(originalEwAdmissionActor(f.plain,f.who).skillCarry.rows.length,4)
 expect(run(f,f.plain),side,false)
 for(const h of [source,unit,raw])h.skills[1].skillLv=29
 expect(run(f,f.plain),side,true) // top carry unchanged; complete own carry no longer corroborated
})

// A selected normalized zero and a known positive original stage conflict
// independently of the standalone original-zero witness. Pin actual guard,
// both source routes and both observed rate/first+repeat pairs.
test('selected zero versus a known positive source stage is a separate veto at either observed rate',()=>{
 for(const side of [0,1])for(const [rate,clock] of [[.412,8498],[.42,8450]]){
  const f=make(side,{weapon:20,level:36,rate}),raw=f.players[side].heroes[2],unit=lineUp4(f.players[side])[2]
  for(const originalReport of [f.plain,f.typed]){
   const context={originalOrdinary:true,stableTacticSpeed:true,originalReport,originalSide:side}
   const positive=applyV41MarshallTacticClock(raw,unit,context)
   assert.equal(positive.applied.clockMs,clock);const top=positive.unit.skills.find(s=>s.id===TOP);assert.deepEqual([top.at,top.every],[clock,clock])
   const denied=applyV41MarshallTacticClock({...raw,weapon:0},unit,context);assert.equal(denied.applied,null);assert.equal(denied.unit,unit)
  }
  // In a typed source all known safe-integer views must agree, not only positive values.
  // Fractional, malformed and unsafe integer metadata are unknown, not
  // contradictory stages. The positive typed stage still supplies the gate.
  for(const unknown of [20.5,'20.5','20',Number.MAX_SAFE_INTEGER+1]){
   const context={originalOrdinary:true,stableTacticSpeed:true,originalReport:f.typed,originalSide:side}
   const allowed=applyV41MarshallTacticClock({...raw,weapon:unknown},unit,context)
   assert.equal(allowed.applied.clockMs,clock);const top=allowed.unit.skills.find(s=>s.id===TOP);assert.deepEqual([top.at,top.every],[clock,clock])
   const hero=f.typed.sides[side].heroes[2],old=hero.weapon;hero.weapon=unknown
   try{const accepted=applyV41MarshallTacticClock(raw,unit,context);assert.equal(accepted.applied.clockMs,clock);const top=accepted.unit.skills.find(s=>s.id===TOP);assert.deepEqual([top.at,top.every],[clock,clock])}finally{hero.weapon=old}
  }
  const hero=f.typed.sides[side].heroes[2],old=hero.weapon;hero.weapon=0
  try{const denied=applyV41MarshallTacticClock(raw,unit,{originalOrdinary:true,stableTacticSpeed:true,originalReport:f.typed,originalSide:side});assert.equal(denied.applied,null);assert.equal(denied.unit,unit)}finally{hero.weapon=old}
 }
})
