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
