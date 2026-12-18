import { test } from 'node:test'
import assert from 'node:assert/strict'
import { simulate4, builtinModel4 } from '../src/sim4.js'
import { simulate4WithEngine, simulate4AsyncWithEngine } from '../src/sim41.js'

const ids = [[50008,50017,50019,50021,50006],[50016,50007,50019,50017,50018]]
const side = (j, tied = false) => ({ side:j, reportId:'synthetic-8', heroes:ids[j].map((id,k)=>({
  id, hp:2e7, soldiers:500, gear:[{equipId:1,equipLv:2,promote:0}],
  effects:[{effectId:50015,value:tied&&k===1?49000:[20000,28000,31000,49000,21000][k]}],
  skills:(j===0&&k===0?[500825,500845]:j===1&&k===0?[501645]:[]).map((skillId,k)=>({skillId,skillLv:30,slot:k+1}))
})) })
const fixture = tied => {
  const sides=[side(0,tied),side(1)]
  const report={id:'synthetic-8',type:8,version:8,
    sides:structuredClone(sides).map(p=>({...p,npc:false,monster:0})),
    units:sides.flatMap((p,j)=>p.heroes.map((h,k)=>({ ...structuredClone(h),heroId:h.id,unitType:1,index:j*5+k+1 })))}
  return {sides,report}
}
const model={...builtinModel4,seed:1397,cap:5}
const opts={trace:true,taken:true,support:true,troops:true}
const stock=sides=>simulate4(...sides,model,1,opts)
const run=(sides,report,extra={})=>simulate4WithEngine(...sides,model,1,{...opts,engineVersion:'v4.1',
  marshallOpenedReports:[report,report],...extra})
const plain=({engineExperiment,...r})=>r

test('exact original ordinary Marshall report side redirects the real 264ms SET; V4 stays byte identical',async()=>{
  const {sides,report}=fixture(false)
  const old=stock(sides)
  const actual=run(sides,report)
  assert.equal(actual.engineRules?.marshallRapidStartRedirects,1)
  assert.deepEqual(actual.trace.map(x=>[x.t,x.side,x.slot,x.skillId]),old.trace.map(x=>[x.t,x.side,x.slot,x.skillId]))
  assert.equal(actual.trace.filter(x=>x.skillId===500825).length,1)
  assert.deepEqual(simulate4WithEngine(...sides,model,1,{...opts,engineVersion:'v4',marshallOpenedReports:[report,report]}),old)
  const asynchronous=await simulate4AsyncWithEngine(...sides,model,9,{...opts,engineVersion:'v4.1',
    marshallOpenedReports:[report,report]},{pause:async()=>{}})
  const synchronous=simulate4WithEngine(...sides,model,9,{...opts,engineVersion:'v4.1',marshallOpenedReports:[report,report]})
  assert.deepEqual(asynchronous,synchronous)
})

test('old target is retained when cached provenance, same gear/position, or unique opening rank are unavailable',()=>{
  const build=(mutate,tied=false)=>{
    const {sides,report}=fixture(tied);const input=mutate(sides,report)
    assert.deepEqual(plain(run(sides,input)),stock(sides))
  }
  build(()=>undefined)
  build((s,r)=>{r.type=24;return r})
  build((s,r)=>{s[0].heroes[1].gear[0].equipLv++;return r})
  build((s,r)=>{[s[0].heroes[1],s[0].heroes[3]]=[s[0].heroes[3],s[0].heroes[1]];return r})
  build((s,r)=>{s[0].heroes[1].effects[0].value=50000;return r})
  build((s,r)=>{r.units[1].unitType=4;return r})
  build((s,r)=>r,true)
})

test('an earlier active simulated buff keeps the original draw even on otherwise certified original inputs',()=>{
  const {sides,report}=fixture(false)
  for(const a of [sides[0].heroes[1],report.sides[0].heroes[1],report.units[1]])
    a.skills=[{skillId:501745,skillLv:30,slot:1}]
  const old=stock(sides)
  assert.ok(old.trace.some(e=>e.t===0&&e.skillId===501745))
  assert.deepEqual(plain(run(sides,report)),old)
})
