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
// non-critical hit of the pool and of 15 reports the regression never saw, R2 0.159. They are
// written here as constants the way src/buffmodel.js writes the buff effects, so a fit only has
// to re-derive the rate around them.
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
export const ENERGY_TAKEN = 76052      // Reduces Energy Damage Taken
export const TEAM_BUFF = 75971         // the team-wide buff a cast hands to the other side

const STATIC = [REDUCE_TAKEN, RESIST_ALL, RESIST_PHYSICAL, RESIST_ENERGY, DAMAGE_REDUCTION, ENERGY_TAKEN]

// The measured coefficients of the log of the scale.
const BETA = {
  intercept: -3.3690054380175356,
  reduceTaken: 0.3478201957504182,
  resistAll: 0.8050651608616994,
  resistType: 0.08420122136076424,
  reduction: 0.9899499715750888,
  energyTaken: 0.12729188564907554,
  teamBuff: 6.6779280325729555,
  defence: 0.5040996797854285,
  gorilla: 4.5837252392201195,
  ownPower: -0.9304483031637895,
  foePower: 0.9366581650289653,
  gearLevel: -0.004909489708097448,
  gearPromote: -0.004224068537265924,
  gearTier: 0.007134774808614873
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
    + (type ? BETA.energyTaken * lg(1 - num(res[ENERGY_TAKEN])) : 0)
    + (target.gorilla ? BETA.gorilla : BETA.defence * lg(Math.max(1, num(target.def))))
    + BETA.ownPower * lg(Math.max(1, num(ownPower)))
    + BETA.foePower * lg(Math.max(1, num(foePower)))
    + BETA.gearLevel * num(target.gearLevel)
    + BETA.gearPromote * num(target.gearPromote)
    + BETA.gearTier * num(target.gearTier)
}

// What a live team buff on the target adds to the log of the scale.
export const buffLogScale = value => BETA.teamBuff * lg(1 - num(value))

// The scale of one hit: what the target brings to the fight, the team buff it carries at that
// moment, and the range the reports reach.
export const scaleOf = (base, teamBuff) => Math.min(Math.max(Math.exp(base + buffLogScale(teamBuff)), SCALE_MIN), SCALE_MAX)
