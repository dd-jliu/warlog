import test from 'node:test'
import assert from 'node:assert/strict'
import { builtinModel4, lineUp4, simulate4 } from '../src/sim4.js'
import { simulate4 as trial } from '../src/sim41-core.js'
import { applyV41KimberlyTriggerSafety as apply } from '../src/sim41-kimberly-trigger-safety.js'

const H = 50009, N = 500945, B = 500955, C = 500960
const make = (id, skills, weapon) => ({
  id, hp: 100_000_000, soldiers: 100, weapon, skills,
  effects: [{ effectId: 50015, value: 10000 }]
})
const kimberly = () => make(H, [
  { skillId: N, skillLv: 40, slot: 1 }, { skillId: B, skillLv: 40, slot: 2 },
  { skillId: 500925, skillLv: 34, slot: 3 }, { skillId: 500930, skillLv: 1, slot: 4 },
  { skillId: 500970, skillLv: 1, slot: 5 }, { skillId: C, skillLv: 1, slot: 6 }
], 30)
const fixture = raw => [ { heroes: [raw] }, { heroes: [make(50020, [{ skillId: 502005, skillLv: 30, slot: 1 }], 0)] } ]
const context = { mode: 8, originalRegular: true, weaponLevel: 30 }
const options = { trace: true }
const clocks = (run, skill) => run.trace.filter(e => e.heroId === H && e.skillId === skill).map(e => e.t)

test('current real cores pay one Barrage hit at issue and emit no booking/subtype; removing only the inert child timer gives full no-child parity', () => {
  const raw = kimberly()
  const original = fixture(raw)
  const onlyNative = fixture({ ...raw, skills: raw.skills.filter(s => s.skillId !== C) })
  const baselineLine = original.map(lineUp4)
  const material = apply(raw, baselineLine[0][0], context)
  assert.deepEqual(material.applied, { heroId: H, skillId: C, effectId: 5009600, stockFirstMs: 3100,
    stockRepeatMs: 90000, basis: 'inert-fake-periodic-trigger-clock-removed' })
  assert.deepEqual(material.unit, { ...baselineLine[0][0], skills: baselineLine[0][0].skills.filter(s => s.id !== C) })
  for (const seed of [1397, 2137, 3929, 7907]) {
    const model = { ...builtinModel4, seed, cap: 94 }
    const a = simulate4(...original, model, 1, options)
    assert.deepEqual(trial(...original, model, 1, options), a)
    const b = trial(...original, model, 1, { ...options, demoLineups: [[material.unit], baselineLine[1]] })
    assert.deepEqual(b, trial(...onlyNative, model, 1, options))
    assert.deepEqual(clocks(a, C), [3100, 93100])
    assert(a.trace.filter(e => e.skillId === C).every(e => e.hits.length === 0))
    assert.deepEqual(clocks(b, C), [])
    assert.deepEqual(clocks(a, N), clocks(b, N))
    assert.deepEqual(clocks(a, B), clocks(b, B))
    assert.deepEqual(a.trace.filter(x => x.t < 3100), b.trace.filter(x => x.t < 3100))
    const b1 = b.trace.find(x => x.heroId === H && x.skillId === B)
    assert.equal(b1.t, 9090)
    assert.equal(b1.hits.length, 1)
    assert(b1.hits[0].damage > 0)
    assert(!Object.hasOwn(b1, 'phase') && !Object.hasOwn(b1, 'actionParamType'))
    // This is a material scheduler difference, not just hiding the row:
    // the fake event formerly changed arbitration/hit RNG for real events.
    assert.notDeepEqual(a.trace.filter(x => x.skillId !== C), b.trace)
  }
  assert.equal(lineUp4(original[0])[0].skills.find(s => s.id === C).at, 3100)
})

test('mode, identity, stage and exact carried root must all be attested', () => {
  const raw = kimberly(), unit = lineUp4(fixture(raw)[0])[0]
  for (const hint of [{}, { ...context, mode: 24 }, { ...context, originalRegular: false }, { ...context, weaponLevel: 29 }]) {
    assert.equal(apply(raw, unit, hint).unit, unit)
  }
  for (const input of [
    { ...raw, weapon: undefined }, { ...raw, id: 150009 },
    { ...raw, skills: raw.skills.filter(s => s.skillId !== C) },
    { ...raw, skills: raw.skills.concat({ skillId: 500905, skillLv: 30, slot: 7 }) },
    { ...raw, skills: raw.skills.concat({ skillId: C, skillLv: 1, slot: 7 }) },
    { ...raw, skills: raw.skills.map(s => s.skillId === C ? { ...s, slot: 2 } : s) }
  ]) assert.equal(apply(input, unit, context).unit, unit)
})

test('not a general trigger blacklist: a differently clocked or already meaningful child is left untouched', () => {
  const raw = kimberly(), a = lineUp4(fixture(raw)[0])[0]
  for (const patch of [{ at: 3099 }, { every: 0 }, { ratio: 0.1 }, { enemyCount: 1 },
    { buffs: [{ id: 500941 }] }, { shield: { perCast: 1 } }, { slots: { 1: 1 } }]) {
    const changed = { ...a, skills: a.skills.map(s => s.id === C ? { ...s, ...patch } : s) }
    const x = apply(raw, changed, context)
    assert.equal(x.unit, changed)
    assert.equal(x.applied, null)
    assert.equal(x.reason, 'kimberly-unsupported-or-noninert-timer')
  }
})
