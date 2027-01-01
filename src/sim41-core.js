import {luciusAidParentLink,soleLuciusAidHolder} from './sim41-lucius-aid-parent.js'
import {makeStormRun,cancelStormTies,settleStorm} from './sim41-dva-storm.js'
import {makeSteelRun,cancelSteelTies,settleSteel} from './sim41-dva-steel-barrage.js'
import {makeLuciusBreakRun,tagLuciusBreakShield,beforeLuciusBreakDebit,potentialLuciusShieldAt,finishLuciusBreakDebit,cancelLuciusBreakTies,settleLuciusBreak} from './sim41-lucius-break-speed.js'
import {murphyDeclarationLink} from './sim41-murphy-tactic-declaration.js'
import {murphyBaseCastSpec,murphyBasePhysicalFactor} from './sim41-murphy-base-barrier.js'
import {isDvaOpeningScope} from './sim41-dva-overdrive.js'
import {swiftPursuitLink,measuredSwiftIncoming} from './sim41-swift-pursuit.js'
import { swiftBurnTrace } from './sim41-swift-burn-trace.js'
import {carlieFollowupLink} from './sim41-carlie-followup.js'
import { WILLIAMS_TOP_WINDOW, usesWilliamsTopWindow } from './sim41-williams-top-window.js'
import { usesScarlettArmor } from './sim41-scarlett-armor-amount.js'
import { SCARLETT_TOP_WINDOW, usesScarlettTopWindow } from './sim41-scarlett-top-self.js'
// Isolated V4.1 local-demo scheduler. Keep the archived V4 source byte-
// identical. This body is the stock scheduler at e5b68085, with one optional
// prepared-lineup seam before dispatch. sim41.js is the only application caller.
import { builtinModel4, supportOf, GORILLA_SLOT, gorillaCastRegistered } from './sim4.js'
import { lineUp41 } from './sim41-lucius-aid-shield-window.js'
import { murphyTraceObserver } from './sim41-murphy-barrier-trace.js'
import { pickTarget } from './targetrules.js'
import { droneReceipt } from './sim-drone-receipt.js'
import { chipReceipt } from './sim-chip-receipt.js'
import { marshallRapidStartRecipient } from './v41-marshall-rapid-start.js'
import { MARSHALL_ATTACK_WINDOW_MS, usesMarshallAttackWindow } from './sim41-marshall-attack-window.js'
import { MARSHALL_TEAM_ATTACK_WINDOW_MS, usesMarshallTeamAttackWindow } from './sim41-marshall-team-attack-window.js'
import { excludesAdamBaseAlly, usesAdamBaseAmount, ADAM_BASE_NOMINAL, ADAM_BASE_WINDOW_MS } from './sim41-adam-base-affinity.js'
import { allowsAdamEwRecipient, isAdamEwSpikeWrite } from './sim41-adam-scope.js'
import {adamEwMitigationGrant,recordAdamEwCompletedBatch} from './sim41-adam-ew-mitigation.js'
import { excludesScarlettAllyWrite } from './v41-scarlett-ally-scope.js'
import { SCARLETT_NO_SELF_SHIELD } from './sim41-scarlett-shield-window.js'
import { excludesLuciusAircraftMarker } from './sim41-lucius-aircraft-scope.js'
import { MARSHALL_BASE_WINDOW, usesMarshallBaseWindow } from './sim41-marshall-base-window.js'
import { LUCIUS_BASE_PRIMARY_MS, usesLuciusBasePrimaryWindow, excludesLuciusBaseRecipient } from './sim41-lucius-base-primary-window.js'
import { excludesWilliamsFrontWrite } from './v41-williams-front-scope.js'
import { allowsSarahAircraftRecipient, isSarahAircraftAllyWrite } from './sim41-sarah-scope.js'
import { DEALT_STATE_EXPONENT, TAKEN_STATE_EXPONENT, dealtModifier, stateScale, takenModifier } from './buffmodel.js'
import { critChanceCut, critDamageShare } from './critmodel.js'
import { counterOver } from './counterstate.js'
import { baseLogScale, damageTypeOf, scaleOf } from './scalemodel.js'
import { counterOf, heroFactor } from './sim.js'
import { heroSkills } from './dict/heroskills.js'
import { adamCounterDefenseLowStarCounterMarkers, adamCounterDefenseLowStarCounterMarkersOf,
  ADAM_COUNTER_DEFENSE_LOW_STAR_COUNTER_TUPLES, ADAM_COUNTER_DEFENSE_LOW_STAR_IDS,
  ADAM_COUNTER_DEFENSE_NO_NORMAL_ATTACK_REASON } from './sim41-adam-counter-defense-low-star.js'
import { gorillaCounterRegistrationIds, gorillaCounterNormalRowsOf, gorillaCounterArmed,
  GORILLA_COUNTER_ARMING_OWN_CASTS, GORILLA_COUNTER_TARGET_RULE } from './sim41-gorilla-riot-counter.js'
import { declaredRemovalClauseOf, removalInstanceGrantOf, REMOVAL_STACKING_IDS } from './sim41-removal-declarations.js'
import { liveInstancesOf, summedEffectsOf, grantInstances, removeOldestInstance } from './sim41-removal-instances.js'

const num = v => (typeof v === 'number' && Number.isFinite(v) ? v : 0)
const staticDealtOf = (me, foe) => {
  const boost = 1 + num(me.boost)
  const counters = !!(me.army && foe.army && counterOf(foe.army, me.army, { counter: 1 }) < 1)
  return counters ? boost * (1 + num(me.counterBoost)) : boost
}

// Adam base Counter Defense (502210-502214), reactive counter-attack.
// A unit is a responder exactly when it carries one of this family's type-8
// counter-state markers: the caster's own 50221x, or a 502234 that a four-star
// cast actually landed on it. The markers travel in the compiled row's
// counterMarkers field (never in buffs, so the stock recipient loop draws no
// random number for them); the mechanism below is the only reader of that
// field. It is inert - no state, no draw, no event - unless some compiled
// skill on the field carries such a field.
// The trailing window the counter target is chosen in. Corpus (147 reports,
// 915 Adam counters): the earliest attacker of the responder inside 1500 ms is
// the counter's target in 81.2% of Adam counters (77.6% corpus-wide); the most
// recent attacker in 48.0%, the responder's own last target in 24.6%.
const ADAM_COUNTER_TARGET_WINDOW_MS = 1500
const ADAM_COUNTER_ATTACKER_MEMORY = 64
// marker id -> the per-tier tuple factor the counter hit is multiplied by
// (lw_buff para "0.7;1000" / "0.85;1000" / "1;1000"). The window element is
// deliberately NOT scheduled: there is no cooldown gate (see the report).
const ADAM_COUNTER_MARKER_TUPLES = new Map()
for (const id of ADAM_COUNTER_DEFENSE_LOW_STAR_IDS) {
  const tuple = ADAM_COUNTER_DEFENSE_LOW_STAR_COUNTER_TUPLES[id]
  for (const marker of adamCounterDefenseLowStarCounterMarkers(id, 1) ?? []) {
    if (tuple && !ADAM_COUNTER_MARKER_TUPLES.has(marker.id)) ADAM_COUNTER_MARKER_TUPLES.set(marker.id, tuple[0])
  }
}
// The counter-state markers of one compiled skill, or null. Only this family's
// marker ids arm a counter; any other shape or id is not read.
const adamCounterMarkersOf = skill => {
  const list = adamCounterDefenseLowStarCounterMarkersOf(skill)
  return list && list.length && list.every(b => ADAM_COUNTER_MARKER_TUPLES.has(b.id)) ? list : null
}
// The responder's own normal-attack row: the first compiled skill whose source
// row has na === 1 and that can hit. Null when the unit has none (a Gorilla or
// a summon), which the caller must skip with the named reason, never silently.
const adamCounterNormalOf = unit => {
  const rows = heroSkills[unit.id]?.skills ?? []
  return unit.skills.find(sk => sk.ratio > 0 && sk.enemyCount > 0 && rows.some(r => r.id === sk.id && r.na === 1)) ?? null
}

// Monte Carlo over the skill timeline: win counts, average duration and average damage per hero.
const SWIFT_TAKEN_REPLACEMENT=.95/Math.pow(.95,TAKEN_STATE_EXPONENT)

export function simulate4(a, b, m = builtinModel4, runs = 1000, opts = {}) {
  return simulateBatches(a, b, m, runs, opts, 0).next().value
}

// Keep one simulation and one random stream, letting the page paint between batches.
export async function simulate4Async(a, b, m = builtinModel4, runs = 1000, opts = {}, {
  onProgress = () => {}, isCurrent = () => true,
  pause = () => new Promise(resolve => setTimeout(resolve, 0))
} = {}) {
  const batches = simulateBatches(a, b, m, runs, opts, 8)
  try {
    await pause()
    let lastPaint = performance.now()
    while (isCurrent()) {
      const step = batches.next()
      if (step.done) {
        onProgress(runs)
        return step.value
      }
      if (performance.now() - lastPaint < 12) continue
      onProgress(step.value)
      await pause()
      lastPaint = performance.now()
    }
    return null
  } finally {
    batches.return()
  }
}

function* simulateBatches(a, b, m, runs, opts, batchSize) {
  const base = opts.demoLineups ?? [lineUp41(a), lineUp41(b)]
  // Everything on the field, heroes first: the Gorilla can be hit, the drone only casts.
  const heroes = [base[0].length, base[1].length]
  const units = [supportOf(a, opts), supportOf(b, opts)].map((sup, j) => [...base[j], ...sup])
  const dvaOpen=opts.dvaOpeningScopes?.some(isDvaOpeningScope)?opts.dvaOpeningScopes.map(x=>isDvaOpeningScope(x)?x:null):null
  const dvaCounts=[0,0];let openingCasts
  const stormGrants=[0,0],stormShortened=[0,0]
  const steelGrants=[0,0],steelShortened=[0,0]
  const luciusBreakCounts=[null,null]
  const murphyLinks=units.map(team=>team.map(murphyDeclarationLink)), murphyDeclarations=[0,0]
  const murphyBaseActive=base.some(team=>team.some(u=>u.skills.some(sk=>murphyBaseCastSpec(u,sk))))
  const luciusAidLinks=units.map(team=>team.map(luciusAidParentLink)), luciusAidGrants=[0,0], luciusAidSilenced=[0,0]
  const parentLinks=units.map(team=>team.map(u=>swiftPursuitLink(u)??carlieFollowupLink(u)))
  const n = Math.max(base[0].length, base[1].length)
  const slots = Array.from({ length: n }, (_, k) => k)
  const rate = m.rate > 0 ? m.rate : 1
  const spread = num(m.spread)
  const cap = (m.cap > 0 ? m.cap : 180) * 1000
  const useBuffs = num(m.buffs) !== 0
  const useShields = m.shields !== 0
  const useDrone = m.drone !== 0
  const droneNote = droneReceipt([a, b], opts.droneInputNote && useDrone)
  // The moment a drone skill has to reach before its damage is released, so that a channel the
  // log shows opening on the drone's second tick cannot open on its first. Off unless asked for.
  // A gate only from a real count of milliseconds: a number, or a string that reads as one. An
  // array, an object or a boolean must not arm it, so Number()'s coercions are not accepted.
  const gateInput = typeof opts.droneFirstDamageGate === 'string' ? Number(opts.droneFirstDamageGate.trim()) : opts.droneFirstDamageGate
  const firstDamageGate = typeof gateInput === 'number' && Number.isFinite(gateInput) && gateInput > 0 ? gateInput : 0
  // The same chip receipt as the V4 core: display evidence, read before any fight runs. `opts` goes
  // all the way through, as in src/sim4.js: it is the only thing that tells the receipt whether the
  // chip damage switch is on, and without it this engine books the off-arm sentence on the on arm.
  const chipNote = chipReceipt([a, b], opts.chipInputNote === true,
    units.map(s => s.filter(u => u.slot === 7).flatMap(u => (u.skills || []).map(x => x.id))), opts)
  // The scale turns on the power of both sides, so a record that carries none is left unscaled.
  const power = [num(a?.power), num(b?.power)]
  const useScale = m.scale !== 0 && power[0] > 0 && power[1] > 0
  // The part of the scale that does not move during a fight, worked out once per pair of units. A
  // side brings at most seven units, so the key of a pair stays small.
  const scaleCache = useScale ? new Map() : null
  const baseScale = (aj, ak, foeSide, k) => {
    const key = ((aj * 16 + ak) * 16 + foeSide) * 16 + k
    let v = scaleCache.get(key)
    if (v === undefined) {
      v = baseLogScale(units[foeSide][k], damageTypeOf(units[aj][ak].id), power[foeSide], power[aj])
      scaleCache.set(key, v)
    }
    return v
  }
  let seed = (m.seed || 1) >>> 0
  const rand = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296)
  // The counter-attack's own stream. It is never the shared stream above: a
  // single draw from rand() inside the counter path would shift every later
  // hit of the fight. Seeded from the model seed, so it is deterministic, and
  // overridable only to prove that the two streams are independent.
  let counterSeed = (Number.isSafeInteger(opts.adamCounterStreamSeed)
    ? opts.adamCounterStreamSeed
    : Math.imul(((m.seed || 1) >>> 0) ^ 0x9e3779b9, 0x85ebca6b)) >>> 0
  // (0x100000000 is 2^32: the same divisor the shared stream uses, written so
  // that the shared stream's own source line stays unique.)
  const counterRand = () => ((counterSeed = (Math.imul(1664525, counterSeed) + 1013904223) >>> 0) / 0x100000000)
  // The mechanism is armed only when some compiled skill carries this family's
  // counter-state markers; otherwise nothing below runs and the battle is
  // bit-identical to the engine without it.
  const adamCounterMarkerSkills = units.map(team => team.map(u => u.skills.map(adamCounterMarkersOf)))
  const adamCounter = useBuffs && adamCounterMarkerSkills.some(team => team.some(list => list.some(Boolean)))
    ? { hits: [0, 0], damage: [0, 0], suppressed: 0, skippedWithoutNormalAttack: 0, noTarget: 0 } : null
  // The Gorilla's counter (WL-GORILLA-STEP3) is a second, strict opt-in on top of the cast seam:
  // it needs opts.gorillaCounter === true as well as opts.gorillaCast === true and a registration,
  // and it exists only for a Gorilla whose compiled Riot Shot rows give it a normal-attack row.
  // With any of those missing nothing below runs and the battle is bit-identical to the engine
  // without it. The family rules (which row, when it is armed, who it hits) are owned by
  // src/sim41-gorilla-riot-counter.js; this file only settles the hit.
  const gorillaCounterIds = gorillaCounterRegistrationIds(opts)
  const gorillaCounterRows = gorillaCounterIds ? units.map(team => team.map(u => gorillaCounterNormalRowsOf(u, gorillaCounterIds))) : null
  const gorillaCounter = gorillaCounterRows?.some(team => team.some(rows => rows.length))
    ? { hits: [0, 0], damage: [0, 0], suppressed: 0, hitsBeforeArming: 0, responderDown: 0, noTarget: 0, castGateRefused: 0 } : null
  const adamBaseExclusionsBySide=[0,0], adamBaseAmountGrantsBySide=[0,0]
  const adamEwAmountGrantsBySide=[0,0], adamEwWindowGrantsBySide=[0,0]
  let adamExcludedRecipients = 0
  let sarahExcludedRecipients = 0
  let scarlettExcludedRecipients = 0
  let scarlettExcludedSelfShieldShares = 0
  let williamsExcludedRecipients = 0
  let luciusAircraftExcludedRecipients = 0
  let marshallRapidStartRedirects = 0
  let marshallAttackWindowsShortened = 0
  const marshallTeamGrantsBySide = [0, 0]
  const luciusBaseExclusionsBySide = [0, 0]
  const williamsTopGrantsBySide = [0, 0]
  const marshallBaseGrantsBySide = [0, 0]
  const scarlettArmorGrantsBySide = [0, 0]
  const scarlettTopGrantsBySide = [0, 0]
  const luciusBasePrimaryGrantsBySide = [0, 0]
  const wins = [0, 0, 0]
  const dealt = [base[0].map(() => 0), base[1].map(() => 0)]
  // What the drone of each side dealt, kept apart from the hero rows: a report counts a hero's
  // share of its side's damage over the heroes alone.
  const dealtSupport = [0, 0]
  // What the Gorilla of each side dealt, kept apart from the drone's share of dealtSupport so the
  // damage table can show it: its own casts and, when a caller also asked for the counter, its
  // counter hits, which are the Gorilla's damage as much as a cast is. Counted only for a call
  // that put its rows on the field, and otherwise absent from the result rather than zero.
  const dealtGorilla = gorillaCastRegistered(opts) ? [0, 0] : null
  // What every hero took, including the part of a hit that goes past its last hit point. Off
  // unless it is asked for, so a plain call keeps the shape it returned before.
  const wantTaken = !!opts.taken
  const taken = wantTaken ? [base[0].map(() => 0), base[1].map(() => 0)] : null
  // What the Gorilla of each side took, kept apart from the hero rows.
  const takenSupport = wantTaken ? [0, 0] : null
  // The troops each side still has at the end of a run, averaged over the runs. Off unless asked
  // for, so a plain call keeps the shape it returned before.
  const wantTroops = !!opts.troops
  const troopsSum = wantTroops ? [0, 0] : null
  const hasTroops = [0, 1].map(j => units[j].some(u => num(u.soldiers) > 0))
  let seconds = 0

  // Buff removal (dispel). `dispelInstances` is on by default: a plain call performs the declared
  // removals and lets a declared stacking grant hand out instances, and only an explicit
  // `opts.dispelInstances === false` turns it off (the owner's ruling of 2026-12-31, which
  // deliberately ends increment one's promise that a plain call is byte-identical to the engine
  // before it). `dispelObservation` stays off unless it is asked for; it counts what a removal
  // would take and mutates nothing. Both act only on the hand-written clauses of
  // src/sim41-removal-declarations.js, which themselves require the generated evidence row.
  // No model field gates this: builtinModel4 declares no `removals`, so reading one would close
  // the gate for every caller. The removal path draws no random number, never reads or writes
  // adamCounterRun, never touches the shield list and deletes by buff id only.
  const removalObservation = opts.dispelObservation === true
  const removalInstances = opts.dispelInstances !== false
  const removalOn = useBuffs && (removalObservation || removalInstances)
  // The ids whose live instances are summed; null keeps the stock reader exactly as it was.
  const removalAdditiveIds = removalOn ? REMOVAL_STACKING_IDS : null
  const removalTally = removalOn ? { casts: 0, instances: 0, byId: new Map() } : null

  // Recording is off unless it is asked for, so a plain call stays as cheap and as shaped as
  // before. `trace` keeps the cast list of the first run; `bucketMs` averages every run into
  // buckets of the timeline, and a bucket only counts the runs that reached it.
  const wantTrace = !!opts.trace
  const bucketMs = opts.bucketMs > 0 ? Math.floor(opts.bucketMs) : 0
  const nb = bucketMs ? Math.ceil(cap / bucketMs) + 1 : 0
  const hpSum = bucketMs ? [0, 1].map(() => Array.from({ length: nb }, () => new Array(n).fill(0))) : null
  const dmgSum = bucketMs ? [new Array(nb).fill(0), new Array(nb).fill(0)] : null
  const castSum = bucketMs ? [new Array(nb).fill(0), new Array(nb).fill(0)] : null
  const aliveSum = bucketMs ? [new Array(nb).fill(0), new Array(nb).fill(0)] : null
  const samples = bucketMs ? new Array(nb).fill(0) : null
  let trace = null

  for (let run = 0; run < runs; run++) {
    const hp = units.map(s => s.map(u => u.hp))
    const luciusBasics=units.map(s=>s.map(()=>0)), luciusLastProxy=units.map(s=>s.map(()=>-Infinity))
    const next = units.map((s,j) => s.map((u,k) => u.skills.map((sk,i) => parentLinks[j][k]?.children.has(i)?Infinity:(sk.at ?? sk.every))))
    // The buffs each unit carries: buff id -> the moment it runs out and what it changes. A second
    // application replaces the first except for the source-scoped Swift ATK counter below.
    const carried = units.map(s => s.map(() => new Map()))
    // Per-run counter state: which type-8 markers each unit carries and until
    // when, who hit each unit (the attacker pool, oldest first), each unit's
    // own last target, and the triggers waiting to settle at the end of the
    // cast that produced them.
    const adamCounterRun = adamCounter ? {
      markers: units.map(s => s.map(() => new Map())),
      attackers: units.map(s => s.map(() => [])),
      lastTarget: units.map(s => s.map(() => null)),
      pending: [],
      resolving: false
    } : null
    const adamCounterLiveMarker = (side, k, at) => {
      for (const [id, until] of adamCounterRun.markers[side][k]) if (until > at) return id
      return null
    }
    // Per-run Gorilla counter state: how many of its own Riot Shot casts each responder has made
    // (the arming count), and the triggers waiting to settle at the end of the cast that produced
    // them. A Gorilla counter hit is refused as a trigger by `resolving`, so a counter never arms
    // another one. No attacker memory and no last target are kept: the target is the caster of the
    // triggering hit, and a trigger whose caster cannot be hit is refused rather than redirected.
    const gorillaCounterRun = gorillaCounter ? {
      ownCasts: units.map(s => s.map(() => 0)),
      pending: [],
      resolving: false
    } : null
    // The one recording call site. It runs at the end of a hit that dealt
    // damage, for the main line and for a counter hit alike; the resolving
    // guard is what stops a counter from arming another counter.
    const recordAdamCounterTrigger = (side, k, attackerSide, attackerIndex, at, dmg, fromCounter = false) => {
      if (adamCounterRun.resolving) { adamCounter.suppressed++; return }
      if (!(dmg > 0)) return
      const list = adamCounterRun.attackers[side][k]
      list.push({ side: attackerSide, index: attackerIndex, at })
      if (list.length > ADAM_COUNTER_ATTACKER_MEMORY) list.shift()
      if (adamCounterLiveMarker(side, k, at) === null) return
      // One counter per responder per triggering cast, however many hits of
      // that cast landed on it. This is not a time gate.
      if (adamCounterRun.pending.some(p => p.side === side && p.k === k)) return
      adamCounterRun.pending.push({ side, k, at, fromCounter })
    }
    const adamCounterTarget = (side, k, at) => {
      const hittable = (s, i) => units[s][i].target !== false && hp[s][i] > 0
      const list = adamCounterRun.attackers[side][k]
      // 1. the earliest attacker inside the trailing window
      for (const e of list) {
        if (at - e.at > ADAM_COUNTER_TARGET_WINDOW_MS) continue
        if (hittable(e.side, e.index)) return { side: e.side, index: e.index, rule: 'earliest-attacker-in-window' }
      }
      // 2. the responder's own last target
      const own = adamCounterRun.lastTarget[side][k]
      if (own && hittable(own.side, own.index)) return { side: own.side, index: own.index, rule: 'own-last-target' }
      // 3. any attacker still standing, most recent first
      for (let i = list.length - 1; i >= 0; i--) {
        const e = list[i]
        if (hittable(e.side, e.index)) return { side: e.side, index: e.index, rule: 'any-attacker' }
      }
      return null
    }
    const settleAdamCounter = (at, bucket) => {
      const batch = adamCounterRun.pending.sort((p, q) => p.side - q.side || p.k - q.k)
      adamCounterRun.pending = []
      adamCounterRun.resolving = true
      try {
        for (const p of batch) {
          const { side, k } = p
          // A trigger raised by a counter hit can only exist if the resolving
          // guard above was removed; it is labelled, never hidden.
          const depth = p.fromCounter ? 2 : 1
          if (!(hp[side][k] > 0)) continue
          const markerId = adamCounterLiveMarker(side, k, at)
          if (markerId === null) continue
          const me = units[side][k], sk = adamCounterNormalOf(me)
          if (!sk) { adamCounter.skippedWithoutNormalAttack++; continue }
          const choice = adamCounterTarget(side, k, at)
          if (!choice) { adamCounter.noTarget++; continue }
          const tSide = choice.side, tIndex = choice.index, foe = units[tSide][tIndex]
          const tuple = ADAM_COUNTER_MARKER_TUPLES.get(markerId)
          const casterLive = useBuffs ? liveEffects(side, k, at) : null
          const live = useBuffs ? liveEffects(tSide, tIndex, at) : null
          const dealtScale = useBuffs ? stateScale(dealtModifier(casterLive), sk.state.dealt, DEALT_STATE_EXPONENT) : 1
          // The counter is a normal attack, so the responder's own Attack is
          // reduced by a live 75200 marker on the responder exactly as the main
          // line reduces a caster's. Written out separately, under its own
          // names, so the McGregor reader above keeps its single pinned line.
          const counterAttackReduction = casterLive?.get(75200) ?? 0
          const counterAttack = typeof counterAttackReduction === 'number' && Number.isFinite(counterAttackReduction) && counterAttackReduction > 0
            ? me.attack * Math.max(0, 1 - counterAttackReduction) : me.attack
          const critChance = Math.max(0, me.critRate - critChanceCut(foe.critTaken) - critChanceCut(live))
          const critDamage = me.critMult * critDamageShare(foe.critTaken) * critDamageShare(live)
          const crit = counterRand() < critChance ? critDamage : 1
          const cut = m.defScale > 0 ? m.defScale / (m.defScale + foe.def) : 1
          let takenScale = useBuffs ? stateScale(takenModifier(live), sk.state.taken, TAKEN_STATE_EXPONENT) : 1
          if (live?.get(76050)===.05 && carried[tSide][tIndex].get(501521)?.swiftSelfMitigation===true &&
              measuredSwiftIncoming(sk)) takenScale*=SWIFT_TAKEN_REPLACEMENT
          if(murphyBaseGrants&&useBuffs)takenScale*=murphyBasePhysicalFactor(murphyBaseGrants[tSide][tIndex],at,me,sk,live)
          const counter = counterOver(me.army, foe.army, m, sk.state.countered)
          const statics = staticDealtOf(me, foe) / sk.state.staticDealt
          const scale = useScale ? scaleOf(baseScale(side, k, tSide, tIndex)) : 1
          const dmg = counterAttack * sk.ratio * tuple * rate * heroFactor(me.id, m) * (1 - spread + 2 * spread * counterRand()) * crit * cut * counter * statics * dealtScale * takenScale * scale
          const absorbed = useShields ? absorb(tSide, tIndex, Math.min(shieldOf(tSide, tIndex, at), dmg)) : 0
          hp[tSide][tIndex] -= dmg - absorbed
          if (k < heroes[side]) dealt[side][k] += dmg
          else dealtSupport[side] += dmg
          if (wantTaken) { if (tIndex < heroes[tSide]) taken[tSide][tIndex] += dmg; else takenSupport[tSide] += dmg }
          if (bucketMs) dmgSum[side][bucket] += dmg
          const hit = { slot: foe.slot, damage: dmg, crit: crit > 1, absorbed, hpAfter: Math.max(0, hp[tSide][tIndex]) }
          adamCounter.hits[side]++
          adamCounter.damage[side] += dmg
          if (events) events.push({
            t: at, side, slot: me.slot, heroId: me.id, skillId: sk.id,
            modeledTrigger: 'adam-counter-defense', counterDepth: depth,
            counterTrigger: p.fromCounter ? 'counter' : 'hit',
            counterMarkerId: markerId, counterTuple: tuple, counterTargetRule: choice.rule,
            counterTargetSide: tSide, counterTargetSlot: foe.slot, counterTargetHeroId: foe.id,
            hits: [hit],
            hp: [hp[0].map(v => Math.max(0, num(v))), hp[1].map(v => Math.max(0, num(v)))]
          })
          // A counter hit is a hit: it goes through the same recorder, where the
          // resolving guard refuses to arm a counter from it.
          recordAdamCounterTrigger(tSide, tIndex, side, k, at, dmg, true)
        }
      } finally { adamCounterRun.resolving = false }
    }
    // The Gorilla's counter: a plain retaliation against whoever just hit it, settled at the
    // timestamp of the hit that triggered it (assumption A7: the wire's damage lands 902-1,528 ms
    // after the declare, which no engine cast models either). It is the Adam skeleton with the
    // family's own row, arming and target rule:
    // - the recorder runs at the end of a hit that dealt damage, one pending trigger per responder
    //   per triggering cast however many hits of that cast landed on it, and only once the
    //   responder has made GORILLA_COUNTER_ARMING_OWN_CASTS own casts (no marker is read);
    // - the settle runs at the end of the triggering cast, writes no `next` (the counter is an
    //   extra action on the wire and consumes no scheduler slot), draws only from counterRand and
    //   accounts to dealtSupport / takenSupport, so result.damage keeps five rows a side;
    // - the target is the caster of the triggering hit. A caster that cannot be hit (dead, or not
    //   a target such as the drone) refuses the counter and is counted; there is no fallback chain.
    // The hit is computed exactly as the Gorilla's own cast hit is, with the Riot Shot row's
    // registered ratio, so a counter is the same blow as a cast. A Gorilla counter hit is not fed
    // to the Adam mechanism and an Adam counter hit does not trigger a Gorilla counter: the two
    // mechanisms share no state, and nothing here changes what the Adam path does.
    const recordGorillaCounterTrigger = (side, k, attackerSide, attackerIndex, at, dmg) => {
      if (!gorillaCounterRows[side][k].length) return
      if (gorillaCounterRun.resolving) { gorillaCounter.suppressed++; return }
      if (!(dmg > 0)) return
      if (!gorillaCounterArmed(gorillaCounterRun.ownCasts[side][k])) { gorillaCounter.hitsBeforeArming++; return }
      if (gorillaCounterRun.pending.some(p => p.side === side && p.k === k)) return
      gorillaCounterRun.pending.push({ side, k, at, attackerSide, attackerIndex })
    }
    const settleGorillaCounter = (at, bucket) => {
      const batch = gorillaCounterRun.pending.sort((p, q) => p.side - q.side || p.k - q.k)
      gorillaCounterRun.pending = []
      gorillaCounterRun.resolving = true
      try {
        for (const p of batch) {
          const { side, k } = p
          if (!(hp[side][k] > 0)) { gorillaCounter.responderDown++; continue }
          const me = units[side][k], sk = me.skills[gorillaCounterRows[side][k][0]]
          // The gate the Gorilla's own cast goes through, so a record without the attack property
          // (four of the 251 corpus units) counters as little as it casts.
          if (!(useDrone && me.attack > 0)) { gorillaCounter.castGateRefused++; continue }
          const tSide = p.attackerSide, tIndex = p.attackerIndex, foe = units[tSide][tIndex]
          if (!(foe.target !== false && hp[tSide][tIndex] > 0)) { gorillaCounter.noTarget++; continue }
          const responderLive = useBuffs ? liveEffects(side, k, at) : null
          const targetLive = useBuffs ? liveEffects(tSide, tIndex, at) : null
          const dealtScale = useBuffs ? stateScale(dealtModifier(responderLive), sk.state.dealt, DEALT_STATE_EXPONENT) : 1
          // The responder's own Attack is reduced by a live 75200 marker on it, as on any cast.
          const gorillaAttackReduction = responderLive?.get(75200) ?? 0
          const counterAttack = typeof gorillaAttackReduction === 'number' && Number.isFinite(gorillaAttackReduction) && gorillaAttackReduction > 0
            ? me.attack * Math.max(0, 1 - gorillaAttackReduction) : me.attack
          const critChance = Math.max(0, me.critRate - critChanceCut(foe.critTaken) - critChanceCut(targetLive))
          const critDamage = me.critMult * critDamageShare(foe.critTaken) * critDamageShare(targetLive)
          const crit = counterRand() < critChance ? critDamage : 1
          const cut = m.defScale > 0 ? m.defScale / (m.defScale + foe.def) : 1
          let takenScale = useBuffs ? stateScale(takenModifier(targetLive), sk.state.taken, TAKEN_STATE_EXPONENT) : 1
          if (targetLive?.get(76050)===.05 && carried[tSide][tIndex].get(501521)?.swiftSelfMitigation===true &&
              measuredSwiftIncoming(sk)) takenScale*=SWIFT_TAKEN_REPLACEMENT
          if(murphyBaseGrants&&useBuffs)takenScale*=murphyBasePhysicalFactor(murphyBaseGrants[tSide][tIndex],at,me,sk,targetLive)
          const counter = counterOver(me.army, foe.army, m, sk.state.countered)
          const statics = staticDealtOf(me, foe) / sk.state.staticDealt
          const scale = useScale ? scaleOf(baseScale(side, k, tSide, tIndex)) : 1
          const dmg = counterAttack * sk.ratio * rate * heroFactor(me.id, m) * (1 - spread + 2 * spread * counterRand()) * crit * cut * counter * statics * dealtScale * takenScale * scale
          const absorbed = useShields ? absorb(tSide, tIndex, Math.min(shieldOf(tSide, tIndex, at), dmg)) : 0
          hp[tSide][tIndex] -= dmg - absorbed
          // A responder is always a Gorilla, so what it deals is support damage on both ends, and
          // the Gorilla's own damage on its side. The receipt below keeps the counter part apart,
          // so the two can be told from each other.
          dealtSupport[side] += dmg
          if (dealtGorilla) dealtGorilla[side] += dmg
          if (wantTaken) { if (tIndex < heroes[tSide]) taken[tSide][tIndex] += dmg; else takenSupport[tSide] += dmg }
          if (bucketMs) dmgSum[side][bucket] += dmg
          const hit = { slot: foe.slot, damage: dmg, crit: crit > 1, absorbed, hpAfter: Math.max(0, hp[tSide][tIndex]) }
          gorillaCounter.hits[side]++
          gorillaCounter.damage[side] += dmg
          if (events) events.push({
            t: at, side, slot: me.slot, heroId: me.id, skillId: sk.id,
            modeledTrigger: 'gorilla-riot-counter', counterTrigger: 'hit',
            counterOwnCasts: gorillaCounterRun.ownCasts[side][k],
            counterTargetRule: GORILLA_COUNTER_TARGET_RULE,
            counterTargetSide: tSide, counterTargetSlot: foe.slot, counterTargetHeroId: foe.id,
            hits: [hit],
            hp: [hp[0].map(v => Math.max(0, num(v))), hp[1].map(v => Math.max(0, num(v)))]
          })
          // A counter hit is a hit: it goes through the same recorder, where the resolving guard
          // refuses to arm a counter from it.
          recordGorillaCounterTrigger(tSide, tIndex, side, k, at, dmg)
        }
      } finally { gorillaCounterRun.resolving = false }
    }
    // Keep the new source-owned marker separate from the legacy flattened 76051 map.
    const murphyBaseGrants=murphyBaseActive?base.map(s=>s.map(()=>null)):null
    // The shields each unit carries: what is left of every grant, and when it runs out.
    const shields = units.map(s => s.map(() => []))
    const shieldOf = (j, k, at) => {
      const list = shields[j][k]
      let sum = 0
      for (let i = list.length - 1; i >= 0; i--) {
        if (list[i].until <= at) list.splice(i, 1)
        else sum += list[i].left
      }
      return sum
    }
    // A hit eats the oldest grant first; the share the shields took is returned.
    const absorb = (j, k, amount) => {
      let left = amount
      for (const grant of shields[j][k]) {
        if (left <= 0) break
        const take = Math.min(grant.left, left)
        grant.left -= take
        left -= take
      }
      return amount - left
    }
    // A side is out when it has no troops left. A unit's soldiers fall with its hit points, so the
    // troops a side still has are its units' soldiers scaled by the share of hit points each has
    // left. A record that carries no soldier counts falls back on having no unit left alive.
    const troopsOf = j => units[j].reduce((s, u, k) => s + (num(u.soldiers) > 0 && u.hp > 0 ? num(u.soldiers) * Math.min(1, Math.max(0, hp[j][k]) / u.hp) : 0), 0)
    const outOf = j => (hasTroops[j] ? !(troopsOf(j) > 1e-9) : !units[j].some((u, k) => u.target !== false && hp[j][k] > 0))
    let t = cap
    // A bucket the fight has left behind is settled with the state it ended in.
    let lastBucket = 0
    const settle = x => {
      samples[x]++
      for (const j of [0, 1]) {
        let alive = 0
        for (const k of slots) {
          const left = Math.max(0, num(hp[j][k]))
          hpSum[j][x][k] += left
          if (left > 0) alive++
        }
        aliveSum[j][x] += alive
      }
    }
    // The effects a unit carries at a moment; a buff that has run out is dropped on the way.
    const liveEffects = (j, k, at) => {
      const list = carried[j][k]
      const out = new Map()
      for (const [id, buff] of list) {
        if (removalAdditiveIds?.has(id) && Array.isArray(buff.instances)) {
          // A declared additive id under `dispelInstances` (on unless it is explicitly false): the
          // live instances are summed, so two
          // live 501740 instances read as 75952 +0.06. Every other id keeps the stock reader
          // below, whatever it carries. An entry whose instances have all run out is dropped
          // exactly as an expired stock entry is.
          const sum = summedEffectsOf(buff, at)
          if (!liveInstancesOf(buff, at).length) {
            if ((buff.primaryStockOrderUntil ?? buff.until) <= at) list.delete(id)
            continue
          }
          for (const [effectId, value] of sum) out.set(effectId, value)
          continue
        }
        if (buff.until <= at) {
          // An admitted shortened marker stops affecting hits now. Keep
          // only its existing insertion order until stock would clean it
          // up; otherwise an earlier regrant can move it past a competing marker and
          // accidentally change which identical stat wins after regrant.
          if ((buff.primaryStockOrderUntil??buff.until) <= at) list.delete(id)
          continue
        }
        for (const [effectId, value] of buff.effects) out.set(effectId, value)
      }
      return out
    }
    const events = wantTrace && run === 0 ? [] : null
    // An opening declaration is not a payment or an extra scheduler turn. Keep the
    // learned RNG, Gorilla processing and impact draws exactly as before. If the
    // caster dies early there is still one cast, never a manufactured hit.
    const activeDva=dvaOpen&&!outOf(0)&&!outOf(1)?dvaOpen:null
    const storm=makeStormRun(activeDva,units,useBuffs)
    const steel=makeSteelRun(opts.dvaSteelScopes,units,useBuffs)
    const luciusBreak=makeLuciusBreakRun(units,hp,heroes,useBuffs,useShields,storm)
    if(activeDva)for(let j=0;j<2;j++){
      const d=activeDva[j];if(!d)continue
      dvaCounts[j]++
      if(bucketMs)castSum[j][0]++
      if(events)(openingCasts??=[]).push({...d,regularFront:d.regularFront.map(t=>({...t})),evidence:'source-tooltip-estimate'})
    }
    const burnTrace = events && opts.trace === true && opts.offlineSwiftBurnTrace === true && useBuffs
      ? swiftBurnTrace(units, heroes) : null
    const murphyObserver = events && opts.offlineMurphyTypedTrace === true && opts.murphyWriters instanceof WeakMap
      ? murphyTraceObserver(opts.murphyWriters) : null
    for (;;) {
      if (outOf(0) || outOf(1)) break
      cancelStormTies(storm,next,hp)
      cancelSteelTies(steel,next,hp)
      cancelLuciusBreakTies(luciusBreak,next,hp,luciusBreakCounts,t)
      // The next cast anywhere in the fight.
      let at = Infinity
      for (const j of [0, 1]) {
        for (let k = 0; k < units[j].length; k++) {
          if (!(hp[j][k] > 0)) continue
          for (const time of next[j][k]) if (time < at) at = time
        }
      }
      if (!(at <= cap)) break
      // Every cast that falls on that moment is a candidate and one of them is drawn, so a mirror
      // match is not decided by which side the loop reads first.
      let aj = -1, ak = -1, as = -1, seen = 0
      for (const j of [0, 1]) {
        for (let k = 0; k < units[j].length; k++) {
          if (!(hp[j][k] > 0)) continue
          const times = next[j][k]
          for (let s = 0; s < times.length; s++) {
            if (times[s] !== at) continue
            seen++
            if (rand() * seen < 1) { aj = j; ak = k; as = s }
          }
        }
      }
      if (aj < 0) break
      t = at
      const me = units[aj][ak]
      const sk = me.skills[as]
      const opener=activeDva?.[aj]
      const dvaImpact=!!opener&&opener.slot===ak+1&&opener.slot===me.slot&&opener.heroId===me.id&&opener.skillId===sk.id&&at===opener.nominalImpactMs
      const murphy=useBuffs?murphyLinks[aj][ak]:null, emptyMurphyClock=!!murphy&&murphy.child===sk
      let murphyGrant=false, murphyBaseGrantNote
      const luciusAid=useShields?luciusAidLinks[aj][ak]:null
      const soleAid=!!luciusAid&&soleLuciusAidHolder(units[aj],hp[aj],heroes[aj],ak)
      const silentAid=!!luciusAid&&sk===luciusAid.child&&(!luciusAid.parent||soleAid)
      if(silentAid)luciusAidSilenced[aj]++
      const link=parentLinks[aj][ak]
      next[aj][ak][as] = link?.children.has(as) ? Infinity : at + sk.every

      let bucket = -1
      if (bucketMs) {
        bucket = Math.min(Math.floor(at / bucketMs), nb - 1)
        for (let x = lastBucket; x < bucket; x++) settle(x)
        lastBucket = bucket
        if(!dvaImpact&&!emptyMurphyClock&&!silentAid)castSum[aj][bucket]++
      }
      const note = hits => {
        if (!events||emptyMurphyClock||silentAid) return
        events.push({
          t: at,
          side: aj,
          slot: me.slot,
          heroId: me.id,
          skillId: sk.id,
          ...(dvaImpact?{modeledCastAtMs:0,modeledImpactAtMs:at}:{}),
          hits,
          ...(murphyBaseGrantNote?{murphyBaseGrant:murphyBaseGrantNote}:{}),
          hp: [hp[0].map(v => Math.max(0, num(v))), hp[1].map(v => Math.max(0, num(v)))]
        })
      }

      const foeSide = 1 - aj
      // Everything on the other side that can be hit: the five heroes and the Gorilla.
      const live = units[foeSide].map((u, k) => k).filter(k => units[foeSide][k].target !== false && hp[foeSide][k] > 0)
      const heroLive = live.filter(k => k < heroes[foeSide])
      if (droneNote && me.slot === 7) droneNote.observe(aj, me, sk, live, heroLive, units[foeSide], hp[foeSide])
      const hits = []
      // The units this cast's hits resolved on, kept only for the removal path below (never
      // consulted unless a removal option is on).
      let removalEnemyTargets = null
      // A hero hits whenever its skill has a ratio; the drone only when the model lets it and the
      // record carries an attack for it, so a record without one fights exactly as it did before.
      // The gate holds a drone's damage back to its own first logged tick; a hero is never held.
      const gated = firstDamageGate > 0 && ak >= heroes[aj] && at < firstDamageGate
      if (!gated && (ak < heroes[aj] || (useDrone && me.attack > 0)) && sk.ratio > 0 && sk.enemyCount > 0 && live.length) {
        const ctx = { alive: heroLive.map(k => k + 1), attack: {}, hp: {} }
        for (const k of heroLive) {
          ctx.attack[k + 1] = units[foeSide][k].attack
          ctx.hp[k + 1] = hp[foeSide][k]
        }
        let targets = []
        // V4.1 runtime volley (Kimberly 500955): a named count of weighted
        // hits drawn with replacement instead of distinct declared targets.
        // Only a compiled skill carrying an integer volley > 1 takes this path;
        // every other skill keeps the stock draw and RNG order below.
        const volley = Number.isSafeInteger(sk.volley) && sk.volley > 1
        if (volley) {
          const pool = live
            .map(k => ({ k, w: (units[foeSide][k].slot === GORILLA_SLOT ? sk.gorilla : sk.slots[k + 1]) || 0 }))
            .filter(p => p.w > 0)
          for (let n = 0; n < sk.volley && pool.length; n++) {
            const total = pool.reduce((x, p) => x + p.w, 0)
            if (!(total > 0)) break
            let r = rand() * total
            let i = 0
            while (i < pool.length - 1 && (r -= pool[i].w) > 0) i++
            targets.push(pool[i].k)
          }
        }
        // A rule only orders the hero slots, so a skill that also lands on the Gorilla draws its
        // targets from the measured weights instead.
        if (!volley && sk.rule && sk.enemyCount === 1 && !(sk.gorilla > 0 && live.length > heroLive.length)) {
          const pick = pickTarget(sk.rule, me.slot, ctx)
          if (pick !== undefined) targets = [pick - 1]
        }
        if (!volley && !targets.length) {
          // Otherwise the target is drawn from the slots the log shows this skill hitting.
          const pool = live
            .map(k => ({ k, w: (units[foeSide][k].slot === GORILLA_SLOT ? sk.gorilla : sk.slots[k + 1]) || 0 }))
            .filter(p => p.w > 0)
          for (let n = 0; n < sk.enemyCount && pool.length; n++) {
            const total = pool.reduce((x, p) => x + p.w, 0)
            if (!(total > 0)) break
            let r = rand() * total
            let i = 0
            while (i < pool.length - 1 && (r -= pool[i].w) > 0) i++
            targets.push(pool[i].k)
            pool.splice(i, 1)
          }
        }

        // What the caster carries and what the target carries, against the state the ratio was
        // measured in. The attacker's live dynamic effects are read once per
        // caster turn and reused for each target.
        const casterLive = useBuffs ? liveEffects(aj, ak, at) : null
        const dealtScale = useBuffs ? stateScale(dealtModifier(casterLive), sk.state.dealt, DEALT_STATE_EXPONENT) : 1
        for (const k of targets) {
          // The units this cast's hits resolve on, kept for the removal path below; assigned here
          // rather than after the loop so the hit block keeps its original closing shape, which
          // the detached observers in tests/ and scripts/ anchor on. An empty target list leaves
          // the variable null, which is the same "no enemy targets" the removal path expects.
          if (removalOn) removalEnemyTargets = targets
          const foe = units[foeSide][k]
          const live = useBuffs ? liveEffects(foeSide, k, at) : null
          // Stat 75200 (owner ruling 2026-12-30): proportional reduction of the
          // marked unit's own Attack. The marked unit is the one whose Attack
          // is reduced, so the marker is read from the CASTER's own live
          // effects (casterLive) and applied against that caster's attack on
          // this hit. McGregor's Unyielding Heart schedules the marker with
          // onEnemy: true, which lands it on the marked enemy; that enemy is
          // the caster of its own basic attacks. No engine reader existed
          // before; DEALT_EFFECTS and TAKEN_EFFECTS in src/buffmodel.js do not
          // include 75200, and the static opening fields in src/scalemodel.js
          // are a separate path that never reads live dynamic buffs, so this
          // is the sole reader and does not double count. A unit without the
          // marker falls through with effectiveAttack === me.attack and is
          // bit-identical. With useBuffs false the reader is bypassed.
          const attackReduction75200 = casterLive?.get(75200) ?? 0
          const effectiveAttack = typeof attackReduction75200 === 'number' && Number.isFinite(attackReduction75200) && attackReduction75200 > 0
            ? me.attack * Math.max(0, 1 - attackReduction75200) : me.attack
          // A crit is the engine's own - the ratio was measured on hits that were not critical -
          // so what the target does to one is never already inside it.
          // The caster's own rate, less the points the target takes off it; a target can never
          // take the chance below nothing.
          const critChance = Math.max(0, me.critRate - critChanceCut(foe.critTaken) - critChanceCut(live))
          const critDamage = me.critMult * critDamageShare(foe.critTaken) * critDamageShare(live)
          const crit = rand() < critChance ? critDamage : 1
          const cut = m.defScale > 0 ? m.defScale / (m.defScale + foe.def) : 1
          let takenScale = useBuffs ? stateScale(takenModifier(live), sk.state.taken, TAKEN_STATE_EXPONENT) : 1
          // The live reader already included 0.95^e. Replace only this isolated Swift grant's
          // marginal factor, not the fitted denominator, other states, or the pre-shield order.
          if (live?.get(76050)===.05 && carried[foeSide][k].get(501521)?.swiftSelfMitigation===true &&
              measuredSwiftIncoming(sk)) takenScale*=SWIFT_TAKEN_REPLACEMENT
          if(murphyBaseGrants&&useBuffs)takenScale*=murphyBasePhysicalFactor(murphyBaseGrants[foeSide][k],at,me,sk,live)
          // The counter and the caster's own boosts, against the state the ratio was measured in.
          const counter = counterOver(me.army, foe.army, m, sk.state.countered)
          const statics = staticDealtOf(me, foe) / sk.state.staticDealt
          // What the target brings to the fight.
          const scale = useScale ? scaleOf(baseScale(aj, ak, foeSide, k)) : 1
          const dmg = effectiveAttack * sk.ratio * rate * heroFactor(me.id, m) * (1 - spread + 2 * spread * rand()) * crit * cut * counter * statics * dealtScale * takenScale * scale
          // A shield takes what it can of the hit; only the rest reaches the hit points. The hit
          // itself still counts as damage dealt and taken, as the report counts it.
          let breakProbe=null
          if(luciusBreak?.states[foeSide][k]){
            shieldOf(foeSide,k,at)
            breakProbe=beforeLuciusBreakDebit(luciusBreak,foeSide,k,shields[foeSide][k],at)
          }
          const absorbed = useShields ? absorb(foeSide, k, Math.min(shieldOf(foeSide, k, at), dmg)) : 0
          hp[foeSide][k] -= dmg - absorbed
          if (ak < heroes[aj]) dealt[aj][ak] += dmg
          else {
            dealtSupport[aj] += dmg
            if (dealtGorilla && me.slot === GORILLA_SLOT) dealtGorilla[aj] += dmg
          }
          if (wantTaken) { if (k < heroes[foeSide]) taken[foeSide][k] += dmg; else takenSupport[foeSide] += dmg }
          if (bucketMs) dmgSum[aj][bucket] += dmg
          hits.push({ slot: foe.slot, damage: dmg, crit: crit > 1, absorbed, hpAfter: Math.max(0, hp[foeSide][k]) })
          if (adamCounter) {
            // This hit is a possible counter trigger, and the last target of
            // the caster's own most recent cast.
            recordAdamCounterTrigger(foeSide, k, aj, ak, at, dmg)
            if (ak < heroes[aj]) adamCounterRun.lastTarget[aj][ak] = { side: foeSide, index: k }
          }
          // The Gorilla's counter records the caster of this hit as the trigger's attacker.
          if (gorillaCounter) recordGorillaCounterTrigger(foeSide, k, aj, ak, at, dmg)
          if(breakProbe){
            const uncertainPacketClock=Number.isSafeInteger(sk.volley)&&sk.volley>1||
              potentialLuciusShieldAt(luciusBreak,foeSide,k,{at,next,hp,basics:luciusBasics,lastProxy:luciusLastProxy})
            const converted=finishLuciusBreakDebit(luciusBreak,breakProbe,{at,hostileRegular:ak<heroes[aj],damage:dmg,absorbed,hp,carried,next,counts:luciusBreakCounts,uncertainPacketClock})
            if(converted&&events)hits[hits.length-1].modeledLuciusShieldBreak=converted
          }
          if (murphyObserver && ak < heroes[aj] && k < heroes[foeSide]) {
            const hit = hits[hits.length - 1]
            const observation = murphyObserver.inspect(carried[foeSide][k], live, at, me, sk, hit)
            if (observation) hit.murphyTypedApplicability = observation
          }
        }
      }

      const baseBarrier=murphyBaseGrants&&useBuffs&&ak<heroes[aj]&&murphyBaseCastSpec(me,sk)
      if(baseBarrier&&heroes[aj]===5){
        const recipients=[]
        // Deterministic source scope, no random target draws or back-row fallback.
        for(let k=0;k<baseBarrier.targetCount;k++)if(hp[aj][k]>0&&units[aj][k].target!==false){
          murphyBaseGrants[aj][k]={at,until:at+baseBarrier.windowMs,valueBps:baseBarrier.valueBps}
          if(events)recipients.push(k+1)
        }
        if(events)murphyBaseGrantNote={markerId:sk.id,statId:76051,grantedAt:at,
          expiresAt:at+baseBarrier.windowMs,valueBps:baseBarrier.valueBps,recipients}
      }
      if (useBuffs && sk.buffs.length) {
        // A declared stacking grant under `dispelInstances` (on unless it is explicitly false)
        // hands out instances instead of the stock single entry. Null in every other case, so the
        // chain below is the stock chain.
        const removalGrant = removalInstances ? removalInstanceGrantOf(sk.id) : null
        // The declared ids the compiled skill actually carries. A declared id it does not carry
        // (501741 has no effect the engine reads, so the stock compiler drops it) is granted by the
        // same branch, to the same recipient, with an empty effect map.
        const removalGrantCompiled = removalGrant ? new Set(sk.buffs.map(b => b.id)) : null
        // The cast hands its buffs to the units the log shows them land on: the caster's own side,
        // the caster itself included, or the enemy side.
        for (const buff of sk.buffs) {
          const side = buff.onEnemy ? foeSide : aj
          const pool = slots
            .filter(k => hp[side][k] > 0)
            .map(k => ({ k, w: (buff.slots.get(k + 1) || 0) + (!buff.onEnemy && k === ak ? buff.selfWeight : 0) }))
            .filter(p => p.w > 0)
          for (let n = 0; n < buff.count && pool.length; n++) {
            const total = pool.reduce((x, p) => x + p.w, 0)
            let r = rand() * total
            let i = 0
            while (i < pool.length - 1 && (r -= pool[i].w) > 0) i++
            const { k } = pool[i]
            const target = units[side][k]
            const regular = k < heroes[side]
            const adamEwSpike = isAdamEwSpikeWrite(me.id, sk.id, buff.id, buff.onEnemy)
            const sarahAircraft = isSarahAircraftAllyWrite(me.id, sk.id, buff.id, buff.onEnemy)
            if (adamEwSpike && !allowsAdamEwRecipient(regular, target.slot, target.army)) {
              // Keep original RNG/pool depletion; refuse only this ineligible write.
              adamExcludedRecipients++
            } else if (buff.id===502225 && sk.id===502215 && side===aj && ak<heroes[aj] && me.slot===ak+1 &&
                heroes[side]===5 && regular && opts.adamBaseScopes?.[side] &&
                excludesAdamBaseAlly(opts.adamBaseScopes[side],side,me,sk,buff,target,k)) {
              // No replacement or deletion. Other writers of this marker remain intact.
              adamBaseExclusionsBySide[side]++
            } else if (sarahAircraft && !allowsSarahAircraftRecipient(regular, target.army)) {
              sarahExcludedRecipients++
            } else if (me.id === 50026 && excludesScarlettAllyWrite({
              pvp:true, heroId:me.id, skillId:sk.id, effectId:sk.id===502615?5026150:sk.id===502625?5026250:null,
              markerId:buff.id, onEnemy:buff.onEnemy, casterRegular:ak<heroes[aj], recipientRegular:regular,
              casterSlot:me.slot, recipientSlot:target.slot
            })) {
              scarlettExcludedRecipients++
            } else if (excludesWilliamsFrontWrite({
              heroId: me.id, skillId: sk.id, markerId: buff.id, onEnemy: buff.onEnemy,
              recipientRegular: regular, recipientSlot: target.slot
            })) {
              williamsExcludedRecipients++
            } else {
              // Keep the existing random draw. Current model ATTACK equals its
              // explicit starting ATTACK only in this fully matched, no-active-buff prefix.
              const selected = opts.marshallSides?.[side] === true && me.id === 50008 &&
                sk.id === 500825 && buff.id === 500825 ? marshallRapidStartRecipient({
                  mode: 8, openingRankVerified: true, at, heroId: me.id, casterRegular: ak < heroes[aj],
                  skillId: sk.id, markerId: buff.id, markerEffects: buff.effects, onEnemy: buff.onEnemy,
                  count: buff.count, incumbentIndex: k,
                  originals: units[side].slice(0, heroes[side]).map((u, j) => ({
                    index: j, slot: u.slot, regular: true, attack: u.attack, hp: hp[side][j],
                    rankUnchanged: ![...carried[side][j].values()].some(b => b.until > at)
                  }))
                }, true) : k
              if (selected !== k) marshallRapidStartRedirects++
              const recipient = units[side][selected]
              const ewAdamGrant=adamEwSpike && side===aj && ak<heroes[aj] && me.slot===ak+1 &&
                heroes[side]===5 && selected<heroes[side] ? adamEwMitigationGrant(opts.adamEwScopes?.[side],side,me,sk,buff,recipient,selected,carried[side][selected],at) : null
              if (removalGrant && removalGrant.ids.includes(buff.id)) {
                // The stock recipient draw above is reused and no new draw is made: the declared
                // grant writes `count` instances, capped, where the stock chain writes one entry.
                // ASSUMPTION (cap): a grant at the cap adds nothing (alternative: a refresh).
                // ASSUMPTION (pair): the wire grants and removes 501740 and 501741 together, so a
                // declared id the compiled skill drops follows the first id's recipient, count and
                // lifetime, and carries no effect.
                const own = carried[side][selected]
                for (const id of removalGrant.ids) {
                  own.set(id, grantInstances(own.get(id), {
                    at, every: buff.every,
                    effects: removalGrantCompiled.has(id) ? buff.effects : new Map(),
                    count: buff.count, cap: removalGrant.cap
                  }))
                }
              } else if (buff.id === 502119 && opts.luciusAirOnlyScopes?.length && excludesLuciusAircraftMarker(opts.luciusAirOnlyScopes, {
                hero: me.id, ownerSide: aj, ownerSlot: me.slot, ownerRegular: ak < heroes[aj],
                side, skillId: sk.id, marker: buff.id, onEnemy: buff.onEnemy, effects: buff.effects,
                targetRegular: selected < heroes[side], targetHero: recipient.id, targetArmy: recipient.army, targetSlot: recipient.slot
              })) luciusAircraftExcludedRecipients++
              else if (buff.id === 502119 && side === aj && ak < heroes[aj] && me.slot === ak+1 &&
                heroes[side] === 5 && selected < heroes[side] && opts.luciusBaseRecipientScopes?.[side] &&
                excludesLuciusBaseRecipient(opts.luciusBaseRecipientScopes[side], side, me, sk, buff, recipient, selected+1)) {
                luciusBaseExclusionsBySide[side]++
              } else if (buff.id === 500832 && side === aj && ak < heroes[aj] &&
                heroes[side] === 5 && selected < heroes[side] &&
                usesMarshallAttackWindow(opts.marshallAttackWindows?.[side], me, recipient, sk, buff, at) &&
                hp[side].slice(0, 5).every(value => value > 0)) {
                marshallAttackWindowsShortened++
                carried[side][selected].set(buff.id, { until: at + MARSHALL_ATTACK_WINDOW_MS, effects: buff.effects })
              } else if (buff.id === 500815 && side === aj && ak < heroes[aj] &&
                heroes[side] === 5 && selected < heroes[side] &&
                usesMarshallTeamAttackWindow(opts.marshallTeamAttackScopes?.[side], me, sk, buff, at)) {
                // Nominal 8000 ms at the modelled grant of the first cast only; the
                // recipient draw, the value and every later application stay stock.
                marshallTeamGrantsBySide[side]++
                carried[side][selected].set(buff.id, { until: at + MARSHALL_TEAM_ATTACK_WINDOW_MS, effects: buff.effects })
              } else if (buff.id === 500815 && side === aj && ak < heroes[aj] &&
                heroes[side] === 5 && selected < heroes[side] &&
                usesMarshallBaseWindow(opts.marshallBaseScopes?.[side], side, me, sk, buff, recipient, selected)) {
                marshallBaseGrantsBySide[side]++
                carried[side][selected].set(buff.id, { until:at+MARSHALL_BASE_WINDOW,
                  primaryStockOrderUntil:at+buff.every, effects:buff.effects })
              } else if (ewAdamGrant) {
                carried[side][selected].set(buff.id,ewAdamGrant.entry)
                if(ewAdamGrant.amount)adamEwAmountGrantsBySide[side]++
                if(ewAdamGrant.window)adamEwWindowGrantsBySide[side]++
              } else if (buff.id===502225 && sk.id===502215 && side===aj && ak<heroes[aj] && me.slot===ak+1 &&
                heroes[side]===5 && selected<heroes[side] && opts.adamBaseScopes?.[side] &&
                usesAdamBaseAmount(opts.adamBaseScopes[side],side,me,sk,buff,recipient,selected)) {
                // Replace this retained write only. Never edit the compiled .11 map or a previous owner's grant.
                const effects=new Map(buff.effects)
                effects.set(76050,ADAM_BASE_NOMINAL)
                // End only this owner's numerical effect early; until stock expiry,
                // preserve its Map position if another marker writes the same stat.
                const grant=ADAM_BASE_WINDOW_MS===null?{until:at+buff.every,effects}:
                  {until:at+ADAM_BASE_WINDOW_MS,primaryStockOrderUntil:at+buff.every,effects}
                carried[side][selected].set(buff.id,grant)
                adamBaseAmountGrantsBySide[side]++
              } else if (buff.id === 500715 && side === aj && ak < heroes[aj] &&
                heroes[side] === 5 && selected < heroes[side] &&
                usesWilliamsTopWindow(opts.williamsTopScopes?.[side], side, me, sk, buff, recipient, selected)) {
                williamsTopGrantsBySide[side]++
                carried[side][selected].set(buff.id, { until:at+WILLIAMS_TOP_WINDOW,
                  primaryStockOrderUntil:at+buff.every, effects:buff.effects })
              } else if (buff.id===502625 && sk.id===502625 && side===aj && ak<heroes[aj] &&
                heroes[side]===5 && selected<heroes[side] &&
                usesScarlettArmor(opts.scarlettArmorScopes?.[side],side,me,sk,buff,recipient,selected)) {
                // A retained, existing non-self grant. Keep Map insertion/replacement and stock lifetime.
                const effects=new Map(buff.effects)
                effects.set(75251,opts.scarlettArmorScopes[side].amountBps/10000)
                carried[side][selected].set(buff.id,{until:at+buff.every,effects})
                scarlettArmorGrantsBySide[side]++
              } else if (buff.id === 502615 && side === aj && selected === ak && ak < heroes[aj] &&
                heroes[side] === 5 && opts.scarlettTopScopes?.[side]?.side===side &&
                usesScarlettTopWindow(opts.scarlettTopScopes[side],me,sk,buff)) {
                scarlettTopGrantsBySide[side]++
                carried[side][selected].set(buff.id, { until:at+SCARLETT_TOP_WINDOW,
                  primaryStockOrderUntil:at+buff.every, effects:buff.effects })
              } else if (buff.id === 502115 && side === aj && ak < heroes[aj] &&
                heroes[side] === 5 && selected < heroes[side] &&
                opts.luciusBasePrimaryScopes?.[side]?.side===side&&
                usesLuciusBasePrimaryWindow(opts.luciusBasePrimaryScopes?.[side],me,sk,buff)) {
                // A nominal expiry for this retained primary only. No donor
                // targeting, grant timing, secondary effect or redraw.
                luciusBasePrimaryGrantsBySide[side]++
                carried[side][selected].set(buff.id, { until: at + LUCIUS_BASE_PRIMARY_MS,
                  primaryStockOrderUntil: at + buff.every, effects: buff.effects })
              } else if (link?.mitigation===buff && link.children.has(as) && sk.id===501562 &&
                  side===aj && selected===ak && regular) {
                // One persistent self marker. A repeat refreshes this same marker; it never
                // accumulates. No marker exists until a real linked self-grant dispatches.
                carried[side][selected].set(buff.id,{until:Infinity,effects:buff.effects,swiftSelfMitigation:true})
              } else if (link?.stack===buff && link.children.has(as) && sk.id===501562 &&
                  side===aj && selected===ak && regular) {
                // One self grant per linked tactic, not per hit, projectile or
                // unrelated cast. Replace the old 75151 grant, never multiply it
                // again. Keep the fitted dealt-state denominator/exponent and RNG.
                // Steps are additive until battle end and uncapped per the tooltip:
                // 10% (4/5-star) or 5% (2/3-star through stackDivisor 20). Archive
                // 1.0.328's max_level=4 conflicts; follow the tooltip per ruling.
                const own=carried[side][selected]
                const stacks=(own.get(buff.id)?.swiftStacks??0)+1
                const divisor=link.stackDivisor??10
                own.set(buff.id,{until:Infinity,swiftStacks:stacks,effects:new Map([[75151,stacks/divisor]])})
              } else {
                carried[side][selected].set(buff.id, { until: at + buff.every, effects: buff.effects })
                // This is a real 76051 write by the owner's support tactic, not
                // proof of a later 500641 application, amount, or recipient.
                if(murphy&&sk===murphy.parent&&side===aj&&selected<heroes[side]&&hp[side][selected]>0&&
                   buff.id===500615&&buff.onEnemy===false&&buff.effects.get(76051)>0)murphyGrant=true
                if (murphyObserver && buff.id === 500615)
                  murphyObserver.wrote(carried[side][selected], aj, me, sk, buff, at)
              }
            }
            pool.splice(i, 1)
          }
        }
      }
      if (useShields && sk.shield && !silentAid) {
        if(luciusAid&&sk===luciusAid.child)luciusLastProxy[aj][ak]=at
        // The cast hands its shield to the units of its own side the log shows it land on, split
        // the way the log splits it. A caster with an attack gives what the log measured per point
        // of attack; the drone has none and gives the measured amount.
        const amount = sk.shield.perAttack != null && me.attack > 0 ? sk.shield.perAttack * me.attack : sk.shield.perCast
        const pool = units[aj]
          .map((u, k) => ({ k, w: u.target !== false && hp[aj][k] > 0 ? sk.shield.slots.get(u.slot) || 0 : 0 }))
          .filter(p => p.w > 0)
        const total = pool.reduce((x, p) => x + p.w, 0)
        for (const p of pool) {
          // Keep the full incumbent denominator. No reroll or redistribution.
          if (sk.shield[SCARLETT_NO_SELF_SHIELD] === true && me.id === 50026 && sk.id === 502615 &&
              ak < heroes[aj] && p.k === ak) {
            scarlettExcludedSelfShieldShares++
            continue
          }
          // A second application from the same skill replaces the first, as a buff does.
          const list = shields[aj][p.k]
          for (let i = list.length - 1; i >= 0; i--) if (list[i].skill === sk.id) list.splice(i, 1)
          list.push({ skill: sk.id, until: at + sk.shield.every, left: (amount * p.w) / total })
          if(luciusBreak)tagLuciusBreakShield(luciusBreak,aj,ak,p.k,sk,list[list.length-1],hp)
        }
      }
      if (removalOn) {
        // The cast's removals, after its own buff writes and its shield grant and before the
        // settle hooks: the engine's counterpart of "same timestamp, order after the hit and the
        // adds". Only a declared clause runs; a cast without one reads nothing and writes nothing.
        const clause = declaredRemovalClauseOf(sk.id)
        if (clause) {
          let removed = 0
          const removedIds = []
          const applyTo = (side, k, ids) => {
            const list = carried[side][k]
            for (const id of ids) {
              const entry = list.get(id)
              // A removal checks liveness first and takes at most one instance per id per target
              // per cast; one that finds nothing changes nothing and counts nothing.
              if (!liveInstancesOf(entry, at).length) continue
              removed++
              removedIds.push(id)
              removalTally.byId.set(id, (removalTally.byId.get(id) ?? 0) + 1)
              if (!removalInstances) continue
              if (Array.isArray(entry.instances)) {
                // ASSUMPTION (order): the oldest live instance goes first.
                removeOldestInstance(entry, at)
                if (!entry.instances.length) list.delete(id)
                else entry.until = Math.max(...entry.instances.map(inst => inst.until))
              } else {
                list.delete(id)
              }
            }
          }
          if (clause.self.length) applyTo(aj, ak, clause.self)
          // The ally sweep covers the other units of the caster's side; the caster is `self`.
          if (clause.own.length) for (const k of slots) if (k !== ak && hp[aj][k] > 0) applyTo(aj, k, clause.own)
          // The enemy clause applies to the units this cast's hits resolved on.
          if (clause.enemy.length && removalEnemyTargets) for (const k of removalEnemyTargets) applyTo(foeSide, k, clause.enemy)
          if (removed) { removalTally.casts++; removalTally.instances += removed }
          // The diagnostic event names the casting skill in its own field, never in `skillId`:
          // a reader that counts a trace's casts by skill id must not count this event as one.
          // It is emitted only when the cast removed something: a cast that finds nothing live
          // changes nothing, counts nothing and leaves no event in the trace.
          if (removalInstances && events && removed) events.push({
            t: at, side: aj, slot: me.slot, heroId: me.id, removalSkillId: sk.id,
            modeledTrigger: 'removal-instances', removed: removedIds,
            instancesAfter: Object.fromEntries(clause.self.map(id => [id, liveInstancesOf(carried[aj][ak].get(id), at).length])),
            effectsAfter: Object.fromEntries(liveEffects(aj, ak, at)),
            hp: [hp[0].map(v => Math.max(0, num(v))), hp[1].map(v => Math.max(0, num(v)))]
          })
        }
      }
      if (adamCounter) {
        // The type-8 counter-state markers of this cast. Recipients are drawn
        // from the same weighted pool shape the stock buff loop uses, but from
        // the counter's own stream: a marker that changes nothing must not move
        // the main line's random sequence.
        const markers = adamCounterMarkerSkills[aj][ak][as]
        if (markers) for (const marker of markers) {
          const side = marker.onEnemy ? foeSide : aj
          const markerPool = slots
            .map(k => ({ k, w: (marker.slots.get(k + 1) || 0) + (!marker.onEnemy && k === ak ? marker.selfWeight : 0) }))
            .filter(p => hp[side][p.k] > 0 && p.w > 0)
          for (let n = 0; n < marker.count && markerPool.length; n++) {
            const total = markerPool.reduce((x, p) => x + p.w, 0)
            let r = counterRand() * total
            let i = 0
            while (i < markerPool.length - 1 && (r -= markerPool[i].w) > 0) i++
            adamCounterRun.markers[side][markerPool[i].k].set(marker.id, at + marker.every)
            markerPool.splice(i, 1)
          }
        }
      }
      if (burnTrace) burnTrace(aj, me, as, sk, hits)
      note(hits)
      if(luciusAid&&sk===luciusAid.parent&&hits.length){
        // Count actual completed own normal dispatches from the beginning,
        // including fully absorbed hits. No wall-clock, ally or tactic credit.
        const count=++luciusBasics[aj][ak]
        if(count%2===0&&soleLuciusAidHolder(units[aj],hp[aj],heroes[aj],ak)&&luciusLastProxy[aj][ak]!==at){
          const aid=luciusAid.child,sh=aid.shield,w=sh.slots.get(me.slot)
          const amount=sh.perAttack!=null&&me.attack>0?sh.perAttack*me.attack:sh.perCast
          const share=(amount*w)/w
          if(Number.isFinite(share)&&share>0){
            // Exact native one-holder fitted amount and same-skill replacement.
            const list=shields[aj][ak]
            for(let i=list.length-1;i>=0;i--)if(list[i].skill===aid.id)list.splice(i,1)
            list.push({skill:aid.id,until:at+sh.every,left:share})
            if(luciusBreak)tagLuciusBreakShield(luciusBreak,aj,ak,ak,aid,list[list.length-1],hp,true)
            luciusAidGrants[aj]++
            if(bucketMs)castSum[aj][bucket]++
            if(events)events.push({t:at,side:aj,slot:me.slot,heroId:me.id,skillId:aid.id,
              modeledParentSkillId:sk.id,modeledTrigger:'own-second-basic-sole-holder',
              modeledAidShield:{slot:me.slot,amount:share,until:at+sh.every},hits:[],
              hp:hp.map(s=>s.map(v=>Math.max(0,num(v))))})
          }
        }
      }
      settleStorm(storm,{aj,ak,as,at,dvaImpact,hits,next,hp,carried,grants:stormGrants,shortened:stormShortened})
      settleSteel(steel,{aj,ak,as,at,hits,next,hp,carried,grants:steelGrants,shortened:steelShortened})
      settleLuciusBreak(luciusBreak,{aj,ak,as,at,hits,next,hp,carried,counts:luciusBreakCounts})
      if (adamCounter && adamCounterRun.pending.length) settleAdamCounter(at, bucket)
      if (gorillaCounter) {
        // A responder's own Riot Shot dispatches are the arming count: a cast is a cast whether or
        // not it landed, as on the wire, where a cast is an action with a declare.
        if (gorillaCounterRows[aj][ak].includes(as)) gorillaCounterRun.ownCasts[aj][ak]++
        if (gorillaCounterRun.pending.length) settleGorillaCounter(at, bucket)
      }
      if(murphyGrant){
        // Count once per actual parent grant dispatch (not per recipient).
        // Keep the former inert scheduler slot as a silent random draw; it has
        // no combat payload, so changing bookkeeping need not change any hit.
        murphyDeclarations[aj]++
        if(bucketMs)castSum[aj][bucket]++
        if(events)events.push({t:at,side:aj,slot:me.slot,heroId:me.id,skillId:murphy.child.id,
          modeledParentSkillId:sk.id,modeledTrigger:'own-ally-grant',hits:[],
          hp:hp.map(s=>s.map(v=>Math.max(0,num(v))))})
      }
      // Only a completed same-owner parent dispatch with an attempted target earns one
      // credit per already-carried component. Absorption, zero damage and HP loss are
      // not trigger conditions. Sibling/other equal-time draws keep ordinary tie handling.
      if(link?.parent===as&&hits.length)for(const child of link.children)next[aj][ak][child]=at
    }

    if (bucketMs) {
      const end = Math.min(Math.min(Math.floor(t / bucketMs), nb - 1) + 1, nb)
      for (let x = lastBucket; x < end; x++) settle(x)
    }
    if (events) trace = events

    // A fight that runs out of time is decided the way the game decides it: by the troops each
    // side still has. Only a fight that ends with both sides level stays a draw, and a record
    // that carries no soldier counts has nothing to decide by.
    const [x, y] = [0, 1].map(j => !outOf(j))
    if (x !== y) wins[x ? 0 : 1]++
    else if (!x) wins[2]++
    else {
      const [ta, tb] = [troopsOf(0), troopsOf(1)]
      wins[ta === tb ? 2 : ta > tb ? 0 : 1]++
    }
    seconds += t / 1000
    if (wantTroops) for (const j of [0, 1]) troopsSum[j] += troopsOf(j)
    if (batchSize && (run + 1) % batchSize === 0 && run + 1 < runs) yield run + 1
  }

  const result = { wins, runs, seconds: seconds / runs, damage: dealt.map(s => s.map(v => v / runs)) }
  const marshallTeamAttackWindowsShortened = marshallTeamGrantsBySide[0] + marshallTeamGrantsBySide[1]
  const luciusBasePrimaryWindowsShortened = luciusBasePrimaryGrantsBySide[0] + luciusBasePrimaryGrantsBySide[1]
  if (scarlettArmorGrantsBySide.some(Boolean) || adamBaseAmountGrantsBySide.some(Boolean) || adamBaseExclusionsBySide.some(Boolean) || adamExcludedRecipients > 0 || sarahExcludedRecipients > 0 || scarlettExcludedRecipients > 0 || scarlettExcludedSelfShieldShares > 0 || williamsExcludedRecipients > 0 || luciusAircraftExcludedRecipients > 0 || marshallRapidStartRedirects > 0 || marshallAttackWindowsShortened > 0 || marshallTeamAttackWindowsShortened > 0 || luciusBasePrimaryWindowsShortened > 0 || luciusBaseExclusionsBySide.some(Boolean) || williamsTopGrantsBySide.some(Boolean) || marshallBaseGrantsBySide.some(Boolean) || scarlettTopGrantsBySide.some(Boolean)) result.engineRules = {
    ...(scarlettArmorGrantsBySide.some(Boolean)?{scarlettArmorGrantsBySide}:{}),
    ...(adamBaseAmountGrantsBySide.some(Boolean)?{adamBaseAmountGrantsBySide}:{}),
    ...(adamBaseExclusionsBySide.some(Boolean)?{adamBaseExclusionsBySide}:{}),
    ...(adamExcludedRecipients > 0 ? { adamExcludedRecipients } : {}),
    ...(sarahExcludedRecipients > 0 ? { sarahExcludedRecipients } : {}),
    ...(scarlettExcludedRecipients > 0 ? { scarlettExcludedRecipients } : {}),
    ...(scarlettExcludedSelfShieldShares > 0 ? { scarlettExcludedSelfShieldShares } : {}),
    ...(luciusAircraftExcludedRecipients > 0 ? { luciusAircraftExcludedRecipients } : {}),
    ...(williamsExcludedRecipients > 0 ? { williamsExcludedRecipients } : {}),
    ...(marshallRapidStartRedirects > 0 ? { marshallRapidStartRedirects } : {}),
    ...(marshallAttackWindowsShortened > 0 ? { marshallAttackWindowsShortened } : {}),
    ...(marshallTeamAttackWindowsShortened > 0 ? { marshallTeamAttackWindowsShortened, marshallTeamGrantsBySide } : {}),
    ...(williamsTopGrantsBySide.some(Boolean) ? { williamsTopGrantsBySide } : {}),
    ...(marshallBaseGrantsBySide.some(Boolean) ? { marshallBaseGrantsBySide } : {}),
    ...(scarlettTopGrantsBySide.some(Boolean) ? { scarlettTopGrantsBySide } : {}),
    ...(luciusBaseExclusionsBySide.some(Boolean) ? { luciusBaseExclusionsBySide } : {}),
    ...(luciusBasePrimaryWindowsShortened > 0 ? { luciusBasePrimaryGrantsBySide } : {})
  }
  if (adamCounter && (adamCounter.hits.some(Boolean) || adamCounter.skippedWithoutNormalAttack > 0)) result.engineRules = { ...result.engineRules, adamCounterDefense: {
    counterHitsBySide: adamCounter.hits, counterDamageBySide: adamCounter.damage,
    recursionSuppressed: adamCounter.suppressed, noTarget: adamCounter.noTarget,
    skippedWithoutNormalAttack: adamCounter.skippedWithoutNormalAttack,
    skippedReason: ADAM_COUNTER_DEFENSE_NO_NORMAL_ATTACK_REASON,
    targetWindowMs: ADAM_COUNTER_TARGET_WINDOW_MS, cooldownGate: false,
    evidence: 'skill-table-estimate', reportVerified: false } }
  // The Gorilla counter receipt exists only in the arm that asked for it. hitsBeforeArming counts
  // the hits on an unarmed responder (one per hit, so a multi-hit cast counts once per hit);
  // noTarget counts the triggers whose caster could not be hit; castGateRefused counts the
  // triggers of a responder the cast gate would refuse (no attack property, or a drone-off model).
  if (gorillaCounter) result.engineRules = { ...result.engineRules, gorillaCounter: {
    counterHitsBySide: gorillaCounter.hits, counterDamageBySide: gorillaCounter.damage,
    recursionSuppressed: gorillaCounter.suppressed, hitsBeforeArming: gorillaCounter.hitsBeforeArming,
    responderDown: gorillaCounter.responderDown, noTarget: gorillaCounter.noTarget,
    castGateRefused: gorillaCounter.castGateRefused,
    armingOwnCasts: GORILLA_COUNTER_ARMING_OWN_CASTS, targetRule: GORILLA_COUNTER_TARGET_RULE,
    cooldownGate: false, evidence: 'wire-measured-arming-and-target-rule', reportVerified: false } }
  if (droneNote?.skipped.some(Boolean)) result.droneDirectDamageSkipped = droneNote.skipped
  if (chipNote) result.chipNote = chipNote
  if (opts.support) result.damageSupport = dealtSupport.map(v => v / runs)
  if (dealtGorilla) result.damageGorilla = dealtGorilla.map(v => v / runs)
  if (wantTaken) {
    result.taken = taken.map(s => s.map(v => v / runs))
    result.takenSupport = takenSupport.map(v => v / runs)
  }
  if (wantTroops) {
    result.troops = troopsSum.map(v => v / runs)
    result.troopsStart = units.map(s => s.reduce((n, u) => n + num(u.soldiers), 0))
  }
  if (trace) result.trace = trace
  if(adamEwAmountGrantsBySide.some(Boolean))result.engineRules={...result.engineRules,adamEwAmountGrantsBySide}
  if(adamEwWindowGrantsBySide.some(Boolean))result.engineRules={...result.engineRules,adamEwWindowGrantsBySide}
  if(adamEwAmountGrantsBySide.some(Boolean)||adamEwWindowGrantsBySide.some(Boolean))recordAdamEwCompletedBatch(result,cap)
  if(murphyDeclarations.some(Boolean))result.engineRules={...result.engineRules,murphyTacticDeclarationsBySide:murphyDeclarations}
  if(luciusAidGrants.some(Boolean)||luciusAidSilenced.some(Boolean))result.engineRules={...result.engineRules,luciusAidGrantsBySide:luciusAidGrants,luciusAidSilencedBySide:luciusAidSilenced}
  if(openingCasts)result.openingCasts=openingCasts
  if(dvaCounts.some(Boolean))result.engineRules={...result.engineRules,dvaOpeningCastsBySide:dvaCounts}
  if(stormGrants.some(Boolean))result.engineRules={...result.engineRules,dvaStormGrantsBySide:stormGrants,dvaStormShortenedBySide:stormShortened}
  if(steelGrants.some(Boolean))result.engineRules={...result.engineRules,dvaSteelGrantsBySide:steelGrants,dvaSteelShortenedBySide:steelShortened}
  if(luciusBreakCounts.some(c=>c?.grants>0))result.engineRules={...result.engineRules,luciusBreakSpeedBySide:luciusBreakCounts.map(c=>c?.grants>0?c:null)}
  // The removal counters live under their own key, not in engineRules, and only when something
  // was counted: a battle in which no declared clause ever found a live instance returns exactly
  // the object it returned before this increment.
  if (removalTally && removalTally.instances > 0) result.removalObservation = {
    castsWithRemoval: removalTally.casts,
    instances: removalTally.instances,
    instancesById: Object.fromEntries([...removalTally.byId].sort((a, b) => a[0] - b[0]))
  }
  if (bucketMs) {
    const buckets = []
    for (let b = 0; b < nb; b++) {
      if (!samples[b]) continue
      buckets.push({
        t: b * bucketMs,
        samples: samples[b],
        hp: [hpSum[0][b].map(v => v / samples[b]), hpSum[1][b].map(v => v / samples[b])],
        damage: [dmgSum[0][b] / samples[b], dmgSum[1][b] / samples[b]],
        casts: [castSum[0][b] / samples[b], castSum[1][b] / samples[b]],
        alive: [aliveSum[0][b] / samples[b], aliveSum[1][b] / samples[b]]
      })
    }
    result.series = { bucketMs, buckets }
  }
  return result
}
