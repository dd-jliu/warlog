import test from 'node:test'
import assert from 'node:assert/strict'
import {make,carry,speed,float,identity,scalar} from '../scripts/fixtures/gold17-support-opening.mjs'
import {read} from '../src/read.js'
import {toPlayer,restoreSimulationInputs} from '../src/players.js'
import {builtinModel4,lineUp4,simulate4,supportOf} from '../src/sim4.js'
import {simulate4WithEngine,simulate4AsyncWithEngine} from '../src/sim41.js'
import {simulate4 as native} from '../src/sim41-core.js'
import {applyWilliamsLow,openedWilliamsLow,isWilliamsLowEstimate} from '../src/sim41-williams-low-iron-will.js'
import {v41BrowserWilliamsLowReport} from '../src/sim41-browser-opening.js'
import {simulationScheduleStatus,v41WilliamsBaseIronWillNotes,v41WilliamsBaseIronWillFrontLowStarNotes} from '../src/sim41-basic-star-output.js'
import {isWilliamsBaseIronWillFrontLowStarReceipt} from '../src/sim41-williams-base-iron-will-front-low-star.js'
import {skillName} from '../src/dict/skillnames.js'
import {skillModel} from '../src/dict/skillmodel.js'
import {noModeledTacticSpeedChanges} from '../src/sim41-marshall-tactic-clock.js'
import {TAKEN_STATE_EXPONENT} from '../src/buffmodel.js'

const ids=[500710,500711], opt={engineVersion:'v4.1',trace:true,support:true}
const m={...builtinModel4,buffs:1,shields:0,counter:0,defScale:0,scale:0,spread:0,cap:25,seed:19}
const visible=r=>r.engineExperiment.applied.filter(isWilliamsLowEstimate)
// The engine now uses the table-only projection; the report-gated estimate is
// still exported and unit-tested, but no longer wired into V4.1.
const table=r=>r.engineExperiment.applied.filter(isWilliamsBaseIronWillFrontLowStarReceipt)
const casts=(r,id,side)=>r.trace.filter(e=>e.side===side&&e.skillId===id).map(e=>[e.t,e.hits])
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' != '+b)
function fixture(star=0,side=0,cfg={}){
 const id=ids[star],rank=star*5+1
 const j=side*5+2, unitIds=[50006,50009,50022,50021,50008,50010,50016,50017,50014,50012]
 const b=make({heroId:50007,j,rank,unitIds,carries:carry(id,1),effect:speed(float(2,0),75750),...cfg})
 const report=read(b,{openingWire:true}),normal=read(b),pair=[0,1].map(s=>restoreSimulationInputs(toPlayer(normal,s),normal))
 const target=pair[side],slot=j%5+1
 const reports=side?[null,report]:[report,null]
 return {id,b,report,normal,pair,target,slot,reports,opts:{...opt,williamsLowReports:reports}}
}
test('both exact low ranks actually cast in public Alpha only; accurate localized scheduling and normalized selection',async()=>{
 for(const star of [0,1])for(const side of [0,1])for(const [bonus,clock] of [[0,10000],[.1,9090]]){
  const rank=star*5+1,x=fixture(star,side,{rank:rank+4,effect:speed(float(2,bonus),75750),
    carries:[...carry(500700+star,1,1),...carry(ids[star],1,2),...carry(500720+star,1,3),...carry(500730+star,1,4)]})
  assert.deepEqual(openedWilliamsLow(x.target,x.report),{slot:x.slot,clockMs:clock})
  assert.equal(v41BrowserWilliamsLowReport(x.target,x.report),x.report)
  assert.ok(v41BrowserWilliamsLowReport(x.target,x.normal,x.b));assert.equal(v41BrowserWilliamsLowReport(x.target,x.normal),null)
  const out=simulate4WithEngine(...x.pair,m,2,x.opts),stock=simulate4(...x.pair,m,2,opt)
  assert.equal(visible(out).length,0)
  const rs=table(out);assert.equal(rs.length,1);const row=rs[0]
  assert.deepEqual([row.side,row.slot,row.skillId,row.buffId,row.defenseBps,row.buffDurationMs,row.clockMs,row.reportVerified],[side,x.slot,x.id,x.id,star?2550:1550,6000,clock,false])
  assert.deepEqual(casts(out,x.id,side),[[clock,[]],[clock*2,[]]]);assert.deepEqual(casts(stock,x.id,side),[])
  const entry=simulationScheduleStatus(x.pair,out.engineExperiment)[side][x.slot-1]
  assert.ok(entry.scheduled&&!entry.omitted.includes(x.id))
  for(const [lang,re]of [['en',/6 seconds/],['zh',/6 秒/],['de',/6 Sekunden/]])assert.match(v41WilliamsBaseIronWillFrontLowStarNotes(rs,lang)[0],re)
  assert.deepEqual(await simulate4AsyncWithEngine(...x.pair,m,2,x.opts),out)
  for(const v of ['v4',undefined])assert.deepEqual(simulate4WithEngine(...x.pair,m,2,{...x.opts,engineVersion:v}),stock)
  // No opened report is needed: the table-only run casts on the same clock.
  assert.deepEqual(casts(simulate4WithEngine(...x.pair,m,1,opt),x.id,side),[[clock,[]],[clock*2,[]]])
 }
})
test('paired synthetic hits bracket two grants, exact expiry, live recipients, and front survival on both sides',()=>{
 for(const star of [0,1])for(const side of [0,1])for(const depleted of [false,true])for(const seed of [1,19,23,101,799]){
  const x=fixture(star,side),front=x.target
  // Isolate actual direct payouts: guaranteed original positions, no unrelated
  // RNG-sensitive hit/crit; the new tactic still uses the native dispatch.
  front.gorilla={id:1000000,hp:1000000,effects:[]}
  const teams=x.pair.map(lineUp4), caster=teams[side][x.slot-1], foe=teams[1-side][0]
  foe.attack=10000;foe.critRate=0
  const times=depleted?[[10001,1],[10002,3],[10003,6]]:[[9999,1],[10001,1],[10002,2],[10003,3],[10004,6],[15999,1],[16000,1],[20001,1]]
  foe.skills=times.map(([t,k])=>({id:990000+t,at:t,every:Infinity,ratio:1,enemyCount:1,
    slots:{[k]:1},gorilla:k===6?1:0,rule:null,state:{dealt:1,taken:1,staticDealt:1,countered:0},buffs:[],shield:null}))
  const proposed=applyWilliamsLow(front,x.report,caster,true);assert.ok(proposed)
  assert.equal(applyWilliamsLow(front,x.report,proposed.unit,true),null,'no repeated scheduling')
  if(depleted){teams[side][0].hp=9950;teams[side][1].hp=0}
  const run=on=>{
   const lines=[...teams];lines[side]=teams[side].map(u=>on&&u===caster?proposed.unit:u)
   return native(...x.pair,{...m,seed},1,{...opt,demoLineups:lines})
  }
  const old=run(false),out=run(true),hits=r=>r.trace.filter(e=>e.side!==side).flatMap(e=>e.hits.map(h=>[e.t,h.slot,h.damage,h.hpAfter]))
  const a=hits(old),b=hits(out);assert.deepEqual(a.map(v=>v.slice(0,2)),b.map(v=>v.slice(0,2)))
  const expected=10000*Math.pow(1-(star?.255:.155),TAKEN_STATE_EXPONENT)
  for(let i=0;i<b.length;i++){const [t,k,damage]=b[i];const active=k<=2&&((t>10000&&t<16000)||t>20000);close(damage,active?expected:a[i][2])}
  if(depleted){assert.equal(a[0][3],0);close(b[0][3],9950-expected)}
  else assert.deepEqual(casts(out,x.id,side),[[10000,[]],[20000,[]]])
 }
})
test('missing, ambiguous, malformed, mixed, rearranged or edited opening evidence cannot upgrade the lineup',()=>{
 for(const star of [0,1]){
  const id=ids[star],rank=1+star*5
  for(const cfg of [{rank:rank-1},{rank:rank+5},{mode:24},{version:7},{opening:[]},{opening:identity(10,0,0)},
   {opening:identity(0,1,0)},{opening:identity(0,0,1)},{fields:[...scalar(2,150),...scalar(18,0)]},{carries:carry(id,2)},
   {carries:carry(id,1,1)},{carries:[...carry(id,1),...carry(id,1)]},{carries:[...carry(id,1),...carry(500755,1,3)]},
   {carries:[...carry(id,1),...carry(500701-star,1,1)]},{effect:[]},{effect:speed([],75750)},
   {effect:[...speed(float(2,0),75750),...speed(float(2,0),75750)]},{effect:speed(float(2,.10002),75750)},
   {effect:speed(float(2,.1),75650)}]){
   const x=fixture(star,0,cfg);assert.equal(openedWilliamsLow(x.target,x.report),null,JSON.stringify(cfg))
   assert.equal(v41BrowserWilliamsLowReport(x.target,x.normal,x.b),null)
   assert.deepEqual(simulate4WithEngine(...x.pair,m,1,x.opts),simulate4WithEngine(...x.pair,m,1,opt))
  }
  for(const change of [x=>x.target.heroes.reverse(),x=>x.target.heroes[0].gear.push({equipId:1}),
   x=>{x.target.heroes[0].hp++},x=>{x.target.heroes[0].id=50021},x=>{x.report.sides[1].npc=true},
   x=>{x.report.units.push({...x.report.units[0]})},x=>{x.target.heroes[x.slot-1].effects[0].value=.1}]){
   const x=fixture(star);change(x);assert.equal(openedWilliamsLow(x.target,x.report),null)
  }
  const ok=fixture(star),unit=lineUp4(ok.target)[ok.slot-1]
  assert.equal(applyWilliamsLow(ok.target,ok.report,unit,false),null)
  assert.equal(openedWilliamsLow(ok.target,{...ok.report}),null)
  assert.deepEqual(visible(simulate4WithEngine(...ok.pair,{...m,buffs:0},1,ok.opts)),[])
 }
})
test('dynamic tactic-speed writers on enemy originals or their drone prevent the estimate before dispatch',()=>{
 for(const id of [501015,700105]){
  const x=fixture(),entry={skillId:id,slot:id===700105?1:2,skillLv:30}
  if(id===700105)x.pair[1].droneUnit={id:1000,attack:10000,skills:[entry]}
  else x.pair[1].heroes[0].skills=[entry]
  const model=skillModel[id],saved=model.buffs
  assert.equal(table(simulate4WithEngine(...x.pair,m,1,x.opts)).length,1)
  try {
   model.buffs={...saved,900001:{effects:{75750:{value:.1}},on:id===700105?{ally:1}:{self:1},durationMs:5000,perCast:1,n:1,allySlots:{1:1},enemySlots:{}}}
   assert.equal(noModeledTacticSpeedChanges([...x.pair.map(lineUp4),...x.pair.map(side => supportOf(side))]),false,String(id))
   // The table-only projection reads no modeled tactic-speed writer.
   assert.equal(table(simulate4WithEngine(...x.pair,m,1,x.opts)).length,1,String(id))
  } finally {model.buffs=saved}
 }
})

test('no backup recipients when both fronts are dead, and a dead Williams never dispatches',()=>{
 for(const star of [0,1])for(const side of [0,1]){
  const x=fixture(star,side),roster=x.target
  roster.gorilla={id:1000000,hp:1000000,effects:[]}
  const teams=x.pair.map(lineUp4),caster=teams[side][x.slot-1],foe=teams[1-side][0]
  const applied=applyWilliamsLow(roster,x.report,caster,true);assert.ok(applied)
  teams[side][0].hp=teams[side][1].hp=0
  foe.attack=10000;foe.critRate=0
  foe.skills=[3,4,5,6].map(k=>({id:990000+k,at:10010+k,every:Infinity,ratio:1,enemyCount:1,
   slots:{[k]:1},gorilla:k===6?1:0,rule:null,state:{dealt:1,taken:1,staticDealt:1,countered:0},buffs:[],shield:null}))
  const run=withGrant=>{const lines=[...teams];lines[side]=teams[side].map(u=>withGrant&&u===caster?{...applied.unit,hp:u.hp}:u)
   return native(...x.pair,m,1,{...opt,demoLineups:lines})}
  const before=run(false),after=run(true)
  assert.deepEqual(casts(after,x.id,side),[[10000,[]],[20000,[]]])
  const foes=r=>r.trace.filter(e=>e.side!==side).flatMap(e=>e.hits.map(h=>[h.slot,h.damage,h.hpAfter]))
  assert.deepEqual(foes(after),foes(before));assert.deepEqual(foes(after).map(h=>h[0]),[3,4,5,6])
  caster.hp=0;assert.deepEqual(casts(run(true),x.id,side),[])
 }
})
