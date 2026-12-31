import test from 'node:test'
import assert from 'node:assert/strict'
import { builtinModel4, lineUp4, simulate4 } from '../src/sim4.js'
import { simulate4 as nativeAlpha } from '../src/sim41-core.js'
import { applyV41LuciusAidShieldWindow, lineUp41 } from '../src/sim41-lucius-aid-shield-window.js'
import { simulate4WithEngine, simulate4AsyncWithEngine } from '../src/sim41.js'
import { skillOf } from '../src/skillmodel.js'

// All fixtures are synthetic opening attributes. Expected V4 and prior Alpha
// numbers were obtained by executing the pinned historical engines at a91ff16
// and 34aface; no outcome-bearing archive is read by this test.
const sk=(skillId,slot,skillLv)=>({skillId,slot,skillLv})
const hero=(id,skills=[],fields={})=>({id,skills,hp:100000000,soldiers:100,gear:[],
  effects:[{effectId:50015,value:10000}],...fields})
const cases=[
  // The fitted aid shield is the table's own 3000 ms: V4 and Alpha compile the same horizon.
  {id:502180, marker:502121, horizon:3000, weapon:20, attack:7000, level:30},
  {id:502190, marker:502123, horizon:3000, weapon:30, attack:8630, level:40},
]
const fixture=({id,weapon,attack,level})=>[
  {heroes:[hero(50021,[sk(502145,1,level),sk(id,2,1)],{weapon,hp:9600,effects:[{effectId:50015,value:attack}]}),hero(50007)]},
  {heroes:[hero(50015,[sk(501545,1,30)],{hp:1e9,weapon:30})]},
]
const model={...builtinModel4,buffs:0,counter:0,defScale:0,scale:0,spread:0,cap:5.5,seed:6,shields:1}
const selected={trace:true,engineVersion:'v4.1'}
const strip=({engineExperiment,...value})=>value
const receipt=x=>x.engineExperiment.applied.find(y=>y.kind==='lucius-aid-shield-window')
const hit=(result,ms,slot)=>result.trace.find(x=>x.side===1&&x.t===ms)?.hits.find(y=>y.slot===slot)
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' !== '+b)
for(const cfg of cases) test('V4 and Alpha share the fitted 3s aid horizon: '+cfg.id,async()=>{
  const sides=fixture(cfg), [a,b]=sides
  assert.equal(skillOf(cfg.id).shields.durationMs,cfg.horizon)
  assert.equal(skillOf(cfg.id).buffs[cfg.marker].durationMs,cfg.horizon)
  const stock=simulate4(a,b,model,1,{trace:true}), alpha=simulate4WithEngine(a,b,model,1,selected)
  assert.deepEqual(simulate4WithEngine(a,b,model,1,{trace:true,engineVersion:'v4'}),stock)
  assert.equal(receipt(alpha).fromMs,cfg.horizon)
  assert.equal(receipt(alpha).toMs,3000)
  assert.deepEqual(strip(alpha),nativeAlpha(a,b,model,1,{trace:true}))
  assert.deepEqual(await simulate4AsyncWithEngine(a,b,model,1,selected,{pause:async()=>{}}),alpha)
  assert.equal(hit(stock,2700,1).hpAfter,0)
  assert.equal(hit(alpha,2700,1).hpAfter,0)
  assert.deepEqual(stock.trace.filter(e=>e.skillId===cfg.id).map(e=>e.t),[2000])
  assert.deepEqual(alpha.trace.filter(e=>e.skillId===cfg.id).map(e=>e.t),[2000])
  const p=hit(stock,5400,2), q=hit(alpha,5400,2)
  close(p.damage,9438.817509745528)
  assert.equal(p.damage,q.damage)
  // The shield is gone by 5400 ms in both engines, so neither absorbs anything.
  assert.equal(p.absorbed,0)
  assert.equal(q.absorbed,0)
  assert.equal(p.hpAfter,q.hpAfter)
  const off={...model,shields:0}
  const alphaOff=simulate4WithEngine(a,b,off,1,selected)
  assert.equal(receipt(alphaOff),undefined)
  assert.deepEqual(strip(alphaOff),simulate4(a,b,off,1,{trace:true}))
})
test('Alpha stock preservation is not special-rule admission or a newly scheduled action',()=>{
  for(const cfg of cases) {
    const [a,b]=fixture(cfg)
    for(const fields of [{weapon:0},{weapon:'30'},{weapon:cfg.weapon===30?29:30},
      {skills:[sk(cfg.id,2,1)]},{skills:[sk(502145,1,cfg.level),sk(cfg.id,2,2)]},
      {skills:[sk(502145,1,cfg.level),sk(cfg.id,1,1)]}]) {
      const bad={...a.heroes[0],...fields}, p={...a,heroes:[bad,a.heroes[1]]}
      const u=lineUp4(p)[0], v=lineUp41(p)[0]
      const historical=u.skills.find(s=>s.id===cfg.id)
      assert.equal(historical.shield.every,cfg.horizon)
      assert.deepEqual(v,{...u,skills:u.skills.map(s=>s===historical?{...s,shield:{...s.shield,every:3000}}:s)})
      assert.equal(applyV41LuciusAidShieldWindow(bad,v).unit,v)
      const actual=simulate4WithEngine(p,b,model,1,selected)
      assert.equal(receipt(actual),undefined)
      assert.deepEqual(strip(actual),nativeAlpha(p,b,model,1,{trace:true}))
    }
  }
})
test('Alpha stock compiler leaves unproved early exact copies and source drift unqualified',()=>{
  const [a]=fixture(cases[0]), raw=a.heroes[0]
  const actual=lineUp41(a)[0]
  assert.ok(applyV41LuciusAidShieldWindow(raw,actual).applied)
  // The dictionary itself carries the corrected lifetime, so an exact copy has nothing left to
  // prove: the rule reports provenance for it too and cannot tell it from a compiled unit.
  const copy=applyV41LuciusAidShieldWindow(raw,structuredClone(actual))
  assert.ok(copy.applied)
  assert.equal(copy.reason,null)
  const row=skillOf(cases[0].id), marker=row.buffs[cases[0].marker]
  const original=marker.durationMs
  try {
    marker.durationMs++
    const drift=lineUp41(a)[0]
    assert.equal(drift.skills.find(s=>s.id===cases[0].id).shield.every,cases[0].horizon)
    assert.equal(applyV41LuciusAidShieldWindow(raw,drift).reason,'lucius-aid-source-drift')
  } finally { marker.durationMs=original }
})
