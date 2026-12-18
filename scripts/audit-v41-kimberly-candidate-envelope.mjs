// Detached source-only Kimberly candidate envelope. No forecasts, report
// readers, outcome labels, simulator imports or runtime wiring.
const HERO = 50009, SKILL = 500955, EFFECT = 5009550
const EW_CAPS = Object.freeze([33,33,34,34,34,35,35,35,36,36,36,
  37,37,37,38,38,38,39,39,39,40])
const RAILS = Object.freeze(['sideA','sideB','independent','expiry'])
const clock = x => Number.isSafeInteger(x) && x >= 0
const liveHp = x => Number.isFinite(x) && x > 0
const explicitShield = x => Number.isFinite(x) && x >= 0
const side = x => x === 0 || x === 1
const noPrediction = () => ({
  predictedRecipient:null, predictedPacketCount:null, predictedImpactBounds:null, predictedDamage:null
})

export const kimberlySource = Object.freeze({
  sourceVersion:'1.0.328', heroId:HERO, skillId:SKILL, effectId:EFFECT, actionType:1,
  enemyTargetEnum:0, positionCondition:'4', declaredPositionCount:1,
  projectileConfig:Object.freeze({nominalCasts:16, intervalMs:100, damageDelayMs:0, horizontalSpeed:20}),
  visuals:Object.freeze({bullet:500935, waves:16, intervalMs:125, replayWaves:1,
    flySpeed:10, guided:true, motionCurveParameter:.7, children:Object.freeze([500936,500944])}),
  tooltip:Object.freeze({randomEnemies:true, extraNominalRocketPerStack:1,
    ew30FourStackDisclosure:Object.freeze({stacks:4, nearbyEnemyCount:3, percentOfRocket:5})})
})

function actorAddress(unit) {
  if (!side(unit?.side) || unit.original !== true || !Number.isSafeInteger(unit?.slot)) return null
  if (unit.unitType === 1 && unit.slot>=1 && unit.slot<=5) return unit.side + ':hero:' + unit.slot
  if (unit.unitType === 4 && unit.slot===6) return unit.side + ':gorilla:6'
  return null
}

function refusal(reason) {
  return { admitted:false, reason, ...noPrediction(), candidateAddresses:[], excluded:[] }
}

export function kimberlyCandidateEnvelope({ mode, caster, release, roster } = {}) {
  const { weapon, skillLevel } = release ?? {}
  if (mode!==8 || caster?.heroId!==HERO || caster?.unitType!==1 ||
      release?.skillId!==SKILL || release?.effectId!==EFFECT)
    return refusal('not-exact-ordinary-kimberly-barrage')
  if (!Number.isSafeInteger(weapon) || weapon<10 || weapon>30 ||
      !Number.isSafeInteger(skillLevel) || skillLevel<1 || skillLevel>EW_CAPS[weapon-10])
    return refusal('unverified-carry-level-or-weapon-tier')
  const owner = actorAddress(caster)
  if (!owner || !liveHp(caster.hp) || !clock(release?.issueAt)) return refusal('invalid-source-actor-or-clock')
  if (!Array.isArray(roster)) return refusal('missing-original-roster')

  const seen = new Set(), candidateAddresses=[], excluded=[]
  for (const actor of roster) {
    if (actor?.side !== 1-caster.side) continue
    const address = actorAddress(actor)
    if (!address) continue // explicit narrow typed originals only, not a claim about game summons
    if (seen.has(address)) return refusal('ambiguous-original-address')
    seen.add(address)
    if (actor.targetable!==true || !liveHp(actor.hp)) {
      excluded.push({ address, reason:actor.hp===0?'dead-at-issue':'unconfirmed-live-target-at-issue' })
      continue
    }
    candidateAddresses.push({
      address, role:actor.unitType===4?'gorilla':'hero',
      shield:!explicitShield(actor.shield)?'unknown':actor.shield>0?'active':'absent'
    })
  }
  candidateAddresses.sort((a,b)=>a.address.localeCompare(b.address))
  excluded.sort((a,b)=>a.address.localeCompare(b.address))
  return { admitted:true, reason:'known-source-scope-not-server-selection',
    actor:owner, issueAt:release.issueAt, weapon, skillLevel,
    candidateAddresses, excluded, source:kimberlySource, ...noPrediction() }
}

/**
 * A counterfactual, synthetic boundary for a future independent producer.
 * A quiet window never proves that the game fires or selects any candidate.
 * The primary argument is a hypothetical choice, not a log P1 declaration.
 */
export function syntheticQuietCandidate(context, { primary, window, next } = {}) {
  const envelope = kimberlyCandidateEnvelope(context)
  const none = reason => ({
    ...noPrediction(), admissible:false, reason, quietWindowFromFixture:null,
    hypotheticalOriginal:null, alternateAddresses:[], heldForShield:[]
  })
  if (!envelope.admitted) return none(envelope.reason)
  if (window?.basis!=='synthetic-flight-fixture' || !clock(window.earliest) ||
      !clock(window.latest) || window.earliest<=envelope.issueAt || window.latest<window.earliest)
    return none('no-independent-arrival-window')
  if (!next || RAILS.some(key=>!Object.hasOwn(next,key) ||
      (next[key]!==null && (!clock(next[key]) || next[key]<envelope.issueAt))))
    return none('incomplete-or-stale-native-clock')
  if (RAILS.some(key=>next[key]!==null && next[key]<=window.latest))
    return none('native-transition-at-or-before-window-end')
  if (primary?.basis!=='synthetic-choice') return none('unknown-hypothetical-original')
  const locked = envelope.candidateAddresses.find(x=>x.address===primary.address)
  if (!locked) return none('hypothetical-original-not-live-and-typed')
  const heldForShield = envelope.candidateAddresses.filter(x=>x.shield!=='absent').map(x=>x.address)
  if (locked.shield!=='absent') return { ...none('shielded-or-unverified-hypothetical-original'), heldForShield }
  return {
    ...noPrediction(), admissible:true, reason:'quiet-eligibility-only',
    quietWindowFromFixture:[window.earliest,window.latest], hypotheticalOriginal:locked.address,
    alternateAddresses:envelope.candidateAddresses.filter(x=>x!==locked&&x.shield==='absent').map(x=>x.address),
    heldForShield
  }
}
