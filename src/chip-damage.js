// WL-CHIP-DAMAGE: what the engine reads out of a chip skill's damage slot.
//
// The chip entries of src/dict/skillmodel.js (the 133 ids matching /^7[1-4]4\d\d\d$/) carry a
// measured per-cast damage ratio since the WL-CHIP-RATIO fill, written by
// scripts/chip-damage-snapshot.mjs and documented in docs/CHIP-DAMAGE-MODEL.md. Reading it changes
// a fight, so it is behind a switch, and this module is the only place that switch's answer lives:
// one exported default, `true` since the WL-CHIP-DAMAGE-FLIP, reached through `??` so an explicit
// `false` still means "no", and
// every consumer asks `chipDamageOn(opts)` rather than deriving the question again. Unlike the
// item 56 pattern, nothing here reads an environment variable: a harness that wants the other arm
// says so in its own opts, which is what keeps the published numbers of both engines owned by this line.
//
// With the switch explicitly off, `damageSlotOf` hands back the slot a chip entry had before the fill — the
// same object shape, the same nulls — so every read site behaves exactly as it did on the unfilled
// dictionary. That is the whole equivalence argument, and it is why the gate has to cover a slot
// read rather than only the ratio a row books: the same slot decides whether a cast is kept at all
// (src/sim4.js loadoutOf) and whether an unseen id may borrow a sibling's entry (sourceIdOf).
import { isChipSkillId } from './chip-skills.js'

// The single source for the switch's answer when a caller states no preference.
export const CHIP_DAMAGE_DEFAULT = true

// The slot an unfilled chip entry carries, and the one a chip entry carries when the switch is off.
export const CHIP_DAMAGE_EMPTY_SLOT = Object.freeze({ n: 0, p25: null, median: null, p75: null })

// The switch, as one of the two answers. `??` is what lets an absent option mean "the default in
// this file" while an explicit `false` still means "no".
export const chipDamageOn = opts => (opts?.chipDamage ?? CHIP_DAMAGE_DEFAULT) ? true : false

// The damageOverAttack slot a skill deals from: a chip's measured ratio only when the switch is on.
// A non-chip id — the drone's own kit skill, a hero skill, a Gorilla skill — is never gated, so the
// kit family keeps the numbers it has always published.
export const damageSlotOf = (id, slot, opts) =>
  slot && (isChipSkillId(id) ? chipDamageOn(opts) : true) ? slot : CHIP_DAMAGE_EMPTY_SLOT

// The share of a filled chip slot that a consumer must not present as a fit: an id the reports
// evidenced with four hits or fewer carries "extrapolated":true. The dictionary is the source of
// that flag, so it is read, never recomputed from n.
export const chipDamageExtrapolated = (id, slot, opts) =>
  isChipSkillId(id) && chipDamageOn(opts) && slot?.extrapolated === true
