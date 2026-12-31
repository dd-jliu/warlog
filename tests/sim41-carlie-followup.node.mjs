import test from 'node:test'
import assert from 'node:assert/strict'
import {make,carry,identity,scalar,speed,float} from '../scripts/fixtures/gold17-support-opening.mjs'
import {read} from '../src/read.js'
import {toPlayer} from '../src/players.js'
import {simulate4WithEngine,simulate4AsyncWithEngine} from '../src/sim41.js'
import {builtinModel4,simulate4,lineUp4} from '../src/sim4.js'
import {isCarlieFollowupReceipt,carlieFollowupReport,carlieFollowupNotes,linkCarlieFollowup,carlieFollowupLink} from '../src/sim41-carlie-followup.js'
import {simulationScheduleStatus} from '../src/sim41-basic-star-output.js'

import {isSimulatorOpeningClock} from '../src/simulator-result.js'
import {swiftFixture} from '../scripts/fixtures/swift-stage-opening.mjs'
import {simulate4 as simulateNative} from '../src/sim41-core.js'

const ids=[50006,50009,50022,50021,50014,50010,50016,50017,50014,50012]
const parent=501955,child=501961,hero=50019
const model={...builtinModel4,buffs:1,shields:0,counter:0,defScale:0,scale:0,spread:0,cap:25,seed:4}
function opening(side=0,ew=30,kind='valid',slot=1){
 const j=side*5+slot-1,rows=[[501905,30,1],[parent,30,2],[501945,30,3],[501935,1,4],[501960,1,5],[child,1,6],...(ew>=20?[[501962,1,7]]:[]),...(ew===30?[[501963,1,8]]:[])]
 if(kind==='absent')rows.splice(1,1)
 if(kind==='base-parent')rows[1][0]=501915
 if(kind==='no-child')rows.splice(5,1)
 if(kind==='duplicate')rows.push([child,1,8])
 if(kind==='wrong-slot'){rows[1][2]=6;rows[5][2]=2}
 if(kind==='bad-lv')rows[5][1]=2
 if(kind==='bad-extra')rows.push([501563,1,9])
 if(kind==='cap'||kind==='overcap')for(const s of rows.slice(0,3))s[1]=30+Math.floor(ew/3)+(kind==='overcap'?1:0)
 const bytes=make({j,heroId:hero,unitIds:ids,mode:kind==='duel'?24:8,rank:kind==='rank'?21:26,
  opening:kind==='wire'?[...scalar(18,ew),...scalar(20,0)]:identity(ew,kind==='awaken'?1:0,kind==='summon'?2:0),
  fields:scalar(2,kind==='level'?30:150),carries:rows.flatMap(s=>carry(...s)),effect:speed(float(2,1000),50015)})
 const r=read(bytes,{openingWire:true}), p=r.sides.map((_,k)=>toPlayer(r,k))
 return{side,ew,slot,bytes,r,p}
}
const run=(f,version='v4.1',seed=4,reports=[f.r,f.r],options={})=>simulate4WithEngine(...f.p,{...model,seed},1,{engineVersion:version,trace:true,openedReports:reports,...options})
const events=(r,side)=>r.trace.filter(e=>e.heroId===hero&&e.side===side&&[parent,child].includes(e.skillId))
// The removal diagnostic of the dispel path is not a cast: it carries no `hits`, so a reader that
// scans a trace for hits skips it instead of reading `hits` off it.
const isRemovalDiagnostic=e=>e.modeledTrigger==='removal-instances'
const firstDeath=o=>o.trace.find(e=>!isRemovalDiagnostic(e)&&e.side===1&&e.hits.some(h=>h.slot===1&&h.hpAfter===0))
const receipt=r=>r.engineExperiment?.applied?.filter(isCarlieFollowupReceipt)??[]
for(const side of [0,1])for(const ew of [10,19,20,29,30])test('own tactic precedes existing shot at both clocks, side '+side+' EW'+ew,()=>{
 for(const slot of [1,3,5]){
  const f=opening(side,ew,'valid',slot),copy=structuredClone(f.p)
  for(let seed=1;seed<=12;seed++){
   const o=run(f,'v4.1',seed),row=receipt(o)[0]
   assert.equal(row?.parentScheduled,true);assert.equal(row.side,side);assert.equal(row.slot,slot)
   assert.deepEqual(row.children,[child])
   assert.deepEqual(events(o,side).map(e=>[e.t,e.skillId]),[[9090,parent],[9090,child],[18180,parent],[18180,child]])
   for(const e of events(o,side).filter(e=>e.skillId===child)){assert.equal(e.hits.length,1);assert.ok(e.hits[0].damage>0)}
  }
  assert.deepEqual(f.p,copy)
  assert.deepEqual(run(f,'v4'),simulate4(...f.p,model,1,{trace:true}))
 }
})
for(const s of [0,1])test('opposing tactic cannot activate parentless Carlie; no listed cast for absent child, side '+s,()=>{
 const f=opening(s,30,'absent'),a=opening(1-s,30),rs=[null,null]
 f.p[1-s]=a.p[1-s];rs[s]=f.r;rs[1-s]=a.r
 for(let seed=1;seed<=24;seed++){
  const out=run(f,'v4.1',seed,rs)
  assert.equal(receipt(out).length,2);assert.equal(receipt(out).find(x=>x.side===s).parentScheduled,false)
  assert.deepEqual(events(out,s),[]);assert.ok(events(run(f,'v4',seed,rs),s).some(e=>e.skillId===child))
  assert.deepEqual(events(out,1-s).map(e=>e.skillId),[parent,child,parent,child])
  assert.ok(simulationScheduleStatus(f.p,out.engineExperiment)[s][0].omitted.includes(child))
 }
 const no=opening(s,30,'no-child'),v=run(no)
 assert.deepEqual(receipt(v),[]);assert.ok(!events(v,s).some(e=>e.skillId===child))
})
test('actual death before/after first use cannot yield later child; no target cannot yield a child',()=>{
 const f=opening(),foe=f.p[1].heroes[0];foe.id=50020;foe.skills=[{skillId:502005,skillLv:30,slot:1}]
 foe.effects=[{effectId:50015,value:500000}];for(const u of f.p[0].heroes.slice(1))u.hp=1e9
 let before=false,after=false,diagnostics=0
 for(const atk of [500000,53000,24000,17000,13000,10000]){
  foe.effects[0].value=atk
  for(let seed=1;seed<=35&&!(before&&after);seed++){
   const o=run(f,'v4.1',seed),dead=firstDeath(o)
   if(o.trace.some(isRemovalDiagnostic))diagnostics++
   if(!dead)continue
   assert.equal(receipt(o).length,1)
   assert.deepEqual(o.trace.slice(o.trace.indexOf(dead)+1).filter(e=>e.side===0&&e.heroId===hero&&[parent,child].includes(e.skillId)),[])
   before||=dead.t<9090;after||=dead.t>9090&&dead.t<18180&&events(o,0).filter(e=>e.skillId===parent).length===1
  }
 }
 assert.ok(before&&after)
 // The default performs the declared removals, so these traces carry the diagnostic and the
 // reader above reads them without touching its `hits`.
 assert.ok(diagnostics>0)
 for(const h of f.p[1].heroes)h.hp=0;assert.deepEqual(run(f).trace,[])
})
test('a removal diagnostic without hits is skipped by the death reader',()=>{
 const hit=slot=>({slot,damage:5,crit:false,absorbed:0,hpAfter:slot===1?0:9})
 const cast=(t,slots)=>({t,side:1,slot:1,heroId:50020,skillId:502005,hits:slots.map(hit)})
 const diagnostic={t:2,side:1,slot:1,heroId:50020,removalSkillId:502005,modeledTrigger:'removal-instances',removed:[501921],instancesAfter:{},effectsAfter:{},hp:[[0],[0]]}
 // Before the death, between two hits and after it: the reader finds the same death it finds
 // without the diagnostic, and never reads `hits` off the diagnostic.
 for(const trace of [[cast(1,[2]),diagnostic,cast(3,[1])],[cast(1,[2]),cast(2,[1]),diagnostic],[diagnostic,cast(3,[1])]]){
  assert.equal(firstDeath({trace}),trace.find(e=>e.hits&&e.hits.some(h=>h.slot===1&&h.hpAfter===0)))
 }
 // With no death among the casts, the reader answers undefined instead of throwing.
 assert.equal(firstDeath({trace:[cast(1,[2]),diagnostic]}),undefined)
 assert.equal(isRemovalDiagnostic(diagnostic),true)
 assert.equal(isRemovalDiagnostic(cast(1,[2])),false)
})
for(const kind of ['base-parent','duplicate','wrong-slot','bad-lv','bad-extra','level','rank','wire','duel','awaken','summon','overcap'])test('does not replace legacy schedule with incomplete or conflicting proof: '+kind,()=>{
 for(const side of [0,1]){
  const f=opening(side,19,kind),o=run(f)
  assert.deepEqual(receipt(o),[]);assert.deepEqual(o,run(f,'v4.1',4,[]))
 }
})
test('native cap progression, no branch before EW10; pre-existing timer may lead parent without positive proof',()=>{
 for(const side of [0,1])for(let ew=0;ew<=30;ew++){const f=opening(side,ew,'cap');assert.equal(receipt(run(f)).length,ew>=10?1:0,side+'/'+ew)}
 const f=opening();let early=0
 for(let s=1;s<=32;s++){const e=events(run(f,'v4',s),0).filter(x=>x.t===9090);early+=e.findIndex(x=>x.skillId===child)<e.findIndex(x=>x.skillId===parent)}
 assert.ok(early>0)
})
test('direct original must bind to actual selected player; browser reopen binds restored, persisted selection and displayed/cache evidence separately',()=>{
 for(const s of [0,1]){
  const f=opening(s),shown=read(f.bytes),stored=structuredClone(f.p[s]),restored=structuredClone(f.p[s]),token=carlieFollowupReport(restored,shown,f.bytes,stored)
  assert.ok(token);const opt=p=>({carlieFollowupReports:s===0?[p,null]:[null,p]})
  f.p[s]=restored
  assert.equal(receipt(run(f,'v4.1',4,[f.r,f.r])).length,0)
  assert.equal(receipt(run(f,'v4.1',4,[f.r,f.r],opt(token))).length,1)
  for(const lang of ['en','zh','de'])assert.equal(carlieFollowupNotes(receipt(run(f,'v4.1',4,[],opt(token))),lang).length,1)
  assert.deepEqual(receipt(run(f,'v4.1',4,[f.r,f.r],opt(null))),[])
  stored.heroes[0].level--;assert.deepEqual(receipt(run(f,'v4.1',4,[f.r,f.r],opt(token))),[])
  const g=opening(s),third=opening(s,19),manual=structuredClone(g.p)
  assert.equal(carlieFollowupReport(g.p[s],third.r,g.bytes,g.p[s]),null)
  assert.deepEqual(run({...g,p:manual}),run({...g,p:manual},'v4.1',4,[]))
  const selected=structuredClone(g.p[s]);delete selected.heroes[0].skills[0]
  assert.equal(carlieFollowupReport(g.p[s],g.r,g.bytes,selected),null)
 }
})
test('same-seed asynchronous and synchronous dispatch match and do not manufacture a 501922 grant',async()=>{
 const f=opening(),opts={trace:true,engineVersion:'v4.1',openedReports:[f.r,f.r]}
 const a=simulate4WithEngine(...f.p,model,3,opts),b=await simulate4AsyncWithEngine(...f.p,model,3,opts)
 assert.deepEqual(a,b);assert.equal(receipt(a).length,1)
 assert.ok(!a.trace.some(e=>e.skillId===501922||e.buffId===501922))
})

for(const side of [0,1])test('proof is isolated from Swift in the opposing real action loop, side '+side,()=>{
 const f=opening(side,30),sw=swiftFixture({side:1-side,stage:30}),reports=[]
 f.p[1-side]=sw.p[1-side];reports[side]=f.r;reports[1-side]=sw.r
 for(const seed of [1,2,7,9,17,43,51,86]){
  const both=run(f,'v4.1',seed,reports), stack=both.engineExperiment.applied.find(x=>x.heroId===50015&&x.attackStackStep===.10)
  assert.equal(stack?.side,1-side);assert.equal(receipt(both)[0]?.side,side)
  for(const t of [9090,18180]){
   const order=id=>both.trace.filter(e=>e.t===t&&e.heroId===id).map(e=>e.skillId)
   assert.deepEqual(order(hero).filter(x=>[parent,child].includes(x)),[parent,child])
   const sp=order(50015).filter(x=>[501555,501561,501562].includes(x))
   assert.equal(sp[0],501555);assert.deepEqual(sp.toSorted(),[501555,501561,501562])
  }
 }
})
test('native emitter cannot activate a child on a parent dispatch without a living eligible target',()=>{
 const f=opening(),teams=f.p.map(lineUp4),u=teams[0][0]
 assert.ok(linkCarlieFollowup(f.p[0],f.r,teams[0]));assert.ok(carlieFollowupLink(u))
 for(const v of teams[1]){v.target=false;v.soldiers=500}
 const got=simulateNative(...f.p,model,1,{demoLineups:teams,trace:true})
 const ev=events(got,0);assert.deepEqual(ev.map(e=>[e.t,e.skillId,e.hits.length]),[[9090,parent,0],[18180,parent,0]])
})
test('native action corruption or a rebound invalid source never leaves an authorized link',()=>{
 for(const id of [parent,child])for(const field of ['at','every','enemyCount','ratio','slots','gorilla','state','rule','buffs','shield','sparse']){
  const f=opening(),team=lineUp4(f.p[0]),u=team[0],s=u.skills.find(x=>x.id===id)
  assert.ok(linkCarlieFollowup(f.p[0],f.r,team))
  if(field==='sparse'){const i=u.skills.findIndex(x=>x.id!==id);delete u.skills[i]}
  else if(['slots','state'].includes(field))s[field]={...s[field],invalid:1}
  else if(field==='buffs')s.buffs=[{}]
  else if(field==='rule'||field==='shield')s[field]={invalid:true}
  else if(field==='enemyCount'&&id===parent)s.enemyCount=1
  else s[field]=(s[field]??0)+1
  assert.equal(linkCarlieFollowup(f.p[0],f.r,team),null,id+':'+field)
  assert.equal(carlieFollowupLink(u),undefined,id+':'+field)
 }
 const f=opening(),team=lineUp4(f.p[0]);assert.ok(linkCarlieFollowup(f.p[0],f.r,team))
 assert.equal(linkCarlieFollowup(f.p[0],null,team),null);assert.equal(carlieFollowupLink(team[0]),undefined)
})
test('only a typed exact scoped receipt produces the parent/no-parent language, never an opening timing change',()=>{
 const x=receipt(run(opening()))[0],n=receipt(run(opening(0,30,'absent')))[0]
 assert.ok(isCarlieFollowupReceipt(x));assert.ok(isCarlieFollowupReceipt(n));assert.equal(isSimulatorOpeningClock(x),false)
 assert.deepEqual(carlieFollowupNotes([Object.create(x)],'en'),[])
 for(const lang of ['en','de','zh']){assert.equal(carlieFollowupNotes([x],lang).length,1);assert.notEqual(carlieFollowupNotes([x],lang)[0],carlieFollowupNotes([n],lang)[0])}
 for(const delta of [{heroId:50015},{skillId:child},{children:[parent]},{children:new Array(1)},{side:2},{kind:'swift-pursuit-parent'},{sourceVersion:'unknown'},{parentScheduled:null},{reportVerified:true}]){
  assert.deepEqual(carlieFollowupNotes([{...x,...delta}],'en'),[])
 }
})

test('fully shielded targeted parents still trigger one existing shot; no positive HP debit is required',()=>{
 for(const side of [0,1]){
  const f=opening(side),teams=f.p.map(lineUp4),foe=teams[1-side][0]
  assert.ok(linkCarlieFollowup(f.p[side],f.r,teams[side]))
  foe.skills=[{id:999001,at:1,every:30000,ratio:0,enemyCount:0,buffs:[],shield:{perCast:1e12,slots:new Map([1,2,3,4,5].map(k=>[k,1])),every:30000}}]
  const got=simulateNative(...f.p,{...model,shields:1},1,{demoLineups:teams,trace:true})
  const ev=events(got,side);assert.deepEqual(ev.map(e=>e.skillId),[parent,child,parent,child])
  for(const e of ev)for(const h of e.hits){assert.ok(h.damage>0);assert.equal(h.absorbed,h.damage);assert.equal(h.hpAfter,teams[1-side][h.slot-1].hp)}
 }
})
