import test from 'node:test'
import assert from 'node:assert/strict'
import { builtinModel4, lineUp4 } from '../src/sim4.js'
import { simulate4WithEngine } from '../src/sim41.js'
import { simulate4 as nativeAlpha } from '../src/sim41-core.js'
import { applyV41LuciusTeamMarkerWindows } from '../src/sim41-lucius-team-window.js'
import { skillOf } from '../src/skillmodel.js'
import { targetRules } from '../src/targetrules.js'

const expected = new Map([
  [501755,{owner:50017,count:1,weights:[825,713,14,52,40,0],rule:null}],
  [501765,{owner:50017,count:6,weights:[135,135,141,143,144,83],rule:null}],
  [502705,{owner:50027,count:1,weights:[71,838,31,14,13,43],rule:'left 3 -> 1, right 2 -> 2'}],
  [502715,{owner:50027,count:6,weights:[82,86,87,82,88,49],rule:null}],
  [501845,{owner:50018,count:1,weights:[501,415,38,54,24,595],rule:null}],
  [501855,{owner:50018,count:3,weights:[6,13,134,135,140,1],rule:null}]
])
const regular=[50006,50009,50007,50021,50008]
const baseline={...builtinModel4,buffs:0,shields:0,cap:20,scale:0,defScale:0,counter:0,spread:.17}
const hp=1_000_000_000
const slotList=[1,2,3,4,5,6]
const seedList=Array.from({length:128},(_,i)=>Math.imul(i+1,0x9e3779b1)>>>0)
const effect=(effectId,value)=>({effectId,value})
const syntheticDefence=[[50017,70000],[76058,.30],[76059,.65],[76057,.3],[76150,.15]].map(([id,value])=>effect(id,value))
const hero=(id,skills=[],fields={})=>({id,hp,soldiers:100,gear:[],weapon:0,
  effects:[effect(50015,150000),effect(75650,0),effect(50011,.22),effect(50012,1.8)],
  skills:skills.map((skillId,k)=>({skillId,slot:k+1,skillLv:33})),...fields})

function pair({swap=false,gorilla=true,sarahSlot=5,isolated=null,shield=false,armor=false,reverse=false}={}) {
  const order=swap?[0,2,1,3,4]:[0,1,2,3,4], power=60_000_000
  const defenders={power,heroes:order.map(k=>{
    const id=regular[k]
    const h=hero(id,id===50021&&shield?[502155]:[],{weapon:id===50021&&shield?20:0})
    if(armor) h.effects.push(...(id===50009?syntheticDefence:[effect(50017,6000+k*3000)]))
    return h
  }),...(gorilla?{gorilla:{id:1000000,hp,soldiers:100}}:{})}
  const sarah=hero(50027,isolated===502705?[502705]:isolated!==null?[]:[502705,502715])
  const attackers={power,heroes:[hero(50021),hero(50019),
    hero(50018,isolated!==null?[]:[501845,501855]),hero(50017,isolated!==null?[]:[501755,501765]),sarah]}
  ;[attackers.heroes[4],attackers.heroes[sarahSlot-1]]=[attackers.heroes[sarahSlot-1],sarah]
  return reverse?[attackers,defenders]:[defenders,attackers]
}

function trace(input,seed,settings={},engineVersion='v4.1') {
  return simulate4WithEngine(...input,{...baseline,...settings,seed},1,{engineVersion,trace:true}).trace
}
const targeting=(events,from)=>events.filter(e=>e.side===from).map(e=>[e.t,e.heroId,e.skillId,e.hits.map(h=>h.slot)])
const shots=(events,from,id)=>events.filter(e=>e.side===from&&e.skillId===id)
const gross=(events,from)=>events.filter(e=>e.side===from).flatMap(e=>e.hits.map(h=>h.damage))
const maxError=(a,b)=>Math.max(...a.map((v,i)=>Math.abs(v-b[i])))
function inclusions(weights,n) {
  const p=Array(6).fill(0)
  function visit(available,picked,mass) {
    if(!available.length || picked.length===n){
      for(const i of picked) p[i]+=mass
      return
    }
    const total=available.reduce((s,i)=>s+weights[i],0)
    for(const i of available) visit(available.filter(j=>j!==i),[...picked,i],mass*weights[i]/total)
  }
  visit(weights.map((w,i)=>w>0?i:null).filter(i=>i!==null),[],1)
  return p
}

test('the exact six compiled admission rows use known slot classes, original counts and rule threshold',()=>{
  const units=lineUp4(pair()[1])
  for(const [id,p] of expected){
    const trained=skillOf(id),sk=units.find(h=>h.id===p.owner).skills.find(s=>s.id===id)
    assert.deepEqual(trained.heroes,[p.owner]); assert.equal(sk.enemyCount,p.count)
    assert.deepEqual([...slotList.slice(0,5).map(slot=>sk.slots[slot]),sk.gorilla],p.weights)
    assert.equal(sk.rule,p.rule?targetRules[p.rule]:null)
    assert.ok(Object.keys(trained.enemySlots).every(s=>[...slotList.slice(0,5).map(String),'gorilla'].includes(s)))
  }
  assert.deepEqual(skillOf(502705).targetRule,{name:'left 3 -> 1, right 2 -> 2',accuracy:.931,n:967})
  assert.equal(skillOf(502715).enemyTargets[0],114)
  assert.equal(skillOf(502715).enemyTargets[6],47)
})

test('fixed native seeds: compiled weights follow the slot, not Kimberly or Williams; full six-target tactics are neutral',t=>{
  for(const reverse of [false,true]){
    const a=pair({reverse}), swapped=pair({reverse,swap:true}), from=reverse?0:1
    const sums=new Map([...expected.keys()].map(id=>[id,{casts:0,hits:Array(6).fill(0)}]))
    for(const seed of seedList){
      const x=trace(a,seed),y=trace(swapped,seed)
      assert.deepEqual(targeting(x,from),targeting(y,from))
      assert.ok(x.every(e=>e.hp[1-from].slice(0,6).every(h=>h>0)))
      for(const e of x.filter(e=>e.side===from&&expected.has(e.skillId))){
        const row=sums.get(e.skillId); row.casts++
        assert.equal(e.hits.length,expected.get(e.skillId).count)
        assert.equal(new Set(e.hits.map(h=>h.slot)).size,e.hits.length)
        for(const h of e.hits) row.hits[h.slot-1]++
      }
    }
    for(const [id,row] of sums){
      const measured=row.hits.map(n=>n/row.casts), predicted=inclusions(expected.get(id).weights,expected.get(id).count)
      assert.ok(maxError(measured,predicted)<.035,JSON.stringify({id,measured,predicted}))
      if(id===501765||id===502715) assert.deepEqual(measured,[1,1,1,1,1,1])
      if(!reverse) t.diagnostic(JSON.stringify({id,casts:row.casts,slot2:[measured[1],predicted[1]],slot3:[measured[2],predicted[2]]}))
    }
  }
})

test('Sarah lane is deterministic only without a live Gorilla, also test the five-hero AoE cap',()=>{
  for(const seed of seedList.slice(0,12)){
    const right=trace(pair({gorilla:false,sarahSlot:5,isolated:502705}),seed)
    const left=trace(pair({gorilla:false,sarahSlot:3,isolated:502705}),seed)
    assert.ok(shots(right,1,502705).every(e=>e.hits[0].slot===2))
    assert.ok(shots(left,1,502705).every(e=>e.hits[0].slot===1))
    const rightWith=shots(trace(pair({sarahSlot:5,isolated:502705}),seed),1,502705).map(e=>e.hits[0].slot)
    const leftWith=shots(trace(pair({sarahSlot:3,isolated:502705}),seed),1,502705).map(e=>e.hits[0].slot)
    assert.deepEqual(rightWith,leftWith)
    for(const e of trace(pair({gorilla:false}),seed).filter(e=>e.skillId===501765||e.skillId===502715)){
      assert.deepEqual(e.hits.map(h=>h.slot).sort((a,b)=>a-b),[1,2,3,4,5])
    }
  }
})

test('static DEF/resistance and independent shields change gross/debit, not this living-target tape',()=>{
  let learnedShieldUsed=false
  for(const swap of [false,true]) for(const seed of [1397,2137,3929,7907]){
    const plain=trace(pair({swap}),seed)
    const armor=trace(pair({swap,armor:true}),seed,{defScale:30000,scale:1})
    assert.deepEqual(targeting(armor,1),targeting(plain,1))
    assert.notDeepEqual(gross(armor,1),gross(plain,1))
    assert.deepEqual(targeting(plain,1),targeting(trace(pair({swap}),seed,{},'v4'),1))
    const shield=pair({swap,shield:true})
    const off=trace(shield,seed,{shields:0}), on=trace(shield,seed,{shields:1})
    assert.deepEqual(targeting(off,1),targeting(on,1))
    assert.deepEqual(gross(off,1),gross(on,1))
    learnedShieldUsed ||= on.some(e=>e.side===1&&e.hits.some(h=>h.absorbed>0))
  }
  assert.ok(learnedShieldUsed)
})

test('an existing live mitigation write changes gross without changing a positional draw when its magnitude alone changes',()=>{
  let changed=0
  for(const seed of [1397,2137,3929,7907]){
    const input=pair({shield:true}), lineups=input.map(lineUp4)
    const raw=input[0].heroes[3], u=lineups[0][3]
    const existing=applyV41LuciusTeamMarkerWindows(raw,u)
    // The fitted team markers are already the nominal 8000 ms, so the rule rewrites nothing.
    assert.equal(existing.applied,null)
    assert.equal(existing.reason,'lucius-team-window-already-exact')
    assert.equal(existing.unit,u)
    lineups[0][3]=existing.unit
    const skill=existing.unit.skills.find(s=>s.id===502155)
    const mark=skill.buffs.find(m=>m.id===502115)
    assert.equal(mark.effects.get(76052),.2287)
    const go=()=>nativeAlpha(...input,{...baseline,buffs:1,seed},1,{trace:true,demoLineups:lineups}).trace
    const written=go()
    mark.effects=new Map([[76052,0]]) // Same draw, pool depletion, marker and timing.
    const neutralised=go()
    assert.deepEqual(targeting(written,1),targeting(neutralised,1))
    changed+=gross(written,1).filter((x,i)=>x!==gross(neutralised,1)[i]).length
  }
  assert.ok(changed>0)
})
