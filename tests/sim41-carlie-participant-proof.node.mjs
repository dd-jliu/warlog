// Real synthetic byte pairs with the same report ID and unchanged Carlie actor.
// No battle winner or external data is used; only the separate participant source is varied.
import assert from 'node:assert/strict'
import test from 'node:test'
import {make,identity,carry,scalar,speed,float} from '../scripts/fixtures/gold17-support-opening.mjs'
import {read} from '../src/read.js'
import {toPlayer} from '../src/players.js'
import {carlieFollowupReport,isCarlieFollowupReceipt} from '../src/sim41-carlie-followup.js'
import {simulate4WithEngine} from '../src/sim41.js'
import {builtinModel4 as base} from '../src/sim4.js'

const ids=[50006,50009,50022,50021,50014,50010,50016,50017,50014,50012]
const rows=[[501905,30,1],[501955,30,2],[501945,30,3],[501935,1,4],[501960,1,5],[501961,1,6],[501962,1,7],[501963,1,8]]
const head=[...scalar(1,1234567890123456789n),...scalar(2,8),...scalar(20,8)]
const player=[50,2,10,0],npc=[50,0],m=[10,0,...scalar(28,71)],monster=[50,m.length,...m]
const model={...base,cap:21,seed:3}
function wire(side,participant='pvp',changedSide=1-side){
 const full=make({j:side*5+1,heroId:50019,rank:26,unitIds:ids,hpOffset:10000000,
  opening:identity(30,0,0),fields:scalar(2,150),carries:rows.flatMap(row=>carry(...row)),effect:speed(float(2,1000),50015)})
 const prefix=[...head,...player,...player]
 assert.deepEqual([...full.slice(0,prefix.length)],prefix)
 const sides=[player,player]
 sides[changedSide]=participant==='npc'?npc:participant==='monster'?monster:player
 return Uint8Array.from([...head,...sides.flat(),...full.slice(prefix.length)])
}
const receipt=(x)=>(x.engineExperiment?.applied??[]).filter(isCarlieFollowupReceipt)
function context(side,shown,cache,restored){
 const selected=toPlayer(shown,side),p=restored?structuredClone(selected):selected,stored=structuredClone(p)
 const pair=shown.sides.map((_,k)=>k===side?p:toPlayer(shown,k))
 const mint=()=>carlieFollowupReport(p,shown,cache,stored)
 const result=token=>simulate4WithEngine(...pair,model,1,{engineVersion:'v4.1',trace:true,carlieFollowupReports:side===0?[token,null]:[null,token]})
 const abstain=token=>{const out=result(token);assert.deepEqual(receipt(out),[]);assert.deepEqual(out,result(null))}
 return {mint,result,abstain}
}
for(const side of [0,1])test('own and opposing participant evidence: two authentic views must independently agree, side '+side,()=>{
 for(const changedSide of [side,1-side])for(const display of ['pvp','npc','monster'])for(const cache of ['pvp','npc','monster']){
  for(const enhanced of [false,true])for(const restored of [false,true]){
   const shown=read(wire(side,display,changedSide),{openingWire:enhanced})
   const c=context(side,shown,wire(side,cache,changedSide),restored),token=c.mint()
   const label=[side,changedSide,display,cache,enhanced,restored].join('/')
   if(display==='pvp'&&cache==='pvp'){assert.ok(token,label);assert.equal(receipt(c.result(token)).length,1,label)}
   else {assert.equal(token,null,label);c.abstain(token)}
  }
 }
})
for(const side of [0,1])test('a mutable repair before receipt cannot erase separately decoded NPC or monster, side '+side,()=>{
 for(const changedSide of [side,1-side])for(const kind of ['npc','monster']){
  for(const enhanced of [false,true])for(const restored of [false,true]){
   const shown=read(wire(side,kind,changedSide),{openingWire:enhanced})
   if(kind==='npc')assert.equal(shown.sides[changedSide].npc,true)
   else assert.equal(shown.sides[changedSide].monster,71)
   const contextBefore=context(side,shown,wire(side,'pvp'),restored)
   shown.sides[changedSide].npc=false;shown.sides[changedSide].monster=0
   const token=contextBefore.mint();assert.equal(token,null,[side,changedSide,kind,enhanced,restored].join('/'));contextBefore.abstain(token)
  }
 }
})
for(const side of [0,1])test('both current participant descriptors must still corroborate a minted handle, side '+side,()=>{
 for(const changedSide of [side,1-side])for(const mutation of ['changed-npc','changed-monster','missing-npc','missing-monster','hole','short','inherited','accessor']){
  for(const enhanced of [false,true])for(const restored of [false,true]){
   const bytes=wire(side),shown=read(bytes,{openingWire:enhanced}),c=context(side,shown,bytes,restored),token=c.mint()
   assert.ok(token);assert.equal(receipt(c.result(token)).length,1)
   const s=shown.sides[changedSide]
   if(mutation==='changed-npc')s.npc=true
   else if(mutation==='changed-monster')s.monster=71
   else if(mutation==='missing-npc')delete s.npc
   else if(mutation==='missing-monster')delete s.monster
   else if(mutation==='hole')delete shown.sides[changedSide]
   else if(mutation==='short')shown.sides.length=1
   else if(mutation==='inherited'){delete s.npc;Object.setPrototypeOf(s,{npc:false})}
   else Object.defineProperty(s,'npc',{get:()=>false,configurable:true})
   c.abstain(token)
  }
 }
})

// UID is raw ReportPlayerInfo field 1, not the normalized display name. No UID is printed.
const shortMessage=(field,bytes)=>{
 assert.ok(field>0&&field<16&&bytes.length<128)
 return [8*field+2,bytes.length,...bytes]
}
const textField=(field,value)=>shortMessage(field,[...new TextEncoder().encode(value)])
function namedWire(side,change,changedSide){
 const raw=wire(side),parties=[0,1].map(n=>{
  const mod=n===changedSide?change:'original'
  const uid=mod==='without'?[]:textField(1,'synthetic-account-'+n+(mod==='different'?'X':''))
  const name=textField(2,'display-'+n+(mod==='renamed'?'Y':''))
  return shortMessage(6,shortMessage(1,[...uid,...name,...scalar(5,1664+n)]))
 })
 return Uint8Array.from([...head,...parties.flat(),...raw.slice(head.length+8)])
}
for(const side of [0,1])test('own or opposing explicit stable UID conflict must abstain even when both inputs are PvP, side '+side,()=>{
 const cases=[['original','original',true],['original','renamed',true],['original','different',false],
   ['different','original',false],['original','without',false],['without','original',false],['without','without',true]]
 for(const changedSide of [side,1-side])for(const [display,cache,ok] of cases){
  for(const enhanced of [false,true])for(const restored of [false,true]){
   const shown=read(namedWire(side,display,changedSide),{openingWire:enhanced})
   // A shadow UID on a mutable normalized side is not the raw participant identity.
   shown.sides[changedSide].uid='invented-but-same'
   const c=context(side,shown,namedWire(side,cache,changedSide),restored),token=c.mint()
   const label=[side,changedSide,display,cache,enhanced,restored].join('/')
   if(ok){assert.ok(token,label);assert.equal(receipt(c.result(token)).length,1,label)}
   else {assert.equal(token,null,label);c.abstain(token)}
  }
 }
})

// Both parties really have an eligible Carlie; switching owners must require a new receipt.
function dualCarlie() {
 const varint=n=>{const out=[];while(n>127){out.push(128+(n%128));n=Math.floor(n/128)}return [...out,n]}
 const message=(id,blob)=>[...varint(id*8+2),...varint(blob.length),...blob]
 const roster=[50006,50019,50022,50021,50014]
 const unit=k=>{const hero=roster[k%5],scalars=[...scalar(1,hero),...scalar(3,k+1),...scalar(16,1),
   ...scalar(7,10100000+(k%5)),...scalar(9,10090000+(k%5))]
  return message(8,hero!==50019?scalars:[...scalars,...identity(30,0,0),...scalar(10,26),
    ...rows.flatMap(row=>carry(...row)),...speed(float(2,1000),50015),...scalar(2,150)])
 }
 return Uint8Array.from([...head,...player,...player,...Array.from({length:10},(_,k)=>unit(k)).flat()])
}
for(const side of [0,1])test('an already-issued handle cannot migrate to the other independently valid Carlie side '+side,()=>{
 const bytes=dualCarlie()
 for(const enhanced of [false,true])for(const restored of [false,true])for(const changed of ['runtime','selection','both']){
  const view=read(bytes,{openingWire:enhanced}),alt=1-side
  const actor=k=>{const a=toPlayer(view,k);return restored?structuredClone(a):a}
  const out=(p,on,t)=>{const pp=[actor(0),actor(1)],reports=[null,null];pp[on]=p;reports[on]=t
   return simulate4WithEngine(...pp,model,1,{engineVersion:'v4.1',trace:true,carlieFollowupReports:reports})}
  const p=actor(side),s=structuredClone(p),t=carlieFollowupReport(p,view,bytes,s)
  assert.ok(t);assert.equal(receipt(out(p,side,t)).length,1)
  const q=actor(alt),own=carlieFollowupReport(q,view,bytes,structuredClone(q));assert.ok(own)
  assert.equal(receipt(out(q,alt,own)).length,1,'other side remains genuinely supported with its own handle')
  if(changed!=='selection')Object.assign(p,structuredClone(q))
  if(changed!=='runtime')Object.assign(s,structuredClone(q))
  const on=changed==='selection'?side:alt,observed=out(p,on,t)
  assert.deepEqual(receipt(observed),[],[side,enhanced,restored,changed].join('/'))
  assert.deepEqual(observed,out(p,on,null),'stock simulation on stale handle')
 }
})
for(const side of [0,1])test('before issuance an object fetched for the opposite side cannot be made a fresh proof for this side '+side,()=>{
 const bytes=dualCarlie()
 for(const enhanced of [false,true])for(const changed of ['runtime','selection','both']){
  const view=read(bytes,{openingWire:enhanced}),alt=1-side
  const sidePlayer=()=>toPlayer(view,side),opposite=()=>toPlayer(view,alt)
  const authentic=sidePlayer(),owned=carlieFollowupReport(authentic,view,bytes,structuredClone(authentic));assert.ok(owned)
  const run=(p,proof)=>{const pp=[toPlayer(view,0),toPlayer(view,1)],rr=[null,null];pp[side]=p;rr[side]=proof
   return simulate4WithEngine(...pp,model,1,{engineVersion:'v4.1',trace:true,carlieFollowupReports:rr})}
  assert.equal(receipt(run(authentic,owned)).length,1)
  const reassigned=()=>Object.assign(opposite(),structuredClone(authentic))
  const p=changed==='selection'?sidePlayer():reassigned(),s=changed==='runtime'?sidePlayer():reassigned()
  const t=carlieFollowupReport(p,view,bytes,s);assert.equal(t,null,[side,enhanced,changed].join('/'))
  assert.deepEqual(run(p,t),run(p,null))
  if(enhanced&&changed!=='selection')assert.deepEqual(run(p,view),run(p,null),'direct opened report cannot license the switched object either')
 }
})
