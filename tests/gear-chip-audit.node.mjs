import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {swapGear} from '../src/gear.js'
import {lineUp4} from '../src/sim4.js'
import {gearOf,baseLogScale,scaleOf} from '../src/scalemodel.js'
import {critChanceCut,critDamageShare} from '../src/critmodel.js'
import {critRateOf,attackOf} from '../src/sim.js'

const chip=(equipId,equipLv=40,promote=25)=>({equipId,equipLv,promote})
const bearer=(id,gear,r,c,a)=>({id,hp:3e7,soldiers:500,gear:[gear],
 effects:[{effectId:76057,value:r},{effectId:50011,value:c},{effectId:50015,value:a},
 {effectId:50152,value:.05},{effectId:50017,value:7000}]})
const snap=p=>[p.hp,attackOf(p),critRateOf(p),p.effects]

test('swap changes gear records and aggregate covariates, but retains each bearer HP/Attack/Crit/Resistance',()=>{
 const heroes=[bearer(50007,chip(510300),.24,.32,55000),bearer(50017,chip(420300,20,10),.12,.23,35000)]
 const before=heroes.map(snap)
 assert.deepEqual(heroes.map(gearOf),[{level:40,promote:25,tier:1},{level:20,promote:10,tier:0}])
 assert.equal(swapGear(heroes,{k:0,m:0},{k:1,m:0}),'swapped')
 assert.deepEqual(heroes.map(snap),before)
 assert.deepEqual(heroes.map(gearOf),[{level:20,promote:10,tier:0},{level:40,promote:25,tier:1}])
 assert.deepEqual(lineUp4({heroes}).map(u=>[u.hp,u.attack,u.critRate,u.res[76057]]),[[3e7,55000,.32,.24],[3e7,35000,.23,.12]])
})
test('source-equal red variants do not share the prefix-only fitted gear tier',()=>{
 assert.deepEqual([510300,520300,530300].map(id=>gearOf({gear:[chip(id)]})),[
 {level:40,promote:25,tier:1},{level:40,promote:25,tier:0},{level:40,promote:25,tier:0}])
})
test('all resistance is an attenuated static log feature for any damage type, not a literal multiplier',()=>{
 const t={def:7000,gearLevel:40,gearPromote:25,gearTier:1,res:{76057:0}}
 for(const type of [0,1,null]){
  const before=scaleOf(baseLogScale(t,type,6e7,6e7))
  const after=scaleOf(baseLogScale({...t,res:{76057:.08}},type,6e7,6e7))
  assert.ok(Math.abs(after/before-Math.pow(.92,.7677767671870661))<1e-12)
  assert.ok(Math.abs(after/before-.92)>.001)
 }
})
test('type-conditional 50152 is neither incoming crit chance nor crit damage',()=>{
 const h=lineUp4({heroes:[bearer(50007,chip(510300),.24,.32,55000)]})[0]
 assert.equal(critChanceCut(h.critTaken),0)
 assert.equal(critDamageShare(h.critTaken),1)
 assert.equal(h.res[50152],undefined)
})

test('audited source summary pins every chip tier and separately enumerates red promotion effects',()=>{
 const matrix=JSON.parse(readFileSync(new URL('../docs/V41-GEAR-CHIP-MATRIX.json',import.meta.url)))
 assert.equal(matrix.version,'1.0.328')
 assert.deepEqual(Object.values(matrix.dependencies).map(x=>/^[0-9a-f]{64}$/.test(x)),[true,true,true,true])
 const items=matrix.items
 assert.equal(new Set(items.map(x=>x.item)).size,21)
 assert.deepEqual(Object.fromEntries([2,3,4,5,6].map(q=>[q,items.filter(x=>x.quality===q).length])),{2:3,3:3,4:6,5:6,6:3})
 assert.deepEqual(items.filter(x=>x.quality===6).map(x=>x.item),[510300,520300,530300])
 for(const row of items.filter(x=>x.quality===6)){
  assert.equal(row.level.max,40)
  assert.deepEqual(row.promotionBaseline,{min:1,max:25})
  assert.deepEqual(row.promotionMilestones,{5:{50008:750},10:{76057:.04},15:{50008:750},20:{76057:.04},25:{50152:.05}})
  assert.deepEqual(row.levelMilestones,{10:{50011:.025},20:{50011:.025},30:{50011:.025},40:{50011:.025}})
 }
})
