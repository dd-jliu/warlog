import test from 'node:test'
import assert from 'node:assert/strict'
import { effects } from '../src/dict/effects.js'
import { skillOf } from '../src/skillmodel.js'
import { dealtModifier, takenModifier, DEALT_STATE_EXPONENT } from '../src/buffmodel.js'
import { builtinModel4, lineUp4 } from '../src/sim4.js'
import { simulate4 as nativeAlpha } from '../src/sim41-core.js'
import { simulate4WithEngine } from '../src/sim41.js'

const CHILD=501961, MARKER=501922, ATTR=75150, MAGNITUDE=Math.fround(-0.15)
const INERT_TEST_ATTR=99000001
const AT=31000, WINDOW=5000, SEEDS=[1397,2137,3929,7907]
const FACTOR=Math.pow(1+MAGNITUDE,DEALT_STATE_EXPONENT)
const sk=(skillId,slot=1,skillLv=30)=>({skillId,slot,skillLv})
const hero=(id,skills=[],fields={})=>({id,skills,hp:100000000,soldiers:1000,gear:[],
  effects:[{effectId:50015,value:10000}],...fields})

const makePair=()=>[
 {heroes:[hero(50019,[sk(501955),sk(CHILD,2,1)],{weapon:30}),hero(50009,[sk(500945)])]},
 {heroes:[hero(50010,[sk(501005)]),hero(50010,[sk(501005)])]}
]
const opt={trace:true,bucketMs:500,engineVersion:'v4.1'}
const model={...builtinModel4,buffs:1,shields:0,cap:40}
const withoutEngine=({engineExperiment,...value})=>value
const almost=(a,b)=>assert.ok(Math.abs(a-b)<1e-12,`${a} vs ${b}`)
const views=(r,side,slot)=>r.trace.find(x=>x.side===side&&x.slot===slot)

// These are test-owned grants applied through the model's real buff reader.
// Neither a scheduled positive P2 nor this fixture is game proof of P3 production.
function consumerFixture({attr=ATTR,at=AT+1,seed=1397,buffs=1,to=1}={}){
 const [a,b]=makePair(), left=lineUp4(a), right=lineUp4(b)
 const child=left[0].skills.find(x=>x.id===CHILD)
 assert.ok(child?.ratio>0 && child.buffs.length===0)
 left[0].skills=[{...child,at:AT,every:Infinity,slots:{[to]:1},gorilla:0,rule:null,
  buffs:[{id:MARKER,every:WINDOW,count:1,onEnemy:true,slots:new Map([[to,1]]),
     selfWeight:0,effects:new Map([[attr,MAGNITUDE]])}]}]
 const once=(u,time,target)=>{const src=u.skills[0];assert.ok(src?.ratio>0)
  u.skills=[{...src,at:time,every:Infinity,enemyCount:1,slots:{[target]:1},gorilla:0,rule:null}]
 }
 once(left[1],AT+20,1) // Another hero hitting the marked target tests direction.
 once(right[0],at,1)
 once(right[1],at+10,1)
 return nativeAlpha(a,b,{...model,seed,buffs},1,{...opt,demoLineups:[left,right]})
}

test('existing native state reader consumes signed 75150 as outgoing, never target-side taken',()=>{
 assert.equal(effects[ATTR].name,'Boost Hero Attack')
 assert.equal(dealtModifier(new Map([[ATTR,MAGNITUDE]])),1+MAGNITUDE)
 assert.equal(takenModifier(new Map([[ATTR,MAGNITUDE]])),1)
 assert.equal(dealtModifier(new Map([[INERT_TEST_ATTR,MAGNITUDE]])),1)
 assert.ok(FACTOR>0.89 && FACTOR<0.91)
})

test('normal public Alpha dispatch has neither a Carlie 501922 writer nor a new rule: V4 parity',()=>{
 for (const seed of SEEDS) {
  const [a,b]=makePair(), child=lineUp4(a)[0].skills.find(x=>x.id===CHILD)
  assert.ok(child?.ratio>0)
  assert.deepEqual(child.buffs,[])
  assert.deepEqual(skillOf(CHILD).buffs,{})
  const m={...model,seed}, prev=simulate4WithEngine(a,b,m,2,{...opt,engineVersion:'v4'})
  // The actual public V4.1 API discards client-supplied prepared lineups.
  const exp=simulate4WithEngine(a,b,m,2,{...opt,demoLineups:[[],[]]})
  assert.deepEqual(withoutEngine(exp),prev)
  assert.equal(exp.engineExperiment.effective,'v4.1')
  assert.deepEqual(exp.engineExperiment.applied,[])
  assert.ok(exp.trace.some(x=>x.skillId===CHILD&&x.hits.length===1))
 }
})

test('real Alpha consumer: exact synthetic boundary, same target and crit draws, receiving lane stays unchanged',()=>{
 for(const seed of SEEDS) for(const [at,expected] of [
  [AT-1,1],[AT+1,FACTOR],[AT+WINDOW-1,FACTOR],[AT+WINDOW,1],[AT+WINDOW+1,1]
 ]){
  const on=consumerFixture({seed,at}), control=consumerFixture({seed,at,attr:INERT_TEST_ATTR})
  const shape=r=>r.trace.map(e=>[e.t,e.side,e.slot,e.heroId,e.skillId,e.hits.map(h=>[h.slot,h.crit,h.absorbed])])
  assert.deepEqual(shape(on),shape(control))
  const before=views(control,1,1).hits[0], after=views(on,1,1).hits[0]
  assert.ok(before.damage>0)
  almost(after.damage/before.damage,expected)
  const incoming=r=>views(r,0,2).hits[0].damage
  assert.ok(incoming(on)>0)
  assert.equal(incoming(on),incoming(control))
  const unmarked=r=>views(r,1,2).hits[0].damage
  assert.ok(unmarked(on)>0)
  assert.equal(unmarked(on),unmarked(control))
  if (expected===1)assert.deepEqual(on,control)
 }
})

test('source difference alone does not leak to another instance or do anything with buffs disabled',()=>{
 for(const seed of SEEDS){
  const regular=consumerFixture({seed,at:AT+1,to:2}), control=consumerFixture({seed,at:AT+1,to:2,attr:INERT_TEST_ATTR})
  assert.equal(views(regular,1,1).hits[0].damage,views(control,1,1).hits[0].damage)
  almost(views(regular,1,2).hits[0].damage/views(control,1,2).hits[0].damage,FACTOR)
  assert.deepEqual(consumerFixture({seed,buffs:0}),consumerFixture({seed,buffs:0,attr:INERT_TEST_ATTR}))
 }
})
