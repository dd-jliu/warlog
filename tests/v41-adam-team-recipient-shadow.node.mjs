import assert from 'node:assert/strict'
import test from 'node:test'
import { builtinModel4 } from '../src/sim4.js'
import { simulate4WithEngine } from '../src/sim41.js'
import { probeAdamTeamRecipients } from '../scripts/probe-v41-adam-team-recipients.mjs'

const HERO=50022, SKILL=502255, EFFECT=5022550
const model={...builtinModel4,buffs:1,shields:0,cap:9.5}
const opts={mode:8}
const sources=[[50013,501345],[50021,502145],[50006,500645],[50016,501645],[50017,501755]]
const proto=(id,k,side)=>({ id,unitType:1,originalSlot:k,originalInstance:side*100+k,
  hp:5e7,soldiers:100,skills:[],gear:[],effects:[{effectId:50015,value:15e3}] })
const supported=(bits,side)=>({
 ...(bits&1?{gorilla:{...proto(1000000,6,side),unitType:4}}:{}),
 ...(bits&2?{droneUnit:{...proto(190001,7,side),unitType:2,attack:0}}:{})
})
function ally(n,bits=0,dead=false,offense=false) {
  const sourcesToUse=sources.slice(0,n-1)
  const heroes=sourcesToUse.map(([id,skill],k)=>({...proto(id,k+1,1),
    hp:dead&&k===0?0:5e7,skills:offense?[{skillId:skill,skillLv:30,slot:1}]:[]}))
  heroes.push({...proto(HERO,n,1),star:5,weapon:29,
    skills:[{skillId:SKILL,pvpEffectId:EFFECT,skillLv:37,slot:2}]})
  return {heroes,summons:[],...supported(bits,1)}
}
const foe=(n,bits=0,offense=false)=>({summons:[],...supported(bits,2),
  heroes:sources.slice(0,n).map(([id,skill],k)=>({...proto(id,k+1,2),
    skills:offense?[{skillId:skill,skillLv:30,slot:1}]:[]}))})
const reverse=(pair,flag)=>flag?[pair[1],pair[0]]:pair
const arm=(p,policy,cfg=model,info=opts)=>probeAdamTeamRecipients(...p,cfg,{...info,policy})
const selected=(p,cfg=model,engineVersion='v4.1')=>
 simulate4WithEngine(...p,cfg,1,{engineVersion,trace:true})
const writtenSlots=r=>r.draws.filter(x=>x.written).map(x=>x.slot).sort((a,b)=>a-b)
const regularOrdinals=a=>a.heroes.flatMap((h,k)=>h.hp>0?[k+1]:[])

test('the project has no new path for normal selected V4, disabled state, or observation',async()=>{
 for(const mirrored of [false,true]) {
   const pair=reverse([ally(2,3),foe(5,3)],mirrored)
   const stock=selected(pair)
   assert.deepEqual(await arm(pair,'off'),{result:stock,observations:[]})
   const observed=await arm(pair,'observe')
   assert.deepEqual(observed.result,stock)
   assert.equal(observed.observations[0].route,null)
   assert.deepEqual(writtenSlots(observed.observations[0]),[1,2,6,7])
   const v4=await arm(pair,'regular-only',model,{mode:8,engineVersion:'v4'})
   assert.deepEqual(v4,{result:selected(pair,model,'v4'),observations:[]})
   const off={...model,buffs:0}
   const trial=await arm(pair,'regular-only',off)
   assert.deepEqual(trial,{result:selected(pair,off),observations:[]})
 }
})

test('only living original positions enter the detached 502272 pool, independent of opponent width',async t=>{
 let checked=0, alias=0, removed=0, streamControls=0
 const sameEntry=new Map()
 for(const n of [1,2,3,4,5]) for(const bits of [0,1,2,3]) for(const dead of [false,true]) {
   if(n===1&&dead) continue
   const team=ally(n,bits,dead), regular=regularOrdinals(team)
   const supportSlots=[...(bits&1?[6]:[]),...(bits&2?[7]:[])]
   for(const ownRight of [false,true]) for(const count of [1,2,3,4,5]) {
     const pair=reverse([team,foe(count,3)],ownRight)
     for(const seed of [1397,3929]) {
       const cfg={...model,seed}
       const native=await arm(pair,'observe',cfg), trial=await arm(pair,'regular-only',cfg)
       const [old]=native.observations,[now]=trial.observations
       assert.equal(native.observations.length,1)
       assert.equal(trial.observations.length,1)
       assert.equal(now.reason,'typed-regular-slot-projection')
       assert.equal(old.side,Number(ownRight))
       assert.equal(now.side,old.side)
       assert.equal(now.casterSlot,n)
       assert.equal(now.at,old.at)
       assert.equal(now.every,old.every)
       assert.equal(now.stat,old.stat)
       assert.equal(now.seedIn,old.seedIn)
       assert.equal(now.supportEligibility,'unknown')
       assert.deepEqual(now.route,Array.from({length:n},(_,i)=>i))
       const accidental=supportSlots.slice(0,Math.max(0,count-n))
       assert.deepEqual(writtenSlots(old),[...regular,...accidental])
       assert.deepEqual(writtenSlots(now),regular)
       assert.equal(now.draws.length,regular.length)
       assert.ok(now.draws.every(r=>r.regular&&r.ordinal===r.slot))
       const key=[n,bits,dead,ownRight,seed,now.seedIn].join(':')
       if(sameEntry.has(key)) {
         assert.deepEqual(sameEntry.get(key),[now.draws,now.seedOut])
         streamControls++
       } else sameEntry.set(key,[now.draws,now.seedOut])
       assert.equal(old.draws.length-now.draws.length,accidental.length)
       checked++
       if(accidental.length) {
         alias++
         removed+=accidental.length
         assert.notEqual(now.seedOut,old.seedOut)
       } else {
         assert.deepEqual(now.draws,old.draws)
         assert.deepEqual(trial.result,native.result)
       }
     }
   }
 }
 assert.equal(checked,720)
 assert.ok(alias>0&&removed>alias&&streamControls>0)
 t.diagnostic(`720 paired synthetic schedules; ${alias} aliasing cases, ${removed} accidental support writes quarantined only in shadow`)
})

test('5v5 combat traces and draw streams are unchanged, including full lineups with supports or a dead original',async()=>{
 for(const mirrored of [false,true]) for(const bits of [0,1,2,3]) for(const dead of [false,true]) {
   const pair=reverse([ally(5,bits,dead,true),foe(5,bits,true)],mirrored)
   const cfg={...model,cap:35,seed:2137}
   const stock=selected(pair,cfg)
   const native=await arm(pair,'observe',cfg), trial=await arm(pair,'regular-only',cfg)
   assert.deepEqual(native.result,stock)
   assert.deepEqual(trial.result,stock)
   assert.ok(trial.observations.length>=2)
   assert.ok(stock.trace.some(e=>e.hits.length))
   assert.deepEqual(trial.observations.map(({route,...r})=>r),native.observations.map(({route,...r})=>r))
 }
})

test('competing, missing, stale or nonordinary ownership does not enable shadow',async()=>{
 const alterations=[
   [a=>a.heroes[1].weapon=9,'exact-5022550-carry-unverified'],
   [a=>a.heroes[1].weapon=31,'exact-5022550-carry-unverified'],
   [a=>delete a.heroes[1].weapon,'exact-5022550-carry-unverified'],
   [a=>a.heroes[1].star=4,'exact-5022550-carry-unverified'],
   [a=>a.heroes[1].skills[0].pvpEffectId=5022540,'exact-5022550-carry-unverified'],
   [a=>delete a.heroes[1].skills[0].pvpEffectId,'exact-5022550-carry-unverified'],
   [a=>a.heroes[1].skills[0].skillLv=38,'exact-5022550-carry-unverified'],
   [a=>a.heroes[1].skills.push({skillId:502254,slot:3}),'exact-5022550-carry-unverified'],
   [a=>a.heroes[1].skills.push({skillId:502245,slot:2}),'exact-5022550-carry-unverified'],
   [a=>a.heroes[0].unitType=4,'original-identity-unverified'],
   [a=>a.heroes[0].originalInstance=a.heroes[1].originalInstance,'original-identity-unverified'],
   [a=>a.heroes[0].originalSlot=3,'original-identity-unverified'],
   [a=>a.gorilla.unitType=1,'support-identity-unverified'],
   [a=>delete a.droneUnit.originalInstance,'support-identity-unverified'],
   [a=>a.summons=[{id:1}],'original-roster-unverified']
 ]
 for(const [alter,expected] of alterations) for(const mirrored of [false,true]) {
   const a=ally(2,3)
   alter(a)
   const pair=reverse([a,foe(5)],mirrored), trial=await arm(pair,'regular-only')
   assert.deepEqual(trial.result,selected(pair))
   assert.equal(trial.observations[0].reason,expected)
   assert.equal(trial.observations[0].route,null)
 }
 for(const mode of [undefined,24]) {
   const pair=[ally(2,3),foe(5)]
   const trial=await arm(pair,'regular-only',model,{mode})
   assert.equal(trial.observations[0].reason,'ordinary-fixture-unverified')
   assert.equal(trial.observations[0].route,null)
   assert.deepEqual(trial.result,selected(pair))
 }
 for(const carry of [502215,502254]) {
   const a=ally(2,3)
   a.heroes[1].skills=[{skillId:carry,slot:2,skillLv:20}]
   const pair=[a,foe(5)]
   assert.deepEqual(await arm(pair,'regular-only'),{result:selected(pair),observations:[]})
 }
})
