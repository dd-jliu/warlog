import test from 'node:test'
import assert from 'node:assert/strict'
import {builtinModel4,lineUp4,simulate4} from '../src/sim4.js'
import {simulate4WithEngine,simulate4AsyncWithEngine} from '../src/sim41.js'
import {applyV41MarshallTacticClock,noModeledTacticSpeedChanges} from '../src/sim41-marshall-tactic-clock.js'

const ids=[[50008,50017,50019,50021,50006],[50016,50007,50019,50017,50018]]
function fixture(rate,skill=500855){
 const sides=ids.map((list,side)=>({side,reportId:'synthetic-8',heroes:list.map((id,k)=>({
  id,hp:3e7,soldiers:600,gear:[],effects:[{effectId:50015,value:20000+k*1000},
    ...(side===0&&k===0&&rate!=null?[{effectId:75750,value:rate}]:[])],
  skills:(side===0&&k===0?[skill,500845]:[]).map((skillId,k)=>({skillId,slot:k+1,skillLv:30}))
 }))}))
 return {sides,report:{id:'synthetic-8',type:8,version:8,
  sides:structuredClone(sides).map(s=>({...s,npc:false,monster:0})),
  units:sides.flatMap((s,side)=>s.heroes.map((h,k)=>({...structuredClone(h),heroId:h.id,unitType:1,index:side*5+k+1}))) }}
}
const m={...builtinModel4,cap:25,seed:1397},o={trace:true}
const opt=report=>({...o,engineVersion:'v4.1',marshallOpenedReports:[report,report]})
const run=(sides,report)=>simulate4WithEngine(...sides,m,1,opt(report))
const ms=(r,id)=>r.trace.filter(e=>e.side===0&&e.skillId===id).map(e=>e.t)
const changes=r=>r.engineExperiment.applied.filter(e=>e.kind==='marshall-observed-tactic-clock')
const strip=({engineExperiment,...r})=>r
for(const [rate,clock] of [[Math.fround(.412),8498],[Math.fround(.42),8450]])test('exact explicit mode-8 500855 first and recurrence '+rate,async()=>{
 const {sides,report}=fixture(rate), a=run(sides,report), stock=simulate4(...sides,m,1,o)
 assert.deepEqual(ms(stock,500855),[8474,16948])
 assert.deepEqual(ms(a,500855),[clock,2*clock])
 assert.deepEqual(ms(a,500845),ms(stock,500845))
 assert.equal(changes(a).length,1)
 assert.deepEqual(await simulate4AsyncWithEngine(...sides,m,1,opt(report),{pause:async()=>{}}),a)
 assert.deepEqual(simulate4WithEngine(...sides,m,1,{...opt(report),engineVersion:'v4'}),stock)
})
test('unverified, changed, other-mode and adjacent carry controls refuse',()=>{
 for(const [rate,skill] of [[null,500855],[.418,500855],[.420001,500855],[.42,500815],[.42,500861],[.42,500854]]){
  const {sides,report}=fixture(rate,skill)
  assert.equal(changes(run(sides,report)).length,0)
 }
 const {sides,report}=fixture(.42)
 assert.deepEqual(strip(run(sides,undefined)),simulate4(...sides,m,1,o))
 report.type=11
 assert.deepEqual(strip(run(sides,report)),simulate4(...sides,m,1,o))
 report.type=8
 sides[0].heroes[0].gear.push({equipId:1})
 assert.deepEqual(strip(run(sides,report)),simulate4(...sides,m,1,o))
 const u=lineUp4(sides[0])[0]
 assert.equal(applyV41MarshallTacticClock(sides[0].heroes[0],u,{originalOrdinary:true}).unit,u)
 assert.equal(noModeledTacticSpeedChanges([[{skills:[{buffs:[{effects:new Map([[75750,.1]])}]}]}]]),false)
})


// The old ordinary no-rank/no-weapon authored fixture remains the incumbent
// estimate. Explicit selected/source rank and stage contradictions are
// distinguishable, without requiring cached bytes for every legacy report.
test('WL493 ordinary known rank and stage are negative-only; legacy estimates remain', () => {
 const cases=[
  {rank:26,weapon:10,level:33,slot:2,admit:true},
  {rank:26,weapon:20,level:36,slot:2,admit:true},
  {rank:26,weapon:30,level:40,slot:2,admit:true},
  {rank:25,weapon:20,level:36,slot:2,admit:false},
  {rank:26,weapon:9,level:33,slot:2,admit:false},
  {rank:26,weapon:20,level:37,slot:2,admit:false},
  {rank:26,weapon:20,level:36,slot:1,admit:false},
  {rank:26,sourceRank:25,weapon:20,level:36,slot:2,admit:false},
  {rank:26,weapon:20,sourceWeapon:30,level:36,slot:2,admit:false},
  // The parsed default zero without an explicit wire weapon may be absent.
  {rank:26,weapon:0,level:30,slot:2,admit:true}
 ]
 for(const side of [0,1])for(const c of cases){
  const {sides,report}=fixture(Math.fround(.42))
  const carry=[{skillId:500855,slot:c.slot,skillLv:c.level},{skillId:500845,slot:c.slot===2?1:2,skillLv:c.level}]
  Object.assign(sides[0].heroes[0],{star:c.rank,weapon:c.weapon,skills:structuredClone(carry)})
  for(const h of [report.sides[0].heroes[0],report.units[0]])Object.assign(h,{star:c.sourceRank??c.rank,rankLv:c.sourceRank??c.rank,weapon:c.sourceWeapon??c.weapon,skills:structuredClone(carry)})
  const p=side===0?sides:[sides[1],sides[0]],tiny={...m,cap:9},label=JSON.stringify([side,c]),before=JSON.stringify(p)
  const a=simulate4WithEngine(...p,tiny,1,opt(report)),stock=simulate4(...p,tiny,1,o)
  assert.equal(changes(a).filter(x=>x.side===side).length,Number(c.admit),label)
  const first=(r)=>r.trace.find(e=>e.side===side&&e.skillId===500855)?.t
  assert.equal(first(stock),8474,label);assert.equal(first(a),c.admit?8450:8474,label)
  if(!c.admit)assert.deepEqual(strip(a),stock,label)
  assert.deepEqual(simulate4WithEngine(...p,tiny,1,{...opt(report),engineVersion:'v4'}),stock,label)
  assert.equal(JSON.stringify(p),before,label)
 }
})
