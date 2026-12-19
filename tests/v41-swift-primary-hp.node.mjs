import test from 'node:test'
import assert from 'node:assert/strict'
import {observePrimary} from '../scripts/audit-v41-swift-primary-hp.mjs'
import {lineUp4,builtinModel4} from '../src/sim4.js'
import {simulate4} from '../src/sim41-core.js'
const hero=(id,hp,skills=[])=>({id,hp,skills,soldiers:100,gear:[],effects:[{effectId:50015,value:22000}]})
function fixture({underfilled=true,seed=1397}={}){
 const x={heroes:[hero(50015,1e6,[{skillId:501545,skillLv:34}]),hero(50006,1e6,[{skillId:500645,skillLv:34}])]}
 const y={heroes:[hero(50007,45_000),hero(50017,100_000)]}
 const next=lineUp4(x), foe=lineUp4(y)
 // Unchanged native Swift release and selection. The fixture-only preceding shot
 // has a single known target and makes the competing ratio order visible.
 const [shot]=next[1].skills
 next[1].skills=[{...shot,at:1000,every:100000,ratio:1,rule:null,enemyCount:1,slots:{2:1},gorilla:0}]
 const model={...builtinModel4,seed,cap:1.36,scale:0,spread:0,shields:0,buffs:0,counter:0}
 const result=simulate4(x,y,model,1,{trace:true,demoLineups:[next,foe]})
 const rosters=[[],[{slot:1,unitType:1,eligible:true,openingHp:45000,maxHp:underfilled?100000:45000},
  {slot:2,unitType:1,eligible:true,openingHp:100000,maxHp:100000}]]
 return {...result,rosters,sourceOrdered:true}
}
test('real native preceding hit plus underfilled opening distinguish current/max vs current/opening',()=>{
 const f=fixture(), before=JSON.stringify(f)
 const prior=f.trace[0]
 assert.deepEqual([prior.t,prior.skillId,prior.hits[0].slot],[1000,500645,2])
 assert.ok(prior.hp[1][1]>45000&&prior.hp[1][1]<100000)
 const [r]=observePrimary(f)
 assert.equal(r.status,'discriminator'); assert.equal(r.t,1350)
 assert.deepEqual([r.byMax,r.byOpening],[1,2])
 assert.equal(r.stock,f.trace[1].hits[0].slot)
 assert.equal(JSON.stringify(f),before)
})
test('fully loaded metadata agrees without changing stock trace or output',()=>{
 const f=fixture(), full=fixture({underfilled:false})
 assert.deepEqual(f.trace,full.trace); assert.deepEqual(f.wins,full.wins)
 const [r]=observePrimary(full)
 assert.deepEqual([r.status,r.byMax,r.byOpening],['agree',2,2])
})
test('unknown denominator, tied clock in external view, or Gorilla stop admission',()=>{
 const [f,g,h]=[fixture(),fixture(),fixture()]
 delete f.rosters[1][0].maxHp
 assert.equal(observePrimary(f)[0].reason,'unproved-denominator-or-tie')
 g.trace[0].t=g.trace[1].t
 assert.equal(observePrimary(g)[0].reason,'unresolved-order-roster-or-primary')
 h.rosters[1][0].unitType=4
 assert.equal(observePrimary(h)[0].reason,'unresolved-order-roster-or-primary')
})
test('candidate comparator is independent of native stock target draw',()=>{
 const out=[1397,2137,3929,7907].map(seed=>observePrimary(fixture({seed}))[0])
 assert.ok(out.every(r=>r.status==='discriminator'&&r.byMax===1&&r.byOpening===2))
 assert.deepEqual([...new Set(out.map(r=>r.stock))].sort(),[1,2])
})
