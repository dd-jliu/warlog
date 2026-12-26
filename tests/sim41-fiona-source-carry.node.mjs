import test from 'node:test'
import assert from 'node:assert/strict'
import { builtinModel4,lineUp4,simulate4 } from '../src/sim4.js'
import { simulate4WithEngine,simulate4AsyncWithEngine } from '../src/sim41.js'
import { applyV41FionaTacticCadence as evaluate } from '../src/sim41-fiona-tactic-clock.js'

const tactic=501415, baseBasic=501405, weaponBasic=501445, ew20Specialist=501470
const h=(ids,weapon,heroId=50014)=>({
  id:heroId,unitType:1,hp:100_000_000,soldiers:100,gear:[],...(weapon==null?{}:{weapon}),
  effects:[{effectId:50015,value:10000},{effectId:75750,value:Math.fround(.1)}],
  skills:ids.map((skillId,k)=>({skillId,slot:k+1,skillLv:skillId===ew20Specialist||skillId===501480||skillId===501499?1:30}))
})
const roster=h=>({heroes:[h]})
const clocks=r=>r.trace.filter(e=>e.side===0&&e.skillId===tactic).map(e=>e.t)
const cases=[
  ['explicit EW0 with EW-only normal', [weaponBasic,tactic],0],
  ['explicit EW1 with native-only normal', [baseBasic,tactic],1],
  ['explicit EW9 with native-only normal', [baseBasic,tactic],9],
  ['both normal families, no weapon level', [baseBasic,tactic,weaponBasic],undefined],
  ['two separate basic carries, same group', [baseBasic,tactic,501404],null],
  ['EW20 specialist with base tactic, no weapon level', [tactic,ew20Specialist],null],
]
const supported=[
  [[tactic],undefined], [[tactic],0], [[tactic],1], [[baseBasic,tactic],0],
  [[weaponBasic,tactic],1], [[weaponBasic,tactic],9], [[baseBasic,tactic],undefined],
  [[weaponBasic,tactic],null],
  // Missing roster provenance does not make these proof of a high EW level.
  // Leave their own effects unresolved instead of using them to reject a
  // separately verified starting-speed stratum.
  [[baseBasic,tactic,501480],undefined], [[baseBasic,tactic,501499],undefined],
]

test('only mutually exclusive Fiona source families prevent the recurrence adjustment',()=>{
  for(const [label,ids,level] of cases){
    const raw=h(ids,level), unit=lineUp4(roster(raw))[0], seen=evaluate(raw,unit)
    assert.equal(seen.applied,null,label)
    assert.equal(seen.unit,unit,label)
    assert.equal(seen.reason,'incompatible-source-fiona-carry',label)
  }
  for(const [ids,level] of supported){
    const raw=h(ids,level), unit=lineUp4(roster(raw))[0], seen=evaluate(raw,unit)
    assert.equal(seen.applied?.repeatMs,9090,JSON.stringify([ids,level]))
    assert.equal(seen.applied.firstMs,9090)
    assert.deepEqual(seen.unit,{...unit,skills:unit.skills.map(s=>s.id===tactic?{...s,every:9090}:s)})
  }
})

test('incompatible Fiona carries retain full stock battle output in actual sync/async Alpha entry points',async()=>{
  const enemy=roster(h([501005,501015],null,50010)), opts={trace:true,taken:true}
  for(const [label,ids,level] of cases){
    const a=roster(h(ids,level)),m={...builtinModel4,seed:1397,cap:40}
    const expected=simulate4(a,enemy,m,8,opts), alpha={...opts,engineVersion:'v4.1'}
    const {engineExperiment,...rest}=simulate4WithEngine(a,enemy,m,8,alpha)
    assert.deepEqual(clocks(expected),[9090,19090,29090,39090],label)
    assert.deepEqual(engineExperiment.applied,[],label)
    assert.deepEqual(rest,expected,label)
    const asyncRun=await simulate4AsyncWithEngine(a,enemy,m,8,alpha,{pause:async()=>{}})
    assert.deepEqual(asyncRun,{...rest,engineExperiment},label)
  }
})

test('WL494 declines only known below-required rank and explicit native cap contradictions, not missing evidence',()=>{
  const make=(weapon,skillLv,rank)=>{
    const raw=h([tactic],weapon)
    raw.skills[0].skillLv=skillLv
    if(rank!==undefined)raw.star=rank
    return raw
  }
  for(const [weapon,level,rank,reason] of [
    ...Array.from({length:25},(_,i)=>[0,30,i+1,'contradictory-known-fiona-rank']),
    [9,33,25,'contradictory-known-fiona-rank'],[0,31,26,'contradictory-native-fiona-skill-level'],
    [0,31,undefined,'contradictory-native-fiona-skill-level'],[10,30,26,'unverified-base-fiona-tactic'],
    [31,30,26,'unverified-base-fiona-tactic']
  ]){
    const raw=make(weapon,level,rank),unit=lineUp4(roster(raw))[0],before=structuredClone(unit),out=evaluate(raw,unit)
    assert.equal(out.reason,reason,JSON.stringify([weapon,level,rank]));assert.equal(out.applied,null)
    assert.equal(out.unit,unit);assert.deepEqual(unit,before)
  }
  for(const [weapon,level,rank] of [[0,30,26],[0,30,undefined],[0,30,'25'],[0,30,0],[0,30,25.5],
    [0,30,-1],[undefined,31,26],[1,30,26],[3,31,26],[9,33,26]]){
    const raw=make(weapon,level,rank),unit=lineUp4(roster(raw))[0],before=structuredClone(unit)
    const out=evaluate(raw,unit)
    assert.equal(out.applied?.repeatMs,9090,JSON.stringify([weapon,level,rank]))
    assert.deepEqual(out.unit,{...unit,skills:unit.skills.map(s=>s.id===tactic?{...s,every:9090}:s)})
    assert.deepEqual(unit,before)
  }
})
