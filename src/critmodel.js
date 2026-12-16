// What a target does to a critical hit on it.
//
// The ratio table is measured on hits that were not critical, so a crit is the engine's own: it
// rolls one per hit with the caster's own crit rate and crit damage. What the target carries
// changes both, and neither is already inside the ratio the way the dealt and taken states are -
// nothing here is divided out.
//
// Two effects do it: 50153 lowers the chance that a hit on the bearer crits, and 50154 lowers the
// damage a critical hit on it does. Neither acts at the share its value names. The chance is cut
// by a number of points and not by a share of the caster's rate: a share would cut a caster at
// 0.815 three times as hard as one at 0.27, and the log does not show that. Measured on the 65
// reports of the pool, weighted by hits over every (caster, target) pair, the cut is
// CRIT_CHANCE_CUT per point of 50153. The damage keeps a share: a target at 50154 = 0.400 keeps
// 0.90 of the crit damage (see FINDINGS.md 24.4).
//
// Fitted on the pool and scored on the 13 reports of the set the pool never saw, the cut misses by
// -3.7% with a weighted error of 0.1085, where the share it replaces missed by -18.7% with
// 0.1266. The difference sits at the high rates: a caster at 0.6 and over crits 0.579 and 0.636
// of its hits there, the cut gives 0.604 and 0.607 and the share gave 0.423 and 0.401.

// The effect ids, as the effect dictionary names them.
export const CRIT_CHANCE_TAKEN = 50153
export const CRIT_DAMAGE_TAKEN = 50154

// The measured coefficients of the two effects.
export const CRIT_CHANCE_CUT = 1.1330
export const CRIT_DAMAGE_COEFFICIENT = 0.2749

// What a target takes off the chance a hit on it crits, in points of the caster's own rate. A
// negative value, which is how the log writes a debuff, raises the chance.
const cut = (effects, id, coefficient) => {
  let m = 0
  if (!effects) return m
  for (const [effectId, value] of effects) {
    if (effectId !== id) continue
    const v = typeof value === 'number' && Number.isFinite(value) ? value : 0
    m += coefficient * v
  }
  return m
}

// The share of what it would otherwise be that a hit keeps, for the effect `id` on the bearer.
// A negative value, which is how the log writes a debuff, raises the share.
const share = (effects, id, coefficient) => {
  let m = 1
  if (!effects) return m
  for (const [effectId, value] of effects) {
    if (effectId !== id) continue
    const v = typeof value === 'number' && Number.isFinite(value) ? value : 0
    m *= Math.max(0, 1 - coefficient * v)
  }
  return m
}

// The points a hit on this bearer loses off the chance to crit.
export const critChanceCut = effects => cut(effects, CRIT_CHANCE_TAKEN, CRIT_CHANCE_CUT)
// The share of its usual damage a critical hit on this bearer does.
export const critDamageShare = effects => share(effects, CRIT_DAMAGE_TAKEN, CRIT_DAMAGE_COEFFICIENT)
