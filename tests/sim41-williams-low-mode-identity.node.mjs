import test from 'node:test'
import assert from 'node:assert/strict'
import {make,carry,speed,float,scalar,identity} from '../scripts/fixtures/gold17-support-opening.mjs'
import {read} from '../src/read.js'
import {toPlayer,restoreSimulationInputs} from '../src/players.js'
import {builtinModel4,lineUp4} from '../src/sim4.js'
import {simulate4WithEngine} from '../src/sim41.js'
import {openedWilliamsLow,applyWilliamsLow,isWilliamsLowEstimate} from '../src/sim41-williams-low-iron-will.js'
import {v41BrowserWilliamsLowReport} from '../src/sim41-browser-opening.js'
import {isWilliamsBaseIronWillFrontLowStarReceipt} from '../src/sim41-williams-base-iron-will-front-low-star.js'

// Contract controls for WL-372: ordinary-only mode identity of the Williams
// low-star Iron Will (500710/500711). Synthetic packets only; no real reports.
const ids=[500710,500711], opt={engineVersion:'v4.1',trace:true,support:true}
const m={...builtinModel4,buffs:1,shields:0,counter:0,defScale:0,scale:0,spread:0,cap:25,seed:19}
const unitIds=[50006,50009,50022,50021,50008,50010,50016,50017,50014,50012]
const visible=r=>r.engineExperiment.applied.filter(isWilliamsLowEstimate)
// The 2026-12-29 fixed-formula ruling de-gated the engine: the table-only
// projection is the only wired path. The report-gated estimate stays exported
// and is still checked here at function level, but it no longer schedules.
const table=r=>r.engineExperiment.applied.filter(isWilliamsBaseIronWillFrontLowStarReceipt)
const times=(r,id,side)=>r.trace.filter(e=>e.side===side&&e.skillId===id).map(e=>e.t)
const clocks=bonus=>bonus===0?[10000,20000]:[9090,18180]
function fixture(star=0,side=0,cfg={}){
 const id=ids[star],rank=star*5+1,j=side*5+2
 const b=make({heroId:50007,j,rank,unitIds,carries:carry(id,1),effect:speed(float(2,0),75750),...cfg})
 const report=read(b,{openingWire:true}),normal=read(b)
 const pair=[0,1].map(s=>restoreSimulationInputs(toPlayer(normal,s),normal))
 return {id,b,report,normal,pair,target:pair[side],slot:j%5+1}
}
const list=(side,owner,other=null)=>side===0?[owner,other]:[other,owner]
const run=(pair,src,version='v4.1')=>simulate4WithEngine(...pair,m,1,{...opt,engineVersion:version,williamsLowReports:src})
// Noncanonical encoding of mode 8 (0x10 0x88 0x00): the decoded projection
// still says type 8 while the private envelope rejects the malformed marker.
const varint=value=>{let n=BigInt(value);const out=[];while(n>127n){out.push(Number(n&127n)|128);n>>=7n}return [...out,Number(n)]}
const message=(n,data)=>[...varint(n*8+2),...varint(data.length),...data]
function overlongModePacket(star,bonus){
 const id=ids[star],rank=star*5+1,j=2
 return Uint8Array.from([
  ...scalar(1,1234567890123456789n),0x10,0x88,0x00,...scalar(20,8),
  ...message(6,message(1,[])),...message(6,message(1,[])),
  ...Array.from({length:10},(_,k)=>message(8,[
   ...scalar(1,k===j?50007:unitIds[k]),...scalar(3,k+1),...scalar(16,1),
   ...scalar(7,100000+k),...scalar(9,90000+k),
   ...(k===j?[...identity(0,0,0),...scalar(10,rank),...carry(id,1),...speed(float(2,bonus),75750),...scalar(2,150)]:[])
  ])).flat(),
 ])
}

test('valid ordinary Williams low-star Iron Will still casts at 10/20 or 9.09/18.18 on both sides',()=>{
 for(const star of [0,1])for(const side of [0,1])for(const bonus of [0,.1]){
  const x=fixture(star,side,{effect:speed(float(2,bonus),75750)}),expected=clocks(bonus)
  assert.deepEqual(openedWilliamsLow(x.target,x.report),{slot:x.slot,clockMs:expected[0]})
  assert.equal(v41BrowserWilliamsLowReport(x.target,x.report),x.report)
  assert.ok(v41BrowserWilliamsLowReport(x.target,x.normal,x.b))
  assert.ok(v41BrowserWilliamsLowReport(x.target,x.report,x.b))
  const out=run(x.pair,list(side,x.report)),rows=table(out)
  assert.equal(rows.length,1);assert.equal(visible(out).length,0)
  assert.deepEqual([rows[0].side,rows[0].slot,rows[0].skillId,rows[0].clockMs],[side,x.slot,x.id,expected[0]])
  assert.deepEqual(times(out,x.id,side),expected)
  assert.deepEqual(times(run(x.pair,list(side,x.report),'v4'),x.id,side),[])
  // A saved player loses private mode binding; a genuine matching ordinary opening still qualifies.
  const saved=structuredClone(x.pair)
  assert.deepEqual(times(run(saved,list(side,x.report)),x.id,side),expected)
  assert.deepEqual(openedWilliamsLow(structuredClone(x.target),x.report),{slot:x.slot,clockMs:expected[0]})
 }
})

test('table-only Williams low-star Iron Will ignores report mode and bytes: the selected roster alone decides (8/8 controls)',async t=>{
 for(const star of [0,1])for(const side of [0,1])for(const bonus of [0,.1])await t.test(
  ids[star]+' side '+side+' '+(bonus===0?'10/20':'9.09/18.18'),()=>{
  const cfg={effect:speed(float(2,bonus),75750)}
  const a=fixture(star,side,cfg),b=fixture(star,side,{...cfg,mode:24})
  const id=ids[star],expected=clocks(bonus),peer=1-side
  assert.equal(a.report.id,b.report.id)
  assert.deepEqual(times(run(a.pair,list(side,a.report)),id,side),expected)
  // No report gate: a Duel-mode source casts exactly like an ordinary one.
  assert.deepEqual(times(run(b.pair,list(side,b.report)),id,side),expected)
  // Wrong-mode original (Duel-bound player) paired with ordinary cached report.
  assert.deepEqual(times(run(b.pair,list(side,a.report)),id,side),expected)
  // Legacy report-gated functions keep their own ordinary-only contract.
  assert.equal(openedWilliamsLow(b.target,a.report),null)
  assert.equal(applyWilliamsLow(b.target,a.report,lineUp4(b.target)[b.slot-1],true),null)
  const wrong=run(b.pair,list(side,a.report))
  assert.deepEqual(times(wrong,id,side),expected)
  assert.deepEqual(wrong,run(b.pair,[null,null]))
  assert.deepEqual(run(b.pair,list(side,a.report),'v4'),run(b.pair,[null,null],'v4'))
  // Reverse: ordinary-bound player with a Duel report.
  assert.equal(openedWilliamsLow(a.target,b.report),null)
  assert.deepEqual(times(run(a.pair,list(side,b.report)),id,side),expected)
  // Duel-bound caster mixed with an ordinary peer still cannot borrow the ordinary source.
  const mixed=side===0?[b.pair[0],a.pair[1]]:[a.pair[0],b.pair[1]]
  assert.deepEqual(times(run(mixed,list(side,a.report)),id,side),expected)
  assert.deepEqual(times(run(mixed,list(side,a.report,a.report)),id,side),expected)
  // Browser helper: wrong-mode original/bytes in either direction must abstain.
  assert.equal(v41BrowserWilliamsLowReport(b.target,a.report),null)
  assert.equal(v41BrowserWilliamsLowReport(b.target,a.report,a.b),null)
  assert.equal(v41BrowserWilliamsLowReport(b.target,a.report,b.b),null)
  assert.equal(v41BrowserWilliamsLowReport(a.target,a.report,b.b),null)
  assert.equal(v41BrowserWilliamsLowReport(a.target,a.normal,b.b),null)
 })
})

test('duplicate, conflicting, malformed or forged mode markers fail closed for Williams low-star',()=>{
 for(const star of [0,1])for(const bonus of [0,.1]){
  const cfg={effect:speed(float(2,bonus),75750)}
  const base=fixture(star,0,cfg),duel=fixture(star,0,{...cfg,mode:24}),id=ids[star]
  // Duplicate mode marker (two ordinary mode 8 markers).
  const dup=Uint8Array.from([...base.b,...scalar(2,8)])
  const dupRep=read(dup,{openingWire:true}),dupNorm=read(dup),savedDup=structuredClone(toPlayer(dupNorm,0))
  assert.equal(dupRep.type,8)
  assert.equal(openedWilliamsLow(savedDup,dupRep),null)
  assert.equal(openedWilliamsLow(toPlayer(dupNorm,0),dupRep),null)
  assert.equal(applyWilliamsLow(toPlayer(dupNorm,0),dupRep,lineUp4(toPlayer(dupNorm,0))[base.slot-1],true),null)
  assert.equal(v41BrowserWilliamsLowReport(savedDup,dupRep),null)
  assert.equal(v41BrowserWilliamsLowReport(savedDup,read(dup),dup),null)
  // Conflicting duplicated markers (24 then 8); decoded type is 8 only by last-wins.
  const conflict=Uint8Array.from([...duel.b,...scalar(2,8)])
  const conflictRep=read(conflict,{openingWire:true}),conflictNorm=read(conflict)
  assert.equal(conflictRep.type,8)
  assert.equal(openedWilliamsLow(structuredClone(toPlayer(conflictNorm,0)),conflictRep),null)
  assert.equal(openedWilliamsLow(toPlayer(conflictNorm,0),conflictRep),null)
  assert.equal(v41BrowserWilliamsLowReport(structuredClone(toPlayer(conflictNorm,0)),read(conflict),conflict),null)
  // Malformed noncanonical mode marker: decoded type 8 but the private envelope is invalid.
  const over=overlongModePacket(star,bonus),overRep=read(over,{openingWire:true}),overNorm=read(over)
  const savedOver=structuredClone(toPlayer(overNorm,0)),boundOver=toPlayer(overNorm,0)
  assert.equal(overRep.type,8)
  assert.equal(openedWilliamsLow(savedOver,overRep),null)
  assert.equal(openedWilliamsLow(boundOver,overRep),null)
  assert.equal(applyWilliamsLow(boundOver,overRep,lineUp4(boundOver)[base.slot-1],true),null)
  assert.equal(v41BrowserWilliamsLowReport(savedOver,overRep),null)
  assert.equal(v41BrowserWilliamsLowReport(savedOver,read(over),over),null)
  const overSim=simulate4WithEngine(...[boundOver,base.pair[1]],m,1,{...opt,williamsLowReports:[overRep,null]})
  assert.deepEqual(visible(overSim),[])
  assert.equal(table(overSim).length,1,'the table-only projection reads no mode marker')
  // Forged type on a genuine Duel read cannot masquerade as ordinary mode 8.
  const forged=fixture(star,0,{...cfg,mode:24});forged.report.type=8
  assert.equal(openedWilliamsLow(forged.target,forged.report),null)
  assert.equal(applyWilliamsLow(forged.target,forged.report,lineUp4(forged.target)[base.slot-1],true),null)
  assert.equal(v41BrowserWilliamsLowReport(forged.target,forged.report),null)
  assert.equal(v41BrowserWilliamsLowReport(forged.target,{...forged.report,type:8},forged.b),null)
  // A shallow copy of a genuine ordinary report has no private opening receipt.
  assert.equal(v41BrowserWilliamsLowReport(base.target,{...base.report},base.b),null)
  assert.equal(openedWilliamsLow(base.target,{...base.report}),null)
  assert.equal(openedWilliamsLow(base.target,base.report)?.clockMs,clocks(bonus)[0],'ordinary control '+id)
 }
})
