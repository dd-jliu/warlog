import test from 'node:test'
import assert from 'node:assert/strict'
import { isBuffEffect, dealtModifier, takenModifier, TAKEN_STATE_EXPONENT } from '../src/buffmodel.js'
import { skillOf } from '../src/skillmodel.js'
import { builtinModel4, lineUp4 } from '../src/sim4.js'
import { simulate4 as nativeAlpha } from '../src/sim41-core.js'
import { simulate4WithEngine } from '../src/sim41.js'

const SKILL=502015, MARKER=502015, PROBE=501005, ATTR=75300, CONTROL=76050, INERT=99000001
const AT=9090, WINDOW=9000, MAGNITUDE=Math.fround(.05)
const SEEDS=[1397,2137,3929,7907], model={...builtinModel4,buffs:1,shields:0,cap:25}
const options={trace:true,taken:true,engineVersion:'v4.1'}
const carry=(skillId,slot)=>({skillId,skillLv:30,slot})
const hero=(id,skills=[])=>({id,unitType:1,hp:100_000_000,soldiers:100,skills,gear:[],
 effects:[{effectId:50015,value:1000}]})
const sides=()=>[
 {heroes:[hero(50020,[carry(SKILL,2)]),hero(50010,[carry(PROBE,1)])]},
 {heroes:[50006,50009,50014,50016,50027].map(id=>hero(id)),
  gorilla:{id:1000000,unitType:4,hp:100_000_000,maxHp:100_000_000,soldiers:100,skills:[],effects:[]}}
]
const only=(r,skill,t)=>{
 const matching=r.trace.filter(e=>e.side===0&&e.skillId===skill&&e.t===t)
 assert.equal(matching.length,1)
 const [row]=matching
 assert.equal(row.hits.length,1)
 return row.hits[0]
}
const shape=r=>r.trace.map(e=>[e.t,e.side,e.slot,e.skillId,e.hits.map(h=>[h.slot,h.crit])])
const plain=({engineExperiment,...value})=>value
const almost=(a,b)=>assert.ok(Math.abs(a-b)<1e-12,`${a} vs ${b}`)

// This injects a test-owned generic write, not a game P3, weapon effect,
// target prediction, or reconstructed release. Only the attribute changes
// across arms, preserving the scheduler draws and the paid recipient.
function prepared({seed,attr,primary,marked}) {
 const [a,b]=sides(), left=lineUp4(a), right=lineUp4(b)
 const first=left[0].skills.find(s=>s.id===SKILL), probe=left[1].skills.find(s=>s.id===PROBE)
 assert.ok(first?.ratio>0&&probe?.ratio>0)
 const hit=(s,at,slot)=>({...s,at,every:Infinity,enemyCount:1,
  slots:slot===6?{}:{[slot]:1},gorilla:slot===6?1:0,rule:null})
 left[0].skills=[{...hit(first,AT,primary),buffs:[{id:MARKER,every:WINDOW,count:1,onEnemy:true,
  slots:new Map([[marked,1]]),selfWeight:0,effects:new Map([[attr,MAGNITUDE]])}]}]
 left[1].skills=[hit(probe,AT-1,marked),hit(probe,AT+1,marked),hit(probe,AT+2,primary),
  hit(probe,AT+WINDOW-1,marked),hit(probe,AT+WINDOW,marked)]
 return nativeAlpha(a,b,{...model,seed},1,{...options,demoLineups:[left,right]})
}

test('the public exact Morrison tactic remains one immediate weighted hit with no marker writer',()=>{
 const [a,b]=sides(), [skill]=lineUp4(a)[0].skills
 assert.equal(skill.id,SKILL)
 assert.deepEqual([skill.at,skill.every,skill.enemyCount,skill.rule],[9090,9090,1,null])
 assert.deepEqual(skill.buffs,[])
 assert.deepEqual(skillOf(SKILL).buffs,{})
 for(const seed of SEEDS){
  const legacy=simulate4WithEngine(a,b,{...model,seed},1,{...options,engineVersion:'v4'})
  const alpha=simulate4WithEngine(a,b,{...model,seed},1,options)
  assert.deepEqual(plain(alpha),legacy)
  assert.deepEqual(alpha.engineExperiment.applied,[])
  assert.ok(only(alpha,SKILL,AT).damage>0)
 }
})

test('the generic enemy write selects a separate recipient and runs after the first paid hit',()=>{
 const factor=Math.pow(1-MAGNITUDE,TAKEN_STATE_EXPONENT)
 for(const seed of SEEDS)for(const marked of [1,3]){
  const common={seed,primary:3,marked}
  const control=prepared({...common,attr:INERT}), readable=prepared({...common,attr:CONTROL})
  assert.deepEqual(shape(readable),shape(control))
  const baseFirst=only(control,SKILL,AT), first=only(readable,SKILL,AT)
  assert.equal(first.slot,3); assert.ok(first.damage>0)
  assert.deepEqual(first,baseFirst)
  for(const [t,recipient,ratio] of [
   [AT-1,marked,1],[AT+1,marked,factor],[AT+2,3,marked===3?factor:1],
   [AT+WINDOW-1,marked,factor],[AT+WINDOW,marked,1]
  ]){
   const b=only(control,PROBE,t), r=only(readable,PROBE,t)
   assert.equal(r.slot,recipient);assert.ok(b.damage>0)
   almost(r.damage/b.damage,ratio)
  }
 }
})

test('75300 has no native damage reader, and generic enemy writes cannot follow a hit to Gorilla',()=>{
 const effect=new Map([[ATTR,MAGNITUDE]])
 assert.equal(isBuffEffect(ATTR),false)
 assert.equal(dealtModifier(effect),1)
 assert.equal(takenModifier(effect),1)
 for(const seed of SEEDS){
  const common={seed,primary:3,marked:1}
  assert.deepEqual(prepared({...common,attr:ATTR}),prepared({...common,attr:INERT}))
  const g={seed,primary:6,marked:6}
  const hit=prepared({...g,attr:CONTROL})
  assert.equal(only(hit,SKILL,AT).slot,6)
  assert.equal(only(hit,PROBE,AT+1).slot,6)
  assert.deepEqual(hit,prepared({...g,attr:INERT}))
 }
})
