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
