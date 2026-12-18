import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {lineUp4} from '../src/sim4.js'
import {swapGear} from '../src/gear.js'
import {baseLogScale} from '../src/scalemodel.js'
import {critChanceCut,critDamageShare} from '../src/critmodel.js'
const matrix = new URL('../docs/v41-gear-audit/radar.json', import.meta.url)
const {rows}=JSON.parse(readFileSync(matrix,'utf8'))
const base=(gear=[],effects=[])=>({id:50007,hp:1e6,soldiers:100,skills:[],gear,effects})
const compile=h=>lineUp4([h])[0]
test('21 exact source identities and all shipped numeric boundary rows are distinct',()=>{
 assert.equal(rows.length,21)
 assert.equal(new Set(rows.map(r=>r.id)).size,21)
 for(const r of rows) {
   assert.equal(r.base.length,[0,0,1,16,31,41,41][r.quality])
   assert.equal(r.promotionBase.length,r.quality>=5?25:0)
 }
 for(const r of rows.filter(r=>r.quality===6)) {
  assert.deepEqual(r.levelMilestones.map(x=>[x.level,x.effects]),[10,20,30,40].map(n=>[n,{76059:.1}]))
  assert.deepEqual(r.promotionMilestones.map(x=>[x.code,x.effects]),[[5,{50010:300}],[10,{76059:.2}],[15,{50010:300}],[20,{76059:.2}],[25,{50154:.3}]])
  for(const n of [4,6,9,11,14,16,19,21,24,26]) assert.ok(!r.promotionMilestones.some(x=>x.code===n))
 }
})
test('target aggregate Energy resistance routes to energy, not physical; unknown follows stock mean',()=>{
 const x=compile(base()), y=compile(base([],[{effectId:76059,value:.4}]))
 const delta=t=>baseLogScale(y,t,20e6,20e6)-baseLogScale(x,t,20e6,20e6)
 assert.equal(delta(0),0)
 assert.ok(Math.abs(Math.exp(delta(1))-.6**.05903468205365779)<1e-14)
 assert.ok(Math.abs(Math.exp(delta(null))-.8**.05903468205365779)<1e-14)
})
test('incoming crit damage and chance remain independent consumers',()=>{
 const m=id=>compile(base([],[{effectId:id,value:.3}])).critTaken
 assert.equal(critChanceCut(m(50154)),0)
 assert.equal(critDamageShare(m(50154)),1-.2749*.3)
 assert.equal(critChanceCut(m(50153)),1.133*.3)
 assert.equal(critDamageShare(m(50153)),1)
})
test('same-slot gear swap moves generic metadata only; aggregate effects remain on original bearers',()=>{
 const a=base([{equipId:510400,equipLv:40,promote:25}],[{effectId:76059,value:.4},{effectId:50154,value:.3}])
 const b={...base([{equipId:210400,equipLv:15,promote:0}]),id:50008}
 const squad=[a,b], compiled=()=>lineUp4(squad)
 const before=compiled()
 assert.equal(swapGear(squad,{k:0,m:0},{k:1,m:0}),'swapped')
 const after=compiled()
 for(let i=0;i<2;i++){
  assert.deepEqual(after[i].res,before[i].res)
  assert.deepEqual(after[i].critTaken,before[i].critTaken)
  assert.equal(after[i].hp,before[i].hp)
 }
 assert.deepEqual(after.map(x=>[x.gearLevel,x.gearPromote,x.gearTier]),[[15,0,0],[40,25,1]])
 assert.equal(swapGear(squad,{k:0,m:0},{k:1,m:0}),'swapped')
 assert.deepEqual(compiled(),before)
})
