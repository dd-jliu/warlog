import test from 'node:test'
import assert from 'node:assert/strict'
import {make,carry,identity,scalar,speed,float} from '../scripts/fixtures/gold17-support-opening.mjs'
import {read} from '../src/read.js'
import {toPlayer} from '../src/players.js'
import {simulate4WithEngine,simulate4AsyncWithEngine} from '../src/sim41.js'
import {builtinModel4,lineUp4} from '../src/sim4.js'
import {linkSwiftPursuit} from '../src/sim41-swift-pursuit.js'
import {swiftBurnTrace} from '../src/sim41-swift-burn-trace.js'

const HERO=50015,BASIC=501545,TACTIC=501555,SHOT=501561,SELF=501562
const missile=[50013,50014,50016,50022],other=[50006,50007,50009,50010]
const model={...builtinModel4,buffs:1,shields:0,counter:0,defScale:0,scale:0,spread:0,cap:30,seed:23}
function input({side=0,count=3,ew=30,kind='clean',attack=1000}={}) {
  const ids=[...missile.slice(0,count-1),...other.slice(0,5-count)]
  ids.splice(2,0,HERO)
  const opp=[50010,50016,50017,50014,50012]
  const rows=[[BASIC,30,1],...(kind==='missing-parent'?[]:[[TACTIC,30,2]]),[501525,30,3],[501535,1,4],
    ...(ew>=20?[[501560,1,5]]:[]),...(ew===30?[[SHOT,1,6]]:[]),...(kind==='no-child'?[]:[[SELF,1,7]])]
  const bytes=make({j:side*5+2, heroId:HERO, unitIds:side?[...opp,...ids]:[...ids,...opp],mode:kind==='duel'?24:8,
    rank:kind==='four-star'?21:26,opening:identity(ew,0,0), hpOffset:10000000,
    fields:scalar(2,150),carries:rows.flatMap(s=>carry(...s)),effect:speed(float(2,attack),50015)})
  const r=read(bytes,{openingWire:kind!=='no-proof'}),p=r.sides.map((_,k)=>toPlayer(r,k))
  if(kind==='contradiction')p[side].heroes[2].weapon--
  return {r,p,side}
}
const run=(f,flag=true,n=1,m=model,opts={})=>simulate4WithEngine(...f.p,m,n,
  {engineVersion:'v4.1',trace:true,openedReports:[f.r,f.r],offlineSwiftBurnTrace:flag,...opts})
const candidates=a=>a.trace?.flatMap(e=>e.hits.filter(h=>h.swiftBurnCandidate).map(h=>({e,h})))??[]
function withoutNotes(result){
  return {...result,trace:result.trace?.map(e=>({...e,hits:e.hits.map(({swiftBurnCandidate,...rest})=>rest)}))}
}

for (const side of [0,1]) for (const count of [1,2,3,4,5]) test('same model hits and one opportunity per real recipient, side '+side+' starting Missile count '+count,()=>{
  const f=input({side,count}), enabled=run(f),disabled=run(f,false)
  assert.deepEqual(withoutNotes(enabled),disabled)
  const ord=new Map(),types=new Set()
  for (const e of enabled.trace) {
    const own=e.heroId===HERO&&e.side===side&&[BASIC,TACTIC].includes(e.skillId)
    for (const h of e.hits) {
      if(!own||h.slot<1||h.slot>5||h.hpAfter<=0||h.damage<=h.absorbed){assert.equal(h.swiftBurnCandidate,undefined);continue}
      const n=(ord.get(h.slot)??0)+1;ord.set(h.slot,n);types.add(e.skillId)
      assert.deepEqual(h.swiftBurnCandidate,{markerId:501520,requestedStacks:1,nominalDurationMs:10000,
        openingSquadStackLimit:count,candidateOrdinalForThisTarget:n})
    }
    if(own&&e.skillId===TACTIC)assert.equal(new Set(e.hits.map(h=>h.slot)).size,3)
  }
  assert.deepEqual([...types].sort(),[BASIC,TACTIC]);assert.ok(ord.size>1)
  assert.ok([...ord.values()].some(n=>n>1))
  assert.ok(enabled.trace.some(e=>e.skillId===SHOT&&e.hits.length&&!e.hits[0].swiftBurnCandidate))
})
for (const ew of [10,20,29,30])test('eligible stage '+ew+' runs without a new timer or HP change',()=>{
  const f=input({ew});assert.ok(candidates(run(f)).length>10);assert.deepEqual(withoutNotes(run(f)),run(f,false))
})
for (const kind of ['four-star','duel','no-proof','contradiction','missing-parent'])test('no private parent receipt: '+kind,()=>{
  const f=input({kind});assert.deepEqual(run(f),run(f,false));assert.equal(candidates(run(f)).length,0)
})
test('no child, buffs off, disabled option, unknown engine, V4, or trace off does not emit receipts',()=>{
  for (const opts of [{trace:false},{engineVersion:'v4'},{engineVersion:'future'},{offlineSwiftBurnTrace:'true'}]) {
    const f=input();assert.equal(candidates(run(f,true,2,model,opts)).length,0)
  }
  const f=input({kind:'no-child',ew:10});assert.deepEqual(run(f),run(f,false))
  const off={...model,buffs:0};assert.deepEqual(run(input(),true,1,off),run(input(),false,1,off))
})
test('no survivor: no application and no retargeting',()=>{
  const f=input({attack:1e11});const a=run(f), b=run(f,false)
  assert.ok(a.trace.some(e=>e.hits.some(h=>h.hpAfter===0)))
  assert.equal(candidates(a).length,0);assert.deepEqual(a,b)
})
test('one retained fight, never an across-batch count; async and sync retain same result',async()=>{
  const f=input({count:1}),single=run(f),many=run(f,true,12)
  assert.deepEqual(single.trace,many.trace);assert.ok(candidates(many).some(x=>x.h.swiftBurnCandidate.candidateOrdinalForThisTarget>1))
  assert.deepEqual(await simulate4AsyncWithEngine(...f.p,model,12,{engineVersion:'v4.1',openedReports:[f.r,f.r],
    trace:true,offlineSwiftBurnTrace:true},{pause:async()=>{}}),many)
})
test('observer reads existing hit packet only, never conflates an opportunity with effective stacks or a consumed stack',()=>{
  const {p,r,side}=input(),teams=p.map(lineUp4), u=teams[side][2], idx=u.skills.findIndex(s=>s.id===TACTIC)
  assert.equal(swiftBurnTrace(teams,[5,5]),null)
  assert.ok(linkSwiftPursuit(p[side],r,teams[side],()=>teams,side)?.parentScheduled)
  const observe=swiftBurnTrace(teams,[5,5]);assert.ok(observe)
  const hit=(slot,damage,absorbed,hpAfter)=>({slot,damage,absorbed,hpAfter})
  const h=[hit(1,100,100,999),hit(2,100,0,0),hit(3,100,60,999),hit(3,100,60,999),
    hit(4,NaN,0,999), hit(5,100,-1,999),hit(6,100,0,999),hit(7,100,0,999)]
  observe(side,u,idx,u.skills[idx],h);assert.deepEqual(h.flatMap((x,k)=>x.swiftBurnCandidate?[k]:[]),[2])
  assert.equal(h[2].swiftBurnCandidate.candidateOrdinalForThisTarget,1)
  assert.equal('activeStacks' in h[2].swiftBurnCandidate,false)
  const before=structuredClone(h[0]);observe(side,u,idx,{...u.skills[idx]},[h[0]]);assert.deepEqual(h[0],before)
  assert.equal(swiftBurnTrace([teams[0].slice(0,4),teams[1]],[4,5]),null)
})
test('two simultaneously qualifying Swifts keep independent opponent-slot ledgers and caps',()=>{
  const a=input({side:0,count:1}), b=input({side:1,count:5})
  const pair=[a.p[0],b.p[1]], rr=[a.r,b.r]
  const go=offlineSwiftBurnTrace=>simulate4WithEngine(...pair,model,1,{engineVersion:'v4.1',trace:true,
    openedReports:rr,offlineSwiftBurnTrace})
  const full=go(true);assert.deepEqual(withoutNotes(full),go(false))
  const counts=[new Map(),new Map()]
  for (const {e,h} of candidates(full)) {
    const n=(counts[e.side].get(h.slot)??0)+1;counts[e.side].set(h.slot,n)
    assert.equal(h.swiftBurnCandidate.candidateOrdinalForThisTarget,n)
    assert.equal(h.swiftBurnCandidate.openingSquadStackLimit,e.side?5:1)
  }
  assert.ok(counts.every(m=>m.size>=3))
})
test('unverified or duplicate start roster is not used as a troop-dependent cap',()=>{
  for (const kind of ['unknown','duplicate','missing']) {
    const f=input(),p=f.p[f.side]
    if (kind==='unknown')p.heroes[0].id=99999999
    else if (kind==='duplicate')p.heroes[0].id=p.heroes[1].id
    else p.heroes[0].hp=0
    const a=run(f);assert.deepEqual(a,run(f,false));assert.equal(candidates(a).length,0)
  }
})
