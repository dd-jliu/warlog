// What a buff does to a hit, for the two things the v4 engine can act on: the damage the
// caster deals and the damage the target takes. Both the generator of the skill table and
// the simulator read the effects through this module, so an effect that is not listed here
// is missing from the measured state and from the simulated one alike, and cancels out of
// the ratio between them.
//
// The ids are the effect dictionary's. Where the dictionary has a name, the name decides the
// direction. Two ids have no name: 75151 sits between the two hero attack boosts and 75251
// between the two hero defence boosts, and the action log agrees with the neighbours - the
// first raised the buffed unit's own damage by about its own value, the second lowered the
// damage it takes. The other unnamed effects are left out, because the log does not say what
// they change.
//
// Not applied here: crit rate (50011) and attack speed (75650). A crit rate buff does not raise
// the critical share inside the same caster in this pool (23.1% with it against 34.1% without,
// two casters), so the report's crit numbers are used as they are, and a buff that changed them
// would double count. The crit-taken effects 50153 and 50154 are read by src/critmodel.js
// instead: they change what a critical hit on the bearer does, which is not a share of a hit.

// The effects that raise the damage the bearer deals: the value is a share of its own damage.
export const DEALT_EFFECTS = new Set([75950, 75952, 75150, 75151])
// The effects that lower the damage the bearer takes: the value is a share of that damage.
export const TAKEN_EFFECTS = new Set([76050, 76051, 76052, 75251])

// The live effects of a unit as a map of effect id to value. An effect with no value counts 0.
const each = (effects, table, sign) => {
  let m = 1
  for (const [id, value] of effects) {
    if (!table.has(id)) continue
    const v = typeof value === 'number' && Number.isFinite(value) ? value : 0
    m *= sign > 0 ? 1 + v : 1 - v
  }
  return m
}

// The share of its usual damage a caster deals under these effects.
export const dealtModifier = effects => each(effects, DEALT_EFFECTS, 1)
// The share of its usual damage a target takes under these effects.
export const takenModifier = effects => each(effects, TAKEN_EFFECTS, -1)

// Whether an effect is one this module scales a hit by. The crit-taken effects belong to
// src/critmodel.js and are not listed here.
export const isBuffEffect = id => DEALT_EFFECTS.has(id) || TAKEN_EFFECTS.has(id)

// How much of the difference between the state a hit lands in and the state its ratio was
// measured in the log actually shows. The ratio is measured on hits that were almost all buffed -
// 99.5% of them land on a buffed target - so most of the buff is already inside it, and a hit that
// lands in another state moves only part of the way the plain division implies.
//
// Measured over the 65 reports of the pool, within one report, one caster, one skill and one
// target - where the attack, the level, the counter and what the target brings are all fixed and
// only the buff state and the roll move a hit - log(damage) on log(dealt modifier) and
// log(taken modifier) gives 0.653 (se 0.086) and 0.098 (se 0.040) over 17916 hits, where the
// division applies 1 and 1. Over the hits of those same reports the engine deals 1.149 times the
// log at 1 and 1, and 0.987 times at these two exponents.
//
// The generator of the skill table measures the state itself and does not use these: the state a
// ratio was measured in stays the mean of the modifiers, and only the simulator scales a hit by
// what this fight has against it.
export const DEALT_STATE_EXPONENT = 0.653
export const TAKEN_STATE_EXPONENT = 0.098

// The scale a hit takes from the state it lands in against the state its ratio was measured in,
// at the exponent the log supports. A state that was never measured leaves the hit alone, and a
// state that would take the damage below nothing stops at nothing.
export const stateScale = (live, measured, exponent) => {
  if (!(measured > 0)) return 1
  const ratio = live / measured
  if (!(ratio > 0)) return 0
  return Math.pow(ratio, exponent)
}
