// The Gorilla Riot Shot counter projection (Step 3): the family rules the counter mechanism in
// src/sim41-core.js reads for unit 1000000. It is the counterpart of src/sim41-gorilla-riot-cast.js,
// which owns what the Gorilla's own cast deals; this module owns who the Gorilla retaliates against,
// when it may start, and under which option. It compiles nothing and changes no unit: the core asks
// it three questions and gets plain data back.
//
// What the wire shows (design report §4, 147 reports, 631 `attackBack` hits from Gorillas):
//
// - the counter's declare carries the timestamp of a plain incoming hit on that Gorilla in 631 of
//   631 cases, and its target is the caster of that hit in 630 of 631 (assumption A6). So the rule
//   is "the caster of the triggering hit", not the Adam rule ("the earliest attacker inside a
//   trailing 1,500 ms"), which would mispredict about 37% of Gorilla counters.
// - every counter-bearing Gorilla had at least six own plain casts before its first counter, and at
//   least 90 of the 97 had exactly six (assumption A5). There is no type-8 marker anywhere near it
//   (14 records in the whole corpus against 631 counters), so the arming predicate counts the
//   Gorilla's own Riot Shot casts instead of reading a marker.
// - the counter carries the Riot Shot skill id, so the row it is dealt with is the Gorilla's own
//   compiled Riot Shot row. `heroSkills[1000000]` does not exist, which is why the Adam mechanism's
//   `adamCounterNormalOf` skips a Gorilla by name; the rows are resolved per family here instead.
//
// The mechanism itself lives in the core and is off unless a caller asks for it. The gate is double:
// `opts.gorillaCast === true` with a registration (the cast seam, Steps 1-2) AND
// `opts.gorillaCounter === true` (this step). A caller that sets only one of the two gets the engine
// it had at cf81689, byte for byte - the on-arm of Steps 1-2 included. The price of a second
// option is that turning the Gorilla on by default (Step 5) means flipping both `gorillaCast` and
// `gorillaCounter`, and an application switch that means "the Gorilla fights" has to pass both at
// once; nothing under src/ passes either. The archived V4 engine has no counter mechanism, so the
// option is read by V4.1 only and V4 keeps the result it had with the cast seam alone.
import { GORILLA_SLOT } from './sim4.js'
import { gorillaRatioRegistrationIds } from './sim41-gorilla-riot-cast.js'

// The unit the family is about. `supportOf` builds the Gorilla from the report record, whose id is
// this; a unit in the Gorilla slot with another id is not given the family's rules.
export const GORILLA_UNIT_ID = 1000000

// The number of own Riot Shot casts after which a Gorilla may counter (assumption A5). The wire's
// first counter declare sits at 9,140-10,294 ms (median 10,140) and the sixth cast declares at
// 9,000 ms on a 1,500 ms clock. Up to 7 of the 97 counter-bearing units do not fit the count (one
// needed twelve casts); a time reading ("unlocks at about 9,000-10,500 ms") fits the same units and
// would differ only for a Gorilla whose own casts were interrupted.
export const GORILLA_COUNTER_ARMING_OWN_CASTS = 6

// The name the receipt and the trace carry for the target rule, so a reader never has to infer it.
export const GORILLA_COUNTER_TARGET_RULE = 'triggering-caster'

// The registered Riot Shot ids the counter may be dealt with, or null when the counter is not
// asked for. Both options are strict `true` and the ratio map must be a registration the projection
// handed back: a counter option alone, a counter option with the flag alone, and a counter option
// with a hand-written map all return null, so the core builds no mechanism at all.
export function gorillaCounterRegistrationIds(opts) {
  if (opts?.gorillaCounter !== true || opts?.gorillaCast !== true) return null
  return gorillaRatioRegistrationIds(opts.gorillaRatios)
}

// The compiled rows that are a Gorilla responder's own normal-attack row, as indices into
// `unit.skills`, in compiled order. Empty for every other unit and for a Gorilla whose rows were
// never compiled, which is what makes "a Gorilla without the cast seam" a non-responder rather
// than a responder that is skipped later. A row qualifies on the same terms the cast gate reads:
// a registered Riot Shot id, a positive ratio and an enemy target to hit.
//
// A wire Gorilla carries exactly one Riot Shot row (slot 2), so the order is only a tie-break for
// an engine unit that carries several: the first such row is the one the counter is dealt with.
export function gorillaCounterNormalRowsOf(unit, ids) {
  if (!Array.isArray(ids) || unit?.id !== GORILLA_UNIT_ID || unit.slot !== GORILLA_SLOT) return []
  const rows = []
  ;(unit.skills || []).forEach((sk, i) => {
    if (ids.includes(sk.id) && sk.ratio > 0 && sk.enemyCount > 0) rows.push(i)
  })
  return rows
}

// The marker-free arming predicate: a Gorilla may counter once it has cast Riot Shot this many
// times itself. The count is the unit's own Riot Shot dispatches in the current run, a cast being
// a cast whether or not it landed, as on the wire, where a cast is an action with a declare.
export const gorillaCounterArmed = ownCasts => ownCasts >= GORILLA_COUNTER_ARMING_OWN_CASTS
