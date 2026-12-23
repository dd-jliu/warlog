import test from 'node:test'
import assert from 'node:assert/strict'
import {make,carry,identity,scalar,speed,float} from '../scripts/fixtures/gold17-support-opening.mjs'
import {read} from '../src/read.js'
import {toPlayer} from '../src/players.js'
import {simulate4WithEngine,simulate4AsyncWithEngine} from '../src/sim41.js'
import {builtinModel4,simulate4} from '../src/sim4.js'
import {swiftPursuitNotes} from '../src/sim41-swift-pursuit.js'
import {DEALT_STATE_EXPONENT} from '../src/buffmodel.js'

const HERO=50015,BASIC=501545,PARENT=501555,ATTACK=501561,SELF=501562
const ids=[50006,50009,50022,50021,50014,50010,50016,50017,50014,50012]
const model={...builtinModel4,buffs:1,shields:0,counter:0,defScale:0,scale:0,spread:0,seed:11,cap:78}
const stat=(key,value)=>speed(float(2,value),key)
function fixture({side=0,ew=30,kind='clean',openingAttackMarker=false,peer,capLevel=false}={}) {
 const j=side*5+2, lv=capLevel?30+Math.floor(ew/3):30, rank=kind==='four-star'?21:26
 const rows=[[BASIC,lv,1],...(kind==='no-parent'?[]:[[rank===26?PARENT:501554,lv,2]]),[501525,lv,3],
   [501535,1,4],...(ew>=20?[[501560,1,5]]:[]),...(ew===30?[[ATTACK,1,6]]:[]),...(kind==='no-state'?[]:[[SELF,1,7]])]
 const effects=[...stat(50015,1000),...(openingAttackMarker?[...stat(75151,0)]:[]),...(kind==='duplicate-atk'?[...stat(50015,1000)]:[])]
 const bytes=make({j,heroId:HERO,unitIds:ids,mode:kind==='duel'?24:8,rank,opening:identity(ew,0,0),
   hpOffset:10000000,fields:scalar(2,150),carries:rows.flatMap(s=>carry(...s)),effect:effects})
 const r=read(bytes,{openingWire:true}), p=r.sides.map((_,k)=>toPlayer(r,k))
 if(kind==='contradiction')p[side].heroes[2].weapon--
 if(kind==='enemy-dead')p[1-side].heroes.forEach(h=>h.hp=0)
 if(kind==='manual')p[side]=JSON.parse(JSON.stringify(p[side])),delete p[side].reportId
 if(peer==='incoming'||peer==='dead-caster'){
  const h=p[1-side].heroes[0];h.id=50020;h.skills=[{skillId:502005,skillLv:30,slot:1}]
  h.effects=[{effectId:50015,value:peer==='dead-caster'?1e10:375}]
 }
 if(peer==='ally-attack'||peer==='enemy-ally-attack'||peer==='enemy-debuff'){
  const s=peer==='ally-attack'?side:1-side,h=p[s].heroes[0],debuff=peer==='enemy-debuff'
  h.id=debuff?50013:50008;h.skills=[{skillId:debuff?501355:500855,skillLv:30,slot:2}]
  h.effects=[{effectId:50015,value:375}]
 }
 if(peer==='drone-other-stat'){
  p[side].droneUnit={id:1000,attack:100,skills:[{skillId:724021,skillLv:1,slot:1}]}
 }
 return{r,p,side}
}
const run=(f,opts={},m=model,n=1)=>simulate4WithEngine(...f.p,m,n,
 {engineVersion:'v4.1',trace:true,openedReports:[f.r,f.r],...opts})
const receipt=(x,side)=>x.engineExperiment?.applied?.find(t=>t.kind==='swift-pursuit-parent'&&t.side===side)
const relative=(actual,expected)=>assert.ok(Math.abs(actual-expected)<=Math.max(1,Math.abs(expected))*1e-10,actual+' vs '+expected)
function compare(f,g,side,seed,cap=model.cap,customReports) {
 const m={...model,seed,cap};const p=customReports?.[0]??[f.r,f.r],q=customReports?.[1]??[g.r,g.r]
 const a=run(f,{openedReports:p},m),b=run(g,{openedReports:q},m)
 assert.equal(receipt(a,side)?.attackStackStep,.10);assert.ok(receipt(b,side)?.parentScheduled)
 assert.equal(receipt(b,side)?.attackStackStep,undefined)
 let n=0,priorParents=0,hits=0,peerHits=0,selfTaken=0;const covered=new Set()
 assert.equal(a.trace.length,b.trace.length)
 for(const [i,e] of a.trace.entries()){
  const x=b.trace[i],own=e.side===side&&e.heroId===HERO
  assert.deepEqual([e.t,e.side,e.slot,e.skillId,e.hits.map(h=>[h.slot,h.crit])],
    [x.t,x.side,x.slot,x.skillId,x.hits.map(h=>[h.slot,h.crit])])
  if(own&&e.skillId===PARENT){assert.equal(n,priorParents);priorParents++}
  for(const [k,h] of e.hits.entries()){
   assert.ok(h.hpAfter>0&&x.hits[k].hpAfter>0,'contrast must not change availability')
   if(own){
    // “10% ATK” changes the existing attack-dealt state, not a second raw hit
    // multiplier: both arms keep precisely the same fitted denominator.
    const expected=Math.pow((1+n/10)/(n===0?1:1.10),DEALT_STATE_EXPONENT)
    relative(h.damage,x.hits[k].damage*expected);covered.add(n);hits++
    if(n<=1)assert.equal(h.damage,x.hits[k].damage,'zero/one grant must be exactly stock')
   }else{
    assert.equal(h.damage,x.hits[k].damage);peerHits++
    if(e.side!==side&&h.slot===3)selfTaken++
   }
  }
  if(own&&e.skillId===SELF){assert.equal(priorParents,n+1,'cannot grow on another actor, automatic attack, or bonus shot');n++}
 }
 return{n,hits,covered,peerHits,selfTaken,a,b}
}
for(const side of [0,1]) for(const ew of [10,20,29,30])test('five-star Swift: actual calibrated hits across 0–8 permanent self grants, side '+side+' EW'+ew,()=>{
 for(const seed of [1,11,101]){
  const o={side,ew,peer:'incoming',capLevel:true},res=compare(fixture(o),fixture({...o,openingAttackMarker:true}),side,seed)
  assert.equal(res.n,8);assert.deepEqual([...res.covered].sort((a,b)=>a-b),[0,1,2,3,4,5,6,7,8])
  assert.ok(res.hits>50&&res.selfTaken>0&&res.peerHits>0)
  assert.equal(receipt(res.a,side).reportVerified,false);assert.equal(receipt(res.a,side).sourceVersion,'1.0.328')
  for(const [lang,re] of [['en',/10% ATK.*more than four/],['zh',/10%.*超过四层/],['de',/10 %.*mehr als vier/]])
   assert.match(swiftPursuitNotes(res.a.engineExperiment.applied,lang).find(s=>re.test(s))??'',re)
 }
})
for(const cap of [8,17,26,35,44,53])test('a fight ending after exactly '+Math.floor(cap/9.09)+' eligible self grants',()=>{
 const res=compare(fixture(),fixture({openingAttackMarker:true}),0,29,cap)
 assert.equal(res.n,Math.floor(cap/9.09))
})
for(const peer of ['drone-other-stat','enemy-ally-attack'])test('independent non-competing outgoing state coexists: '+peer,()=>{
 const o={peer},res=compare(fixture(o),fixture({...o,openingAttackMarker:true}),0,3)
 assert.equal(res.n,8)
 const id=peer==='drone-other-stat'?724021:500855
 assert.ok(res.a.trace.some(e=>e.skillId===id))
 if(peer==='drone-other-stat'){
   // An independent 75950 writer actually increases a same-state Swift hit.
   const only=run(fixture(),{}, {...model,seed:3})
   const base=new Map(only.trace.filter(e=>e.heroId===HERO&&e.skillId===BASIC).map(e=>[e.t,e.hits[0].damage]))
   assert.ok(res.a.trace.some(e=>e.heroId===HERO&&e.skillId===BASIC&&e.hits[0].damage>base.get(e.t)*1.02))
 }
})
for(const peer of ['ally-attack','enemy-debuff'])test('same-recipient 75151 candidate keeps stock refresh: '+peer,()=>{
 const pos=fixture({peer}),flat=fixture({peer,openingAttackMarker:true}),a=run(pos),b=run(flat)
 assert.ok(receipt(a,0)?.parentScheduled);assert.equal(receipt(a,0)?.attackStackStep,undefined)
 assert.deepEqual(a,b);assert.ok(a.trace.some(e=>e.skillId===(peer==='ally-attack'?500855:501355)))
})
for(const kind of ['no-parent','no-state','four-star','duel','contradiction','duplicate-atk','manual'])test('outside proven five-star stack scope: '+kind,()=>{
 const f=fixture({kind}),a=run(f),b=run(fixture({kind,openingAttackMarker:true}))
 assert.equal(receipt(a,0)?.attackStackStep,undefined);assert.deepEqual(a,b)
})
test('dead targets/caster do not earn further grants; buffs-off is not labeled as stacking',()=>{
 const f=fixture(),off=run(f,{}, {...model,buffs:0});assert.equal(receipt(off,0)?.attackStackStep,undefined)
 assert.deepEqual(off,run(fixture({openingAttackMarker:true}),{}, {...model,buffs:0}))
 assert.deepEqual(run(fixture({kind:'enemy-dead'})).trace,[])
 let seen=false
 for(let seed=1;seed<=32;seed++){
  const a=run(fixture({peer:'dead-caster'}),{}, {...model,seed})
  const i=a.trace.findIndex(e=>e.side===1&&e.hits.some(h=>h.slot===3&&h.hpAfter<=0))
  if(i<0)continue;seen=true;assert.ok(a.trace.slice(i+1).every(e=>e.heroId!==HERO))
 }
 assert.ok(seen)
})
test('per-run and per-owner isolation; no new V4 behavior',async()=>{
 const fs=[fixture({side:0}),fixture({side:1})],baseline=fixture({side:0,openingAttackMarker:true})
 const mixed=(a,b)=>({p:[a.p[0],b.p[1]],r:a.r}),a=mixed(...fs),b=mixed(baseline,fs[1])
 const scopes=[[fs[0].r,fs[1].r],[baseline.r,fs[1].r]]
 const res=compare(a,b,0,7,78,scopes);assert.equal(res.n,8);assert.equal(receipt(res.a,1).attackStackStep,.10)
 const opts={engineVersion:'v4.1',openedReports:scopes[0],trace:true}
 const sync=run(a,opts,model,12),async=await simulate4AsyncWithEngine(...a.p,model,12,opts)
 assert.deepEqual(sync,async)
 const once=run(a,opts,model,1);assert.deepEqual(sync.trace,once.trace)
 // In this state-only no-spread, no-crit control all targets have equivalent
 // damage inputs. Aggregate all twelve fights, not merely the retained first
 // trace: a counter accidentally shared between trials inflates this average.
 const solo=fixture({ew:20}),first=run(solo),twelve=run(solo,{},model,12)
 assert.ok(first.damage[0][2]>0);relative(twelve.damage[0][2],first.damage[0][2])
 const stock=simulate4(...a.p,model,4,{trace:true}),v4=run(a,{engineVersion:'v4',openedReports:scopes[0]},model,4)
 assert.deepEqual(v4,stock)
})
