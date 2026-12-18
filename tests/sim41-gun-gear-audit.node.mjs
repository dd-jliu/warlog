import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { builtinModel4, lineUp4 } from '../src/sim4.js'
import { simulate4WithEngine } from '../src/sim41.js'
import { gearOf } from '../src/scalemodel.js'
import { gearRank, gearSlot, swapGear } from '../src/gear.js'
import { equipment } from '../src/dict/equipment.js'
import { schema } from '../src/schema.js'

const matrix=JSON.parse(readFileSync(new URL('../docs/gear-audit/gun-matrix.json',import.meta.url),'utf8'))
const byId=id=>matrix.items.find(x=>x.equipId===id)
const attr=(item,field,key)=>matrix.sourceAttributeRows[new Map(item[field]).get(key)]
const red=byId(510100),gold=byId(410100)
const tile=(equipId,equipLv=40,promote=25)=>({equipId,equipLv,promote})
const effect=(effectId,value)=>({effectId,value})
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-12,`${a} vs ${b}`)
const hero=(id,{gear=[],effects=[],skills=[]}={})=>({id,hp:100_000_000,soldiers:100,gear,effects,skills})
const field=q=>[q.id,q.attack,q.def,q.critRate,q.critMult,q.counterBoost,q.hp]
const attack=({gear=[],crit=0,counter=0}={})=>hero(50020,{
 gear,effects:[effect(50015,15000),effect(50017,700),effect(50011,crit),effect(50012,1.8),effect(50151,counter)],
 skills:[{skillId:502005,skillLv:30,slot:1}]
})

test('all 21 pinned item IDs, matrix boundaries, and effect namespaces remain exact',()=>{
 const expected=[110100,120100,130100,210100,220100,230100,310100,311100,320100,321100,330100,331100,
   410100,411100,420100,421100,430100,431100,510100,520100,530100]
 assert.deepEqual(matrix.items.map(x=>x.equipId),expected)
 assert.deepEqual(Object.keys(matrix.effectDefinitions).map(Number),[50008,50010,50011,50151,75150,75953])
 assert.equal(matrix.baseLevelRowKeyToWireEquipLv,null)
 assert.deepEqual(matrix.counts,{itemIds:21,referencedAttributes:298,itemCountsByQuality:{2:3,3:3,4:6,5:6,6:3},
   levelRows:606,promotionRows:225})
 for(const row of matrix.items){
  const x=equipment[row.equipId]
  assert.deepEqual([x.slot,x.quality,x.name],[1,row.rarityCode,row.name])
  assert.equal(gearSlot(tile(row.equipId)),1)
  assert.equal(row.gearAwakening,null)
  assert.equal(row.baseLevelRowsByTableKey.length,(row.highestLevel??0)+1)
  for(const [key,ref] of row.levelMilestones){
   assert.ok(matrix.sourceAttributeRows[ref])
   assert.ok(attr(row,'baseLevelRowsByTableKey',key))
   assert.ok(attr(row,'baseLevelRowsByTableKey',key+1))
  }
 }
 for(const i of [1,5,10,15,20,25]){
  assert.ok(attr(gold,'basePromotionRows',i))
  assert.equal(!!attr(gold,'basePromotionRows',i-1),i>1)
 }
 assert.deepEqual(gold.targetPromotion,{code:25,equipId:510100})
 assert.deepEqual(matrix.promotionProgression.find(x=>x.level===24),
   {id:25,level:24,cost_resource:null,cost_resItem:'6001;27500|7005;330|7016;10'})
 assert.deepEqual(attr(gold,'basePromotionRows',25),{50008:8062.29,50010:1074.98,50011:.15,75150:.075})
 for(const level of [10,20,30,40]){
  assert.deepEqual(attr(red,'levelMilestones',level),{50011:.025})
  assert.equal(attr(red,'levelMilestones',level-1),undefined)
 }
 assert.deepEqual(attr(gold,'levelMilestones',30),{50008:250})
 assert.deepEqual(attr(red,'promotionMilestones',25),{50151:.10})
 assert.equal(attr(red,'promotionMilestones',24),undefined)
 assert.deepEqual(attr(byId(311100),'promotionMilestones',10),{75953:.02})
 assert.deepEqual(byId(311100).basePromotionRows,[])
 assert.equal(byId(311100).promotionAdmission,'no ordinary promotion in this source guide')
})

test('wire gear keys and display promotion numbers are not a loader for final attributes',()=>{
 const equip=schema['.protobuf.HeroEquipInfoProto']
 assert.deepEqual(Object.values(equip).map(x=>x[0]),['equipId','equipLv','promote'])
 assert.deepEqual(gearRank(0),{stars:0,tier:0})
 assert.deepEqual(gearRank(24),{stars:4,tier:4})
 assert.deepEqual(gearRank(25),{stars:5,tier:0})
 const withLocalRowsOnly=hero(50020,{gear:[tile(510100)],effects:[effect(50008,250),effect(50010,358.35),effect(75150,.075)]})
 const [compiled]=lineUp4({heroes:[withLocalRowsOnly]})
 assert.deepEqual([compiled.attack,compiled.def,compiled.critRate,compiled.critMult,compiled.boost,compiled.counterBoost],
   [0,0,0,1,0,0])
})

test('gun swap and swap-back move tiles and fitted gear terms, not cached opening stats',()=>{
 const a=attack({gear:[tile(510100)],crit:.4,counter:.1})
 const b=hero(50017,{gear:[tile(410100,30,20)],effects:[effect(50015,10000),effect(50017,500),effect(50011,.21)]})
 const side={heroes:[a,b],power:2_000_000}
 const body=structuredClone(side), original=lineUp4(side).map(field), effects=side.heroes.map(x=>x.effects)
 assert.equal(swapGear(side.heroes,{k:0,m:0},{k:0,m:0}),'same')
 assert.deepEqual(side,body)
 assert.equal(swapGear(side.heroes,{k:0,m:0},{k:1,m:0}),'swapped')
 const post=lineUp4(side)
 assert.deepEqual(post.map(field),original)
 assert.strictEqual(a.effects,effects[0]);assert.strictEqual(b.effects,effects[1])
 assert.equal(side.power,body.power)
 assert.deepEqual(post.map(x=>[x.gearLevel,x.gearPromote,x.gearTier]),[[30,20,0],[40,25,1]])
 assert.equal(swapGear(side.heroes,{k:0,m:0},{k:1,m:0}),'swapped')
 assert.deepEqual(side,body)
 const cross=[a,hero(50017,{gear:[tile(510200)]})], snapshot=structuredClone(cross)
 assert.equal(swapGear(cross,{k:0,m:0},{k:1,m:0}),'type')
 assert.deepEqual(cross,snapshot)
 assert.deepEqual([510100,520100,530100].map(equipId=>gearOf({gear:[tile(equipId)]}).tier),[1,0,0])
})

function first(caster,target,engineVersion='v4.1'){
 const out=simulate4WithEngine({heroes:[caster]},{heroes:[target]},
  {...builtinModel4,buffs:0,shields:0,scale:0,seed:1397,cap:1.999},1,{engineVersion,trace:true})
 assert.equal(out.trace.length,1)
 const [cast]=out.trace
 assert.equal(cast.skillId,502005);assert.equal(cast.hits.length,1)
 return cast.hits[0]
}

test('existing engine crit threshold uses the imported chance, not the gun tile or crit damage',()=>{
 // This fixture has one due cast, one weighted target and no shields or buffs.
 // Its third native draw is the crit roll. Verify strict equality separately.
 let seed=1397
 for(let draw=0;draw<3;draw++)seed=(Math.imul(1664525,seed)+1013904223)>>>0
 const q=seed/4294967296,eps=2**-33
 const target=hero(50020)
 const make=(crit,equipId)=>attack({crit,gear:[tile(equipId)]})
 for(const engine of ['v4','v4.1']){
  const below=first(make(q-eps,510100),target,engine)
  const exact=first(make(q,510100),target,engine)
  const above=first(make(q+eps,510100),target,engine)
  assert.deepEqual([below.crit,exact.crit,above.crit],[false,false,true])
  assert.equal(below.damage,exact.damage)
  close(above.damage/exact.damage,1.8)
  for(const [value,hit,expected] of [[0,below,false],[1,above,true]]){
   const bounded=first(make(value,510100),target,engine)
   assert.equal(bounded.crit,expected)
   assert.equal(bounded.damage,hit.damage)
  }
  assert.deepEqual(first(make(q+eps,410100),target,engine),above)
 }
})

test('imported counter boost is outgoing and gated by troop-type advantage',()=>{
 const plain=attack({gear:[tile(510100)]})
 const boost=attack({gear:[tile(510100)],counter:.1})
 const targets=[50006,50014,50020].map(id=>hero(id))
 assert.deepEqual(lineUp4({heroes:[plain,...targets]}).map(x=>x.army),['air','tank','missile','air'])
 for(const engine of ['v4','v4.1']){
  for(const [i,target] of targets.entries()){
   const a=first(plain,target,engine), b=first(boost,target,engine)
   assert.equal(a.crit,false)
   close(b.damage/a.damage,i===0?1.1:1)
  }
  const defensivelySame=hero(50006,{effects:[effect(50151,.1)]})
  assert.deepEqual(first(plain,defensivelySame,engine),first(plain,targets[0],engine))
 }
})
