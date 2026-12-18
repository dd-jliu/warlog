import assert from 'node:assert/strict'
import { builtinModel4, lineUp4, simulate4 } from '../src/sim4.js'
import { simulate4 as nativeAlpha } from '../src/sim41-core.js'
import { effects } from '../src/dict/effects.js'
import {
  takenModifier, stateScale, TAKEN_STATE_EXPONENT as exponent
} from '../src/buffmodel.js'
import {
  damageTypeOf, baseLogScale, resistOf, scaleOf
} from '../src/scalemodel.js'

// Stock defect reproducer, not a test of the game or a rollout gate.
// No report, served model lookup, server, random spread, gear item or external input.
const seed = 1397
const choice = [
  { type: 'physical', engineType: 0, hero: 50006, skill: 500645, pre: 8000, hit: 9600, equippedClass: 76058 },
  { type: 'energy', engineType: 1, hero: 50016, skill: 501645, pre: 8100, hit: 9450, equippedClass: 76059 }
]
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-10, `${a} != ${b}`)
const resistance = (effectId, value) => ({ effectId, value })
const hero = (id, skillId, startEffects = []) => ({
  id, hp: 100_000_000, soldiers: 100, gear: [],
  skills: skillId ? [{ skillId, slot: 1, skillLv: 33 }] : [],
  effects: [resistance(50015, 10_000), resistance(50017, 1000), ...startEffects]
})
const side = h => ({ power: 10_000_000, heroes: [h] })
const lucius = (live, startEffects) => side({ ...hero(50021, live ? 502155 : null, startEffects), weapon: 20 })
const model = {
  ...builtinModel4, seed, buffs: 1, shields: 0, counter: 0, defScale: 0, scale: 0, spread: 0, cap: 10
}
const precompiled = lineUp4(lucius(true))[0].skills[0]
assert.equal(precompiled.id, 502155)
assert.equal(precompiled.at, 9090)
assert.deepEqual(precompiled.buffs.map(b => [b.id, [...b.effects]]), [
  [502115, [[76052, .2287]]],
  [502119, [[76052, .15]]]
])
assert.equal(effects[76052].name, 'Reduces Energy Damage Taken')
assert.equal(effects[76051].name, 'Reduces Physical Damage Taken')
const neutralRes = resistOf({})
assert.deepEqual(resistOf({ effects: [resistance(76052, .15), resistance(76051, .15)] }), neutralRes)
assert.equal(takenModifier(new Map([[76051, .15]])), .85) // the symmetric ID uses the same untyped helper
assert.equal(takenModifier(new Map([[76052, .15]])), .85)

function replay(simulate, row, { live = false, startEffects = [], scale = 0 } = {}) {
  const b = lucius(live, startEffects)
  assert.deepEqual(b.heroes[0].gear, [])
  const res = simulate(side(hero(row.hero, row.skill)), b, { ...model, scale }, 1, { trace: true })
  const writes = res.trace.filter(x => x.heroId === 50021 && x.skillId === 502155)
  assert.deepEqual(writes.map(x => x.t), live ? [9090] : [])
  const read = time => {
    const [hit] = res.trace.filter(x => x.heroId === row.hero && x.skillId === row.skill && x.t === time)
      .flatMap(x => x.hits)
    assert.ok(hit?.damage > 0)
    assert.equal(hit.slot, 1)
    assert.equal(hit.crit, false)
    assert.equal(hit.absorbed, 0)
    return hit.damage
  }
  return { before: read(row.pre), hit: read(row.hit) }
}

const native = []
for (const [engine, simulate] of [['v4', simulate4], ['alpha', nativeAlpha]]) {
  for (const row of choice) {
    assert.equal(damageTypeOf(row.hero), row.engineType)
    const gearless = replay(simulate, row)
    const live = replay(simulate, row, { live: true })
    assert.equal(gearless.before, live.before)
    const liveFactor = live.hit / gearless.hit
    near(liveFactor, .85 ** exponent)
    const baselineStatic = replay(simulate, row, { scale: 1 }).hit
    const staticFactors = {}
    for (const entry of [resistance(76052, .15), resistance(76058, .40), resistance(76059, .40)]) {
      const typed = replay(simulate, row, { scale: 1, startEffects: [entry] }).hit
      const ratio = typed / baselineStatic
      if (entry.effectId === row.equippedClass) {
        const staticScale = extra => {
          const s = lucius(false, extra)
          return scaleOf(baseLogScale(lineUp4(s)[0], row.engineType, s.power, s.power))
        }
        near(ratio, staticScale([entry]) / staticScale([]))
        assert.ok(ratio < 1)
      } else assert.equal(typed, baselineStatic)
      staticFactors[entry.effectId] = ratio
    }
    const both = replay(simulate, row, {
      scale: 1, live: true, startEffects: [resistance(row.equippedClass, .40)]
    }).hit
    near(both / baselineStatic, liveFactor * staticFactors[row.equippedClass])
    native.push({
      engine, type: row.type, hitMs: row.hit,
      gearlessGross: gearless.hit, liveGross: live.hit, liveFactor, staticFactors
    })
  }
}

// A synthetic denominator control, not a reconstruction of any historical sample.
const oldLive = takenModifier(new Map([[76052, .15]]))
const denominator = {
  oldActiveOverOldMeasured: stateScale(oldLive, oldLive, exponent),
  physicalTypedNumeratorOnly: stateScale(1, oldLive, exponent),
  physicalBothTyped: stateScale(1, 1, exponent),
  energyBothTyped: stateScale(oldLive, oldLive, exponent),
  legacyHalfActiveMean: (oldLive + 1) / 2,
  physicalHalfActiveNumeratorOnly: stateScale(1, (oldLive + 1) / 2, exponent),
  exponent
}
assert.equal(denominator.oldActiveOverOldMeasured, 1)
assert.ok(denominator.physicalTypedNumeratorOnly > 1)
assert.ok(denominator.physicalHalfActiveNumeratorOnly > 1)
assert.equal(denominator.physicalBothTyped, 1)
assert.equal(denominator.energyBothTyped, 1)
console.log(JSON.stringify({ seed, native, denominator }, null, 2))
