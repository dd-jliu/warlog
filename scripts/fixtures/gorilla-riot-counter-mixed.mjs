// Two fixtures the Gorilla counter tests did not have (WL-GORILLA-STEP3-REVIEW, MEDIUM M10/M12),
// built for tests/sim41-gorilla-riot-counter-mixed.node.mjs. Neither is a fixture the Step 3 file
// already runs, so no existing golden moves.
//
// - volleyPair: one cast that lands several hits on the same Gorilla. Kimberly's verified Barrage
//   Strike II (500955) is expanded by the real V4.1 projection into 16 entries drawn with
//   replacement, so a single cast can hit the Gorilla more than once. The defender is the Step 3
//   `gorilla-defends` side, Gorilla record included.
// - mixedLineups: Adam's counter and the Gorilla's counter in one battle. Every cast but three
//   scripted ones is silenced, so what each mechanism answers can be read off the trace:
//   Adam's own normal attack on the Gorilla at TRIGGER_MS (the Gorilla answers it, against Adam);
//   one enemy cast at ANSWER_MS (Adam answers it when it hit him); one at SECOND_MS.
import { lineUp4 } from '../../src/sim4.js'
import { heroSkills } from '../../src/dict/heroskills.js'
import { projectV41AdamCounterDefenseLowStar } from '../../src/sim41-adam-counter-defense-low-star.js'
import { pairs, longModel, runOpts } from './gorilla-riot-cast-step3.mjs'

export { longModel, runOpts }
export const KIMBERLY = 50009, BARRAGE = 500955, BARRAGE_FIRST_MS = 9090
export const ADAM = 50022, ADAM_NORMAL = 502205, ADAM_TIER = 502213
export const TRIGGER_MS = 12100, ANSWER_MS = 12500, SECOND_MS = 14500
// The Adam counter engine test's model: buffs and shields on, no scale, no spread.
export const mixedModel = { rate: 1, defScale: 0, counter: 0.2, spread: 0, cap: 20, buffs: 1, shields: 1, scale: 1, drone: 1, seed: 1397, hero: {} }

const effect = (effectId, value) => ({ effectId, value })
const hero = (id, skills = [], attack = 20000, extra = {}) => ({
  id, star: 26, level: 150, hp: 5e8, soldiers: 500, skills,
  effects: [effect(50015, attack), effect(50011, 0), effect(50012, 1), effect(50017, 30000)], ...extra,
})

export function volleyPair() {
  const attackers = { power: 5e7, heroes: [0, 1, 2, 3, 4].map(k => (k === 1
    ? hero(KIMBERLY, [{ skillId: 500945, skillLv: 40, slot: 1 }, { skillId: BARRAGE, skillLv: 40, slot: 2 }], 100000, { weapon: 30 })
    : hero(50006, [{ skillId: 500645 }]))) }
  return { a: attackers, b: { ...pairs[0].b } }
}

const NORMAL_OF = { 50013: 501305, 50014: 501405, 50015: 501505, 50016: 501605, 50006: 500645, 50007: 500705, 50008: 500845, 50009: 500945, 50010: 501005 }
const NEVER = 1e9
const carry = (skillId, skillLv, slot) => ({ skillId, skillLv, slot })
const raw = (id, skills = [], fields = {}) => ({ id, unitType: 1, hp: 1e9, soldiers: 100, gear: [], level: 150, star: 26, weapon: 0, effects: [{ effectId: 50015, value: 10000 }], skills, ...fields })
// Every skill of the unit never casts.
const silent = unit => ({ ...unit, skills: unit.skills.map(sk => ({ ...sk, at: NEVER, every: NEVER })) })
// The unit's skills cast once, at `at`, landing on the listed enemy slots and/or the Gorilla.
const once = (unit, at, { slots = {}, gorilla = 0 } = {}) => ({
  ...unit,
  skills: unit.skills.map(sk => ({ ...sk, at, every: NEVER, enemyCount: Object.keys(slots).length + (gorilla ? 1 : 0), rule: null, gorilla, slots })),
})

// `adamSlot` is the 1-based slot Adam stands in. `answerSlot` is the slot the ANSWER_MS cast
// lands on: Adam's own slot (he answers it) or another one (he has nothing to answer).
export function mixedLineups({ adamSlot, answerSlot }) {
  const tier = heroSkills[ADAM].skills.find(s => s.id === ADAM_TIER)
  const adam = raw(ADAM, [carry(ADAM_NORMAL, 30, 1), carry(ADAM_TIER, tier.ml, 2)], { star: tier.nr })
  const missile = [50013, 50014, 50015, 50016]
  const others = [0, 1, 2, 3, 4].filter(k => k !== adamSlot - 1).map(k => missile[k < adamSlot - 1 ? k : k - 1])
  const a = { heroes: [0, 1, 2, 3, 4].map(k => (k === adamSlot - 1 ? adam : raw(others[k < adamSlot - 1 ? k : k - 1], [carry(NORMAL_OF[others[k < adamSlot - 1 ? k : k - 1]], 30, 1)]))) }
  // The Gorilla carries the one Riot Shot row a wire Gorilla carries (800006), whose weights reach
  // enemy slots 1 and 3 only: with Adam in slot 5 its own casts never touch him, with Adam in
  // slot 3 they do.
  const b = {
    heroes: [50006, 50007, 50008, 50009, 50010].map(id => raw(id, [carry(NORMAL_OF[id], 30, 1)])),
    gorilla: { id: 1000000, hp: 1e9, soldiers: 200, skills: [{ skillId: 800006, skillLv: 25, slot: 2 }], effects: [{ effectId: 52012, value: 24662 }, { effectId: 52014, value: 156190 }] },
  }
  const A = lineUp4(a).map(silent)
  const ai = adamSlot - 1
  A[ai] = once(A[ai], TRIGGER_MS, { gorilla: 1 })
  // The real projection appends the Counter Defense row (10,000 ms clock, counter-state markers).
  const projected = projectV41AdamCounterDefenseLowStar(a.heroes[ai], A[ai], ai)
  if (projected.reason !== null) throw Error('Adam counter projection refused: ' + projected.reason)
  A[ai] = projected.unit
  const B = lineUp4(b).map(silent)
  B[0] = once(B[0], ANSWER_MS, { slots: { [answerSlot]: 1 } })
  B[1] = once(B[1], SECOND_MS, { slots: { [adamSlot]: 1 } })
  return { a, b, lineups: [A, B] }
}
