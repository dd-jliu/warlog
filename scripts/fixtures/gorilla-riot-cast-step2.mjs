// The Step 2 fixture pair for the Gorilla cast seam: the Step 1 lineup with a Gorilla record that
// carries the properties the wire carries. The four Riot Shot rows and the three rows the seam has
// to drop are the Step 1 ones; what is new is `effects`: 52012 "Current Overlord Attack", the
// property the registered ratios were measured against, 52014, the other reading of the attack
// denominator, and the crit pair 50011 / 50012, which the seam must not read (assumption A2).
// The values are the corpus medians, so the fixture reads like a real record. They set the level
// of a hit only against the damage-taken scale, and this synthetic lineup carries no resistance
// package or gear, so that scale sits at the floor of its range here: the fixture pins the
// plumbing (which accumulator, which rows, which shape), never the level of a hit.
import { builtinModel4 } from '../../src/sim4.js'
import { RIOT_SKILLS, NON_RIOT_SKILLS } from './gorilla-riot-cast-step1.mjs'

const eff = (effectId, value) => ({ effectId, value })
const hero = (id, skills = [], attack = 0) => ({
  id, hp: 5e8, soldiers: 500, skills,
  effects: [eff(50015, attack), eff(50011, 0), eff(50012, 1)]
})
export const GORILLA_EFFECTS = { attack: 52012, attackOther: 52014, critRate: 50011, critMult: 50012 }
export const GORILLA_ATTACK = 24662
export const GORILLA_ATTACK_OTHER = 156190
const gorilla = ({ attack = GORILLA_ATTACK } = {}) => ({
  id: 1000000, hp: 5e8, soldiers: 200, skills: [...RIOT_SKILLS, ...NON_RIOT_SKILLS],
  effects: [
    ...(attack ? [eff(GORILLA_EFFECTS.attack, attack)] : []), eff(GORILLA_EFFECTS.attackOther, GORILLA_ATTACK_OTHER),
    eff(GORILLA_EFFECTS.critRate, 0.075), eff(GORILLA_EFFECTS.critMult, 2.15),
  ],
})

const attackers = () => ({ power: 5e7, heroes: Array.from({ length: 5 }, () => hero(50006, [{ skillId: 500645 }], 20000)) })
const defenders = () => ({ power: 5e7, heroes: Array.from({ length: 5 }, () => hero(50018, [{ skillId: 501803, skillLv: 10, slot: 1 }], 1000)) })

// One pair with the Gorilla on the defender, one on the attacker, so the seam is covered on both
// sides of the scheduler and the tie-break.
export const pairs = [
  { name: 'gorilla-defends', a: attackers(), b: { ...defenders(), gorilla: gorilla() } },
  { name: 'gorilla-attacks', a: { ...attackers(), gorilla: gorilla() }, b: defenders() },
]
// The same pair with a Gorilla record that carries no 52012 entry at all: four of the 251 units in
// the corpus are like this, and with a registration the seam still compiles its rows, so the unit
// becomes a candidate and deals nothing.
export const pairWithoutAttack = { name: 'gorilla-without-attack', a: attackers(), b: { ...defenders(), gorilla: gorilla({ attack: 0 }) } }

// Six seconds at a fixed seed, as in Step 1: the four Riot Shot rows open at 1,500 ms, and a
// longer fight only makes the goldens harder to read.
export const model = { ...builtinModel4, cap: 6, seed: 4242, spread: 0 }
export const runs = 5
export const runOpts = { trace: true, taken: true, support: true, troops: true, bucketMs: 1000 }
