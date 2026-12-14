// The damage-taken scale: the share of a hit the skill table does not predict.
//
// A hit in the log is not the value the skill table predicts for it. Over the 21,869
// non-critical hits of 80 reports the log of the ratio between the two has a standard deviation
// of 1.00, and neither the hero nor the slot nor the attack-or-defence role of the target
// explains it: a regression on the target unit alone moves 7.1% of it and one on the caster 4.0%.
// What does explain part of it is what the target brings to this fight - the resistance package
// it stands with, the power of the two sides and its gear.
//
// The coefficients are measured, not fitted by src/fit.js: one regression over every
// non-critical hit of the pool and of 15 reports the regression never saw, R2 0.123. They are
// written here as constants the way src/buffmodel.js writes the buff effects, so a fit only has
// to re-derive the rate around them.
//
// The regression used to carry a live team buff, effect 75971, on the target. It is gone: the
// game describes 75971 as the counterattack damage the bearer's own squad deals (skill 502265,
// "raises the Counterattack damage of your entire squad by 6%"), not as anything the target
// takes, and its coefficient was 6.678, which turned a 6% buff into 34% less damage taken. The
// buff is on every unit of a side from the first hit to the last, so the regression could only
// read it as a difference between sides that carry hero 50022 and sides that do not; dropping it
// moves the accuracy on the 15 held-out reports from 80.0% to 93.3%.
//
// With it went the energy damage-taken effect 76052. Once 75971 was out its coefficient was
// -0.039 with t -0.9: the data does not separate it from zero, and the sign is the wrong way
// round for what the effect says it does. Leaving it out costs nothing - R2 stays at 0.123.
//
// The model is a log-linear extrapolation, so the scale is kept inside the range the reports
// reach. A record that carries no power for either side is not scaled at all: the power ratio
// carries most of the fit and without it the rest would extrapolate from nothing.
import { heroType } from './dict/herotype.js'

const num = v => (typeof v === 'number' && Number.isFinite(v) ? v : 0)
// The log of a share of the damage that is left. A share of 1 or more leaves nothing to take.
const lg = v => (v > 0 ? Math.log(v) : 0)

// The effect ids the scale reads off the target. The names are the effect dictionary's.
export const REDUCE_TAKEN = 76050      // Reduce Damage Taken
export const RESIST_ALL = 76057        // Resistance to all Damage Types
export const RESIST_PHYSICAL = 76058   // Physical Damage Resistance
export const RESIST_ENERGY = 76059     // Energy Damage Resistance
export const DAMAGE_REDUCTION = 76150  // Damage Reduction

const STATIC = [REDUCE_TAKEN, RESIST_ALL, RESIST_PHYSICAL, RESIST_ENERGY, DAMAGE_REDUCTION]

// The measured coefficients of the log of the scale.
const BETA = {
  intercept: -2.8320572821014327,
  reduceTaken: 0.41938205498926817,
  resistAll: 0.7677767671870661,
  resistType: 0.05903468205365779,
  reduction: 0.1523260768052873,
  defence: 0.65251087481279,
  gorilla: 5.9203722101733955,
  ownPower: -0.9456630197906766,
  foePower: 0.8352656279538806,
  gearLevel: -0.005211330114896914,
  gearPromote: -0.006971686127449061,
  gearTier: 0.034497741683701115
}

// The range the reports reach. Outside it the extrapolation is not trusted.
export const SCALE_MIN = 0.1
export const SCALE_MAX = 10

// The damage type a hero deals: 1 energy, 0 physical, null when the pool has never seen it.
export const damageTypeOf = id => (id != null && heroType[id] != null ? heroType[id] : null)

// The static effects of a unit the scale reads, as a map of effect id to value. An effect the
// unit does not carry counts 0.
export function resistOf(u) {
  const out = {}
  for (const id of STATIC) out[id] = 0
  for (const e of u?.effects || []) if (STATIC.includes(e.effectId)) out[e.effectId] = num(e.value)
  return out
}

// What a unit wears, as the scale reads it: the sum of the gear levels, the sum of the
// promotions and the number of pieces of the top tier.
export function gearOf(u) {
  const out = { level: 0, promote: 0, tier: 0 }
  for (const g of Array.isArray(u?.gear) ? u.gear : []) {
    out.level += num(g?.equipLv)
    out.promote += num(g?.promote)
    if (String(g?.equipId ?? '').startsWith('51')) out.tier++
  }
  return out
}

// The part of the log of the scale that does not move during a fight. `type` is the damage type
// of the caster, `ownPower` the power of the side the target stands on and `foePower` the power
// of the side that casts.
export function baseLogScale(target, type, ownPower, foePower) {
  const res = target.res || {}
  // The resistance that matches the damage type of the caster; a caster of unknown type meets
  // the mean of the two.
  const matched = type == null
    ? (num(res[RESIST_PHYSICAL]) + num(res[RESIST_ENERGY])) / 2
    : type ? num(res[RESIST_ENERGY]) : num(res[RESIST_PHYSICAL])
  return BETA.intercept
    + BETA.reduceTaken * lg(1 - num(res[REDUCE_TAKEN]))
    + BETA.resistAll * lg(1 - num(res[RESIST_ALL]))
    + BETA.resistType * lg(1 - matched)
    + BETA.reduction * lg(1 - num(res[DAMAGE_REDUCTION]))
    + (target.gorilla ? BETA.gorilla : BETA.defence * lg(Math.max(1, num(target.def))))
    + BETA.ownPower * lg(Math.max(1, num(ownPower)))
    + BETA.foePower * lg(Math.max(1, num(foePower)))
    + BETA.gearLevel * num(target.gearLevel)
    + BETA.gearPromote * num(target.gearPromote)
    + BETA.gearTier * num(target.gearTier)
}

// The scale of one hit: what the target brings to the fight, kept inside the range the reports
// reach.
export const scaleOf = base => Math.min(Math.max(Math.exp(base), SCALE_MIN), SCALE_MAX)
