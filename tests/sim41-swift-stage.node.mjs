import test from 'node:test'
import assert from 'node:assert/strict'
import {swiftFixture,SHOT,STATE} from '../scripts/fixtures/swift-stage-opening.mjs'
import {simulate4WithEngine as sim} from '../src/sim41.js'
import {builtinModel4 as base} from '../src/sim4.js'
import {read} from '../src/read.js'
import {toPlayer} from '../src/players.js'
import {swiftVetoReport,swiftStageVetoNotes,isSwiftStageVetoReceipt} from '../src/sim41-swift-pursuit.js'
const m={...base,buffs:1,shields:0,counter:0,defScale:0,scale:0,spread:0,cap:25,seed:4}
function run(f,engineVersion='v4.1',opt={}) {
 const o=sim(...f.p,m,1,{engineVersion,trace:true,openedReports:[f.r,f.r],...opt})
 return {o,receipts:(o.engineExperiment?.applied??[]).filter(isSwiftStageVetoReceipt),
  events:id=>o.trace.filter(e=>e.heroId===50015&&e.side===f.side&&e.skillId===id).map(e=>e.t)}
}
test('Swift negative-only: both sides, stage boundaries and swapped supplemental slots',()=>{
 for(const side of [0,1])for(const stage of [0,1,9,10,19,20,29,30,31])for(const swapped of [false,true]){
  const f=swiftFixture({side,stage,swapped}),legacy=run(f,'v4'),alpha=run(f)
  assert.deepEqual(legacy.events(SHOT),[9090,18180]);assert.equal(legacy.receipts.length,0)
  assert.deepEqual(legacy.events(STATE),[9090,18180])
  if(stage>=30){assert.equal(alpha.receipts.length,0);continue}
  assert.deepEqual(alpha.events(SHOT),[]);assert.deepEqual(alpha.events(STATE),stage<10?[]:[9090,18180])
  assert.equal(alpha.receipts.length,1);const [row]=alpha.receipts
  assert.deepEqual(row.children.toSorted(),stage<10?[SHOT,STATE]:[SHOT]);assert.equal(row.side,side)
  assert.equal(row.weapon,stage);assert.equal(row.reportVerified,false)
  assert.equal(alpha.o.engineExperiment.applied.some(x=>x.kind==='swift-pursuit-parent'),false)
  for(const lang of ['en','de','zh'])assert.ok(swiftStageVetoNotes([row],lang)[0]?.length>16)
 }
})
test('Swift negative-only: source, carry and selected contradictions retain both existing clocks',()=>{
 for(const side of [0,1])for(const kind of ['missing-stage','duplicate-stage','malformed-stage','duel','no-proof','selected-stage','rawside-stage','unit-stage','selected-summon','rawside-unit-type','unit-summon','selected-child-level','source-slot','foreign-id','manual','same-id-distinct','duplicate-shot','reordered','changed-gear']){
  const f=swiftFixture({side,stage:29,kind}),a=run(f);assert.equal(a.receipts.length,0,kind)
  assert.deepEqual(a.events(SHOT),[9090,18180],kind);assert.deepEqual(a.events(STATE),[9090,18180],kind)
 }
})
test('Swift negative-only never borrows a generic opened source for naked JSON or a distinct bound actor',()=>{
 for(const side of [0,1]){
  const f=swiftFixture({side,stage:9}),distinct=swiftFixture({side,stage:9})
  f.p[side]=JSON.parse(JSON.stringify(f.p[side]))
  assert.equal(run(f).receipts.length,0)
  const restored=f.p[side],displayed=read(f.bytes,{openingWire:true})
  const validated=swiftVetoReport(restored,displayed,f.bytes,restored)
  assert.ok(validated);assert.equal(run(f,'v4.1',{swiftVetoReports:[validated,validated]}).receipts.length,1)
  assert.equal(run(f,'v4.1',{swiftVetoReports:[null,null]}).receipts.length,0)
  assert.equal(swiftVetoReport(restored,displayed,f.bytes,distinct.p[side]),null)
  f.p[side]=distinct.p[side];assert.equal(run(f).receipts.length,0)
  f.p[side]=toPlayer(displayed,side);assert.equal(run(f,'v4.1',{swiftVetoReports:[null,null]}).receipts.length,0)
 }
})
test('Swift opened browser receipt is attached to the actor/view/selection, not a transferable report ID',()=>{
 for(const side of [0,1]) for(const bad of ['changed-selection','changed-display','unbound-clone','copied-handle']){
  const f=swiftFixture({side,stage:9}),restored=structuredClone(f.p[side]),selected=structuredClone(restored)
  const displayed=read(f.bytes,{openingWire:true}),token=swiftVetoReport(restored,displayed,f.bytes,selected)
  assert.ok(token);f.p[side]=restored
  assert.equal(run(f,'v4.1',{swiftVetoReports:[token,token]}).receipts.length,1)
  let t=token
  if(bad==='changed-selection')selected.heroes[2].weapon=30
  if(bad==='changed-display')displayed.sides[side].heroes[2].skills.splice(-1,1)
  if(bad==='unbound-clone')f.p[side]=structuredClone(restored)
  if(bad==='copied-handle')t=structuredClone(token)
  assert.deepEqual(run(f,'v4.1',{swiftVetoReports:[t,t]}).receipts,[],bad)
 }
})
test('Swift negative gate does not promote the remaining child and never invents a missing child',()=>{
 for(const childs of [[SHOT],[STATE],[]]){
  const f=swiftFixture({stage:0,childs});const x=run(f)
  assert.deepEqual(x.events(STATE),[]);assert.deepEqual(x.events(SHOT),[])
  assert.deepEqual(x.receipts.flatMap(r=>r.children).toSorted(),childs.toSorted())
 }
})
