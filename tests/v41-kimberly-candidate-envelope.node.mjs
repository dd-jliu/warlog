import test from 'node:test'
import assert from 'node:assert/strict'
import { kimberlySource, kimberlyCandidateEnvelope, syntheticQuietCandidate }
  from '../scripts/audit-v41-kimberly-candidate-envelope.mjs'
// This data is intentionally used only for AFTER-generation scoring.
import { openingWitnesses } from '../scripts/audit-v41-kimberly-opening-packets.mjs'

const caster={ side:0, heroId:50009, unitType:1, slot:2, original:true, hp:5000 }
const release={ skillId:500955, effectId:5009550, skillLevel:40, weapon:30, issueAt:3690 }
const enemy=(slot,extra={})=>({side:1, unitType:1,slot,original:true,targetable:true,hp:5000,shield:0,...extra})
const roster=[
  enemy(1),enemy(2,{hp:0}),enemy(3,{shield:75}),enemy(4,{shield:null}),
  enemy(5,{original:false}),enemy(6,{unitType:4}),enemy(7,{unitType:2}),enemy(1,{side:0})
]
const context={mode:8,caster,release,roster}
const input={
  primary:{basis:'synthetic-choice',address:'1:hero:1'},
  window:{basis:'synthetic-flight-fixture',earliest:3813,latest:3993},
  next:{sideA:3994,sideB:4000,independent:null,expiry:4001}
}
const nullForecast = x => {
  for (const k of ['predictedImpactBounds','predictedPacketCount','predictedRecipient','predictedDamage'])
    assert.equal(x[k],null)
}

test('source retains both launch and visual clocks without treating any as an impact schedule',()=>{
  assert.equal(kimberlySource.enemyTargetEnum,0)
  assert.equal(kimberlySource.declaredPositionCount,1)
  assert.deepEqual(kimberlySource.projectileConfig,{nominalCasts:16,intervalMs:100,damageDelayMs:0,horizontalSpeed:20})
  assert.equal(kimberlySource.visuals.intervalMs,125)
  assert.equal(kimberlySource.visuals.flySpeed,10)
  assert.equal(kimberlySource.visuals.replayWaves,1)
  assert.deepEqual(kimberlySource.visuals.children,[500936,500944])
  assert.equal(kimberlySource.tooltip.randomEnemies,true)
  assert.equal(kimberlySource.tooltip.extraNominalRocketPerStack,1)
  assert.deepEqual(kimberlySource.tooltip.ew30FourStackDisclosure,{stacks:4,nearbyEnemyCount:3,percentOfRocket:5})
  const e=kimberlyCandidateEnvelope(context)
  assert.equal(e.admitted,true)
  nullForecast(e)
  assert.equal(syntheticQuietCandidate(context).reason,'no-independent-arrival-window')
})

test('generator sees typed originals and current HP/shield, but does not choose a receiver',()=>{
  const e=kimberlyCandidateEnvelope(context)
  assert.deepEqual(e.candidateAddresses,[
    {address:'1:gorilla:6',role:'gorilla',shield:'absent'},
    {address:'1:hero:1',role:'hero',shield:'absent'},
    {address:'1:hero:3',role:'hero',shield:'active'},
    {address:'1:hero:4',role:'hero',shield:'unknown'}
  ])
  assert.deepEqual(e.excluded,[{address:'1:hero:2',reason:'dead-at-issue'}])
  const swapped=kimberlyCandidateEnvelope({...context,caster:{...caster,side:1},roster:roster.map(x=>({...x,side:1-x.side}))})
  assert.deepEqual(swapped.candidateAddresses.map(x=>x.address),e.candidateAddresses.map(x=>x.address.replace(/^1:/,'0:')))
  const poisoned={...context,get observed(){throw Error('No outcome/recipient lookup permitted')},
    get reports(){throw Error('No report access permitted')},get futureImpact(){throw Error('No observed clock access allowed')}}
  assert.deepEqual(kimberlyCandidateEnvelope(poisoned),e)
  assert.deepEqual(syntheticQuietCandidate(poisoned,input),syntheticQuietCandidate(context,input))
})

test('source gate refuses other modes, owners, branches, missing EW, beyond-tier Lv and duplicate addresses',()=>{
  for (const x of [
    {...context,mode:null},{...context,mode:11},{...context,mode:24},
    {...context,caster:{...caster,heroId:50010}},{...context,caster:{...caster,hp:0}},
    {...context,release:{...release,skillId:500954,effectId:5009540}},
    {...context,release:{...release,skillId:500960,effectId:5009600}},
    {...context,release:{...release,weapon:9}},
    {...context,release:{...release,weapon:10,skillLevel:34}},
    {...context,release:{...release,weapon:29,skillLevel:40}},
    {...context,release:{...release,weapon:'30'}},
    {...context,roster:[...roster,enemy(1)]}
  ]) {
    const e=kimberlyCandidateEnvelope(x)
    assert.equal(e.admitted,false)
    nullForecast(e)
  }
  assert.equal(kimberlyCandidateEnvelope({...context,release:{...release,weapon:10,skillLevel:33}}).admitted,true)
})

test('synthetic flight/primary prove only a quiet candidate set, never a packet or alternate fallback',()=>{
  const good=syntheticQuietCandidate(context,input)
  assert.equal(good.admissible,true)
  assert.deepEqual(good.quietWindowFromFixture,[3813,3993])
  assert.equal(good.hypotheticalOriginal,'1:hero:1')
  assert.deepEqual(good.alternateAddresses,['1:gorilla:6'])
  assert.deepEqual(good.heldForShield,['1:hero:3','1:hero:4'])
  nullForecast(good)
  for(const [role,reason] of [['hero:2','hypothetical-original-not-live-and-typed'],
    ['hero:3','shielded-or-unverified-hypothetical-original'],['hero:4','shielded-or-unverified-hypothetical-original'],
    ['hero:5','hypothetical-original-not-live-and-typed']]) {
    const refused=syntheticQuietCandidate(context,{...input,primary:{basis:'synthetic-choice',address:'1:'+role}})
    assert.equal(refused.admissible,false)
    assert.equal(refused.reason,reason)
    assert.deepEqual(refused.alternateAddresses,[])
    nullForecast(refused)
  }
  assert.equal(syntheticQuietCandidate(context,{...input,primary:{basis:'observed-declaration',address:'1:hero:1'}}).admissible,false)
  assert.equal(syntheticQuietCandidate(context,{...input,window:{basis:'source-cast-interval',earliest:3813,latest:3993}}).admissible,false)
})

test('all native rails must be known, after the end and strictly separated from same-clock shield/death',()=>{
  for(const key of ['sideA','sideB','independent','expiry']) {
    for(const bad of [3690,3740,3813,3992,3993])
      assert.equal(syntheticQuietCandidate(context,{...input,next:{...input.next,[key]:bad}}).reason,
        'native-transition-at-or-before-window-end')
    for(const bad of [undefined,3689,'3994',Infinity])
      assert.equal(syntheticQuietCandidate(context,{...input,next:{...input.next,[key]:bad}}).reason,
        'incomplete-or-stale-native-clock')
    assert.equal(syntheticQuietCandidate(context,{...input,next:{...input.next,[key]:3994}}).admissible,true)
  }
  const badTime=syntheticQuietCandidate(context,{...input,window:{...input.window,earliest:3690}})
  assert.equal(badTime.reason,'no-independent-arrival-window')
  assert.equal(syntheticQuietCandidate(context,{...input,next:{sideA:3994,sideB:4000,expiry:null}}).reason,
    'incomplete-or-stale-native-clock')
})

test('evaluate old anonymized openings only afterwards: primary lock and equal-spaced arrivals are falsified',()=>{
  const generated=kimberlyCandidateEnvelope(context)
  assert.equal(generated.predictedRecipient,null)
  assert.equal(generated.predictedImpactBounds,null)
  // These are falsification controls, not rules fed into the candidate envelope.
  const checks=openingWitnesses.map(o=>({
    initialLockPossible:o.distinctRealizedRecipients===1 && o.offDeclaredEntries===0,
    fixedSpacingPossible:o.positiveUnmarkedSingleTargetRows-1===o.exactHundredMsGaps,
    nominalCountByCoincidence:o.positiveUnmarkedSingleTargetRows===generated.source.projectileConfig.nominalCasts
  }))
  assert.deepEqual(checks,[
    {initialLockPossible:false,fixedSpacingPossible:false,nominalCountByCoincidence:true},
    {initialLockPossible:false,fixedSpacingPossible:false,nominalCountByCoincidence:false}
  ])
  assert.equal(generated.predictedPacketCount,null)
})
