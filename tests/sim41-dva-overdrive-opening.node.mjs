import test from 'node:test'
import assert from 'node:assert/strict'
import {carry,scalar,speed,float,identity} from '../scripts/fixtures/gold17-support-opening.mjs'
import {read} from '../src/read.js'
import {toPlayer} from '../src/players.js'
import {builtinModel4,simulate4} from '../src/sim4.js'
import {simulate4WithEngine,simulate4AsyncWithEngine} from '../src/sim41.js'
import {dvaOverdriveReport,dvaOpeningNotes,isDvaOpeningReceipt} from '../src/sim41-dva-overdrive.js'
import {isSimulatorOpeningClock} from '../src/simulator-result.js'
const va=n=>{let b=BigInt(n);const out=[];while(b>127n){out.push(Number(b&127n)|128);b>>=7n};return [...out,Number(b)]}
const msg=(tag,data)=>[...va(tag*8+2),...va(data.length),...data]
const D=50017, O=501775, model={...builtinModel4,buffs:1,shields:0,counter:0,defScale:0,scale:0,spread:0,cap:2,seed:233}
function fixture({carryRows=x=>x,side=0,slot=3,ew=30,kind='valid',attached=false,real=true,violent=false,frontDie=false,frontSide=1-side,dual=false,accounts=[null,null],reportId=1234567890123456790n}={}){
 const i=side*5+slot-1,kf=(1-side)*5,second=side*5+4
 const ids=[50006,50009,50022,50021,50014,50010,50016,50018,50009,50012]
 ids[i]=D;if(violent)ids[kf]=50020;if(frontDie)ids[second]=50020;if(dual)ids[kf+4]=D
 const makePlayer=k=>msg(6,[...(kind==='npc'&&k===frontSide?[]:msg(1,accounts[k]===null?[]:msg(1,[...new TextEncoder().encode(accounts[k])])) ),...(kind==='monster'&&k===frontSide?scalar(28,92):[])])
 const roster=ids.flatMap((id,k)=>{
  const hva=id===D,heroLv=150,front=Math.floor(k/5)===frontSide&&k%5<2
  const hp=(frontDie&&front&&k%5===0)||(violent&&i===k)?125:10000000+k, missing=kind==='no-hp'&&(k===i||front),dead=kind==='dead-front'&&front&&k%5===0
  let ohp=missing?[]:kind==='float-hp'&&(front||k===i)?float(9,hp):scalar(9,dead?0:hp)
  if(kind==='dupe-hp'&&(front||k===i))ohp.push(...scalar(9,hp))
  if(kind==='max-only-same'&&(k===i||front))ohp=[]
  const ss=hva?ew:0,rank=kind==='low-star'&&hva?21:26
  const carries=hva?[[501755,30,1],[501765,30,2],[501725,30,3],[501735,1,4],[501745,1,5],[501785,1,6],...[...(kind==='missing'?[]:[[kind==='lower'?501774:O,kind==='overcap'?41:1,7]]),...(kind==='dup-skill'?[[O,1,9]]:[])]]:id===50020?[[502005,30,1]]:[]
  const at=id===50020?1e9:1000,base=identity(ss,0,kind==='summoned'&&front?19:0)
  return msg(8,[...scalar(1,id),...scalar(3,k+1),...scalar(16,1),...scalar(7,kind==='max-only-same'&&(k===i||front)?hp:hp+100),...ohp,...scalar(2,heroLv),...scalar(10,rank),...base,...(hva?carryRows(carries):carries).flatMap(a=>carry(...a)),...speed(float(2,at),50015)])
 })
 const g=attached?msg(8,[...scalar(1,150001),...scalar(3,13+(1-side)),...scalar(16,4),...scalar(7,9000000),...scalar(9,9000000)]):[]
 const buf=Uint8Array.from([...scalar(1,reportId),...scalar(2,kind==='duel'?24:8),...scalar(20,8),...makePlayer(0),...makePlayer(1),...roster,...g,...(kind==='combined'?scalar(23,1):[])])
 const r=read(buf,{openingWire:real}),p=r.sides.map((_,j)=>toPlayer(r,j));return {p,r,buf,side,slot,ids}
}
const run=(f,opts={},m=model,n=3)=>simulate4WithEngine(...f.p,m,n,{engineVersion:'v4.1',trace:true,bucketMs:500,openedReports:[f.r,f.r],...opts})
const disabled=f=>run(f,{dvaOverdriveReports:[null,null]})
const rec=x=>x.engineExperiment?.applied.filter(isDvaOpeningReceipt)??[]
const strip=x=>x.trace.map(({modeledCastAtMs,modeledImpactAtMs,...e})=>e)
for(const side of [0,1]) for(const attached of [false,true])test('opening vs payment and unchanged payout; side '+side+' Gorilla '+attached,()=>{
 const f=fixture({side,attached}),alpha=run(f),stock=disabled(f),v4=run(f,{engineVersion:'v4'})
 assert.deepEqual(v4,simulate4(...f.p,model,3,{trace:true,bucketMs:500}))
 assert.equal(rec(alpha).length,1);const entry=rec(alpha)[0];assert.equal(entry.casts,3);assert.equal(entry.reportVerified,false);assert.equal(isSimulatorOpeningClock(entry),false)
 assert.equal(entry.side,side);assert.deepEqual(alpha.openingCasts.map(e=>[e.side,e.castAtMs,e.nominalImpactMs,e.regularFront]),[[side,0,1144,[0,1].map(k=>({slot:k+1,heroId:f.ids[(1-side)*5+k]}))]])
 const e=alpha.trace.find(x=>x.heroId===D&&x.skillId===O);assert.deepEqual([e.t,e.modeledCastAtMs,e.modeledImpactAtMs],[1144,0,1144]);assert.deepEqual(e.hits.map(h=>h.slot).toSorted(),attached?[1,2,6]:[1,2])
 assert.deepEqual(strip(alpha),stock.trace);assert.deepEqual(alpha.dealt,stock.dealt);assert.deepEqual(alpha.wins,stock.wins)
 const A=alpha.series.buckets,S=stock.series.buckets;for(let i=0;i<A.length;i++){
  assert.deepEqual(A[i].damage,S[i].damage);assert.deepEqual(A[i].hp,S[i].hp);assert.deepEqual(A[i].alive,S[i].alive);
  assert.equal(A[i].casts[side]-S[i].casts[side],i===0?1:i===2?-1:0);assert.equal(A[i].casts[1-side],S[i].casts[1-side])
 }
 for(const l of ['en','de','zh'])assert.ok(dvaOpeningNotes(rec(alpha),l)[0].includes(l==='de'?'1,14':'1.14'))
})
for(const side of [0,1])test('death before payment does not erase the launch or fabricate a posthumous hit; side '+side,()=>{
 const f=fixture({side,slot:1,violent:true});let seen=0
 for(let seed=1;seed<=64;seed++){
  const m={...model,cap:1.2,seed};const alpha=run(f,{},m,1),stock=run(f,{dvaOverdriveReports:[null,null]},m,1)
  if(!alpha.trace.some(e=>e.side!==side&&e.t<1144&&e.hits.some(h=>h.slot===1&&h.hpAfter===0)))continue
  assert.equal(alpha.openingCasts.length,1);assert.equal(alpha.openingCasts[0].side,side);assert.equal(rec(alpha)[0].casts,1)
  assert.ok(!alpha.trace.some(e=>e.side===side&&e.skillId===O));assert.deepEqual(strip(alpha),stock.trace);assert.equal(alpha.series.buckets[0].casts[side],stock.series.buckets[0].casts[side]+1);seen++
 }
 assert.ok(seen>0)
})
for(const side of [0,1])test('front recipient may die after issue; no forced pay, redirect or invented G hit; side '+side,()=>{
 const f=fixture({side,slot:3,frontDie:true,attached:true});let seen=0
 for(let seed=1;seed<=64;seed++){
  const m={...model,cap:1.2,seed},alpha=run(f,{},m,1),stock=run(f,{dvaOverdriveReports:[null,null]},m,1)
  if(!alpha.trace.some(e=>e.side===side&&e.t<1144&&e.skillId!==O&&e.hits.some(h=>h.slot===1&&h.hpAfter===0)))continue
  assert.ok(alpha.openingCasts[0].regularFront.some(x=>x.slot===1));const e=alpha.trace.find(x=>x.side===side&&x.skillId===O)
  assert.ok(e);assert.ok(!e.hits.some(h=>h.slot===1));assert.deepEqual(strip(alpha),stock.trace);seen++
 }
 assert.ok(seen>0)
})
test('report truth, stage, exact carry, eligibility and declared side guards abstain',()=>{
 for(const side of [0,1])for(const kind of ['npc','monster','duel','combined','missing','lower','low-star','overcap','dup-skill','dead-front','summoned','no-hp','dupe-hp','float-hp']){
  const f=fixture({side,kind}),a=run(f);assert.deepEqual(a,disabled(f),side+' '+kind);assert.equal(rec(a).length,0)
 }
 for(const side of [0,1])for(const ew of [0,1,10,20,29,31]){
  const f=fixture({side,ew});assert.deepEqual(run(f),disabled(f),side+' '+ew)
 }
})
test('both chosen profiles must be backed by their actual opened source; no private-cache fallbacks',()=>{
 for(const side of [0,1])for(const k of [side,1-side]){
  const f=fixture({side}),g=fixture({side}),plain=fixture({side,real:false}),npc=fixture({side,kind:'npc',real:false});
  assert.equal(dvaOverdriveReport(f.p[k],npc.r,g.buf,f.p[k]),null);
  const p=structuredClone(f.p[k]),sel=structuredClone(p);
  const cap=dvaOverdriveReport(p,f.r,f.buf,sel);assert.ok(cap);f.p[k]=p
  const sources=[f.r,f.r];sources[k]=cap;assert.equal(rec(run(f,{dvaOverdriveReports:sources})).length,1)
  const hole=k===side?f.slot-1:0;const actual=sel.heroes[hole];sel.heroes[hole]={...actual,hp:actual.hp+1};assert.equal(rec(run(f,{dvaOverdriveReports:sources})).length,0)
  const f2=fixture({side});f2.p[k]=g.p[k];assert.deepEqual(run(f2),disabled(f2),'equal ID and values do not bind separately opened instances')
  assert.deepEqual(run(plain),disabled(plain))
 }
})
test('independent selected reports in swapped source-side order; two legal DVA owners never share a cast',async()=>{
 const a=fixture({side:1,slot:2}),b=fixture({side:0,slot:4,reportId:1234567890123456795n}),p=[a.p[1],b.p[0]],sources=[a.r,b.r]
 const o={engineVersion:'v4.1',trace:true,bucketMs:500,openedReports:sources};const r=simulate4WithEngine(...p,model,5,o)
 assert.deepEqual(rec(r).map(x=>[x.side,x.slot,x.casts]),[[0,2,5],[1,4,5]]);assert.deepEqual(r.openingCasts.map(x=>[x.side,x.slot]),[[0,2],[1,4]])
 assert.deepEqual(await simulate4AsyncWithEngine(...p,model,5,o,{pause:async()=>{}}),r)
 const normal=simulate4WithEngine(...p,model,5,{...o,trace:false,bucketMs:0,dvaOpeningScopes:r.openingCasts});
 assert.equal(normal.openingCasts,undefined);assert.equal(normal.series,undefined);assert.equal(normal.trace,undefined);assert.deepEqual(rec(normal).map(x=>x.casts),[5,5])
 assert.equal(rec(simulate4WithEngine(...p,model,1,{...o,openedReports:[null,null],dvaOpeningScopes:r.openingCasts})).length,0)
})
test('sub-second battles still issue exactly one opening, no synthetic impact',()=>{
 const f=fixture(),m={...model,cap:.2},a=run(f,{},m,2),s=run(f,{dvaOverdriveReports:[null,null]},m,2);
 assert.equal(a.openingCasts.length,1);assert.equal(rec(a)[0].casts,2);assert.ok(!a.trace.some(e=>e.skillId===O));assert.deepEqual(a.trace,s.trace);assert.equal(a.series.buckets[0].casts[0],s.series.buckets[0].casts[0]+1);assert.deepEqual(a.dealt,s.dealt)
})

// Scoped proof integration on the *ordinary* selected UI view as well as an enhanced one.
// Each pair is constructed from independent synthetic bytes, not a game replay.
const browserRun=(side,shown,cached,opts={})=>{
 const views=shown.map(x=>x.r),pair=shown.map((x,j)=>x.p[j]),selected=pair.map(x=>structuredClone(x))
 const tokens=pair.map((p,j)=>dvaOverdriveReport(p,views[j],cached[j].buf,selected[j]))
 const run=()=>simulate4WithEngine(...pair,model,1,{engineVersion:'v4.1',trace:true,bucketMs:500,dvaOverdriveReports:tokens,...opts})
 return {run,tokens,selected,pair,views,side}
}
for(const side of [0,1])test('normal and enhanced originals agree by input side; PvP/PvE, partial identities and same-ID wrong accounts abstain '+side,()=>{
 const known=['synthetic-one','synthetic-two'],rev=[...known].reverse()
 for(const enhanced of [false,true])for(const chosen of [side,1-side]){
  const fixtures=(kv,other)=>[0,1].map(j=>fixture({side,real:enhanced,accounts:j===chosen?kv:known,kind:j===chosen?other:'valid'}))
  for(const [a,b,x,y,wanted] of [[known,known,'valid','valid',1],[[null,null],[null,null],'valid','valid',1],
   [known,rev,'valid','valid',0],[known,[null,known[1]],'valid','valid',0],[[known[0],null],known,'valid','valid',0],
   [known,known,'npc','valid',0],[known,known,'valid','npc',0],[known,known,'monster','valid',0],[known,known,'valid','monster',0]]){
   const f=browserRun(side,fixtures(a,x),fixtures(b,y)),out=f.run()
   assert.equal(rec(out).length,wanted,[side,enhanced,chosen,x,y].join(' '))
   for(const q of [...f.views,...f.pair,out])assert.ok(!JSON.stringify(q).includes('synthetic-one'))
   if(wanted){assert.equal(out.openingCasts[0].side,side);assert.equal(out.openingCasts[0].nominalImpactMs,1144)}
   else assert.ok(!out.openingCasts)
  }
 }
})
for(const side of [0,1])test('a same-ID re-decode cannot repair an originally missing or duplicated opening HP or different EW, even on a plain view '+side,()=>{
 for(const real of [false,true])for(const chosen of [side,1-side])for(const kind of ['max-only-same','dupe-hp','float-hp',...(chosen===side?['stage29']:[])]){
  const valid=fixture({side,real}),different=fixture({side,real,ew:kind==='stage29'?29:30,kind:kind==='stage29'?'valid':kind})
  for(const [view,cache] of [[different,valid],[valid,different]]){
   // A UI refresh can replace projections; it cannot change the originally read opening.
   const clean=fixture({side,real});view.r.sides=structuredClone(clean.r.sides);view.r.units=structuredClone(clean.r.units)
   view.p=clean.p.map(q=>structuredClone(q));const other=fixture({side,real})
   const vv=[other,other],cc=[other,other];vv[chosen]=view;cc[chosen]=cache
   const f=browserRun(side,vv,cc);assert.equal(rec(f.run()).length,0,[side,real,chosen,kind].join('/'))
  }
 }
})
for(const side of [0,1])test('ordinary mirror selection is pinned at issuance; fresh opposite-side input is not the selected side '+side,()=>{
 for(const real of [false,true])for(const edited of [side,1-side])for(const state of ['issuer','selected','both','wrong-fresh','changed-projection']){
  const a=fixture({side,real,dual:true}),b=fixture({side,real,dual:true}),rows=[a,b],f=browserRun(side,rows,rows)
  assert.equal(rec(f.run()).length,2)
  if(state==='wrong-fresh'){
   const foreign=toPlayer(rows[edited].r,1-edited);Object.assign(foreign,structuredClone(f.pair[edited]))
   assert.equal(dvaOverdriveReport(foreign,rows[edited].r,rows[edited].buf,f.selected[edited]),null);continue
  }
  if(state==='changed-projection')f.views[edited].sides[0].npc=true
  else{
   const next=toPlayer(rows[edited].r,1-edited)
   if(state!=='issuer')Object.assign(f.selected[edited],structuredClone(next))
   if(state!=='selected')Object.assign(f.pair[edited],structuredClone(next))
  }
  assert.equal(rec(f.run()).length,0)
 }
})

// The pinned seven EW30 families are not a license to invent a carry slot or
// extend a supplement's per-skill cap past the pinned range. Archived §81
// has exact specialist 501780; 501785 is a separate, level-one table variant.
for(const side of [0,1])test('complete EW30 carry interval and ranks; side '+side,()=>{
 const set=(id,field,value)=>rows=>rows.map(r=>r[0]===id?r.map((x,i)=>i===field?value:x):r)
 const flip=rows=>rows.map(([id,lv,slot])=>[id,lv,slot===5?7:slot===7?5:slot]).reverse()
 const both=(...fns)=>rows=>fns.reduce((r,fn)=>fn(r),rows)
 const fresh=[x=>x,flip,set(501785,0,501780),both(set(501785,0,501780),flip),set(O,1,30),set(501745,1,30)]
 for(const id of [501755,501765,501725]) for(const lv of [31,39,40])fresh.push(set(id,1,lv))
 const unknown=[set(O,2,99),set(501745,2,8),set(501785,2,8),set(O,2,4),set(O,2,5),
   set(501735,1,2),set(501785,1,2),both(set(501785,0,501780),set(501780,1,2)),
   set(O,1,31),set(O,1,40),set(O,1,41),set(501745,1,31),set(501745,1,39),set(501745,1,41),
   set(501755,1,41),set(501765,1,41),set(501725,1,41),set(501745,0,501780),set(501745,0,501785),
   rows=>rows.filter(r=>r[0]!==501745),rows=>rows.filter(r=>r[0]!==501735),rows=>rows.filter(r=>r[0]!==501785),
   rows=>[...rows,[501780,1,8]],set(501745,2,0),set(501755,2,2)]
 for(const [allow,cases] of [[true,fresh],[false,unknown]])for(const carryRows of cases){
  const f=fixture({side,carryRows}),a=run(f,{},model,1),b=run(f,{dvaOverdriveReports:[null,null]},model,1)
  assert.equal(rec(a).length,Number(allow));if(!allow)assert.deepEqual(a,b)
  assert.deepEqual(run(f,{engineVersion:'v4'},model,1),simulate4(...f.p,model,1,{trace:true,bucketMs:500}))
 }
})
