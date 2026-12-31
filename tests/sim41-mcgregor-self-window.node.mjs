import test from 'node:test'
import assert from 'node:assert/strict'
import {applyV41McGregorSelfWindow,isV41McGregorSelfWindow} from '../src/sim41-mcgregor-self-window.js'
import {builtinModel4,lineUp4,simulate4,simulate4Async} from '../src/sim4.js'
import {simulate4 as nativeAlpha} from '../src/sim41-core.js'
import {simulate4WithEngine,simulate4AsyncWithEngine} from '../src/sim41.js'
import {parsePlayers,restoreSimulationInputs} from '../src/players.js'

const sk=(skillId,slot=1,skillLv=34)=>({skillId,slot,skillLv})
const hero=(id,skills=[],fields={})=>({id,star:26,skills,hp:100000000,soldiers:600,gear:[],
  effects:[{effectId:50015,value:22000}],...fields})
const mcg=(fields={})=>hero(50013,[sk(501362,3,1),sk(501361,4,1),sk(501375,2)],{weapon:30,...fields})
const fiona=hero(50014,[sk(501415,1,30)],{weapon:0,effects:[{effectId:50015,value:22000},{effectId:75750,value:.10}]})
const model={...builtinModel4,seed:1397,buffs:1,shields:0,cap:34,scale:0,counter:0,spread:0}
const opts={trace:true,taken:true,support:true,troops:true,bucketMs:2000}

const ready=(h,unit=lineUp4([h])[0])=>applyV41McGregorSelfWindow(h,unit)
const row=(u,id)=>u.skills.find(x=>x.id===id)
const ownWrites=r=>r.trace.filter(e=>e.side===0&&e.slot===1&&e.skillId===501362).map(e=>e.t)
const foeHits=r=>r.trace.filter(e=>e.side===1).flatMap(e=>e.hits.map(h=>[e.t,h.slot,h.damage]))

function fixture({at=16271,every=1,cap=16.2721,target=1,buffs=1}={}){
 const x={heroes:[mcg({skills:[sk(501362,1,1)]}),hero(50014)]}
 const y={heroes:[hero(50018,[sk(501845)])]}
 const stock=lineUp4(x), opponent=lineUp4(y), [incoming]=opponent[0].skills
 opponent[0].skills=[{...incoming,at,every,slots:{[target]:1},gorilla:0,rule:null}]
 const fixed={...model,cap,buffs}
 const next=[ready(x.heroes[0],stock[0]).unit,...stock.slice(1)]
 const execute=line=>nativeAlpha(x,y,fixed,1,{...opts,demoLineups:[line,opponent]})
 return {stock:execute(stock),candidate:execute(next)}
}

function saved(h){
 const sides=[[h,fiona,hero(50017),hero(50006),hero(50009)],
  [hero(50018,[sk(501845)]),hero(50007),hero(50017),hero(50019),hero(50009)]]
 return parsePlayers(JSON.stringify(sides.map((heroes,side)=>({v:1,side,
  name:'Synthetic '+side,reportId:'1234567890123456776',power:19000000,heroes}))))
  .map(x=>restoreSimulationInputs(x,null))
}

test('existing 501362 keeps exact 501334 self target and values; its nominal lifetime is already exact',()=>{
 const h=mcg(), before=lineUp4([h])[0], initial=structuredClone(before)
 const output=ready(h,before), expected=row(before,501362)
 // The fitted 501334 lifetime is 8000 ms, the nominal window itself, so the compiled marker is
 // already exact and the rule rewrites nothing.
 assert.equal(output.unit,before)
 assert.equal(output.applied,null)
 assert.equal(output.reason,'mcgregor-self-window-already-exact')
 assert.equal(isV41McGregorSelfWindow({kind:'mcgregor-self-marker-window',basis:'observed-nominal-mcgregor-self-marker-window',
  heroId:50013,skillId:501362,effectId:5013620,markerId:501334,weaponLevel:30,fromMs:8000,toMs:8000,side:0,slot:1}),true)
 assert.equal(isV41McGregorSelfWindow({kind:'mcgregor-self-marker-window',basis:'observed-nominal-mcgregor-self-marker-window',
  heroId:50013,skillId:501362,effectId:5013620,markerId:501334,weaponLevel:30,fromMs:24544,toMs:8000,side:0,slot:1}),false)
 assert.deepEqual(before,initial)
 assert.equal(expected.buffs[0].every,8000)
 assert.equal(expected.buffs[0].selfWeight>0,true)
 assert.equal(expected.buffs[0].slots.size,0)
 assert.equal(expected.buffs[0].effects.get(76050),.05)
})

test('the real native scheduler keeps the marker at +7999 ms, expires it at +8000 ms, and re-arms normally',()=>{
 // The compiled marker already carries the 8000 ms window the rule used to write.
 const {stock,candidate}=fixture()
 assert.deepEqual(candidate,stock)
 assert.deepEqual(ownWrites(stock),[8272])
 const [[,k,prior],[t,k2,after]]=foeHits(stock)
 assert.deepEqual([k,t,k2],[1,16272,1])
 assert.ok(Math.abs(after/prior-1/Math.pow(.95,.098))<1e-12)
 const next=fixture({at:16545,every:100,cap:16.545})
 assert.deepEqual(ownWrites(next.stock),[8272,16544])
})

test('same-clock self regrant preserves one active marker in the modeled scheduler',()=>{
 const {stock,candidate}=fixture({at:16543,every:1,cap:16.545})
 assert.deepEqual(candidate,stock)
 assert.deepEqual(ownWrites(stock),[8272,16544])
 const hits=foeHits(stock)
 assert.deepEqual(hits.map(([t,slot])=>[t,slot]),[[16543,1],[16544,1],[16545,1]])
 // The first marker expired at 16272, so the 16543 hit lands unmitigated; the same-clock
 // regrant at 16544 covers the two hits from then on.
 assert.ok(hits[0][2]>hits[1][2])
 assert.equal(hits[1][2],hits[2][2])
 // At the tie the existing scheduler dispatches the side-0 self grant first.
 // This is a simulator regression, not evidence about real-server tie priority.
 const tie=stock.trace.filter(e=>e.t===16544).map(e=>[e.side,e.skillId])
 assert.deepEqual(tie,[[0,501362],[1,501845]])
})

test('unrelated regular Fiona retains exact public Alpha and is never the self-marker recipient',()=>{
 const another=fixture({target:2})
 assert.deepEqual(foeHits(another.candidate).map(x=>x[1]),[2,2])
 assert.deepEqual(another.candidate,another.stock)
 const off=fixture({buffs:0})
 assert.deepEqual(off.candidate,off.stock)
 const compiled=lineUp4([fiona])[0]
 assert.equal(ready(fiona,compiled).unit,compiled)
})

test('EW0, EW29, EW31, missing weapon, wrong carry/stack, reused slots and source drift safely refuse',()=>{
 for(const h of [
  mcg({weapon:0}),mcg({weapon:29}),mcg({weapon:31}),mcg({weapon:undefined,wp:3000000}),mcg({weapon:'30'}),
  mcg({unitType:4}),mcg({hp:0}),mcg({skills:[sk(501355)]}),mcg({skills:[sk(501361,2,1)]}),
  mcg({skills:[sk(501362,3,2)]}),mcg({skills:[sk(501362,3,1),sk(501361,3,1)]}),
  mcg({skills:[sk(501362,3,1),sk(501362,4,1)]}),hero(50014,[sk(501362,1,1)],{weapon:30})
 ]){
  const u=lineUp4([h])[0], result=ready(h,u)
  assert.equal(result.unit,u,JSON.stringify(h))
  assert.equal(result.applied,null,JSON.stringify(h))
 }
 for(const change of [
  b=>b.id=501332,b=>b.every=9000,b=>b.onEnemy=true,b=>b.selfWeight=0,b=>b.slots.set(2,1),
  b=>b.effects.set(76050,.06),b=>b.effects.set(76051,.05),b=>b.count=2,
  (b,s)=>s.buffs.push({...b}),(b,s)=>s.every=8000
 ]){
  const h=mcg(), u=lineUp4([h])[0], s=row(u,501362)
  change(s.buffs[0],s)
  assert.equal(ready(h,u).unit,u)
  assert.equal(ready(h,u).applied,null)
 }
})

test('ordinary saved EW30 reaches the trial and unchanged V4 remains byte-identical in both entrypoints',async()=>{
 const x=saved(mcg()), raws=JSON.stringify(x), f={...model,seed:2137}, start=JSON.stringify(f)
 const optIn={engineVersion:'v4.1',...opts}
 const after=simulate4WithEngine(...x,f,2,optIn)
 assert.deepEqual(ownWrites(after),[8272,16544,24816,33088])
 // Already exact: the ordinary saved path reaches the engine without a window receipt.
 assert.equal(after.engineExperiment.applied.filter(isV41McGregorSelfWindow).length,0)
 assert.ok(after.engineExperiment.applied.some(r=>r.heroId===50014&&r.skillId===501415&&r.kind==='fiona-tactic-recurrence'))
 assert.ok(after.engineExperiment.applied.every(r=>r.heroId!==50014||r.skillId!==501362))
 assert.deepEqual(await simulate4AsyncWithEngine(...x,f,2,optIn,{pause:()=>Promise.resolve()}),after)
 const v4=simulate4(...x,f,2,opts)
 assert.equal(JSON.stringify(simulate4WithEngine(...x,f,2,opts)),JSON.stringify(v4))
 assert.equal(JSON.stringify(simulate4WithEngine(...x,f,2,{...opts,engineVersion:'v4'})),JSON.stringify(v4))
 assert.deepEqual(await simulate4AsyncWithEngine(...x,f,2,{...opts,engineVersion:'v4'},{pause:()=>Promise.resolve()}),
  await simulate4Async(...x,f,2,opts,{pause:()=>Promise.resolve()}))
 assert.equal(JSON.stringify(x),raws)
 assert.equal(JSON.stringify(f),start)
})
