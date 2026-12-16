// What a target does to a critical hit on it.
//
// The ratio table is measured on hits that were not critical, so a crit is the engine's own: it
// rolls one per hit with the caster's own crit rate and crit damage. What the target carries
// changes both, and neither is already inside the ratio the way the dealt and taken states are -
// nothing here is divided out.
//
// Two effects do it: 50153 lowers the chance that a hit on the bearer crits, and 50154 lowers the
// damage a critical hit on it does. Neither acts at the share its value names. Measured on the 80
// reports of the pool, on pairs of one caster and one target so that everything else about the
// target cancels: a target at 50153 = 0.224 keeps 0.41 of the crit chance its attacker's own rate
// gives it, and a target at 50154 = 0.400 keeps 0.90 of the crit damage. The coefficients below
// are what those shares work out to, so a hit keeps the measured share rather than the nominal
// one (see FINDINGS.md 24.4).
//
// With the chance coefficient the pool's crit share comes out at 0.2696 against the 0.2717 the
// log shows, where the caster's rate alone predicted 0.4781.

// The effect ids, as the effect dictionary names them.
export const CRIT_CHANCE_TAKEN = 50153
export const CRIT_DAMAGE_TAKEN = 50154

// The measured coefficients of the two effects.
export const CRIT_CHANCE_COEFFICIENT = 2.7617
export const CRIT_DAMAGE_COEFFICIENT = 0.2749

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

// The share of its usual chance a hit on this bearer has to crit.
export const critChanceShare = effects => share(effects, CRIT_CHANCE_TAKEN, CRIT_CHANCE_COEFFICIENT)
// The share of its usual damage a critical hit on this bearer does.
export const critDamageShare = effects => share(effects, CRIT_DAMAGE_TAKEN, CRIT_DAMAGE_COEFFICIENT)
