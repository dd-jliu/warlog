import test from 'node:test'
import assert from 'node:assert/strict'
import {carry,identity,scalar,speed,float} from '../scripts/fixtures/gold17-support-opening.mjs'
import {read} from '../src/read.js'
import {toPlayer} from '../src/players.js'
import {simulate4WithEngine,simulate4AsyncWithEngine} from '../src/sim41.js'
import {builtinModel4,lineUp4,simulate4} from '../src/sim4.js'
import {armLuciusAidParent,luciusAidParentLink,luciusAidParentNotes,isLuciusAidParentReceipt,luciusAidParentReport} from '../src/sim41-lucius-aid-parent.js'
import {lineUp41} from '../src/sim41-lucius-aid-shield-window.js'
import {simulationScheduleStatus} from '../src/sim41-basic-star-output.js'
const msg=(tag,body)=>{const a=scalar(tag,0).slice(0,-1);a[a.length-1]+=2;return [...a,...scalar(1,body.length).slice(1),...body]}
const H=50021,P=502145,ids=[50007,50009,50022,50010,50012,50006,50016,50017,50014,50012]
const model={...builtinModel4,buffs:0,shields:1,counter:0,defScale:0,scale:0,spread:0,cap:10.1,seed:1}
function fixture({side=0,weapon=30,kind='valid',hp=0,ownerHp=100000000,slot=1,mode=8,rank=26,gorilla=false}={}){
 const child=weapon===30?502190:502180,team=weapon===30?502165:weapon>=10?502155:502115
 const j=side*5+slot-1,rows=[[P,30,1],[team,30,2],[502125,30,3],[502135,1,4],[child,1,5],...(weapon>=20?[[502170,1,6]]:[])]
 if(kind==='absent')rows.shift()
 if(kind==='lower'){rows[0][0]=502142;rows[0][1]=5}
 if(kind==='bad-stage')rows[4][0]=weapon===30?502180:502190
 if(kind==='bad-level')rows[4][1]=2
 if(kind==='dup')rows.push([child,1,6])
 if(kind==='unproved-carry')rows.splice(2,1)
 const b=Uint8Array.from([...scalar(1,1234567890123456789n),...scalar(2,mode),...scalar(20,8),...msg(6,msg(1,[])),...msg(6,msg(1,[])),
  ...Array.from({length:10},(_,k)=>{const v=k===j?ownerHp:Math.floor(k/5)!==side?100000000:hp
   return msg(8,[...scalar(1,k===j?H:ids[k]),...scalar(3,k+1),...scalar(16,1),...scalar(7,v),...scalar(9,v),
      ...(k===j?[...identity(weapon,0,0),...scalar(2,150),...scalar(10,rank),...rows.flatMap(s=>carry(...s)),...speed(float(2,10000),50015)]:[])])}).flat(),
    ...(gorilla?msg(8,[...scalar(1,1000000),...scalar(2,50),...scalar(3,side===1?14:13),...scalar(16,4),...scalar(7,9000),...scalar(9,9000)]):[])])
 const r=read(b,{openingWire:true}),p=r.sides.map((_,k)=>toPlayer(r,k));return {r,p,b,side,slot,child}
}
const run=(f,opts={},m=model,runs=1)=>simulate4WithEngine(...f.p,m,runs,{engineVersion:'v4.1',trace:true,bucketMs:1000,openedReports:[f.r,f.r],...opts})
const notes=x=>x.engineExperiment.applied.filter(isLuciusAidParentReceipt)
const actor=(x,f)=>x.trace.filter(e=>e.side===f.side&&e.heroId===H&&e.slot===f.slot)
const linked=(x,f)=>actor(x,f).filter(e=>e.modeledTrigger==='own-second-basic-sole-holder')
const noLink={luciusAidParentReports:[null,null]}
const strip=x=>({...x,engineExperiment:{...x.engineExperiment,applied:x.engineExperiment.applied.filter(r=>!isLuciusAidParentReceipt(r))}})
test('own second completed normal only, exactly existing whole shield, 3s, both sides and EW stages',()=>{
 for(const side of [0,1])for(const weapon of [1,9,10,20,29,30])for(const slot of [1,3,5])for(const seed of [1,3,7]){
  const f=fixture({side,weapon,slot}),m={...model,seed},x=run(f,{},m),stock=run(f,noLink,m)
  assert.equal(notes(x).length,1);const a=actor(x,f),pay=a.filter(e=>e.skillId===f.child),parents=a.filter(e=>e.skillId===P)
  assert.equal(parents.length,10);assert.equal(pay.length,5);assert.equal(actor(stock,f).filter(e=>e.skillId===f.child).length,9)
  const u=lineUp4(f.p[side])[slot-1],s=u.skills.find(k=>k.id===f.child).shield,w=s.slots.get(slot),amt=(s.perAttack*u.attack*w)/w
  for(const [i,row] of pay.entries()){
   assert.equal(row.t,parents[2*i+1].t);assert.equal(row.modeledParentSkillId,P);assert.equal(row.modeledTrigger,'own-second-basic-sole-holder')
   assert.deepEqual(row.modeledAidShield,{slot,amount:amt,until:row.t+3000})
   assert.deepEqual(row.hits,[]);assert.equal(x.trace[x.trace.indexOf(row)-1].skillId,P)
  }
  assert.deepEqual(x.engineRules.luciusAidGrantsBySide,side?[0,5]:[5,0])
  assert.deepEqual(x.engineRules.luciusAidSilencedBySide,side?[0,9]:[9,0])
  for(const e of actor(x,f).filter(e=>e.skillId!==f.child))assert.equal(e.modeledAidShield,undefined)
  assert.deepEqual(run(f,{engineVersion:'v4'},m),simulate4(...f.p,m,1,{trace:true,bucketMs:1000}))
 }
})
test('exact absent parent suppresses orphan even when holders are ambiguous; never replace unavailable lower-star normal',()=>{
 for(const side of [0,1])for(const weapon of [1,20,30])for(const hp of [0,100000000]){
  const f=fixture({side,weapon,kind:'absent',hp}),x=run(f),stock=run(f,noLink)
  assert.equal(notes(x)[0]?.parentScheduled,false);assert.equal(actor(x,f).filter(e=>e.skillId===f.child).length,0)
  assert.ok(actor(stock,f).filter(e=>e.skillId===f.child).length>0)
  assert.equal(simulationScheduleStatus(f.p,x.engineExperiment)[side][f.slot-1].omitted.includes(f.child),true)
 }
 for(const kind of ['lower','bad-stage','bad-level','dup','unproved-carry'])for(const side of [0,1]){
  const f=fixture({kind,side}),x=run(f)
  assert.equal(notes(x).length,0);assert.deepEqual(x,run(f,noLink))
 }
})
test('ambiguous recipients, Gorilla, uncertain stage/report and disabled shields preserve all existing Alpha combat and notes',()=>{
 for(const side of [0,1])for(const weapon of [1,20,30])for(const seed of [1,13,27]){
  const f=fixture({side,weapon,hp:100000000}),m={...model,seed},x=run(f,{},m),old=run(f,noLink,m)
  assert.equal(linked(x,f).length,0);assert.deepEqual(strip(x),old)
  assert.equal(notes(x).length,1);assert.equal(actor(x,f).filter(e=>e.skillId===f.child).length,9)
 }
 const g=fixture({side:1,gorilla:true});assert.ok(g.p[1].gorilla);const x=run(g);assert.equal(notes(x).length,1);assert.equal(linked(x,g).length,0);assert.deepEqual(strip(x),run(g,noLink))
 for(const fields of [{mode:24},{rank:21},{weapon:0}]){
  const f=fixture(fields);assert.equal(notes(run(f)).length,0);assert.deepEqual(run(f),run(f,noLink))
 }
 const f=fixture(),m={...model,shields:0}
 assert.equal(notes(run(f,{},m)).length,0);assert.deepEqual(run(f,{},m),run(f,noLink,m))
 const foreign=fixture({weapon:20});assert.deepEqual(run(f,{luciusAidParentReports:[foreign.r,foreign.r]}),run(f,noLink))
 const saved=structuredClone(f.p[0]);f.p[0]=saved
 assert.deepEqual(run(f),run(f,noLink))
})
function enemy(f,{attack=1000000,shield=false}={}){
 const side=1-f.side
 const roster=f.p[side].heroes
 for(const [i,id,skill] of [[0,50006,500645],[1,50015,501545],[2,50017,501755],[3,50010,501005],[4,50014,501415]]){
  Object.assign(roster[i],{id,hp:100000000,skills:[{skillId:skill,skillLv:30,slot:1}],effects:[{effectId:50015,value:attack}]})
 }
 if(shield){Object.assign(roster[0],{id:H,skills:[{skillId:502190,skillLv:1,slot:5}],effects:[{effectId:50015,value:1e7}]})}
}
test('fully absorbed own hits progress the trigger, distinct team shield is unchanged',()=>{
 for(const side of [0,1]){
  const f=fixture({side});enemy(f,{attack:1000,shield:true});const x=run(f),stock=run(f,noLink)
  const parents=actor(x,f).filter(e=>e.skillId===P),sh=linked(x,f)
  assert.ok(parents.some(e=>e.hits.some(h=>h.damage>0&&h.absorbed===h.damage)))
  assert.deepEqual(sh.map(e=>e.t),parents.filter((e,i)=>(i+1)%2===0).map(e=>e.t))
  assert.deepEqual(actor(x,f).filter(e=>e.skillId===502165).map(e=>[e.t,e.hits]),actor(stock,f).filter(e=>e.skillId===502165).map(e=>[e.t,e.hits]))
 }
})
test('death before second normal produces no aid; transition from proxy to sole holder never doubles at the same timestamp',()=>{
 for(const side of [0,1]){
  const dead=fixture({side,ownerHp:1});enemy(dead,{attack:100000000});const x=run(dead)
  assert.equal(linked(x,dead).length,0)
  assert.ok(actor(x,dead).filter(e=>e.skillId===P).length<=1)
  let changed=0
  for(const seed of [1,2,3,4,5,6,7,8]){
   const f=fixture({side,hp:1});enemy(f);const y=run(f,{}, {...model,seed,cap:18})
   const a=actor(y,f),parents=a.filter(e=>e.skillId===P),children=a.filter(e=>e.skillId===f.child)
   for(const e of linked(y,f)){
    changed++;assert.ok(parents.findIndex(r=>r.t===e.t)%2===1)
    assert.equal(children.filter(c=>c.t===e.t).length,1)
    assert.equal(e.hp[side].filter(h=>h>0).length,1)
   }
  }
  assert.ok(changed>0)
 }
})
test('fresh original, browser reparse and mutation safety; full-batch/sync/async parity',async()=>{
 for(const side of [0,1]){
  const f=fixture({side}),t=lineUp41(f.p[side]),original=f.p[side],restored=structuredClone(original),selected=structuredClone(original),proof=luciusAidParentReport(restored,read(f.b),f.b,selected)
  assert.ok(proof);f.p[side]=restored
  const proofs=side?[null,proof]:[proof,null],opt={trace:true,engineVersion:'v4.1',bucketMs:1000,openedReports:[f.r,f.r],luciusAidParentReports:proofs}
  const a=simulate4WithEngine(...f.p,model,12,opt)
  assert.equal(a.engineRules.luciusAidGrantsBySide[side],60);assert.equal(linked(a,f).length,5)
  assert.deepEqual(a,await simulate4AsyncWithEngine(...f.p,model,12,opt,{pause:async()=>{}}))
  assert.ok(armLuciusAidParent(original,f.r,t));const u=t[0],link=luciusAidParentLink(u);assert.ok(link)
  const old=link.child.shield.every;link.child.shield.every=7000;assert.equal(luciusAidParentLink(u),null);link.child.shield.every=old
  assert.ok(luciusAidParentLink(u))
  for(const l of ['en','de','zh']){assert.equal(luciusAidParentNotes(notes(a),l).length,1);assert.doesNotMatch(luciusAidParentNotes(notes(a),l)[0],/<color/i)}
 }
})
