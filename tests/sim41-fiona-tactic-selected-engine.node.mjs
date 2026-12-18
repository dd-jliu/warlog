import test from 'node:test'
import assert from 'node:assert/strict'
import { builtinModel4,simulate4 } from '../src/sim4.js'
import { simulate4WithEngine,simulate4AsyncWithEngine } from '../src/sim41.js'

const h=(id,skillId,effects=[])=>({id,hp:100_000_000,soldiers:100,gear:[],weapon:0,
  skills:[{skillId,skillLv:30,slot:2}],effects:[{effectId:50015,value:10000},...effects]})
const player=u=>({heroes:[u]})
const note={effectId:75750,value:.10000000149011612}
const a=player(h(50014,501415,[note])), b=player(h(50010,501015))
const clocks=(r,id=501415)=>r.trace.filter(e=>e.side===0&&e.skillId===id).map(e=>e.t)
const options={trace:true,taken:true}

test('selected-lineup entry points apply Fiona recurrence without report ID or special demo, V4 retains exact baseline',async()=>{
 for(const seed of [1397,2137,3929]){
  const m={...builtinModel4,seed,cap:40}, td={...options,engineVersion:'v4.1'}
  const old=simulate4(a,b,m,19,options)
  assert.deepEqual(simulate4WithEngine(a,b,m,19,{...options,engineVersion:'v4'}),old)
  const next=simulate4WithEngine(a,b,m,19,td)
  assert.deepEqual(clocks(old),[9090,19090,29090,39090])
  assert.deepEqual(clocks(next),[9090,18180,27270,36360])
  assert.deepEqual(next.trace.filter(e=>e.t<=9090),old.trace.filter(e=>e.t<=9090))
  assert.equal(next.engineExperiment.applied.length,1)
  assert.equal(next.engineExperiment.applied[0].kind,'fiona-tactic-recurrence')
  assert.equal(next.engineExperiment.effective,'v4.1')
  let progress
  const asyncRun=await simulate4AsyncWithEngine(a,b,m,19,td,{pause:async()=>{},onProgress:x=>{progress=x}})
  assert.equal(progress,19)
  assert.deepEqual(asyncRun,next)
 }
})

test('ineligible selected lineups retain V4 mechanics, and an unrelated Stetmann tactic is unchanged',async()=>{
 const m={...builtinModel4,seed:1397,cap:40}, td={...options,engineVersion:'v4.1'}
 for(const roster of [
  player(h(50014,501415,[{effectId:75750,value:.2}])),
  player(h(50014,501415,[{effectId:75650,value:.1}])),
  player(h(50014,501455,[note])),
  player(h(50010,501015,[note]))
 ]){
  const stock=simulate4(roster,b,m,8,options)
  const {engineExperiment,...next}=await simulate4AsyncWithEngine(roster,b,m,8,td,{pause:async()=>{}})
  assert.equal(engineExperiment.effective,'v4.1')
  assert.deepEqual(engineExperiment.applied,[])
  assert.deepEqual(next,stock)
 }
})

test('Fiona requires the final opening effect, not the carried passive or an adjacent binary32 value',async()=>{
 const bits=new DataView(new ArrayBuffer(4))
 bits.setFloat32(0,.1)
 const exactBits=bits.getUint32(0), exact=bits.getFloat32(0)
 const adjacent=[-1,1].map(delta=>{
  bits.setUint32(0,exactBits+delta)
  return bits.getFloat32(0)
 })
 const trials=[
  ['missing opening effect',undefined,false],['explicit zero',0,false],
  ['adjacent lower binary32',adjacent[0],false],['adjacent higher binary32',adjacent[1],false],
  ['exact binary32',exact,true]
 ]
 const m={...builtinModel4,seed:1397,cap:40}, td={...options,engineVersion:'v4.1'}
 for(const [label,value,eligible] of trials){
  const u=h(50014,501415,value===undefined?[]:[{effectId:75750,value}])
  u.skills.push({skillId:501430,skillLv:1,slot:4})
  const roster=player(u), stock=simulate4(roster,b,m,5,options)
  const result=simulate4WithEngine(roster,b,m,5,td), {engineExperiment,...next}=result
  assert.deepEqual(clocks(stock),[9090,19090,29090,39090],label)
  assert.deepEqual(await simulate4AsyncWithEngine(roster,b,m,5,td,{pause:async()=>{}}),result,label)
  if(eligible){
   assert.deepEqual(engineExperiment.applied.map(row=>row.kind),['fiona-tactic-recurrence'],label)
   assert.deepEqual(clocks(next),[9090,18180,27270,36360],label)
   assert.deepEqual(next.trace.filter(e=>e.t<=9090),stock.trace.filter(e=>e.t<=9090),label)
  }else{
   assert.deepEqual(engineExperiment.applied,[],label)
   assert.deepEqual(next,stock,label)
  }
 }
})
