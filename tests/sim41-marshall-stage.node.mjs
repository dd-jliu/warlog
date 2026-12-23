import test from 'node:test'
import assert from 'node:assert/strict'
import {make,identity,carry,scalar,speed,float} from '../scripts/fixtures/gold17-support-opening.mjs'
import {read} from '../src/read.js'
import {toPlayer} from '../src/players.js'
import {lineUp4,builtinModel4,simulate4} from '../src/sim4.js'
import {simulate4WithEngine,simulate4AsyncWithEngine} from '../src/sim41.js'
import {simulationScheduleStatus} from '../src/sim41-basic-star-output.js'
import {applyMarshallStageVeto,isMarshallStageReceipt,marshallStageReport,marshallStageNotes} from '../src/sim41-marshall-stage.js'
import {isSimulatorOpeningClock} from '../src/simulator-result.js'
import {swiftVetoReport} from '../src/sim41-swift-pursuit.js'
const M=50008, RESET=500861, EXTRA=500862, units=[50006,50009,50022,50021,50014,50010,50016,50017,50014,50012]
const model={...builtinModel4,buffs:1,shields:0,counter:0,defScale:0,scale:0,spread:0,cap:31,seed:42}
function fixture(side=0,ew=29,kind='valid',children=[RESET,EXTRA]){
 const j=side*5+2,slots=kind==='reorder'?[12,8]:[6,7],cap=30+Math.floor(ew/3),ranks=kind==='overcap'?cap+1:cap
 const rows=[[ew===0?500805:500845,ranks,1],[ew<10?500815:500855,ranks,2],[500825,ranks,3],[500835,1,4],...(ew>=20?[[500860,1,5]]:[]),
  ...children.map(id=>[id,1,slots[id===RESET?0:1]])]
 if(kind==='duplicate-child')rows.push([RESET,1,15])
 if(kind==='duplicate-slot')rows.at(-1)[2]=rows.at(-2)[2]
 if(kind==='child-level')rows.at(-1)[1]=2
 if(kind==='core-as-extra') rows.at(-1)[2]=2
 if(kind==='illegal-core')rows[0][0]=501545
 if(kind==='mixed-specialist')rows.push([500860,1,5])
 if(kind==='no-source-parent')rows.splice(1,1)
 const stage=kind==='absent-ew'?[]:kind==='malformed-ew'?float(18,ew):kind==='duplicate-ew'?[...scalar(18,ew),...scalar(18,ew)]:scalar(18,ew)
 let bytes=make({j,heroId:M,unitIds:units,rank:kind==='rank'?21:26,mode:kind==='duel'?24:8,
  opening:[...stage,...(kind==='missing-awakening'?[]:scalar(25,kind==='awaken'?1:0)),...scalar(20,kind==='summoned'?1:0)],
  fields:scalar(2,kind==='locked'?30:150),carries:rows.flatMap(s=>carry(...s)),effect:speed(float(2,1000),50015)})
 if(kind==='combined')bytes=Uint8Array.from([...bytes,...scalar(23,1)])
 if(kind==='nested')bytes=Uint8Array.from([...bytes,178,1,0])
 const r=read(bytes,{openingWire:kind!=='plain'}),p=r.sides.map((_,k)=>toPlayer(r,k))
 return {p,r,bytes,side,j,rows}
}
const run=(f,engineVersion='v4.1',opt={})=>simulate4WithEngine(...f.p,model,1,{engineVersion,trace:true,openedReports:[f.r,f.r],...opt})
const receipts=o=>o.engineExperiment?.applied.filter(isMarshallStageReceipt)??[]
const children=(o,side)=>o.trace.filter(e=>e.heroId===M&&e.side===side&&[RESET,EXTRA].includes(e.skillId)).map(e=>[e.skillId,e.t]).sort((a,b)=>a[0]-b[0])
const clock=[[RESET,25350],[EXTRA,25350]]
test('only carried, source-proven EW0–29 components are excluded, with all stage boundaries and both source sides',()=>{
 for(const side of [0,1]) for(const ew of [0,1,9,10,19,20,29,30,31]) for(const kind of ['valid','reorder']) {
  const f=fixture(side,ew,kind),orig=structuredClone(f.p),v4=run(f,'v4'),alpha=run(f)
  assert.deepEqual(v4,simulate4(...f.p,model,1,{trace:true}))
  assert.deepEqual(children(v4,side),clock)
  if(ew>=30){assert.deepEqual(children(alpha,side),clock);assert.equal(receipts(alpha).length,0);continue}
  assert.deepEqual(children(alpha,side),[])
  const rec=receipts(alpha);assert.equal(rec.length,1);assert.deepEqual(rec[0].children.toSorted(),[RESET,EXTRA])
  assert.equal(rec[0].side,side);assert.equal(rec[0].weapon,ew)
  assert.equal(isSimulatorOpeningClock(rec[0]),false);assert.equal(isSimulatorOpeningClock({...rec[0],kind:'unknown-stage-rule'}),false)
  assert.deepEqual(f.p,orig)
  const omitted=simulationScheduleStatus(f.p,alpha.engineExperiment)[side][2].omitted
  assert.ok([RESET,EXTRA].every(id=>omitted.includes(id)))
  for(const lng of ['zh','en','de'])assert.ok(marshallStageNotes(rec,lng)[0].includes(String(ew)))
 }
})
test('no sibling is added, no source parent is required for a positively forbidden weapon stage, and other heroes retain their loadout',async()=>{
 for(const ids of [[RESET],[EXTRA],[],[RESET,EXTRA]]) for(const side of [0,1]){
  const f=fixture(side,9,'no-source-parent',ids),o=run(f)
  assert.deepEqual(receipts(o).flatMap(r=>r.children).toSorted(),ids.toSorted());assert.deepEqual(children(o,side),[])
  assert.deepEqual(children(run(f,'v4'),side),clock.filter(([id])=>ids.includes(id)))
  assert.deepEqual(receipts(o).filter(x=>x.side!==side),[])
  assert.deepEqual(await simulate4AsyncWithEngine(...f.p,model,1,{engineVersion:'v4.1',trace:true,openedReports:[f.r,f.r]},{pause:async()=>{}}),o)
 }
})
test('unknowns and contradictions abstain, leaving V4.1 clocks unchanged',()=>{
 for(const side of [0,1])for(const kind of ['absent-ew','malformed-ew','duplicate-ew','missing-awakening','awaken','summoned','duel','rank','locked','combined','nested','plain','duplicate-child','duplicate-slot','child-level','core-as-extra','illegal-core','overcap','mixed-specialist']){
  const f=fixture(side,kind==='mixed-specialist'?9:29,kind),o=run(f),unchanged=run(f,'v4.1',{marshallStageReports:[null,null]})
  assert.equal(receipts(o).length,0,kind);assert.deepEqual(o,unchanged,kind)
 }
})
test('selected, decoded, original and cache disagreements never produce a negative receipt',()=>{
 for(const side of [0,1])for(const kind of ['selected-stage','selected-gear','selected-hole','own-awakening','own-index','ordinary-type','projection','selected-duplicate-actor','unit-level','changed-rows','selected-row','inherited-skill','same-id-foreign-source','plain-json','wrong-private']){
  const f=fixture(side),h=f.p[side].heroes[2],u=f.r.units.find(x=>x.index===f.j+1),oh=f.r.sides[side].heroes[2]
  if(kind==='selected-stage')h.weapon=28
  if(kind==='selected-gear')h.gear=[{equipId:9,equipLv:9,promote:8}]
  if(kind==='selected-hole'){h.skills=[...h.skills];delete h.skills[1]}
  if(kind==='own-awakening')delete u.awakenLv
  if(kind==='own-index'){const ix=u.index;delete u.index;Object.setPrototypeOf(u,{index:ix})}
  if(kind==='ordinary-type')oh.unitType=2
  if(kind==='projection')h.hp+=10
  if(kind==='selected-duplicate-actor')f.p[side].heroes[0]={...f.p[side].heroes[0],id:M}
  if(kind==='unit-level')u.level++
  if(kind==='changed-rows')oh.skills=oh.skills.filter(x=>x.skillId!==EXTRA)
  if(kind==='selected-row')h.skills=h.skills.map(x=>x.skillId===EXTRA?{...x,slot:44}:x)
  if(kind==='inherited-skill')h.skills=h.skills.map(x=>x.skillId===EXTRA?Object.create(x):x)
  if(kind==='same-id-foreign-source')f.p[side]=fixture(side).p[side]
  if(kind==='plain-json')f.p[side]=structuredClone(f.p[side])
  const o=run(f,'v4.1',kind==='wrong-private'?{marshallStageReports:[null,null]}:{})
  assert.equal(receipts(o).length,0,kind)
 }
})
test('browser attestation is per actor, display and current actual selection, not transferable to a clone or another skill rule',()=>{
 for(const side of [0,1])for(const shape of ['plain','enhanced']){
  const f=fixture(side),r=read(f.bytes,{openingWire:shape==='enhanced'}),p=structuredClone(f.p[side]),selected=structuredClone(p)
  assert.equal(swiftVetoReport(p,r,f.bytes,selected),null)
  const handle=marshallStageReport(p,r,f.bytes,selected);assert.ok(handle)
  f.p[side]=p;const opts={marshallStageReports:[handle,handle]}
  assert.equal(receipts(run(f,'v4.1',opts)).length,1)
  assert.equal(receipts(run(f,'v4.1',{marshallStageReports:[{},{}]})).length,0)
  assert.equal(receipts(run({...f,p:f.p.map(x=>structuredClone(x))},'v4.1',opts)).length,0)
  selected.heroes[2].weapon=28;assert.equal(receipts(run(f,'v4.1',opts)).length,0);selected.heroes[2].weapon=29
  r.sides[side].heroes[2].skills=r.sides[side].heroes[2].skills.filter(s=>s.skillId!==EXTRA);assert.equal(receipts(run(f,'v4.1',opts)).length,0)
 }
 for(const side of [0,1]){
  const a=fixture(side,29),b=fixture(side,30),p=structuredClone(a.p[side])
  // Hide the contradiction in the mutable view. Its original EW30 is still independently available.
  b.r.units=structuredClone(a.r.units);b.r.sides=structuredClone(a.r.sides)
  assert.equal(marshallStageReport(p,b.r,a.bytes,p),null)
 }
})
test('drifted incumbent shape, unsafe canonical slot or forged evidence abstains',()=>{
 const f=fixture(),t=lineUp4(f.p[0]),unit=t[2],i=unit.skills.findIndex(s=>s.id===RESET)
 const applied=applyMarshallStageVeto(f.p[0],f.r,t)
 assert.ok(applied);assert.notEqual(applied.unit,unit)
 const unchanged=unit.skills.filter(s=>s.id!==RESET&&s.id!==EXTRA)
 assert.equal(applied.unit.skills.length,unchanged.length)
 unchanged.forEach((s,k)=>assert.equal(applied.unit.skills[k],s))
 assert.ok(unit.skills.some(s=>s.id===RESET)&&unit.skills.some(s=>s.id===EXTRA))
 const badSlot=unit.skills.map((s,k)=>k===i?{...s,id:500899}:s)
 const onlyRemaining=applyMarshallStageVeto(f.p[0],f.r,t.map((u,k)=>k===2?{...u,skills:badSlot}:u))
 assert.deepEqual(onlyRemaining?.receipt.children,[EXTRA])
 const drift=unit.skills.map((s,k)=>k===i?{...s,at:s.at+1}:s)
 assert.equal(applyMarshallStageVeto(f.p[0],f.r,t.map((u,k)=>k===2?{...u,skills:drift}:u)),null)
 const row=receipts(run(f))[0]
 assert.ok(isMarshallStageReceipt(row));for(const bad of [{reportVerified:true},{children:[RESET,RESET]},{children:[999]},{children:new Array(2)},{sourceVersion:'unknown'},{weapon:30}])assert.equal(isMarshallStageReceipt({...row,...bad}),false)
})
