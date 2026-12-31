import assert from 'node:assert/strict'
import test from 'node:test'
import { builtinModel4, lineUp4, loadoutOf } from '../src/sim4.js'
import { simulate4, simulate4Async } from '../src/sim41-core.js'
import { simulate4WithEngine } from '../src/sim41.js'

const MARSHALL=50008, KIMBERLY=50009, TACTIC=500855, RESET=500861, EW_CHILD=500862
const TEAM_ATTACK=500815, TEAM_CRIT=5008105, EW_ATTACK=500832, EW_CRIT=5008320
const ATK=50015, BASE_CRIT=50011, CRIT_MULTIPLIER=50012, CRIT_TAKEN=50153
const KW_AUTO=500945
const carry=[
  [TACTIC,40,2],[500830,1,4],[EW_CHILD,1,6],[500845,40,1],
  [RESET,1,7],[500860,1,5],[500825,40,3]
].map(([skillId,skillLv,slot])=>({skillId,skillLv,slot}))

const ordinary=(id,attack=100000,crit=.26,enemyResist=0) => ({
  id, hp:500000000, soldiers:500, gear:[], skills:[],
  effects:[{effectId:ATK,value:attack},{effectId:BASE_CRIT,value:crit},
    {effectId:CRIT_MULTIPLIER,value:2.1},{effectId:CRIT_TAKEN,value:enemyResist}]
})
const marshall = () => ({...ordinary(MARSHALL), weapon:30, skills:carry})
function focus(compiled,id) {
  const skill=compiled.find(s=>s.id===id)
  assert(skill,'the exact reported skill must be compiled')
  return skill
}
const markers = new Set([TEAM_ATTACK,TEAM_CRIT,EW_ATTACK,EW_CRIT])

function dryRun(params={}) {
  const { seed=1397, baseCrit=.26, enemyResist=0, markerOverrides={}, durationOverrides={}, recipientHp=500000000, enabled=true, firstTeamCastOnly=false }=params
  const tank={heroes:[marshall(),
    {...ordinary(KIMBERLY,145000,baseCrit),hp:recipientHp,weapon:30,skills:[{skillId:KW_AUTO,skillLv:40,slot:1}]},
    ...[50006,50007,50021].map(x=>ordinary(x))],power:63360000}
  const air={heroes:[50021,50019,50018,50017,50027].map(x=>ordinary(x,100000,.26,enemyResist)),power:53830000}
  const sides=[tank,air], ready=sides.map(lineUp4), reads=new Map()
  class WitnessedEffects extends Map {
    constructor(id, entries){super(entries);this.id=id}
    [Symbol.iterator](){
      reads.set(this.id,(reads.get(this.id)??0)+1)
      return super[Symbol.iterator]()
    }
  }
  if(enabled) ready[0][0].skills = ready[0][0].skills.map(s=>s.id!==TACTIC&&s.id!==EW_CHILD?s:{
    ...s,every:firstTeamCastOnly&&s.id===TACTIC?Infinity:s.every,buffs:s.buffs.map(b=>{
      if(!markers.has(b.id))return b
      // Synthetic receiver pinning only. Preserve the marker dispatch, value
      // keys, exact compiler clock, RNG draw, and the rest of the combat code.
      const effects=new WitnessedEffects(b.id,[...b.effects].map(([k,v])=>[k,markerOverrides[b.id]??v]))
      return {...b,count:1,slots:new Map([[2,1]]),selfWeight:0,effects,every:durationOverrides[b.id]??b.every}
    })
  })
  const model={...builtinModel4,seed,cap:30,spread:0,shields:0,scale:0}
  const opts={trace:true,...(enabled?{demoLineups:ready}:{})}
  const pack = result => ({
    observedMarkerReads:Object.fromEntries(reads),
    skills:result.trace.filter(x=>x.heroId===MARSHALL&&[TACTIC,RESET,EW_CHILD].includes(x.skillId))
      .map(x=>({skillId:x.skillId,time:x.t,positive:x.hits.length})),
    ally:result.trace.filter(x=>x.heroId===KIMBERLY&&x.skillId===KW_AUTO)
      .map(x=>({t:x.t,h:x.hits.map(y=>({target:y.slot,gross:y.damage,crit:y.crit}))}))
  })
  return {run:()=>pack(simulate4(...sides,model,1,opts)),
    runAsync:async()=>pack(await simulate4Async(...sides,model,1,opts,{pause:async()=>{}})),
    defaultRun:engineVersion=>pack(simulate4WithEngine(...sides,model,1,{trace:true,engineVersion}))}
}

const crits = (r,lo,hi) => r.ally.filter(x=>lo<=x.t&&x.t<hi)
  .reduce((n,x)=>n+x.h.filter(h=>h.crit).length,0)
const gross = (r,t) => r.ally.find(x=>x.t===t)?.h[0]?.gross
const readCount=(r,id)=>r.observedMarkerReads[id]

test('the exact EW30 carry compiles team crit, EW child crit, and no direct support payout',()=>{
  const roster=loadoutOf(marshall())
  for(const [id,attack,crit,period] of [[TACTIC,TEAM_ATTACK,TEAM_CRIT,8000],[EW_CHILD,EW_ATTACK,EW_CRIT,3000]]){
    const row=focus(roster,id)
    assert.equal(row.ratio,0)
    assert.equal(row.enemyCount,0)
    assert.equal(row.buffs.some(x=>x.id===attack&&x.effects.get(75151)>0),true)
    const b=row.buffs.find(x=>x.id===crit)
    assert.deepEqual([...b.effects],[[BASE_CRIT,.1]])
    assert.equal(b.onEnemy,false)
    assert.equal(b.every,period)
  }
  assert.equal(focus(roster,RESET).ratio,0)
  assert.deepEqual(focus(roster,RESET).buffs,[])
})

test('the exact three tank carries have one measured direct offensive schedule each',()=>{
  const squads=[
    [50006,30,500645,[[500663,1,6],[500630,1,4],[500662,1,5],[500645,40,1],[500625,40,3],[500655,40,2],[500664,1,7]]],
    [50007,20,500745,[[500725,33,3],[500755,33,2],[500780,1,5],[500730,1,4],[500745,31,1],[500760,1,6]]],
    [50008,30,500845,carry.map(s=>[s.skillId,s.skillLv,s.slot])]
  ]
  for(const [id,weapon,positive,carry] of squads){
    const schedule=loadoutOf({id,weapon,skills:carry.map(([skillId,skillLv,slot])=>({skillId,skillLv,slot}))})
    assert.deepEqual(schedule.filter(s=>s.ratio>0).map(s=>s.id),[positive])
  }
})

test('keeping fixed seeds/recipients and setting the two crit writes to zero changes no hit',()=>{
  for(let seed=1397;seed<1437;seed++){
    const run=dryRun({seed}).run()
    assert(run.skills.every(s=>s.positive===0))
    assert(readCount(run,TEAM_CRIT)>0)
    assert(readCount(run,EW_CRIT)>0)
    // Each named marker remains present and iterates through the native
    // caster's live-state reader, even though its crit value never matters.
    for(const id of [TEAM_CRIT,EW_CRIT]){
      const arm=dryRun({seed,markerOverrides:{[id]:0}}).run()
      assert.deepEqual(arm,run)
    }
    const both=dryRun({seed,markerOverrides:{[TEAM_CRIT]:0,[EW_CRIT]:0}}).run()
    assert.deepEqual(both,run)
  }
})

test('the same pipeline consumes each 75151 sibling, opening 50011 and target resistance',t=>{
  const f={baseCrit:0}
  const off=dryRun({...f,markerOverrides:{[TEAM_ATTACK]:0,[EW_ATTACK]:0}}).run()
  const team=dryRun({...f,markerOverrides:{[EW_ATTACK]:0}}).run()
  const ew=dryRun({...f,markerOverrides:{[TEAM_ATTACK]:0}}).run()
  const same=(lhs,rhs,t)=>assert.equal(gross(lhs,t),gross(rhs,t),String(t))
  same(team,off,7750); same(ew,off,24800)
  assert(gross(team,9300)>gross(off,9300),'the attack sibling must be consumed after Full Assault')
  assert(gross(ew,26350)>gross(off,26350),'the EW child attack sibling is consumed even when its crit sibling is inert')
  assert(gross(ew,27900)>gross(off,27900),'the synthetic audit observes the fitted 3000 ms window')
  let baseCrits=0,raisedCrits=0,resistedCrits=0
  for(let seed=4461;seed<4525;seed++){
    const a=dryRun({baseCrit:.26,seed}).run()
    const b=dryRun({baseCrit:.36,seed}).run()
    const c=dryRun({baseCrit:.36,enemyResist:.5,seed}).run()
    baseCrits+=crits(a,8474,25350)
    raisedCrits+=crits(b,8474,25350)
    resistedCrits+=crits(c,8474,25350)
  }
  assert(raisedCrits>baseCrits)
  assert.equal(resistedCrits,0)
  t.diagnostic('Synthetic crit hits over 64 fixed seeds: opening .26 → '+baseCrits+', opening .36 → '+raisedCrits+', added target resistance 0.5 → '+resistedCrits)
})

test('the fitted EW crit expiry is already 3000; a longer attack-sibling override is the control that moves damage',()=>{
  let originalReads=0, sameReads=0
  for(let seed=1397;seed<1437;seed++){
    const current=dryRun({seed}).run()
    const same=dryRun({seed,durationOverrides:{[EW_CRIT]:3000}}).run()
    originalReads+=readCount(current,EW_CRIT)
    sameReads+=readCount(same,EW_CRIT)
    // The fitted EW crit lifetime is 3000 ms, so the override is a no-op.
    assert.deepEqual(same,current)
  }
  assert(originalReads>0 && sameReads===originalReads)
  // The fitted EW attack marker is 3000 ms too (25350 → 28350). A deliberately long override on
  // that separate marker is the control: it changes damage only once the fitted one has expired.
  const isolated={baseCrit:0,markerOverrides:{[TEAM_ATTACK]:0}}
  const unedited=dryRun(isolated).run()
  const sameDuration=dryRun({...isolated,durationOverrides:{[EW_ATTACK]:3000}}).run()
  assert.deepEqual(sameDuration,unedited)
  const longAttack=dryRun({...isolated,durationOverrides:{[EW_ATTACK]:30000}}).run()
  assert.equal(gross(unedited,27900),gross(longAttack,27900))
  assert(gross(longAttack,29450)>gross(unedited,29450))
  // In the default overlap, a live +.10 EW marker masks the stronger +.1755 team marker
  // already written under the same effect ID; the fitted marker has expired by 29450 and
  // reveals it, a long override keeps it masked.
  const overlap=dryRun({baseCrit:0}).run()
  const longOverlap=dryRun({baseCrit:0,durationOverrides:{[EW_ATTACK]:30000}}).run()
  assert(gross(overlap,29450)>gross(longOverlap,29450))
  const ineligible=dryRun({recipientHp:0}).run()
  assert.deepEqual(ineligible.ally,[])
  assert.deepEqual(ineligible.observedMarkerReads,{})
  assert(ineligible.skills.some(s=>s.skillId===EW_CHILD),'scheduled child alone does not grant to a dead fixture recipient')
})

test('same-marker refresh and different-marker overlap do not justify adding two live rates',()=>{
  const f={baseCrit:0}
  const none=dryRun({...f,markerOverrides:{[TEAM_ATTACK]:0,[EW_ATTACK]:0}}).run()
  const team=dryRun({...f,markerOverrides:{[EW_ATTACK]:0}}).run()
  const ew=dryRun({...f,markerOverrides:{[TEAM_ATTACK]:0}}).run()
  const both=dryRun(f).run()
  // Keep the EW write present but assign it zero; in the stock map that
  // still overwrites the team property after 25,350 ms. Check separately
  // that an actual fresh team refresh at 25,422 ms does not reorder IDs.
  assert.equal(gross(team,26350),gross(none,26350))
  assert.equal(gross(both,26350),gross(ew,26350))
  assert(gross(team,9300)>gross(none,9300))
  assert.equal(gross(team,18600),gross(team,9300))
  // Opening chance already uses final raw 50011 once and clamps its value.
  const h=ordinary(KIMBERLY,100000,1.2)
  assert.equal(lineUp4({heroes:[h]})[0].critRate,1)
  assert.equal(lineUp4({heroes:[ordinary(KIMBERLY,100000,.36)]})[0].critRate,.36)
})

test('a disabled probe is the unmodified V4.1 core and async traces agree on the focused witness',async()=>{
  for(const enabled of [false,true]){
    const f=dryRun({enabled})
    const sync=f.run()
    // Marker iteration carries out-of-band counters only; a new fixture per
    // comparison is needed to avoid retaining old sets of reads.
    assert.deepEqual(await dryRun({enabled}).runAsync(),sync)
    if(!enabled) for(const version of ['v4','v4.1']) assert.deepEqual(dryRun({enabled}).defaultRun(version),sync)
  }
})

test('Full Assault team crit clock changes live marker duty but not the native hit tape',()=>{
  // Pin only the first cast: the fixture's ally attacks miss the short gaps
  // between natural regrants, so the repeating case has no expiry witness.
  const firstTeamCastOnly=true
  let originalReads=0, longReads=0
  for(let seed=1397;seed<1437;seed++){
    const current=dryRun({seed,firstTeamCastOnly}).run()
    // The fitted team crit lifetime is already 8000 ms; a longer override is the control that
    // keeps the marker live longer and is read more often.
    const longer=dryRun({seed,firstTeamCastOnly,durationOverrides:{[TEAM_CRIT]:30000}}).run()
    originalReads+=readCount(current,TEAM_CRIT)
    longReads+=readCount(longer,TEAM_CRIT)
    assert.deepEqual(longer.skills,current.skills)
    assert.deepEqual(longer.ally,current.ally)
    assert.deepEqual({...longer.observedMarkerReads,[TEAM_CRIT]:readCount(current,TEAM_CRIT)},current.observedMarkerReads)
  }
  assert(originalReads>0 && longReads>originalReads)
  const current=dryRun({baseCrit:0,firstTeamCastOnly}).run()
  const wrongSibling=dryRun({baseCrit:0,firstTeamCastOnly,durationOverrides:{[TEAM_ATTACK]:30000}}).run()
  assert.notDeepEqual(wrongSibling.ally,current.ally,'the attack sibling must remain a separate control')
})
