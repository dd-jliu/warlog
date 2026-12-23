import test from 'node:test'
import assert from 'node:assert/strict'
import {make,carry,identity,scalar,speed,float} from '../scripts/fixtures/gold17-support-opening.mjs'
import {read} from '../src/read.js'
import {toPlayer} from '../src/players.js'
import {simulate4WithEngine,simulate4AsyncWithEngine} from '../src/sim41.js'
import {builtinModel4,simulate4} from '../src/sim4.js'
import {isSwiftPursuitReceipt,swiftPursuitReport,swiftPursuitNotes} from '../src/sim41-swift-pursuit.js'
import {simulationScheduleStatus} from '../src/sim41-basic-star-output.js'

const ids=[50006,50009,50022,50021,50014,50010,50016,50017,50014,50012]
const parent=501555,shot=501561,state=501562,hero=50015
const model={...builtinModel4,buffs:1,shields:0,counter:0,defScale:0,scale:0,spread:0,cap:25,seed:4}
function opening(side=0,ew=30,kind='valid'){
 const j=side*5, rows=[[501545,30,1],[parent,30,2],[501525,30,3],[501535,1,4],
 ...(ew>=20?[[501560,1,5]]:[]),...(ew===30||kind==='understage'?[[shot,1,6]]:[]),[state,1,7]]
 if(kind==='at-cap'||kind==='over-cap')for(const r of rows.filter(r=>[501545,parent,501525].includes(r[0])))r[1]=30+Math.floor(ew/3)+(kind==='over-cap'?1:0)
 if(kind==='absent')rows.splice(1,1)
 if(kind==='other-parent-level')rows[1][1]=29
 if(kind==='wrong-slot'){rows[1][2]=6;rows.find(r=>r[0]===shot)[2]=2}
 if(kind==='unknown-slot')rows.find(r=>r[0]===state)[2]=88
 if(kind==='duplicate')rows.push([state,1,8])
 let bytes=make({j,heroId:hero,unitIds:ids,mode:kind==='duel'?24:8,rank:kind==='rank'?21:26,
  opening:kind==='unproved'?[...scalar(18,ew),...scalar(20,0)]:identity(ew,kind==='awaken'?1:0,kind==='summon'?2:0),
  fields:scalar(2,kind==='locked'?30:150),carries:rows.flatMap(s=>carry(...s)),effect:speed(float(2,1000),50015)})
 if(kind==='round')bytes=Uint8Array.from([...bytes,178,1,0]) // root #22 nested round even when #23 absent
 if(kind==='combinePlayer')bytes=Uint8Array.from([...bytes,170,1,0])
 if(kind==='combined')bytes=Uint8Array.from([...bytes,...scalar(23,1)])
 const r=read(bytes,{openingWire:true}), p=r.sides.map((_,k)=>toPlayer(r,k))
 return{side,ew,bytes,r,p}
}
const run=(f,version='v4.1',seed=4,reports=[f.r,f.r],options={})=>simulate4WithEngine(...f.p,{...model,seed},1,{engineVersion:version,trace:true,openedReports:reports,...options})
const events=(r,side)=>r.trace.filter(e=>e.heroId===hero&&e.side===side&&[parent,shot,state].includes(e.skillId))
const receipt=r=>r.engineExperiment?.applied?.filter(isSwiftPursuitReceipt)??[]

for(const side of [0,1]) for(const ew of [10,19,20,29,30])test('one credit per actually issued parent: side '+side+' EW'+ew,()=>{
 const f=opening(side,ew),copy=structuredClone(f.p)
 for(let seed=1;seed<=24;seed++){
  const out=run(f,'v4.1',seed),row=receipt(out)[0]
  assert.deepEqual(row?.children,ew===30?[shot,state]:[state]);assert.equal(row.side,side)
  assert.equal(row.parentScheduled,true)
  const E=events(out,side)
  for(const t of [9090,18180]){
   const at=E.filter(e=>e.t===t)
   assert.equal(at[0].skillId,parent)
   assert.deepEqual(at.map(e=>e.skillId).sort(),[parent,...row.children].sort())
   if(ew===30)assert.ok(at.find(e=>e.skillId===shot).hits.some(h=>h.damage>0))
   assert.deepEqual(at.find(e=>e.skillId===state).hits,[])
  }
  assert.equal(E.length,(1+row.children.length)*2)
 }
 assert.deepEqual(f.p,copy)
 const v=run(f,'v4'),bare=simulate4(...f.p,model,1,{trace:true});assert.deepEqual(v,bare)
})

test('prior and later ties can choose either child first but never before its own parent',()=>{
 const f=opening(); const order=new Set();let oldEarly=0
 for(let seed=1;seed<=64;seed++){
  const out=run(f,'v4.1',seed),old=run(f,'v4',seed)
  for(const t of [9090,18180]){
   const a=events(out,0).filter(e=>e.t===t),b=events(old,0).filter(e=>e.t===t)
   order.add(a.map(x=>x.skillId).join('/'));oldEarly+=b.findIndex(x=>x.skillId===shot)<b.findIndex(x=>x.skillId===parent)
  }
 }
 assert.equal(order.size,2);assert.ok([...order].every(x=>x.startsWith(parent+'/')))
 assert.ok(oldEarly>0)
})

for(const side of [0,1])test('parentless same-side child never borrows opponent activation '+side,()=>{
 const f=opening(side,30,'absent'),other=opening(1-side,30)
 // Distinct selected originals/players on opposite teams; the other Swift is simultaneously real.
 f.p[1-side]=other.p[1-side];const reports=[null,null];reports[side]=f.r;reports[1-side]=other.r
 const a=run(f,'v4.1',4,reports),b=run(f,'v4',4,reports)
 assert.equal(receipt(a).length,2)
 assert.equal(receipt(a).find(r=>r.side===side).parentScheduled,false)
 assert.deepEqual(events(a,side),[]);assert.ok(events(b,side).some(e=>e.skillId===shot&&e.hits[0].damage>0))
 assert.equal(events(a,1-side).filter(e=>e.skillId===parent).length,2)
 const omitted=simulationScheduleStatus(f.p,a.engineExperiment)[side][0].omitted
 assert.ok(omitted.includes(shot)&&omitted.includes(state))
})

test('pre- or post-first-parent caster death prevents future acquisition/execution; no target before any dispatch',()=>{
 const f=opening();const k=1
 const foe= f.p[k].heroes[0];foe.id=50020;foe.skills=[{skillId:502005,skillLv:30,slot:1}]
 foe.effects=[{effectId:50015,value:500000}];for(const u of f.p[0].heroes.slice(1))u.hp=1e9
 let before=false,after=false
 for(const atk of [500000,53000,24000,17000,13000,10000]){
  foe.effects[0].value=atk
  for(let seed=1;seed<=35&&!(before&&after);seed++){
   const o=run(f,'v4.1',seed),dead=o.trace.find(e=>e.side===1&&e.hits.some(h=>h.slot===1&&h.hpAfter===0))
   if(!dead)continue
   const D=o.trace.indexOf(dead),E=o.trace.slice(D+1).filter(e=>e.side===0&&e.heroId===hero&&[parent,state,shot].includes(e.skillId))
   assert.deepEqual(E,[]);if(dead.t<9090)before=true;if(dead.t>9090&&dead.t<18180&&events(o,0).filter(e=>e.skillId===parent).length===1)after=true
  }
 }
 assert.ok(before&&after)
 for(const h of f.p[1].heroes)h.hp=0
 assert.deepEqual(run(f).trace,[])
})

for(const kind of ['duplicate','duel','rank','wrong-slot','unknown-slot','unproved','summon','awaken','locked','round','combinePlayer','combined','understage'])
 test('explicit stage/structure outside this source branch retains stock: '+kind,()=>{
  const f=opening(0,kind==='understage'?29:30,kind),r=run(f),stock=run(f,'v4.1',4,[])
  assert.deepEqual(receipt(r),[])
  if(kind==='understage'){
   // The positive parent-link rule must still abstain on this mixed roster.
   // Isolate its original full-result parity requirement and also check the
   // combined runtime against a same-seed, stock simulation with only the
   // illegal shot removed. Neither the parent nor the state can change.
   assert.deepEqual(run(f,'v4.1',4,[f.r,f.r],{swiftVetoReports:[]}),stock)
   const clean=structuredClone(f.p)
   clean[0].heroes[0].skills=clean[0].heroes[0].skills.filter(s=>s.skillId!==shot)
   const expected=run({...f,p:clean},'v4.1',4,[])
   const {engineExperiment:actualMeta,...actual}=r,{engineExperiment:expectedMeta,...want}=expected
   assert.deepEqual(actual,want)
   assert.deepEqual(actualMeta.applied.map(x=>[x.kind,x.children]),[['swift-stage-veto',[shot]]])
  }else assert.deepEqual(r,stock)
 })
test('saved/manual and mutable actor projection mismatches cannot grant a new proof',()=>{
 for(const mutation of ['save','hp','level','stage','raw','side','carry']){
  const f=opening();if(mutation==='save')f.r=structuredClone(f.r)
  if(mutation==='hp')f.p[0].heroes[0].hp--
  if(mutation==='level')f.p[0].heroes[0].level=140
  if(mutation==='stage')f.p[0].heroes[0].weapon=20
  if(mutation==='raw')f.r.units[0].awakenLv=1
  if(mutation==='side')f.r.sides[0].heroes[0].awakenLv=null
  if(mutation==='carry')f.p[0].heroes[0].skills[0].skillLv--
  const o=run(f);assert.deepEqual(receipt(o),[],mutation);assert.deepEqual(o,run(f,'v4.1',4,[]),mutation)
 }
})

test('explicit displayed/cached/selected source conflicts veto this side; missing original cannot borrow',()=>{
 const f=opening(),cd=opening(0,30,'duel'),shown=read(f.bytes)
 assert.ok(swiftPursuitReport(f.p[0],shown,f.bytes,f.p[0]))
 for(const key of ['hp','level','stage','carry','owner','side']){
  const chosen=structuredClone(f.p[0]),h=chosen.heroes[0]
  if(key==='hp')h.hp--;if(key==='level')h.level--;if(key==='stage')h.weapon--
  if(key==='carry')h.skills.pop();if(key==='owner')h.id=50007;if(key==='side')chosen.side=1
  assert.equal(swiftPursuitReport(f.p[0],shown,f.bytes,chosen),null,key)
 }
 for(const [v,b,s] of [[shown,cd.bytes,f.p[0]],[cd.r,f.bytes,f.p[0]],[shown,f.bytes,cd.p[0]],[null,f.bytes,f.p[0]]]){
  assert.equal(swiftPursuitReport(f.p[0],v,b,s),null)
 }
 const nested=opening(0,30,'round')
 assert.equal(swiftPursuitReport(f.p[0],shown,f.bytes,nested.p[0]),null)
 assert.equal(swiftPursuitReport(f.p[0],nested.r,f.bytes,f.p[0]),null)
 shown.sides[0].heroes[0].weapon=29;assert.equal(swiftPursuitReport(f.p[0],shown,f.bytes),null)
 assert.deepEqual(receipt(run(f,'v4.1',4,[f.r,f.r],{swiftPursuitReports:[null,null]})),[])
})

test('async and sync match with localized, source-estimate-only notes',async()=>{
 const f=opening(),a=run(f),b=await simulate4AsyncWithEngine(...f.p,model,1,{engineVersion:'v4.1',trace:true,openedReports:[f.r,f.r]})
 assert.deepEqual(b,a)
 for(const lang of ['en','zh','de'])assert.equal(swiftPursuitNotes(a.engineExperiment.applied,lang).length,1)
 assert.deepEqual(swiftPursuitNotes([], 'zh'),[])
})

for(const ew of [10,11,12,19,20,26,27,29,30])test('source EW-dependent core-level cap and cap+1: '+ew,()=>{
 for(const side of [0,1]){
  const f=opening(side,ew,'at-cap')
  assert.equal(receipt(run(f)).length,1)
  assert.equal(events(run(f),side).filter(e=>e.skillId===parent).length,2)
  const bad=opening(side,ew,'over-cap')
  assert.deepEqual(run(bad),run(bad,'v4.1',4,[]))
 }
})

for(const side of [0,1])test('enhanced display: altered projections cannot mask its own original Swift bytes, side '+side,()=>{
 for(const ew of [10,20,30]){
  const f=opening(side,ew),j=5*side
  const proof=view=>swiftPursuitReport(f.p[side],view,f.bytes,structuredClone(f.p[side]))
  assert.ok(proof(read(f.bytes,{openingWire:true})))
  for(const [stage,kind] of [[ew,'rank'],[ew-1,'valid'],[ew,'awaken'],[ew,'locked'],[ew,'other-parent-level'],[ew,'unproved']]){
   const shown=opening(side,stage,kind).r
   Object.assign(shown.units[j],structuredClone(f.r.units[j]))
   Object.assign(shown.sides[side].heroes[0],structuredClone(f.r.sides[side].heroes[0]))
   assert.equal(proof(shown),null,ew+': '+kind)
  }
 }
})
for(const side of [0,1])test('actor-local own evidence: dense lists, decoded zero fields and lawful summary omissions, side '+side,()=>{
 const f=opening(side),j=side*5
 for(const enhanced of [false,true])for(const src of ['selected','summary','unit','cache']) {
  const objs=()=>{
   const p=structuredClone(f.p[side]),view=read(f.bytes,{openingWire:enhanced}),cache=read(f.bytes,{openingWire:true})
   const o=src==='unit'?view.units[j]:src==='cache'?cache.units[j]:src==='summary'?view.sides[side].heroes[0]:p.heroes[0]
   const proof=()=>src==='cache'?swiftPursuitReport(p,cache,null,f.p[side]):swiftPursuitReport(p,view,f.bytes,f.p[side])
   return {o,proof}
  }
  const unit=src==='unit'||src==='cache'
  const move=(o,k)=>{assert.ok(Object.hasOwn(o,k));const v=o[k];delete o[k];Object.setPrototypeOf(o,Object.assign(Object.create(Object.getPrototypeOf(o)),{[k]:v}))}
  const keys=['skills','effects',unit?'heroId':'id',...(unit?['index']:src==='summary'?['unitIndex']:[])]
  for(const k of keys){const {o,proof}=objs();move(o,k);assert.equal(proof(),null,src+' inherited '+k)}
  {const {o,proof}=objs();delete o.skills[1];assert.equal(proof(),null,src+' carry hole')}
  {const {o,proof}=objs();move(o.skills,'1');assert.equal(proof(),null,src+' inherited carry row')}
  {const {o,proof}=objs();move(o.skills[1],'skillId');assert.equal(proof(),null,src+' inherited carry field')}
  for(const k of ['awakenLv','summonId']){
   const {o,proof}=objs()
   // Decoded units have an own +0; deleting that is a contradiction. Player and
   // display summaries are born without either field, so deleting is a no-op.
   assert.equal(Object.hasOwn(o,k),unit)
   if(unit)assert.ok(Object.is(o[k],0))
   delete o[k]
   assert.equal(!!proof(),!unit,src+' deleting '+k)
   const {o:exp,proof:explicit}=objs();exp[k]=0;assert.ok(explicit(),src+' explicit zero '+k)
   exp[k]=1;assert.equal(explicit(),null,src+' explicit nonzero '+k)
  }
 }
})

for(const side of [0,1])test('actor must occupy own decoded/report array entry and own side container, side '+side,()=>{
 const f=opening(side)
 const inherit=(o,k)=>{assert.ok(Object.hasOwn(o,k));const v=o[k];delete o[k];Object.setPrototypeOf(o,Object.assign(Object.create(Object.getPrototypeOf(o)),{[k]:v}))}
 for(const enhanced of [false,true])for(const target of ['units','unit entry','sides','side entry','heroes','hero entry','selected heroes','selected hero entry']){
  const p=structuredClone(f.p[side]),view=read(f.bytes,{openingWire:enhanced})
  const sideRow=view.sides[side],j=side*5
  if(target==='units'||target==='sides')inherit(view,target)
  if(target==='unit entry')inherit(view.units,j)
  if(target==='side entry')inherit(view.sides,side)
  if(target==='heroes')inherit(sideRow,'heroes')
  if(target==='hero entry')inherit(sideRow.heroes,0)
  if(target==='selected heroes')inherit(p,'heroes')
  if(target==='selected hero entry')inherit(p.heroes,0)
  assert.equal(swiftPursuitReport(f.p[side],view,f.bytes,p),null,target)
 }
})
