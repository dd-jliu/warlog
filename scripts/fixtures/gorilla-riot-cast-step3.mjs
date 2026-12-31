// The Step 3 fixture pairs for the Gorilla counter: the Step 2 pairs as they are (the counter's
// off arms are the Step 2 arms), plus three pairs the counter needs and the cast did not.
//
// - `duel`: both sides carry a Gorilla, so a counter can land on the enemy Gorilla (291 of the 631
//   wire counters do) and a counter hit on a Gorilla responder exercises the resolving guard.
// - `singleRow`: a Gorilla carrying one Riot Shot row, as every wire Gorilla does. The Step 2
//   Gorilla carries all four, so its own cast count jumps 0 -> 4 -> 8 and an arming count that is
//   off by one is invisible; with one row the count is 1, 2, 3 ... and the boundary is observable.
// - `dronePair`: the attacker brings a drone whose row opens at 9,000 ms and can hit the Gorilla.
//   A drone cannot be hit, so a trigger whose caster is the drone has no target and must be
//   refused and counted. It needs a longer cap than the six-second Step 2 model, hence `longModel`.
//
// Nothing here sets an option: every pair is run with and without opts.gorillaCounter by the test.
import { builtinModel4 } from '../../src/sim4.js'
import { pairs as step2Pairs, pairWithoutAttack, model, runs, runOpts } from './gorilla-riot-cast-step2.mjs'

export { pairWithoutAttack, model, runs, runOpts }
export const pairs = step2Pairs

// Both Step 2 pairs already carry a Gorilla on one side; the duel puts the two together.
export const duel = { name: 'duel', a: step2Pairs[1].a, b: step2Pairs[0].b }

// The attacking Gorilla of `gorilla-attacks` with a single Riot Shot row (slot 2, as on the wire).
export const singleRow = {
  name: 'single-row',
  a: { ...step2Pairs[1].a, gorilla: { ...step2Pairs[1].a.gorilla, skills: [{ skillId: 800004, skillLv: 25, slot: 2 }] } },
  b: step2Pairs[1].b,
}

// A drone on the attacking side of `gorilla-defends`. Its row is the pool's own 700105 at level 34,
// which opens at 9,000 ms and carries a weight for the Gorilla slot.
export const dronePair = {
  name: 'drone-hits-gorilla',
  a: { ...step2Pairs[0].a, droneUnit: { id: 1000, level: 100, attack: 70000, skills: [{ slot: 1, skillId: 700105, skillLv: 34 }] } },
  b: step2Pairs[0].b,
}

// The same seed and the same options as the Step 2 model, long enough for the sixth own cast of a
// single-row Gorilla (9,000 ms), for the arming boundary either side of it, and for the drone.
export const longModel = { ...builtinModel4, cap: 14, seed: 4242, spread: 0 }
