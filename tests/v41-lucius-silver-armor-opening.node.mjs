import test from 'node:test'
import assert from 'node:assert/strict'
import { heroSkills } from '../src/dict/heroskills.js'
import { lineUp4 } from '../src/sim4.js'
import { baseLogScale, scaleOf } from '../src/scalemodel.js'

const lucius = {id: 50021, unitType: 1, hp: 100_000_000, weapon: 0, gear: [], effects: [], skills: []}
const afterImport = (...effects) => lineUp4([{...lucius, effects}])[0]
const globalMitigation = {effectId: 76050, value: .15}
const energyMitigation = {effectId: 76052, value: .25}

test('the six Silver Armor carries alone do not add a timed cast or change compiled opening stats', () => {
  const effects = [globalMitigation, energyMitigation]
  const control = lineUp4([{...lucius, effects}])
  for (let id = 502120; id <= 502125; id++) {
    const source = heroSkills[50021].skills.find(s => s.id === id)
    assert.ok(source)
    const result = lineUp4([{...lucius, effects, skills: [{skillId: id, skillLv: source.ml, slot: 3}]}])
    assert.deepEqual(result, control)
  }
})

test('the fitted opening scale reads general mitigation but not the independent energy-only field', () => {
  const unmodified = afterImport()
  const global = afterImport(globalMitigation)
  const energy = afterImport(energyMitigation)
  const both = afterImport(globalMitigation, energyMitigation)
  assert.equal(global.res[76050], .15)
  assert.equal(Object.hasOwn(energy.res, 76052), false)
  const fitted = u => baseLogScale(u, 1, 25_000_000, 30_000_000)
  assert.equal(fitted(energy), fitted(unmodified))
  assert.equal(fitted(both), fitted(global))
  assert.ok(fitted(global) < fitted(unmodified))
  // Check monotonicity on the latent fit before production clamping.
  assert.ok(scaleOf(fitted(global)) <= scaleOf(fitted(unmodified)))
})
