// Direction pin for the drone's attack: 50082 is the value before the panel's bonus round and
// 50099 the value after it. The engine has always measured a drone hit against 50082, so the
// `droneFinalAttack` switch is the only way to read the other one, and these pins hold the two
// arms apart: flip the read order back and every armed pin below goes red.
import test from 'node:test'
import assert from 'node:assert/strict'
import { droneUnitOf } from '../src/drone-unit.js'
import { toPlayer, restoreSimulationInputs } from '../src/players.js'
import { gorillaOpening, s, m, vint } from '../scripts/fixtures/gorilla-opening.mjs'
import { read, gorillaEntryOf } from '../src/read.js'
import { builtinModel4, supportOf } from '../src/sim4.js'
import { simulate4WithEngine } from '../src/sim41.js'

const f32 = (k, x) => {
  const a = new Uint8Array(4)
  new DataView(a.buffer).setFloat32(0, x, true)
  return Buffer.concat([Buffer.from(vint(k * 8 + 5)), a])
}
const effect = (id, value) => m(6, s(1, id), f32(2, value))
const skill = (id, lv, slot) => m(5, s(1, id), s(2, lv), s(3, slot))

// Pinned from the decoded sample (147 reports / 292 drone rows, 24 rows where the pair differs).
// Each row is one real side: 50082, 50099 and the 50088 bonus the report carries between them.
const PINS = [
  { report: '1447880418912534550', side: 0, base: 291007.09375, final: 341933.3125, bonus: 0.17499999701976776 },
  { report: '1445314792461336766', side: 0, base: 290374.59375, final: 336834.53125, bonus: 0.1599999964237213 },
  { report: '1447880630605141147', side: 0, base: 314339.65625, final: 377207.59375, bonus: 0.20000000298023224 },
  { report: '1447880627656543978', side: 0, base: 297676.90625, final: 351258.71875, bonus: 0.17999999225139618 },
  { report: '1447880420560896240', side: 0, base: 134829.71875, final: 136178.015625, bonus: 0.009999999776482582 }
]
const row = p => ({ heroId: 500000005, level: 60, unitType: 2, index: 11,
  effects: [{ effectId: 50082, value: p.base }, { effectId: 50099, value: p.final }, { effectId: 50088, value: p.bonus }] })

test('the off arm measures a drone hit against 50082, unchanged from before the switch existed', () => {
  for (const p of PINS) {
    assert.equal(droneUnitOf(row(p)).attack, p.base, p.report)
    assert.equal(droneUnitOf(row(p), {}).attack, p.base, p.report)
    assert.equal(droneUnitOf(row(p), { droneFinalAttack: false }).attack, p.base, p.report)
  }
})

test('droneFinalAttack measures the same sides against the bonus-included 50099', () => {
  for (const p of PINS) {
    assert.equal(droneUnitOf(row(p), { droneFinalAttack: true }).attack, p.final, p.report)
  }
})

test('the pinned values discriminate the read order, so a base-first regression is visible', () => {
  for (const p of PINS) {
    const unit = row(p)
    const baseFirst = u => (u.effects.find(e => e.effectId === 50082)?.value || 0) ||
      (u.effects.find(e => e.effectId === 50099)?.value || 0)
    // The armed arm must not be reproducible by reading 50082 first, and the off arm must be.
    assert.equal(baseFirst(unit), droneUnitOf(unit).attack, p.report)
    assert.notEqual(baseFirst(unit), droneUnitOf(unit, { droneFinalAttack: true }).attack, p.report)
    // 50099 sits one float32 step away from 50082 x (1 + 50088), and above it.
    assert.ok(Math.abs((p.final / p.base - 1) - p.bonus) < 1e-6, p.report)
    assert.ok(p.final > p.base, p.report)
  }
})

test('a row that carries only one of the two values projects the same attack in both arms', () => {
  const onlyBase = { heroId: 5, effects: [{ effectId: 50082, value: 7000 }] }
  const onlyFinal = { heroId: 5, effects: [{ effectId: 50099, value: 5000 }] }
  assert.equal(droneUnitOf(onlyBase, { droneFinalAttack: true }).attack, 7000)
  assert.equal(droneUnitOf(onlyFinal, { droneFinalAttack: true }).attack, 5000)
  assert.equal(droneUnitOf(onlyBase).attack, 7000)
  assert.equal(droneUnitOf(onlyFinal).attack, 5000)
})

// The same fixture shape tests/simulator-drone-receipt.node.mjs:41-43 pins base-first, pushed
// through the switch: the value the engine measures against moves 5000 -> 7000.
test('a row whose two values differ apart moves to 50099 under the switch, 5000 to 7000', () => {
  const row = (base, final) => ({ heroId: 5, effects: [{ effectId: 50082, value: base }, { effectId: 50099, value: final }] })
  assert.equal(droneUnitOf(row(5000, 7000)).attack, 5000)
  assert.equal(droneUnitOf(row(5000, 7000), { droneFinalAttack: true }).attack, 7000)
  assert.equal(droneUnitOf(row(7000, 5000)).attack, 7000)
  assert.equal(droneUnitOf(row(7000, 5000), { droneFinalAttack: true }).attack, 5000)
})

test('a recorded zero survives in both arms and an absent pair stays absent', () => {
  const zero = { heroId: 5, effects: [{ effectId: 50082, value: 0 }, { effectId: 50099, value: 5000 }] }
  assert.equal(droneUnitOf(zero).attack, 5000)
  assert.equal(droneUnitOf(zero, { droneFinalAttack: true }).attack, 5000)
  assert.equal(droneUnitOf({ heroId: 5, effects: [{ effectId: 50082, value: 0 }] }).attack, 0)
  assert.equal(droneUnitOf({ heroId: 5, effects: [{ effectId: 50082, value: 0 }] }, { droneFinalAttack: true }).attack, 0)
  assert.equal('attack' in droneUnitOf({ heroId: 5, effects: [] }), false)
  assert.equal('attack' in droneUnitOf({ heroId: 5, effects: [] }, { droneFinalAttack: true }), false)
})

// One authored report whose drone row carries the two values apart, so the seams can be checked
// where they are used: the player projection, the report restore and the deployment pairing.
const droneRow = (base, final, bonus) => m(8, s(1, 500000005), s(2, 60), s(3, 11), s(16, 2),
  skill(714070, 5, 1), skill(724070, 5, 2), skill(744070, 5, 3),
  effect(50082, base), effect(50099, final), effect(50088, bonus))
const fixture = (extra = []) => {
  const bytes = gorillaOpening({ extraUnits: extra })
  return { bytes, plain: read(bytes), source: read(bytes, { deploymentWire: true }) }
}
const apart = () => fixture([droneRow(291007.09375, 341933.3125, 0.175)])

test('toPlayer projects the armed attack through the report seam, and stays off by default', () => {
  const { plain } = apart()
  const off = toPlayer(plain, 0)
  const armed = toPlayer(plain, 0, { droneFinalAttack: true })
  assert.equal(off.droneUnit.attack, 291007.09375)
  assert.equal(armed.droneUnit.attack, 341933.3125)
  // Nothing else about the record moves: same id, level, skills and chips.
  assert.deepEqual({ ...armed, droneUnit: off.droneUnit }, off)
})

test('restoreSimulationInputs re-projects the armed attack from the report it is handed', () => {
  const { plain } = apart()
  const saved = toPlayer(plain, 0)
  assert.equal(restoreSimulationInputs(saved, plain).droneUnit.attack, 291007.09375)
  assert.equal(restoreSimulationInputs(saved, plain, { droneFinalAttack: true }).droneUnit.attack, 341933.3125)
  assert.equal(restoreSimulationInputs(saved, null, { droneFinalAttack: true }).droneUnit.attack, 291007.09375)
})

test('an armed player no longer matches a deployment record captured off, so pairing is rejected', () => {
  const { plain, source } = apart()
  const off = toPlayer(plain, 0)
  const armed = toPlayer(plain, 0, { droneFinalAttack: true })
  assert.equal(gorillaEntryOf(off, source), 50)
  // The deployment key carries the drone's attack, so only a record captured with the same arm can
  // pair an armed player; the switch rejects the side rather than mis-pairing it.
  assert.equal(gorillaEntryOf(armed, source), null)
  // A side whose two values are equal cannot tell the arms apart at all.
  const equal = fixture([droneRow(291007.09375, 291007.09375, 0)])
  const offEq = toPlayer(equal.plain, 0), armedEq = toPlayer(equal.plain, 0, { droneFinalAttack: true })
  assert.equal(offEq.droneUnit.attack, armedEq.droneUnit.attack)
  assert.equal(gorillaEntryOf(offEq, equal.source), 50)
  assert.equal(gorillaEntryOf(armedEq, equal.source), 50)
})

test('the engine reads the attack off the projection, so the switch is inert as a simulation option', () => {
  const { plain } = apart()
  const off = toPlayer(plain, 0), armed = toPlayer(plain, 0, { droneFinalAttack: true })
  assert.notEqual(off.droneUnit.attack, armed.droneUnit.attack)
  // supportOf() is where sim4 builds the drone combatant, and the projected attack is what lands there.
  const slot = side => side.find(c => c.slot === 7)
  assert.equal(slot(supportOf(off))?.attack, 291007.09375)
  assert.equal(slot(supportOf(armed))?.attack, 341933.3125)
  // Passing the switch to the engine instead of the projection changes nothing.
  const base = { ...builtinModel4, seed: 7 }, fields = { taken: true, support: true, engineVersion: 'v4.1' }
  const a = simulate4WithEngine(structuredClone(off), structuredClone(off), base, 4, fields)
  const b = simulate4WithEngine(structuredClone(off), structuredClone(off), base, 4, { ...fields, droneFinalAttack: true })
  assert.deepEqual(a, b)
})
