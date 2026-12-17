import test from 'node:test'
import assert from 'node:assert/strict'
import { projectReportTurningPoints, reportTurningPoints, analysisTurningEvidence } from '../src/report-turning-adapter.mjs'
import { analysisCopy } from '../src/analysis.js'

const anchor=20000
function PvP(){
  const units=Array.from({length:10},(_,i)=>({index:i+1,unitType:1,heroId:90001+i,
    hpAfter:i===0?0:10000,stat:{damage:i===0?100:10}}))
  const sides=[0,1].map(side=>({monster:0,npc:false,heroes:units.slice(side*5,side*5+5).map(u=>({unitIndex:u.index,id:u.heroId}))}))
  let serial=0
  const actions=[]
  function packet(slot,target,release,hit,{counter=false,amount=100}={}){
    const id=++serial, start={id,casterIndex:slot,skillId:66000+slot,effectId:166000+slot,targets:[{index:target}]}
    actions.push({...start,phase:1,time:release,order:release*100+id%99})
    actions.push({...start,phase:2,time:hit,order:hit*100+id%99,
      ...(counter?{actionParamType:5}:{}),
      targets:[{index:target,damage:amount,...(counter?{attackBack:true}:{})}]})
    return actions.at(-1)
  }
  for(let t=1000;t<=42000;t+=1000){
    packet(2,7,t,t+41);packet(3,8,t+120,t+161);
    packet(7,2,t+220,t+261);packet(8,3,t+320,t+361);
    if(t<anchor-500)packet(1,7,t+420,t+461)
  }
  const late=packet(1,7,19780,19920)
  const ret=packet(8,1,19800,anchor,{counter:true})
  const periodic={id:++serial,phase:4,casterIndex:8,time:anchor,order:ret.order,
    targets:[{index:1,damage:55555555}]}
  actions.push(periodic,{id:++serial,phase:1,casterIndex:1,skillId:66001,effectId:166001,
    order:12,targets:[{index:7}]})
  return {r:{version:8,duration:44,droppedActions:0,sides,actions,units},late,ret,periodic}
}
const actorShift=(r,side=1)=>analysisTurningEvidence(r,side).find(p=>p.kind==='hero-activity')
const altered=(r,action)=>({...r,actions:[...r.actions,action]})
const without=({actions,...rest},x)=>({...rest,actions:actions.filter(a=>a!==x)})

test('verified counter contact anchors activity but is not part of ordinary momentum or defeat',()=>{
  const {r,ret,periodic}=PvP()
  const p=projectReportTurningPoints(r), o=reportTurningPoints(r), focus=o.facts.find(f=>f.unit.slot===1)
  const scored=o.candidates.find(x=>x.anchor.timeMs===anchor&&x.anchor.unit===focus.unit.id)
  assert.equal(p.coverage.length,2)
  assert.equal(p.coverage.flatMap(x=>x.gaps).length,0)
  assert.equal(focus.lastObservedRelease.timeMs,19780)
  assert.equal(focus.lastObservedOutgoingHit.timeMs,19920)
  assert.equal(focus.lastObservedReceivedHit.timeMs,anchor)
  assert.equal(focus.lastObservedReceivedHit.provenance,'retaliation')
  assert.equal(focus.defeat.status,'not-established')
  assert.ok(scored.matched.every(w=>w.before.damage?.every(n=>n<1e6)&&w.after.damage?.every(n=>n<1e6)))
  const frame=p.frames.find(x=>x.at===ret.time&&x.order===ret.order)
  assert.equal(frame.kind,'context-contact')
  assert.equal(p.frames.some(x=>x.targets?.some(t=>t.amount===periodic.targets[0].damage)),false)
  assert.deepEqual(actorShift(without(r,periodic)),actorShift(r))
  assert.equal(actorShift(r).timeMs,anchor)
  assert.equal(actorShift(r).teamShiftSupported,false)
  assert.deepEqual(actorShift(r).windows.map(w=>w.after),[0,0,0])
})
test('raw later (or unknown-order) unaddressed P1 defeats the inactivity interpretation',()=>{
  const {r}=PvP()
  const a={id:91929,phase:1,casterIndex:1,skillId:123,effectId:456}
  for(const later of [{time:20700,order:20701},{order:2600001},{time:21100},{}])
    assert.equal(actorShift(altered(r,{...a,...later})),undefined)
  assert.ok(actorShift(altered(r,{...a,order:5}))) // Announced by source before the timed release, not after.
})
test('a late outgoing direct/retaliation/unknown-impact P2 blocks the fallback, even from a prior release',()=>{
  const {r,late}=PvP()
  for(const lateTargets of [
    {targets:[{index:7,damage:200}]},
    {actionParamType:5,targets:[{index:7,damage:200,attackBack:true}]},
    {targets:[]},
    {targets:[{index:7}]},
  ]){
    const after={...late,time:22010,order:2201001,...lateTargets}
    assert.equal(actorShift(altered(r,after)),undefined)
  }
})
test('leading damage is material and fully known; failure to observe is not a last-hit claim',()=>{
  const {r,ret}=PvP()
  const flat=r.units.map(u=>u.index===1?{...u,stat:{damage:15}}:u)
  assert.equal(actorShift({...r,units:flat}),undefined)
  const missing=r.units.map(u=>u.index===3?{...u,stat:{}}:u)
  assert.equal(actorShift({...r,units:missing}),undefined)
  assert.equal(actorShift(without(r,ret)),undefined)
})
test('left censoring, near-end censoring, truncation and one-sided post activity abstain',()=>{
  const {r}=PvP()
  const left=r.actions.filter(a=>uint(a.time)&&a.time>=9000), right=r.actions.filter(a=>a.time==null||a.time<=26000)
  const oneSide=r.actions.filter(a=>!(a.time>anchor&&a.casterIndex>5))
  assert.equal(actorShift({...r,actions:left}),undefined)
  assert.equal(actorShift({...r,duration:26,actions:right}),undefined)
  assert.equal(actorShift({...r,droppedActions:1}),undefined)
  assert.equal(actorShift({...r,actions:oneSide}),undefined)
})
test('unresolved ordinary channel or another P2 at the shared timestamp is a gap',()=>{
  const {r,ret}=PvP()
  const extra={id:93000,phase:2,casterIndex:7,skillId:66007,effectId:166007,
    time:19500,order:1950001,targets:[{index:2,damage:300}]}
  const bad=altered(r,extra)
  assert.ok(projectReportTurningPoints(bad).coverage.flatMap(x=>x.gaps).some(g=>g.fromMs===19500))
  assert.equal(actorShift(bad),undefined)
  const conflict=altered(r,{...extra,time:ret.time,order:ret.order})
  assert.equal(actorShift(conflict),undefined)
})
test('unknown actor/horizon is not a measured zero and no reused typed identity is certified',()=>{
  const {r}=PvP()
  const unknown=altered(r,{id:93229,phase:2,time:21_204,order:2120401,skillId:1,effectId:2,
    targets:[{index:1,damage:10}]})
  assert.equal(actorShift(unknown),undefined)
  const overlap=altered(r,{id:93230,phase:8,time:21000,order:2100001,summonUnit:[{index:1,unitType:1}]})
  assert.equal(actorShift(overlap),undefined)
})
test('translations distinguish a possible hero change from sustained pressure and other events',()=>{
  for(const lang of ['en','zh','de']){
    const c=analysisCopy(lang)
    const groups=[c.moments,c.activityPivot,c.possiblePivot,c.sustainedPivot,c.otherEvents]
    assert.equal(new Set(groups).size,5)
    assert.ok(c.activityTitle('Sample hero',false).includes('Sample hero'))
    assert.notEqual(c.activityTitle('Sample hero',false),c.activityTitle('Sample hero',true))
    assert.ok(c.activitySummary('34.7%','0:19.780','0:20.000',true).includes('0:20.000'))
  }
})
function uint(n){return Number.isSafeInteger(n)&&n>=0}
