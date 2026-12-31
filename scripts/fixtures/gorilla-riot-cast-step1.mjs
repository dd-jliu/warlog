// The Step 1 fixture pair for the Gorilla cast seam: a synthetic lineup whose Gorilla carries the
// four Riot Shot rows, kept out of the engine so the same pair can be run before and after the
// change. Both engines, both sides, and every report option the result carries turned on.
import { builtinModel4 } from '../../src/sim4.js'

const eff = (effectId, value) => ({ effectId, value })
const hero = (id, skills = [], attack = 0) => ({
  id, hp: 5e8, soldiers: 500, skills,
  effects: [eff(50015, attack), eff(50011, 0), eff(50012, 1)]
})
// The Gorilla as a report carries it: hit points, soldiers, and the skills the pool shows it cast.
// The four Riot Shot rows are the ones with a cadence and a ratio to be registered; the other three
// are rows the pool measured with no damage ratio at all (a buff cast once, a buff on a cadence, a
// late cadence). They are here because the filter that drops them is what the seam has to get right:
// a Gorilla that carries only ratio-bearing rows cannot tell them apart from one that does not.
export const RIOT_SKILLS = [800003, 800004, 800005, 800006].map((skillId, k) => ({ skillId, skillLv: 25, slot: k + 2 }))
export const NON_RIOT_SKILLS = [800013, 800023, 800031].map((skillId, k) => ({ skillId, skillLv: 25, slot: k + 6 }))
const gorilla = () => ({
  id: 1000000, hp: 5e8, soldiers: 200, skills: [...RIOT_SKILLS, ...NON_RIOT_SKILLS], effects: [],
})

const attackers = () => ({ power: 5e7, heroes: Array.from({ length: 5 }, () => hero(50006, [{ skillId: 500645 }], 20000)) })
const defenders = () => ({ power: 5e7, heroes: Array.from({ length: 5 }, () => hero(50018, [{ skillId: 501803, skillLv: 10, slot: 1 }], 1000)) })

// One pair with the Gorilla on the defender, one on the attacker, so the seam is covered on both
// sides of the scheduler and the tie-break.
export const pairs = [
  { name: 'gorilla-defends', a: attackers(), b: { ...defenders(), gorilla: gorilla() } },
  { name: 'gorilla-attacks', a: { ...attackers(), gorilla: gorilla() }, b: defenders() },
]

// Six seconds at a fixed seed: the four Riot Shot rows open at 1,500 ms, so a cap below that would
// prove nothing, and a longer one only makes the golden harder to read.
export const model = { ...builtinModel4, cap: 6, seed: 4242, spread: 0 }
export const runs = 5
export const runOpts = { trace: true, taken: true, support: true, troops: true, bucketMs: 1000 }
