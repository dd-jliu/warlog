import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { skillOf } from '../src/skillmodel.js'
import { lineUp4,builtinModel4 } from '../src/sim4.js'
import { simulate4WithEngine } from '../src/sim41.js'

const data=readFileSync(new URL('../docs/V41-SCHUYLER-BLAST-FRENZY-TARGET-SOURCE.json',import.meta.url))
const source=JSON.parse(data)
const owner=(skillId=501815,skillLv=30)=>({id:50018,hp:3e7,
 skills:[{skillId,skillLv,slot:1}],effects:[{effectId:50015,value:1000}]})
const model={...builtinModel4,buffs:0,shields:0,drone:0,counter:0,scale:0,spread:0,cap:9.09}
const withoutEngine=({engineExperiment,...value})=>value
const defender=(live,gorilla)=>({
 heroes:[50006,50007,50008,50013,50014].map((id,i)=>({
   id,hp:live.includes(i+1)?3e7:0,effects:[],skills:[]
 })),
 ...(gorilla?{gorilla:{id:1000000,hp:3e7,skills:[],effects:[]}}:{})
})
const run=(engineVersion,hero,live,gorilla,seed)=>simulate4WithEngine([hero],defender(live,gorilla),
 {...model,seed},1,{engineVersion,trace:true})
const seed=i=>(Math.imul(i,0x9e3779b9)+1397)>>>0
const hit=(result,id=501815)=>result.trace.find(x=>x.skillId===id).hits.map(x=>x.slot).sort((a,b)=>a-b)

test('both display milestones and all six exact source variants distinguish starting count from max-star count',()=>{
 assert.equal(createHash('sha256').update(data).digest('hex'),'bab352c5201f9be326b533550b5c4bf543ed578d5ebf6c2bab3d8eb145be1745')
 assert.deepEqual(source.baseDescription,{key:'1501810',initialCount:1,preferredRow:'rear'})
 assert.deepEqual(source.starMilestones.map(x=>[x.star,x.displayKey,x.addedTargets]),[[2,'1501811',1],[4,'1501811',1]])
 assert.deepEqual(source.variants.map(x=>[x.skillId,x.effectId,x.star,x.positionCount,x.positionCode,x.configuredCasts]),
  [1,1,2,2,3,3].map((n,i)=>[501810+i,5018100+i*10,i,n,10,1]))
 for(const row of source.variants){
  assert.equal(row.positionCount,source.baseDescription.initialCount+
    source.starMilestones.filter(m=>m.star<=row.star).reduce((s,m)=>s+m.addedTargets,0))
 }
 assert.notEqual(source.weaponControl.skillId,source.variants[5].skillId)
 assert.equal(source.weaponControl.positionCount,3)
})

test('legacy declarations do not supply a strict PvP eligibility or P2 witness',()=>{
 const s=skillOf(501815)
 const {casts,casters,castsWithDamage,hits}=s
 assert.deepEqual({casts,casters,castsWithDamage,hits},{casts:6,casters:4,castsWithDamage:5,hits:15})
 assert.deepEqual(s.enemyTargets,{3:6})
 assert.deepEqual(s.enemySlots,{2:1,3:6,4:6,5:4,gorilla:1})
 const x=lineUp4([owner()])[0].skills[0]
 assert.deepEqual([x.at,x.every,x.enemyCount,x.rule],[9090,10000,3,null])
 assert.deepEqual(x.slots,{2:1,3:6,4:6,5:4})
 assert.equal(x.gorilla,1)
})

test('full families are not silently admitted from one variant or its tooltip',()=>{
 for(const r of source.variants.slice(0,-1)){
  assert.deepEqual(lineUp4([owner(r.skillId,r.levelCap)])[0].skills,[])
  const options=[[1,2,3,4,5],false,1397]
  for(const e of ['v4','v4.1'])assert.deepEqual(run(e,owner(r.skillId,r.levelCap),...options).trace,[])
 }
})

test('exact base tactic uses the same weighted selection in both engines, even with live rear targets',()=>{
 const totals={}
 for(const g of [false,true]){
  const count={front:0,gorilla:0,allRear:0}
  for(let i=0;i<256;i++){
   const input=[owner(),[1,2,3,4,5],g,seed(i)]
   const ref=run('v4',...input), alpha=run('v4.1',...input)
   assert.deepEqual(withoutEngine(alpha),ref)
   assert.deepEqual(alpha.engineExperiment.applied,[])
   const slots=hit(alpha)
   assert.equal(slots.length,3)
   assert.equal(new Set(slots).size,3)
   if(slots.some(x=>x<=2))count.front++
   if(slots.includes(6))count.gorilla++
   if(slots.join(',')==='3,4,5')count.allRear++
  }
  totals[g]=count
 }
 assert.deepEqual(totals,{false:{front:64,gorilla:0,allRear:192},true:{front:52,gorilla:75,allRear:135}})
})

test('the current pool fills from slot 2 but does not synthesize a fallback to slot 1',()=>{
 for(const e of ['v4','v4.1'])for(const i of [1,3,65,123]){
  for(const [live,expected] of [
   [[1,2,3,4],[2,3,4]],[[1,2],[2]],[[1],[]]
  ])assert.deepEqual(hit(run(e,owner(),live,false,seed(i))),expected)
 }
})
