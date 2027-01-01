// The v4 trial simulator. A hero no longer deals a flat output every second: it casts the skills
// the sample pool has seen it cast, each on the interval the action log shows, and a hit uses the
// damage per point of attack that skill was measured with. The shape of the result is the shape
// v3 returns, so the same evaluator scores both.
//
// Buffs are in: a cast hands the buffs the log shows it apply to the units the log shows them
// land on, and a hit is scaled by the buff state of its caster and its target against the state
// the skill's ratio was measured in. The ratio is measured on real hits, and 99.5% of them land
// on a buffed target, so the measured ratio already carries the average buff; dividing by the
// measured state is what keeps the buff from being counted twice. That division is applied at the
// exponent the log supports rather than at full strength: within one caster, one skill and one
// target the damage moves 0.653 and 0.098 of the way the state does. An effect the engine does
// not read is missing from both sides of that division and cancels out (see src/buffmodel.js).
//
// Shields are in: a cast hands the shield the log shows it hand to the units of its own side the
// log shows it land on, and a hit eats the shield before it reaches the hit points. The measured
// ratio is the whole hit, shield included, so the shield is what keeps a protected unit alive.
//
// The damage-taken scale is in: a hit is scaled by what the target brings to the fight - the
// resistance package it stands with, the power of the two sides and its gear - so a hit is not the
// flat value the skill table predicts for it (see src/scalemodel.js).
//
// Skill levels are in: a hit is scaled by what the level the record carries for that skill does
// to the damage it deals, against the level its ratio was measured at (see src/dict/skilllevels.js).
// Only a skill the log shows moving with its level is scaled, and only within the levels the log
// shows.
//
// The drone deals damage: it casts the skills the log shows it cast and a hit is measured per
// point of its own attack, the way a hero's is. What it deals stays out of the hero rows, because
// a report counts a hero's share of its side's damage over the heroes alone. The report totals far
// more damage for a drone than its hits add up to (see docs/simulator.md); only what the log shows
// it land is replayed.
//
// In the engine, read off the units themselves rather than off a cast: what a target does to a
// critical hit on it (src/critmodel.js), the troop-type attack boost and the counter boost a
// caster carries, and the troop counter applied over the state its ratio was measured in
// (src/counterstate.js). Each of the last three is already inside the measured ratio, so a hit is
// scaled by what this fight has against what the ratio was measured under.
//
// Not in the engine: the crit rate and attack speed buffs, for the reason src/buffmodel.js gives,
// and the damage the Gorilla deals. The Gorilla is on the field as a target with the hit points
// and the soldiers the report gives it.
import { skillOf } from './skillmodel.js'
import { skillLevels } from './dict/skilllevels.js'
import { droneSkills } from './dict/droneskills.js'
import { DRONE_KIT_BURST_DEFAULT, DRONE_KIT_BURST_OFFSETS, isDroneKitSkillId } from './drone-kit-burst.js'
import { chipDamageOn, damageSlotOf } from './chip-damage.js'
import { heroSkills } from './dict/heroskills.js'
import { castIntervalOf } from './castinterval.js'
import { gorillaRatioRegistrationAttackEffect, gorillaRatioRegistrationIds } from './sim41-gorilla-riot-cast.js'
import { targetRules, pickTarget } from './targetrules.js'
import { droneReceipt } from './sim-drone-receipt.js'
import { chipReceipt } from './sim-chip-receipt.js'
import { DEALT_STATE_EXPONENT, TAKEN_STATE_EXPONENT, dealtModifier, stateScale, takenModifier } from './buffmodel.js'
import { CRIT_CHANCE_TAKEN, CRIT_DAMAGE_TAKEN, critChanceCut, critDamageShare } from './critmodel.js'
import { counterStateOf, counterOver } from './counterstate.js'
import { staticState } from './dict/staticstate.js'
import { baseLogScale, damageTypeOf, gearOf, resistOf, scaleOf } from './scalemodel.js'
import { attackOf, counterOf, critMultOf, critRateOf, defenseOf, heroFactor, heroesOf } from './sim.js'
import { heroArmy } from './lookup.js'

export const builtinModel4 = {
  id: 'builtin-v4',
  version: 4,
  hero: {},      // hero id -> output factor; 1 when the hero is not listed
  rate: 1,        // scale on the measured damage per point of attack
  defScale: 0,    // 0 leaves the defence cut out: the measured ratio already contains it
  counter: 0.2,   // damage a hero does not deal to the troop type it is countered by
  spread: 0.2,    // every hit varies by +/- this share
  cap: 180,       // seconds after which a fight is decided by the troops each side still has
  buffs: 1,       // 1 lets a cast apply its buffs and scales a hit by them, 0 switches that off
  shields: 1,     // 1 lets a cast hand out its shield and a hit eat it before the hit points, 0 switches that off
  scale: 1,       // 1 scales a hit by what the target brings to the fight, 0 leaves the skill table alone
  drone: 1,       // 1 lets the drone deal the damage the log shows it deal, 0 leaves it handing out buffs only
  seed: 1397
}

export const isV4 = m => !!m && m.version === 4

const num = v => (typeof v === 'number' && Number.isFinite(v) ? v : 0)

// The count that appears most often in a histogram of counts.
const mode = hist => {
  let best = 0, most = -1
  for (const [k, n] of Object.entries(hist || {})) {
    const value = Number(k)
    if (Number.isFinite(value) && n > most) { best = value; most = n }
  }
  return best
}

// The same over the counts above zero. The game splits one cast into the action that hands out a
// buff and the action that hits, and the first declares no enemy at all; a skill that is mostly
// buff would otherwise be measured as one that never reaches anyone.
const modeReaching = hist => {
  let best = 0, most = -1
  for (const [k, n] of Object.entries(hist || {})) {
    const value = Number(k)
    if (Number.isFinite(value) && value > 0 && n > most) { best = value; most = n }
  }
  return best
}

// The buffs a skill applies, as the engine needs them: who carries them, how many units a cast
// reaches, how long they last and what they change. A buff that changes nothing the engine reads,
// or that never lands on a hero, is left out.
function buffsOf(skill) {
  const out = []
  for (const [buffId, b] of Object.entries(skill.buffs || {})) {
    const effects = new Map(Object.entries(b.effects || {}).map(([id, e]) => [Number(id), e.value]))
    const hero = num(b.on?.self) + num(b.on?.ally) + num(b.on?.enemy)
    if (!effects.size || !(hero > 0) || !(b.durationMs > 0) || !(b.n > 0)) continue
    const onEnemy = num(b.on?.enemy) > num(b.on?.self) + num(b.on?.ally)
    const slots = new Map()
    for (const [slot, n] of Object.entries(onEnemy ? b.enemySlots : b.allySlots)) slots.set(Number(slot), n)
    // A buff on the caster's own side also reaches the caster itself.
    const selfWeight = onEnemy ? 0 : num(b.on?.self)
    const count = Math.max(1, Math.round(num(b.perCast) * hero / b.n))
    // A buff whose lifetime is a family (it depends on the caster's skill level or the game
    // version) carries its members and says that `every` is only their median, so no consumer
    // reads that median as the lifetime without seeing the family.
    const family = familyOf(b)
    out.push({
      id: Number(buffId), every: b.durationMs, count, onEnemy, slots, selfWeight, effects,
      ...(family ? { durationMsValues: family, everyIsFamilyMedian: true } : {})
    })
  }
  return out
}

// The distinct lifetimes of a fitted row whose lifetime is not one constant, or null.
const familyOf = row => (row?.durationMsValues && typeof row.durationMsValues === 'object' ? row.durationMsValues : null)

// The shield a skill hands to its own side: what one cast gives in total, what that is per
// point of the caster's attack when the caster has an attack, the slots it lands on and how long
// it lasts. A skill that never shields has none.
function shieldOfSkill(s) {
  const sh = s.shields
  if (!sh || !(sh.n > 0) || !(sh.perCast > 0)) return null
  const slots = new Map()
  let total = 0
  for (const [slot, amount] of Object.entries(sh.slots || {})) {
    const k = /^[1-5]$/.test(slot) ? Number(slot) : slot === 'gorilla' ? GORILLA_SLOT : null
    if (k == null || !(amount > 0)) continue
    slots.set(k, (slots.get(k) || 0) + amount)
    total += amount
  }
  if (!slots.size || !(total > 0)) return null
  const family = familyOf(sh)
  return {
    perCast: sh.perCast, perAttack: sh.perAttack > 0 ? sh.perAttack : null,
    every: sh.durationMs > 0 ? sh.durationMs : Infinity, slots, total,
    ...(family ? { durationMsValues: family, everyIsFamilyMedian: true } : {})
  }
}

// The measured entry a carried skill is read from. A skill the pool has seen is its own entry, as
// long as the pool saw this unit cast it. A skill the pool has never seen is read from a measured
// skill of the same group: the group is one skill at several stars, so the entry that declares the
// same damage ratio is that skill, and the closest star is the next best thing. Only a hit is read
// that way: a source that also hands out a buff or a shield would add an effect whose values for
// this star are unknown, and that changed fights the fallback was never meant to touch. Null when
// the pool has nothing for the unit at all.
const sourceCache = new Map()
function sourceIdOf(id, unitId, opts) {
  const own = skillOf(id)
  if (own) return own.heroes.includes(unitId) ? id : null
  // The gate decides which siblings are eligible below, so it belongs in the key: one process that
  // runs both arms has to get both answers, not whichever one was asked first.
  const key = id + ':' + unitId + (chipDamageOn(opts) ? ':chipDamage' : '')
  if (sourceCache.has(key)) return sourceCache.get(key)
  const d = droneSkills[id]
  let best = null, bestRank = null
  if (d) {
    for (const [other, o] of Object.entries(droneSkills)) {
      const otherId = Number(other)
      if (otherId === id || o.g !== d.g) continue
      const s = skillOf(otherId)
      if (!s || !s.heroes.includes(unitId)) continue
      // A hit and nothing else: a source that only hands out a buff or a shield would add an
      // effect this star's values are unknown for.
      if (!(damageSlotOf(otherId, s.damageOverAttack, opts)?.median > 0) || Object.keys(s.buffs || {}).length || s.shields?.perCast > 0) continue
      // The declared ratio first, the star gap second, the id last, so the choice never depends on
      // the order the table happens to be in. A skill that declares no ratio matches none.
      const rank = [d.r != null && o.r === d.r ? 0 : 1, Math.abs(o.s - d.s), otherId]
      const closer = !bestRank || rank[0] < bestRank[0] || (rank[0] === bestRank[0] && (rank[1] < bestRank[1] || (rank[1] === bestRank[1] && rank[2] < bestRank[2])))
      if (closer) { best = otherId; bestRank = rank }
    }
  }
  sourceCache.set(key, best)
  return best
}

// The source table row of a skill: what it declares for the cast before the first repeat (cd)
// and for the repeat itself (iv). Built once out of the hero skill table.
let sourceRows = null
function sourceRowOf(id) {
  if (!sourceRows) {
    sourceRows = new Map()
    for (const hero of Object.values(heroSkills)) for (const row of hero.skills || []) sourceRows.set(row.id, row)
  }
  return sourceRows.get(id) || null
}

// What a skill's level does to the damage it deals. The ratio the engine reads was measured at the
// level the pool cast that skill at, so a skill keeps that ratio at its reference level and moves
// away from it only as far as the log shows the level to matter (see src/dict/skilllevels.js). A
// skill read from a measured skill of the same group is left alone: its ratio was measured on
// another skill, at that skill's level. So is a record that carries no level, and a skill the log
// shows no level effect for.
function levelFactor(id, source, level) {
  if (id !== source || !(level > 0)) return 1
  const entry = skillLevels[id]
  if (!entry) return 1
  const [reference, exponent, low, high] = entry
  if (!(reference > 0) || !(exponent > 0)) return 1
  return Math.pow(Math.min(high, Math.max(low, level)) / reference, exponent)
}

// The skills a hero casts: the ones it carries that the pool has seen this hero cast, and the ones
// it carries that the pool has only seen a skill of the same group cast. A skill the table does not
// know and no group stands in for, one only other heroes cast, and one that is cast once and does
// nothing the engine reads are left out.
export function loadoutOf(u, opts = {}) {
  const carried = (u.skills || []).map(s => s.skillId)
  const levels = (u.skills || []).map(s => num(s.skillLv))
  const from = carried.map(id => sourceIdOf(id, u.id, opts))
  // A variant read from a measured skill the unit also carries itself would cast that skill twice.
  const own = new Set(carried.filter((id, k) => from[k] === id))
  const used = new Set()
  const kept = []
  carried.forEach((id, k) => {
    const source = from[k]
    if (source == null || used.has(source) || (source !== id && own.has(source))) return
    used.add(source)
    kept.push([id, source, levels[k]])
  })
  return kept
    .filter(([, source]) => {
      const s = skillOf(source)
      if (s.intervalMs > 0) return true
      // Cast once, at the moment the log shows: kept when it damages, hands out a buff or shields.
      return s.firstCastMs != null && (damageSlotOf(source, s.damageOverAttack, opts)?.median > 0 || Object.keys(s.buffs || {}).length > 0 || s.shields?.perCast > 0)
    })
    .map(([id, source, level]) => {
      const s = skillOf(source)
      const state = s.buffState || {}
      const once = !(s.intervalMs > 0)
      // The gap between two casts is the one the skill table declares, unless the log shows the
      // same gap in every report (see scripts/castinterval.mjs). The log still says when the
      // first cast goes off.
      const declared = castIntervalOf(id) || castIntervalOf(source)
      // A skill whose source row declares an opening that differs from its repeat (cd !== iv) and
      // whose fitted entry shows exactly those two numbers opens at the declared cd: the table
      // and the log agree on both, so the opening is not the repeat. Every other skill with a
      // cadence keeps the fitted interval as its opening.
      const row = sourceRowOf(id)
      const declaredOpening = row && row.cd != null && row.iv != null && row.cd !== row.iv &&
        s.firstCastMs === row.cd && s.intervalMs === row.iv ? row.cd : null
      return {
        id,
        // A skill with a cadence is cast on it; one that is cast once goes off at the moment the
        // log shows and never again.
        every: once ? Infinity : (declared ? declared.ms : s.intervalMs),
        at: once ? s.firstCastMs : (declaredOpening ?? s.intervalMs),
        // What the level the record carries for this skill does to it.
        ratio: (damageSlotOf(source, s.damageOverAttack, opts).median ?? 0) * levelFactor(id, source, level),
        enemyCount: modeReaching(s.enemyTargets),
        // The five hero slots, and how often the log shows the skill land on the Gorilla. The
        // drone is never hit, so its share of the declared targets is left out.
        slots: Object.fromEntries(Object.entries(s.enemySlots || {}).filter(([k]) => /^[1-5]$/.test(k)).map(([k, n]) => [Number(k), n])),
        gorilla: num(s.enemySlots?.gorilla),
        rule: s.targetRule && s.targetRule.accuracy >= 0.9 ? targetRules[s.targetRule.name] || null : null,
        // The buff state the ratio was measured in, and the buffs a cast applies.
        state: {
          dealt: state.dealt > 0 ? state.dealt : 1,
          taken: state.taken > 0 ? state.taken : 1,
          // The static state the ratio was measured in: what the casters' own boosts did to its
          // hits, and the share of them that were countered. A skill neither table covers keeps
          // the plain ratio.
          staticDealt: staticState[source]?.[1] > 0 ? staticState[source][1] : 1,
          countered: counterStateOf(source)?.countered ?? 0
        },
        buffs: buffsOf(s),
        shield: shieldOfSkill(s)
      }
    })
    // The kit channel shows three `7001xx` rows per cycle in the log but one damage event: the rows are
    // one cast's phases, and the damage sits on phase 2 — the tick the engine already keeps. With the
    // switch on the row grid is laid over that event, so a kit skill books three damage events instead.
    .flatMap(row => kitBurstRow(opts, row) ? DRONE_KIT_BURST_OFFSETS.map(o => ({ ...row, at: row.at + o })) : [row])
}

// Only a kit skill that repeats is laid out over its cycle: a once-cast kit row keeps the single
// moment the log shows, and the earliest component has to stay on the clock.
const kitBurstRow = (opts, row) => (opts?.droneKitBurst ?? DRONE_KIT_BURST_DEFAULT) &&
  isDroneKitSkillId(row.id) && row.every < Infinity && row.at + Math.min(...DRONE_KIT_BURST_OFFSETS) > 0

// The skills a unit carries that the engine leaves out of its cast list: the pool has never seen
// the unit cast them and no measured skill of the same group stands in for them, or what it read
// from that group is a cast the engine has nothing to do with. A unit that carries none of these
// casts everything it carries.
export function droppedOf(u, opts) {
  const kept = new Set(loadoutOf(u, opts).map(s => s.id))
  return [...new Set((u.skills || []).map(s => s.skillId))].filter(id => !kept.has(id))
}

// What the damage-taken scale reads off a unit: its resistance package, its gear and whether it
// is the Gorilla.
const scaleFields = (u, gorilla) => {
  const gear = gearOf(u)
  return { res: resistOf(u), gearLevel: gear.level, gearPromote: gear.promote, gearTier: gear.tier, gorilla }
}

// The troop-type hero attack boost, by the troop type the engine gives a hero.
const TROOP_BOOST = { tank: 75153, missile: 75154, air: 75155 }
const COUNTER_BOOST = 50151

// What a unit carries that changes a hit without a cast: the troop-type attack boost and the
// counter boost it deals with, and what it does to a critical hit on it. The Gorilla and the drone
// have no troop type, so no boost is read for them.
const staticFields = (u, army) => {
  const out = { boost: 0, counterBoost: 0, critTaken: new Map() }
  const boostId = army ? TROOP_BOOST[army] : null
  for (const e of u?.effects || []) {
    if (e.effectId === boostId) out.boost = num(e.value)
    else if (e.effectId === COUNTER_BOOST) out.counterBoost = num(e.value)
    else if (e.effectId === CRIT_CHANCE_TAKEN || e.effectId === CRIT_DAMAGE_TAKEN) out.critTaken.set(e.effectId, num(e.value))
  }
  return out
}

// What a caster's own static effects do to a hit: the troop-type attack boost always, and the
// counter boost on a hit whose caster counters the troop type of its target.
const staticDealtOf = (me, foe) => {
  const boost = 1 + num(me.boost)
  const counters = !!(me.army && foe.army && counterOf(foe.army, me.army, { counter: 1 }) < 1)
  return counters ? boost * (1 + num(me.counterBoost)) : boost
}

// What one side brings to the fight, with the skill list each hero acts through.
export function lineUp4(side) {
  return heroesOf(side).map((u, k) => {
    const army = heroArmy(u.id)
    return {
      id: u.id,
      hp: num(u.hp),
      attack: attackOf(u),
      def: defenseOf(u),
      critRate: critRateOf(u),
      critMult: critMultOf(u),
      army,
      slot: k + 1,
      soldiers: num(u.soldiers),
      ...scaleFields(u, false),
      ...staticFields(u, army),
      skills: loadoutOf(u)
    }
  })
}

// The units a side brings besides its five heroes. The Gorilla stands in slot 6 with the hit
// points and the soldiers the report gives it and can be hit, and deals nothing itself. The drone
// cannot be hit: it hands out the buffs the log shows it hand out and deals the damage the log
// shows it deal, which a record that carries no attack for it does not have. Every skill ratio was
// measured while those buffs were on the field, so leaving them out would make the engine divide a
// measured state out and multiply nothing back in.
export const GORILLA_SLOT = 6
// Whether a call puts the Gorilla's own rows on the field: the flag, and a registration behind
// it. Only such a call reports what the Gorilla dealt, so every other call keeps the result shape
// it returned before.
export const gorillaCastRegistered = opts => opts?.gorillaCast === true && !!gorillaRatioRegistrationIds(opts?.gorillaRatios)
// Older player snapshots stored this protobuf int64 as a decimal string.
export function gorillaHp(gorilla) {
  const value = gorilla?.hp ?? gorilla?.maxHp
  const hp = typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value
  return Math.max(0, num(hp))
}
// The Gorilla's own rows, compiled the way every other unit's rows are, and only for the rows a
// projection registered. The registration is what carries the authority: a map the caller wrote
// itself is refused, and so is a row on it that never went through the projection's checks, because
// the dict has rows the design excludes (a buff-only row opens at t=0 on the shared stream) and
// nothing here can tell one from the other. Two fields come from the log rather than from the fit:
// the row goes off at the moment the pool shows the first cast, because a fitted interval is a gap
// and not an opening, and it repeats on the cadence the skill table declares.
function gorillaRowsOf(gorilla, opts) {
  const ids = gorillaRatioRegistrationIds(opts?.gorillaRatios)
  if (!ids) return []
  const ratios = opts.gorillaRatios
  return loadoutOf(gorilla)
    .filter(row => ids.includes(row.id))
    .map(row => ({ ...row, ratio: Number(ratios[row.id]) }))
    .filter(row => row.ratio > 0)
    .map(row => {
      const s = skillOf(row.id)
      return { ...row, at: s.firstCastMs ?? row.at, every: castIntervalOf(row.id)?.ms ?? row.every }
    })
}
// What a record carries for one effect id. The engine reads a hero's attack through `attackOf`,
// which looks for 50015; the Gorilla's attack is the property a registration names, so it is read
// the same way here, by id.
const effectValueOf = (u, effectId) => {
  const e = (u?.effects || []).find(x => x.effectId === effectId)
  return e ? num(e.value) : 0
}
export function supportOf(side, opts = {}) {
  // Off unless a caller asks for it: with the flag off the Gorilla is the unit it has always been.
  const gorillaCast = opts?.gorillaCast === true
  // The attack comes from the same registration the rows do, so a flag without a registration, a
  // registration without the flag and a hand-written map all leave the Gorilla dealing nothing.
  const gorillaAttackEffect = gorillaCast ? gorillaRatioRegistrationAttackEffect(opts?.gorillaRatios) : null
  const out = []
  const gorilla = side?.gorilla
  const hp = gorillaHp(gorilla)
  if (hp > 0) {
    out.push({
      id: gorilla.id,
      hp,
      attack: gorillaAttackEffect ? effectValueOf(gorilla, gorillaAttackEffect) : 0,
      def: defenseOf(gorilla),
      critRate: 0,
      critMult: 1,
      army: null,
      slot: GORILLA_SLOT,
      target: true,
      soldiers: num(gorilla.soldiers),
      ...scaleFields(gorilla, true),
      ...staticFields(gorilla, null),
      // A row makes the Gorilla a cast candidate, and with a registration behind the flag the
      // attack is the property the ratio was measured against, so the cast deals what the log
      // shows it deal. Crit stays off: the ratio was measured on hits that were not critical and
      // the record's own crit rate does not reproduce the one the log shows (assumption A2).
      skills: gorillaCast ? gorillaRowsOf(gorilla, opts) : []
    })
  }
  const drone = side?.droneUnit
  if (drone && Array.isArray(drone.skills)) {
    out.push({ id: drone.id, hp: Infinity, attack: num(drone.attack), def: 0, critRate: 0, critMult: 1, army: null, slot: 7, target: false, soldiers: 0, ...scaleFields(drone, false), ...staticFields(drone, null), skills: loadoutOf(drone, opts) })
  }
  return out
}

// Monte Carlo over the skill timeline: win counts, average duration and average damage per hero.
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
  const base = [lineUp4(a), lineUp4(b)]
  // Everything on the field, heroes first: the Gorilla can be hit, the drone only casts.
  const heroes = [base[0].length, base[1].length]
  const units = [supportOf(a, opts), supportOf(b, opts)].map((sup, j) => [...base[j], ...sup])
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
  // What the model does with the chips: carried, kept, dropped, and how many of the kept
  // ones the skill table gives a damage ratio. Display evidence only, taken before any fight runs.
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
  const wins = [0, 0, 0]
  const dealt = [base[0].map(() => 0), base[1].map(() => 0)]
  // What the drone of each side dealt, kept apart from the hero rows: a report counts a hero's
  // share of its side's damage over the heroes alone.
  const dealtSupport = [0, 0]
  // What the Gorilla of each side dealt, kept apart from the drone's share of dealtSupport so the
  // damage table can show it. Counted only for a call that put its rows on the field, and
  // otherwise absent from the result rather than zero.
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
    const next = units.map(s => s.map(u => u.skills.map(sk => sk.at ?? sk.every)))
    // The buffs each unit carries: buff id -> the moment it runs out and what it changes. A second
    // application of the same buff replaces the first.
    const carried = units.map(s => s.map(() => new Map()))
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
        if (buff.until <= at) { list.delete(id); continue }
        for (const [effectId, value] of buff.effects) out.set(effectId, value)
      }
      return out
    }
    const events = wantTrace && run === 0 ? [] : null
    for (;;) {
      if (outOf(0) || outOf(1)) break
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
      next[aj][ak][as] = at + sk.every

      let bucket = -1
      if (bucketMs) {
        bucket = Math.min(Math.floor(at / bucketMs), nb - 1)
        for (let x = lastBucket; x < bucket; x++) settle(x)
        lastBucket = bucket
        castSum[aj][bucket]++
      }
      const note = hits => {
        if (!events) return
        events.push({
          t: at,
          side: aj,
          slot: me.slot,
          heroId: me.id,
          skillId: sk.id,
          hits,
          hp: [hp[0].map(v => Math.max(0, num(v))), hp[1].map(v => Math.max(0, num(v)))]
        })
      }

      const foeSide = 1 - aj
      // Everything on the other side that can be hit: the five heroes and the Gorilla.
      const live = units[foeSide].map((u, k) => k).filter(k => units[foeSide][k].target !== false && hp[foeSide][k] > 0)
      const heroLive = live.filter(k => k < heroes[foeSide])
      if (droneNote && me.slot === 7) droneNote.observe(aj, me, sk, live, heroLive, units[foeSide], hp[foeSide])
      const hits = []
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
        // A rule only orders the hero slots, so a skill that also lands on the Gorilla draws its
        // targets from the measured weights instead.
        if (sk.rule && sk.enemyCount === 1 && !(sk.gorilla > 0 && live.length > heroLive.length)) {
          const pick = pickTarget(sk.rule, me.slot, ctx)
          if (pick !== undefined) targets = [pick - 1]
        }
        if (!targets.length) {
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
        // measured in.
        const dealtScale = useBuffs ? stateScale(dealtModifier(liveEffects(aj, ak, at)), sk.state.dealt, DEALT_STATE_EXPONENT) : 1
        for (const k of targets) {
          const foe = units[foeSide][k]
          const live = useBuffs ? liveEffects(foeSide, k, at) : null
          // A crit is the engine's own - the ratio was measured on hits that were not critical -
          // so what the target does to one is never already inside it.
          // The caster's own rate, less the points the target takes off it; a target can never
          // take the chance below nothing.
          const critChance = Math.max(0, me.critRate - critChanceCut(foe.critTaken) - critChanceCut(live))
          const critDamage = me.critMult * critDamageShare(foe.critTaken) * critDamageShare(live)
          const crit = rand() < critChance ? critDamage : 1
          const cut = m.defScale > 0 ? m.defScale / (m.defScale + foe.def) : 1
          const takenScale = useBuffs ? stateScale(takenModifier(live), sk.state.taken, TAKEN_STATE_EXPONENT) : 1
          // The counter and the caster's own boosts, against the state the ratio was measured in.
          const counter = counterOver(me.army, foe.army, m, sk.state.countered)
          const statics = staticDealtOf(me, foe) / sk.state.staticDealt
          // What the target brings to the fight.
          const scale = useScale ? scaleOf(baseScale(aj, ak, foeSide, k)) : 1
          const dmg = me.attack * sk.ratio * rate * heroFactor(me.id, m) * (1 - spread + 2 * spread * rand()) * crit * cut * counter * statics * dealtScale * takenScale * scale
          // A shield takes what it can of the hit; only the rest reaches the hit points. The hit
          // itself still counts as damage dealt and taken, as the report counts it.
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
        }
      }

      if (useBuffs && sk.buffs.length) {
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
            carried[side][pool[i].k].set(buff.id, { until: at + buff.every, effects: buff.effects })
            pool.splice(i, 1)
          }
        }
      }
      if (useShields && sk.shield) {
        // The cast hands its shield to the units of its own side the log shows it land on, split
        // the way the log splits it. A caster with an attack gives what the log measured per point
        // of attack; the drone has none and gives the measured amount.
        const amount = sk.shield.perAttack != null && me.attack > 0 ? sk.shield.perAttack * me.attack : sk.shield.perCast
        const pool = units[aj]
          .map((u, k) => ({ k, w: u.target !== false && hp[aj][k] > 0 ? sk.shield.slots.get(u.slot) || 0 : 0 }))
          .filter(p => p.w > 0)
        const total = pool.reduce((x, p) => x + p.w, 0)
        for (const p of pool) {
          // A second application from the same skill replaces the first, as a buff does.
          const list = shields[aj][p.k]
          for (let i = list.length - 1; i >= 0; i--) if (list[i].skill === sk.id) list.splice(i, 1)
          list.push({ skill: sk.id, until: at + sk.shield.every, left: (amount * p.w) / total })
        }
      }
      note(hits)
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
