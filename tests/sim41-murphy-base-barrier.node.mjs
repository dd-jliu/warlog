import test from 'node:test'
import assert from 'node:assert/strict'
import {make,carry,speed,float,identity,scalar} from '../scripts/fixtures/gold17-support-opening.mjs'
import {read} from '../src/read.js'
import {toPlayer,restoreSimulationInputs} from '../src/players.js'
import {builtinModel4,lineUp4,simulate4} from '../src/sim4.js'
import {simulate4WithEngine,simulate4AsyncWithEngine} from '../src/sim41.js'
import {simulate4 as native} from '../src/sim41-core.js'
import {applyMurphyBase,openedMurphyBase,isMurphyBaseEstimate,murphyBaseNotes,murphyBasePhysicalFactor} from '../src/sim41-murphy-base-barrier.js'
import {v41BrowserMurphyBaseReport} from '../src/sim41-browser-opening.js'
import {simulationScheduleStatus} from '../src/sim41-basic-star-output.js'
import {TAKEN_STATE_EXPONENT} from '../src/buffmodel.js'
import {isMurphyBaseBarrierLowStarReceipt,murphyBaseBarrierLowStarNotes} from '../src/sim41-murphy-base-barrier-low-star.js'

const effects=speed(float(2,0),75750)
const windows=[5000,6000,6000,7000,7000,8000],caps=[1,1,5,10,20,30]
const opt={engineVersion:'v4.1',trace:true,support:true}
const m={...builtinModel4,buffs:1,shields:0,counter:0,defScale:0,scale:0,spread:0,cap:25,seed:19}
const visible=r=>r.engineExperiment.applied.filter(isMurphyBaseEstimate)
const table=r=>r.engineExperiment.applied.filter(isMurphyBaseBarrierLowStarReceipt)
const casts=(r,id,side)=>r.trace.filter(e=>e.side===side&&e.skillId===id)
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-8,x+' != '+y)
const unitIds=[50009,50022,50021,50008,50013,50015,50016,50007,50019,50020]
function fixture(star=0,side=0,cfg={}){
 const id=500610+star,rank=star*5+1,j=side*5+2
 const b=make({heroId:50006,j,rank,unitIds,carries:carry(id,caps[star]),effect:effects,...cfg})
 const report=read(b,{openingWire:true}),normal=read(b)
 const pair=[0,1].map(s=>restoreSimulationInputs(toPlayer(normal,s),normal))
 const target=pair[side],slot=j%5+1
 const reports=side?[null,report]:[report,null]
 return {id,b,report,normal,pair,side,target,slot,reports,opts:{...opt,murphyBaseReports:reports}}
}
test('zero- to four-star base variants are table-only projections; the five-star row keeps its report-gated path',async()=>{
 for(let star=0;star<6;star++)for(const side of [0,1]){
  const x=fixture(star,side,{rank:star===5?26:star*5+5,fields:scalar(2,5)})
  const out=simulate4WithEngine(...x.pair,m,2,x.opts),v4=simulate4(...x.pair,m,2,opt)
  const value=(star<2?1500:2000)+30*caps[star],recipients=star<4?[1,2]:[1,2,3,4,5]
  assert.deepEqual(casts(out,x.id,side).map(e=>[e.t,e.hits,e.murphyBaseGrant]),
   [10000,20000].map(t=>[t,[],{markerId:x.id,statId:76051,grantedAt:t,expiresAt:t+windows[star],valueBps:value,recipients}]))
  assert.deepEqual(casts(v4,x.id,side),[])
  const status=simulationScheduleStatus(x.pair,out.engineExperiment)[side][x.slot-1]
  assert.ok(status.scheduled&&!status.omitted.includes(x.id))
  assert.deepEqual(await simulate4AsyncWithEngine(...x.pair,m,2,x.opts),out)
  for(const engineVersion of ['v4',undefined])assert.deepEqual(simulate4WithEngine(...x.pair,m,2,{...x.opts,engineVersion}),v4)
  assert.deepEqual(casts(simulate4WithEngine(...x.pair,{...m,buffs:0},1,x.opts),x.id,side),[])
  if(star<5){
   // Table-only: no opened report is read, so the run without reports is identical.
   assert.equal(visible(out).length,0,star+' '+side)
   const row=table(out)[0]
   assert.equal(table(out).length,1,star+' '+side)
   assert.deepEqual([row.side,row.slot,row.skillId,row.star,row.skillLv,row.weapon,row.valueBps,row.windowMs,row.clockMs,
    row.targetCount,row.evidence,row.reportVerified,row.sourceVersion],
    [side,x.slot,x.id,star,caps[star],0,value,windows[star],10000,star<4?2:5,'skill-table-estimate',false,'1.0.328'])
   assert.deepEqual(simulate4WithEngine(...x.pair,m,1,opt),simulate4WithEngine(...x.pair,m,1,x.opts))
   for(const [lang,re] of [['en',/seconds/],['zh',/秒/],['de',/Sekunden/]])assert.match(murphyBaseBarrierLowStarNotes([row],lang)[0],re)
  }else{
   const p=openedMurphyBase(x.target,x.report)
   assert.ok(p,'expected eligible five-star '+side)
   assert.equal(v41BrowserMurphyBaseReport(x.target,x.report),x.report)
   assert.ok(v41BrowserMurphyBaseReport(x.target,x.normal,x.b))
   assert.equal(v41BrowserMurphyBaseReport(x.target,x.normal),null)
   const row=visible(out)[0]
   assert.equal(visible(out).length,1)
   assert.deepEqual([row.side,row.slot,row.skillId,row.valueBps,row.windowMs,row.reportVerified],
    [side,x.slot,x.id,value,windows[star],false])
   assert.equal(table(out).length,0)
   for(const [lang,re] of [['en',/seconds/],['zh',/秒/],['de',/Sekunden/]])assert.match(murphyBaseNotes([row],lang)[0],re)
   // The five-star row still requires its opened report.
   assert.deepEqual(casts(simulate4WithEngine(...x.pair,m,1,opt),x.id,side),[])
  }
 }
})
test('source rank, carry and replacement fail closed; report-only evidence no longer gates the table projection',()=>{
 const guards=[
  [0,{rank:0}],[0,{rank:6}],[5,{rank:27}],
  [1,{carries:carry(500611,2)}],[2,{carries:carry(500612,0)}],
  [5,{carries:carry(500615,31)}],[0,{carries:carry(500610,1,1)}],
  [0,{carries:[...carry(500610,1),...carry(500610,1)]}],
  [0,{carries:carry(500650,1)}],
  // An explicit opening 76051 on the side vetoes the projection (no double count).
  [0,{effect:[...effects,...speed(float(2,.15),76051)]}]
 ]
 for(const [star,cfg] of guards){
  const x=fixture(star,0,cfg)
  assert.equal(table(simulate4WithEngine(...x.pair,m,1,x.opts)).length,0,JSON.stringify(cfg))
  assert.equal(visible(simulate4WithEngine(...x.pair,m,1,x.opts)).length,0,JSON.stringify(cfg))
 }
 // A companion carry of the same star in another slot is a known source row with
 // a distinct slot, so the shared carry guard admits it.
 for(const [star,cfg] of [[0,{carries:[...carry(500610,1),...carry(500630,1,4)]}],
  [4,{carries:[...carry(500614,20),...carry(500634,1,4)],fields:scalar(2,30)}]]){
  const x=fixture(star,0,cfg)
  assert.equal(table(simulate4WithEngine(...x.pair,m,1,x.opts)).length,1,JSON.stringify(cfg))
 }
 // Report-only evidence (mode, version, opening wire, opening speed) is not read:
 // the table-only run is identical with and without the opened report.
 for(const cfg of [{effect:[]},{effect:speed(float(2,.1),75750)},{effect:[...effects,...effects]},
   {mode:12},{version:7},{opening:identity(1,0,0)},{opening:identity(9,0,0)},{opening:identity(0,1,0)},{opening:identity(0,0,1)}]){
  const x=fixture(0,0,cfg)
  assert.equal(table(simulate4WithEngine(...x.pair,m,1,x.opts)).length,1,JSON.stringify(cfg))
  assert.deepEqual(simulate4WithEngine(...x.pair,m,1,x.opts),simulate4WithEngine(...x.pair,m,1,opt),JSON.stringify(cfg))
 }
 const x=fixture(3)
 // The base family is replaced from EW10, so weapon 1..9 still projects.
 for(const weapon of [1,9]){
  const edited={...x.target,heroes:x.target.heroes.map((h,k)=>k===x.slot-1?{...h,weapon}:h)}
  assert.equal(table(simulate4WithEngine(edited,x.pair[1],m,1,opt)).length,1,'weapon '+weapon)
 }
 for(const patch of [{weapon:10},{weapon:30},{weapon:1.5},{weapon:'0'},{star:11}]){
   const edited={...x.target,heroes:x.target.heroes.map((h,k)=>k===x.slot-1?{...h,...patch}:h)}
   assert.equal(table(simulate4WithEngine(edited,x.pair[1],m,1,{...opt,murphyBaseReports:[x.report,null]})).length,0,JSON.stringify(patch))
 }
})
const neutral={dealt:1,taken:1,staticDealt:1,countered:0}
const shot=(id,at,slot)=>({id,at,every:Infinity,ratio:1,enemyCount:1,slots:{[slot]:1},gorilla:0,
 rule:null,state:neutral,buffs:[],shield:null})
function nativeFixture(star){
 const x=fixture(star),teams=x.pair.map(lineUp4), caster=teams[0][x.slot-1]
 const compiled=applyMurphyBase(x.target,x.report,caster,true)
 assert.ok(compiled)
 const p=teams[1].find(u=>u.id===50015),e=teams[1].find(u=>u.id===50016)
 const end=10000+windows[star]
 p.attack=e.attack=1000;p.critRate=e.critRate=0
 p.skills=[shot(501505,9990,1),shot(501505,10001,1),shot(501505,10003,3),
  shot(501505,end-1,2),shot(501505,end,2),shot(501505,20001,1),shot(999999,20004,1)]
 e.skills=[shot(501645,10002,1),shot(501645,10004,3)]
 const run=(on,overlap=false)=>{
  const lines=teams.map(t=>t.map(u=>u===caster&&on?{...compiled.unit,hp:u.hp}:u))
  if(overlap){
    lines[0][1]={...lines[0][1],skills:[{...shot(999998,9000,1),ratio:0,enemyCount:0,
     buffs:[{id:999997,every:20000,count:1,onEnemy:false,selfWeight:0,slots:new Map([[1,1]]),
     effects:new Map([[76051,.12]])}]}]}
  }
  return native(...x.pair,m,1,{...opt,demoLineups:lines})
 }
 return {x,teams,caster,run}
}
test('owned marker pays only source-pinned direct physical damage, exact expiry and recipient bounds',()=>{
 for(let star=0;star<6;star++){
  const {x,run}=nativeFixture(star),before=run(false),after=run(true)
  const take=r=>r.trace.filter(e=>e.side===1).flatMap(e=>e.hits.map(h=>({t:e.t,id:e.skillId,k:h.slot,damage:h.damage})))
  const a=take(before),b=take(after),factor=Math.pow(1-((star<2?1500:2000)+30*caps[star])/10000,TAKEN_STATE_EXPONENT)
  assert.equal(a.length,9);assert.equal(b.length,a.length)
  for(let i=0;i<a.length;i++){
    const u=a[i],v=b[i];assert.deepEqual([v.t,v.id,v.k],[u.t,u.id,u.k]);assert.ok(u.damage>0)
    const active=u.id===501505&&(u.k<=2||star>=4)&&
      ((u.t>=10000&&u.t<10000+windows[star])||u.t>=20000)
    near(v.damage/u.damage,active?factor:1)
  }
  const ovBefore=take(run(false,true)),ovAfter=take(run(true,true))
  for(let i=0;i<ovBefore.length;i++)if(ovBefore[i].k===1)
    near(ovAfter[i].damage,ovBefore[i].damage)
 }
})
test('dead front recipients do not reroute and a dead caster never grants',()=>{
 const {x,teams,caster,run}=nativeFixture(0)
 teams[0][0].hp=teams[0][1].hp=0
 const result=run(true)
 assert.deepEqual(casts(result,x.id,0).map(e=>e.murphyBaseGrant.recipients),[[],[]])
 caster.hp=0
 assert.deepEqual(casts(run(true),x.id,0),[])
})
test('unknown, energy, overlapping, expired and unsupported incoming payouts retain stock multiplier',()=>{
 const g={at:10000,until:15000,valueBps:1530},s={id:50015,gorilla:false},k={id:501505,ratio:1,state:{taken:1}},L=new Map()
 near(murphyBasePhysicalFactor(g,10000,s,k,L),Math.pow(.847,TAKEN_STATE_EXPONENT))
 for(const [grant,t,src,sk,live] of [
  [g,9999,s,k,L],[g,15000,s,k,L],[g,10000,s,k,new Map([[76051,.31]])],
  [g,10000,{...s,id:50016},{...k,id:501645},L],[g,10000,s,{...k,id:999999},L],
  [g,10000,{...s,gorilla:true},k,L],[g,10000,s,{...k,state:{taken:.8}},L],[null,10000,s,k,L]
 ])assert.equal(murphyBasePhysicalFactor(grant,t,src,sk,live),1)
})

test('rank-band endpoints, per-level values and valid companion slots are exact',()=>{
 for(let star=0;star<6;star++)for(const rank of new Set([star*5+1,Math.min(26,star*5+5)])){
  for(const lv of new Set([1,Math.ceil(caps[star]/2),caps[star]])){
   const carries=[...carry(500600+star,1,1),...carry(500610+star,lv,2),...carry(500620+star,1,3),
    ...(star>=4?carry(500630+star,1,4):[])]
   const x=fixture(star,1,{rank,carries,fields:scalar(2,31)})
   const spec=openedMurphyBase(x.target,x.report)
   assert.ok(spec)
   assert.equal(spec.valueBps,(star>=2?2000:1500)+30*lv)
   assert.equal(spec.skillLv,lv)
  }
 }
})
