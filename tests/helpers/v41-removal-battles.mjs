// Battle fixtures for the removal (dispel) increment. Two deterministic battles:
//  - plainBattle(): no carried skill has any removal evidence in the generated table, so the
//    removal lookup returns null for every cast and nothing in the removal path may run.
//  - dvaBattle(): a DVA EW30 intake (501755 + 501745) against a fixed lineup.
// Both are built from in-memory heroes; no report, account or file path is involved.
import { builtinModel4 } from '../../src/sim4.js'

export const DVA = 50017
export const REMOVAL_MODEL = { ...builtinModel4, buffs: 1, shields: 1, counter: 0, defScale: 0, scale: 0, spread: 0, cap: 20, seed: 233 }

const hero = (id, skills) => ({
  id, hp: 100000000, soldiers: 100,
  skills: skills.map(([skillId, skillLv], k) => ({ skillId, skillLv, slot: k + 1 })),
  effects: [{ effectId: 50015, value: 10000 }]
})

// Every row here is a skill with a measured skill-model row and no removal row anywhere in the
// corpus table (see docs/V41-REMOVAL-CENSUS.md); the test asserts that property itself.
export const PLAIN_LINEUP = [
  [50008, [[500825, 30]]],
  [50010, [[501015, 30]]],
  [50013, [[501314, 30]]],
  [50015, [[501515, 30]]],
  [50016, [[501615, 30]]]
]
export const FIXED_LINEUP = [
  [50019, [[501904, 30]]],
  [50026, [[502625, 30]]],
  [50021, [[502104, 30]]],
  [50022, [[502215, 30]]],
  [50014, [[501404, 30]]]
]
// DVA's exclusive-weapon-30 intake: the 501755 normal at level 30 and the 501745 tactic that
// grants 501740 / 501741.
export const DVA_INTAKE = [DVA, [[501755, 30], [501745, 1]]]

export const plainBattle = () => [PLAIN_LINEUP, FIXED_LINEUP].map(side => ({ heroes: side.map(([id, skills]) => hero(id, skills)) }))
export const dvaBattle = () => [
  { heroes: [hero(...DVA_INTAKE), ...PLAIN_LINEUP.slice(1).map(([id, skills]) => hero(id, skills))] },
  { heroes: FIXED_LINEUP.map(([id, skills]) => hero(id, skills)) }
]
export const RUN_OPTS = { trace: true, bucketMs: 500 }
export const RUNS = 3
