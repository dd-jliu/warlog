import test from 'node:test'
import assert from 'node:assert/strict'
import {builtinModel4,lineUp4} from '../src/sim4.js'
import {simulate4 as native} from '../src/sim41-core.js'
import {applyV41ScarlettShieldWindow} from '../src/sim41-scarlett-shield-window.js'
import {probeFlameBarrier} from '../scripts/probe-v41-scarlett-flame-barrier.mjs'

const issue=9090, hp=1e9
const flags={...builtinModel4,buffs:1,shields:1,cap:13,spread:0,scale:0,counter:0,defScale:0}
const otherSlots=[1,2,3,4,5]
const roots=[50006,50007,50008,50009,50022]
const enemy=[50016,50017,50019,50021,50010]
function fixture({side=0,caster=1,ally=4,adjacent=[ally],deplete,tie=false}={}) {
  const h=(id,slot,home)=>({id,hp,soldiers:100,gear:[],effects:[{effectId:50015,value:10_000}],
    skills:[],unitType:1,originalSlot:slot,originalInstance:(home?100:200)+slot})
  const home={summons:[],heroes:roots.map((x,i)=>h(x,i+1,true))}
  const foil={summons:[],heroes:enemy.map((x,i)=>h(x,i+1,false))}
  const owner=home.heroes[caster-1]
  Object.assign(owner,{id:50026,star:5,skills:[{skillId:502615,skillLv:30,slot:2,pvpEffectId:5026150}]})
  foil.heroes[0].skills=[{skillId:501645,skillLv:30,slot:1}]
  const pair=side===0?[home,foil]:[foil,home], lineups=pair.map(lineUp4)
  const start=lineups[side][caster-1], alpha=applyV41ScarlettShieldWindow(owner,start)
  // The fitted shield already carries the 9000 ms window.
  assert.equal(alpha.applied,null)
  assert.equal(alpha.reason,'scarlett-shield-window-already-exact')
  assert.equal(alpha.unit,start)
  lineups[side][caster-1]=alpha.unit
  const hitter=lineups[1-side][0], basic=hitter.skills[0]
  const hit=(slot,at,ratio)=>({...basic,id:501645,at,every:Infinity,ratio,rule:null,enemyCount:1,
    slots:{[slot]:1},gorilla:0,state:{dealt:1,taken:1,staticDealt:1,countered:0}})
  hitter.skills=otherSlots.map((slot,i)=>hit(slot,10_000+i,100))
  if(deplete) hitter.skills.push(hit(deplete,9080,100_000_000))
  if(tie) hitter.skills.push(hit(5,issue,0))
  const layout={kind:'authored-complete-adjacency',side,at:issue,effectId:5026150,
    casterInstance:owner.originalInstance,members:home.heroes.map(p=>({slot:p.originalSlot,heroId:p.id,
      instance:p.originalInstance,adjacent:adjacent.includes(p.originalSlot)}))}
  return {pair,lineups,home,owner,layout,side,caster,ally}
}
const baseline=(f,m)=>native(...f.pair,m,1,{trace:true,demoLineups:f.lineups})
const trial=(f,shadow=true,{seed=1397,model={},fixtureOptions={}}={})=>probeFlameBarrier(...f.pair,
  {...flags,seed,...model},f.lineups,{mode:8,layouts:[f.layout],shadow,...fixtureOptions})
const targets=c=>c.shield.map(x=>x.slot)
const reduction=(c,id)=>c.reduction.find(x=>x.marker===id)
const hitRows=r=>r.trace.flatMap(e=>e.hits.map(h=>({t:e.t,...h})))

test('native parity and exact shared live original, with the same draw count and unchanged surviving shield share',async()=>{
  let different=0
  for(const [caster,ally] of [[1,4],[4,2],[5,3]]) for(const side of [0,1]) for(const seed of [1397,2137,3929,7907]) {
    const f=fixture({caster,ally,side}), control=await trial(f,false,{seed}), shadow=await trial(f,true,{seed})
    assert.deepEqual(control.result,baseline(f,{...flags,seed}))
    const [old]=control.casts, [test]=shadow.casts
    assert.equal(control.casts.length,1); assert.equal(shadow.casts.length,1)
    assert.equal(test.reason,'exact-live-original-co-recipient'); assert.equal(test.sourceSlot,ally)
    assert.deepEqual([old.at,old.drawsBefore,old.drawsUsed],[test.at,test.drawsBefore,test.drawsUsed])
    assert.equal(test.drawsUsed,2)
    assert.deepEqual(targets(old),[2,3,4,5]); assert.deepEqual(targets(test),[ally]); different++
    assert.deepEqual(test.shield,[old.shield.find(s=>s.slot===ally)])
    assert.deepEqual(reduction(test,502615),reduction(old,502615)); assert.equal(reduction(test,502615).slot,caster)
    const m=reduction(test,502635)
    assert.equal(m.slot,ally); assert.equal(m.stat,0.3); assert.equal(m.every,9090)
    assert.equal(test.shield[0].every,9000)
    const oldHits=hitRows(control.result), newHits=hitRows(shadow.result)
    assert.deepEqual(oldHits.map(({t,slot,crit})=>[t,slot,crit]),newHits.map(({t,slot,crit})=>[t,slot,crit]))
    assert.equal(oldHits.find(h=>h.slot===ally).absorbed,newHits.find(h=>h.slot===ally).absorbed)
    assert.ok(newHits.every(h=>h.slot===ally||h.absorbed===0))
  }
  assert.equal(different,24)
})

test('all uncertainty controls preserve full native output instead of inventing a target or redistribution',async()=>{
  const cases=[
    [fixture(),f=>{f.layout.at++},'layout-unverified'],
    [fixture(),f=>{f.layout.members[1].adjacent=null},'layout-identity-unverified'],
    [fixture(),f=>{f.layout.members[3].instance=999},'layout-identity-unverified'],
    [fixture(),f=>{f.layout.members[3].heroId=999},'layout-identity-unverified'],
    [fixture(),f=>{f.owner.skills[0].pvpEffectId=5026140},'exact-gold-carry-unverified'],
    [fixture(),f=>{f.owner.skills.push({...f.owner.skills[0],slot:3})},'exact-gold-carry-unverified'],
    [fixture(),f=>{f.home.heroes[0].originalSlot=2},'original-identity-unverified'],
    [fixture(),f=>{f.home.heroes[1].unitType=3},'original-identity-unverified'],
    [fixture(),f=>{f.home.summons.push({id:450019})},'support-or-summon-unverified'],
    [fixture(),f=>{f.home.gorilla={id:1100000,hp,soldiers:100}},'support-or-summon-unverified'],
    [fixture(),f=>{f.home.heroes.pop()},'original-lineup-incomplete'],
    [fixture({adjacent:[3,4]}),()=>{},'adjacency-ambiguous'],
    [fixture({adjacent:[]}),()=>{},'no-attested-adjacent-ally'],
    [fixture({adjacent:[1]}),()=>{},'layout-identity-unverified'],
    [fixture({caster:4,ally:1}),()=>{},'native-shield-share-missing',1],
    [fixture({ally:4,deplete:4}),()=>{},'adjacent-original-depleted',4],
    [fixture({adjacent:[3,4],deplete:4}),()=>{},'adjacency-ambiguous'],
    [fixture({tie:true}),()=>{},'same-clock-tie'],
    [fixture(),()=>{},'ordinary-pvp-unverified',null,{fixtureOptions:{mode:24}}],
    [fixture(),()=>{},'one-path-disabled',null,{model:{buffs:0}}],
    [fixture(),()=>{},'one-path-disabled',null,{model:{shields:0}}],
    [fixture(),f=>{f.lineups[0][0].skills[0].shield.every=27444},'native-flame-barrier-shape-unverified'],
    [fixture(),()=>{},'layout-unverified',null,{fixtureOptions:{layouts:[]}}]
  ]
  for(const [f,configure,reason,knownSlot=null,opts={}] of cases) {
    configure(f)
    const control=await trial(f,false,opts), shadow=await trial(f,true,opts)
    assert.deepEqual(shadow.result,control.result,reason)
    assert.deepEqual(shadow.casts,control.casts,reason)
    assert.equal(shadow.casts.length,1,reason)
    assert.equal(shadow.casts[0].reason,reason)
    assert.equal(shadow.casts[0].sourceSlot,knownSlot,reason)
    assert.equal(shadow.casts[0].route,null,reason)
  }
})

test('either dispatch order at a shared millisecond is refused; the earlier unrelated action cannot disappear from the guard',async()=>{
  const seen=new Set()
  for(const seed of [1,37,177,1397,2137,3929,7907,71201,95505]) {
    const f=fixture({tie:true}), candidate=await trial(f,true,{seed})
    const order=candidate.result.trace.filter(x=>x.t===issue).map(x=>x.skillId)
    assert.equal(order.length,2)
    assert.equal(candidate.casts[0].reason,'same-clock-tie')
    seen.add(order[0])
  }
  assert.deepEqual([...seen].sort((a,b)=>a-b),[501645,502615])
})
