// WL-TECH-STEP01 node gate for the technology input receipt (src/sim41-tech-input-note.js).
//
// Covers: the strict switch, the fixed sample of what a receipt lists, the agreement between
// the receipt's `read` values and what the engine's own readers take, the result shape (off:
// no key at all; on: exactly one added key and nothing else moved), the engine entry points
// that carry the receipt (v4, v4.1, async), the case of a side without technology data, and
// the channel table.
//
// The receipt is display evidence. Nothing here asserts that a technology bonus is in effect:
// the tests assert what the receipt lists, and that the fight itself is unchanged.

import test from 'node:test'
import assert from 'node:assert/strict'
import { simulate4, simulate4Async, builtinModel4, lineUp4 } from '../src/sim4.js'
import { simulate4 as simulate41 } from '../src/sim41-core.js'
import { simulate4WithEngine, simulate4AsyncWithEngine } from '../src/sim41.js'
import { resistOf } from '../src/scalemodel.js'
import { heroArmy } from '../src/lookup.js'
import {
  techReceipt, techSideReceipt, withTechInputReceipt, techRowsOf,
  TECH_TROOP_BOOST, TECH_EFFECT_CLASS, TECH_CHANNELS, techEffectClass,
} from '../src/sim41-tech-input-note.js'

const TANK = 50006, MISSILE = 50013, AIR = 50017
const effects = (...rows) => rows.map(([effectId, value]) => ({ effectId, value }))

// A side whose heroes carry one troop-type boost each and Reduce Damage Taken, and whose
// technology rows cover every channel of the table.
function sideA() {
  return {
    heroes: [
      { id: TANK, hp: 1e7, soldiers: 100, gear: [], skills: [], effects: effects([75153, 0.35], [76050, 0.43], [75150, 1.225]) },
      { id: MISSILE, hp: 1e7, soldiers: 100, gear: [], skills: [], effects: effects([75154, 0.25], [76050, 0.30]) },
      { id: AIR, hp: 1e7, soldiers: 100, gear: [], skills: [], effects: effects([75155, 0.20]) },
      { id: 50007, hp: 1e7, soldiers: 100, gear: [], skills: [], effects: [] },
      { id: 50014, hp: 1e7, soldiers: 100, gear: [], skills: [], effects: effects([76050, 0.30], [50151, 0.1]) }
    ],
    gorilla: { id: 1000000, hp: 5e6, maxHp: 5e6, soldiers: 50, skills: [], effects: effects([76050, 0.30], [76150, 0.1]) },
    scienceEffects: [
      { id: 75153, val: 0.30 }, { id: 75154, val: 0.25 }, { id: 75155, val: 0.20 }, { id: 76050, val: 0.30 },
      { id: 75150, val: 0.10 }, { id: 75166, val: 0.12 }, { id: 75172, val: 0.20 }, { id: 75173, val: 0.10 },
      { id: 75950, val: 0.10 }, { id: 75957, val: 0.15 }, { id: 76151, val: 0.10 }, { id: 75050, val: 0.10 },
      { id: 75250, val: 0.10 }, { id: 50076, val: 0.5 }, { id: 71000, val: 0.05 }, { id: 75956, val: 0.05 },
      { id: 75350, val: 0.15 }, { id: 75967 }, { id: 99999, val: 1 }
    ]
  }
}

function sideB() {
  return {
    heroes: Array.from({ length: 5 }, (_, i) => ({ id: 50017 + i, hp: 1e7, soldiers: 100, gear: [], skills: [], effects: effects([50015, 1000 + i]) })),
    scienceEffects: [{ id: 75155, val: 0.20 }, { id: 76050, val: 0.30 }]
  }
}

// The switch adds exactly one key, `techInputReceipt`, and leaves every other key byte-identical
// and in the same order.
function assertAddsOnlyReceipt(off, on, label) {
  assert.equal(Object.hasOwn(off, 'techInputReceipt'), false, label)
  assert.deepEqual(Object.keys(on), [...Object.keys(off), 'techInputReceipt'], label)
  const { techInputReceipt, ...rest } = on
  assert.equal(JSON.stringify(rest), JSON.stringify(off), `${label}: every other key is byte-identical`)
  return techInputReceipt
}

const plain = () => ({ heroes: Array.from({ length: 5 }, (_, i) => ({ id: 50006 + i, hp: 1e7, soldiers: 100, gear: [], skills: [] })) })

test('the switch is strict: only true produces a receipt', () => {
  const sides = [sideA(), sideB()]
  for (const value of [undefined, null, false, 0, 1, 'true', 'yes', {}, [], 'on']) {
    assert.equal(techReceipt(sides, value), null, `enabled = ${JSON.stringify(value)}`)
    const result = { wins: [1, 0, 0], damage: [[1], [2]] }
    assert.equal(withTechInputReceipt(result, sides, { techInputNote: value }), result, 'the result object itself is returned')
  }
  assert.equal(withTechInputReceipt(null, sides, { techInputNote: true }), null, 'a cancelled run stays null')
  assert.equal(withTechInputReceipt(undefined, sides, { techInputNote: true }), undefined)
  assert.deepEqual(techReceipt(sides, true).length, 2)
  assert.deepEqual(techReceipt(undefined, true), [{ read: [], skipped: [] }, { read: [], skipped: [] }])
  assert.deepEqual(techReceipt([], true), [{ read: [], skipped: [] }, { read: [], skipped: [] }])
  assert.deepEqual(techReceipt([plain(), plain()], true), [{ read: [], skipped: [] }, { read: [], skipped: [] }])
})

test('fixed sample: side A', () => {
  assert.deepEqual(techSideReceipt(sideA()), {
    read: [
      { id: 75153, name: 'Tank Hero Attack Boost', value: 0.35, unit: 'hero', slot: 1, heroId: TANK, where: 'staticFields' },
      { id: 76050, name: 'Reduce Damage Taken', value: 0.43, unit: 'hero', slot: 1, heroId: TANK, where: 'resistOf' },
      { id: 75154, name: 'Missile Hero Attack Boost', value: 0.25, unit: 'hero', slot: 2, heroId: MISSILE, where: 'staticFields' },
      { id: 76050, name: 'Reduce Damage Taken', value: 0.30, unit: 'hero', slot: 2, heroId: MISSILE, where: 'resistOf' },
      { id: 75155, name: 'Aircraft Hero Attack Boost', value: 0.20, unit: 'hero', slot: 3, heroId: AIR, where: 'staticFields' },
      { id: 76050, name: 'Reduce Damage Taken', value: 0.30, unit: 'hero', slot: 5, heroId: 50014, where: 'resistOf' },
      { id: 76050, name: 'Reduce Damage Taken', value: 0.30, unit: 'gorilla', slot: null, heroId: 1000000, where: 'resistOf' }
    ],
    skipped: [
      { id: 50076, name: 'Unit HP Boost', value: 0.5, rows: 1, rowsWithoutValue: 0, channel: 'not-modelled', reason: '引擎不读该 id（不建模：士兵属性 / 结算）' },
      { id: 71000, name: 'March Speed', value: 0.05, rows: 1, rowsWithoutValue: 0, channel: 'non-combat', reason: '非战斗项' },
      { id: 75050, name: 'Boost Hero HP', value: 0.10, rows: 1, rowsWithoutValue: 0, channel: 'T3', reason: 'T3 生命：50014 已随语境节点变化，不动' },
      { id: 75150, name: 'Boost Hero Attack', value: 0.10, rows: 1, rowsWithoutValue: 0, channel: 'T1', reason: '语义未决：T1 增伤（未建模）' },
      { id: 75166, name: 'Tank Hero Attack', value: 0.12, rows: 1, rowsWithoutValue: 0, channel: 'T1', reason: '语义未决：T1 增伤（未建模），本兵种' },
      { id: 75172, name: 'PvP  Attacking Hero Attack', value: 0.20, rows: 1, rowsWithoutValue: 0, channel: 'T1', reason: '语义未决：T1 增伤（未建模），PvP 攻方节点' },
      { id: 75173, name: 'PvP  Defending Hero Attack', value: 0.10, rows: 1, rowsWithoutValue: 0, channel: 'T1', reason: '语义未决：T1 增伤（未建模），PvP 守方节点' },
      { id: 75250, name: 'Boost Hero Defense', value: 0.10, rows: 1, rowsWithoutValue: 0, channel: 'defense', reason: '语义未决：防御加成是否已在 50017 里（引擎读 50017，不读该 id）' },
      { id: 75350, name: 'Truck Attack Boost', value: 0.15, rows: 1, rowsWithoutValue: 0, channel: 'not-modelled', reason: '引擎不读该 id（不建模：货车单位）' },
      { id: 75950, name: 'Boost Skill Damage', value: 0.10, rows: 1, rowsWithoutValue: 0, channel: 'T1', reason: '语义未决：T1 增伤（未建模）' },
      { id: 75956, name: 'Heroes in your squad deal more damage on monsters', value: 0.05, rows: 1, rowsWithoutValue: 0, channel: 'non-pvp', reason: '非战斗项（对怪加成，PvP 不适用）' },
      { id: 75957, name: 'Boost damage caused by Tank heroes', value: 0.15, rows: 1, rowsWithoutValue: 0, channel: 'T1', reason: '语义未决：T1 增伤（未建模），本兵种' },
      { id: 75967, name: 'Boost damage caused by Aircraft heroes', value: null, rows: 1, rowsWithoutValue: 1, channel: 'T1', reason: '语义未决：T1 增伤（未建模），本兵种精通' },
      { id: 76151, name: 'Tank Hero Damage Reduction', value: 0.10, rows: 1, rowsWithoutValue: 0, channel: 'T2', reason: '语义未决：T2 减伤（未建模），本兵种' },
      { id: 99999, name: '#99999', value: 1, rows: 1, rowsWithoutValue: 0, channel: 'unclassified', reason: '引擎不读该 id（未分类）' }
    ]
  })
})

test('fixed sample: side B, whose only technology ids are read by no unit it fields', () => {
  assert.deepEqual(techSideReceipt(sideB()), {
    read: [],
    skipped: [
      { id: 75155, name: 'Aircraft Hero Attack Boost', value: 0.20, rows: 1, rowsWithoutValue: 0, channel: 'engine', reason: '引擎不读该 id（本 side 无对应兵种英雄）' },
      { id: 76050, name: 'Reduce Damage Taken', value: 0.30, rows: 1, rowsWithoutValue: 0, channel: 'engine', reason: '引擎不读该 id（本 side 无单位携带该效果）' }
    ]
  })
})

test('the read values are the values the engine\'s own readers take', () => {
  for (const side of [sideA(), sideB(), plain()]) {
    const receipt = techSideReceipt(side)
    const lineup = lineUp4(side)
    const expected = []
    side.heroes.forEach((hero, k) => {
      const boostId = TECH_TROOP_BOOST[heroArmy(hero.id)]
      if (boostId != null && (hero.effects || []).some(e => e.effectId === boostId)) expected.push([k + 1, boostId, lineup[k].boost])
      if ((hero.effects || []).some(e => e.effectId === 76050)) expected.push([k + 1, 76050, resistOf(hero)[76050]])
    })
    assert.deepEqual(receipt.read.filter(r => r.unit === 'hero').map(r => [r.slot, r.id, r.value]), expected)
    assert.deepEqual(TECH_TROOP_BOOST, { tank: 75153, missile: 75154, air: 75155 })
  }
  // A non-finite value is read as 0 by the engine, and the receipt says 0.
  const odd = plain()
  odd.heroes[0].effects = [{ effectId: 75153, value: 'x' }, { effectId: 76050, value: null }]
  assert.deepEqual(techSideReceipt(odd).read.map(r => [r.id, r.value]), [[75153, 0], [76050, 0]])
  assert.equal(lineUp4(odd)[0].boost, 0)
})

test('the result: off has no receipt key; on adds exactly that key and moves nothing else', () => {
  const model = { ...builtinModel4, cap: 10, seed: 1397 }
  const a = sideA(), b = sideB()
  for (const engineVersion of ['v4', 'v4.1']) {
    for (const opts of [{}, { taken: true, support: true, trace: true, troops: true }, { bucketMs: 5000 }]) {
      const off = simulate4WithEngine(a, b, model, 6, { ...opts, engineVersion })
      const on = simulate4WithEngine(a, b, model, 6, { ...opts, engineVersion, techInputNote: true })
      assert.deepEqual(assertAddsOnlyReceipt(off, on, engineVersion), techReceipt([a, b], true))
      // A truthy non-true value is not the switch.
      for (const value of [1, 'true', {}]) {
        const loose = simulate4WithEngine(a, b, model, 6, { ...opts, engineVersion, techInputNote: value })
        assert.equal(Object.hasOwn(loose, 'techInputReceipt'), false, `${engineVersion}: ${JSON.stringify(value)}`)
        assert.equal(JSON.stringify(loose), JSON.stringify(off))
      }
    }
  }
  // The receipt is attached by the engine dispatcher, outside both engines: neither engine's
  // own entry point reads the option, so a direct call returns the same result with and
  // without it and carries no receipt.
  for (const [name, run] of [['v4', simulate4], ['v4.1 core', simulate41]]) {
    const off = run(a, b, model, 6, { taken: true })
    const on = run(a, b, model, 6, { taken: true, techInputNote: true })
    assert.equal(JSON.stringify(on), JSON.stringify(off), name)
    assert.equal(Object.hasOwn(on, 'techInputReceipt'), false, name)
  }
})

test('the asynchronous dispatcher carries the receipt the same way', async () => {
  const model = { ...builtinModel4, cap: 10, seed: 1397 }
  const a = sideA(), b = sideB()
  for (const engineVersion of ['v4', 'v4.1']) {
    const off = await simulate4AsyncWithEngine(a, b, model, 40, { engineVersion, taken: true, support: true }, {})
    const on = await simulate4AsyncWithEngine(a, b, model, 40, { engineVersion, taken: true, support: true, techInputNote: true }, {})
    assert.deepEqual(assertAddsOnlyReceipt(off, on, engineVersion + ' async'), techReceipt([a, b], true))
    // A run cancelled by isCurrent stays null.
    const cancelled = await simulate4AsyncWithEngine(a, b, model, 40, { engineVersion, techInputNote: true }, { isCurrent: () => false })
    assert.equal(cancelled, null)
  }
})

test('a side without technology data: the fight is byte-identical, only the receipt differs', () => {
  const model = { ...builtinModel4, cap: 10, seed: 1397 }
  const a = plain(), b = plain()
  for (const engineVersion of ['v4', 'v4.1']) {
    const off = simulate4WithEngine(a, b, model, 8, { engineVersion, taken: true, support: true })
    const on = simulate4WithEngine(a, b, model, 8, { engineVersion, taken: true, support: true, techInputNote: true })
    assert.deepEqual(assertAddsOnlyReceipt(off, on, engineVersion), [{ read: [], skipped: [] }, { read: [], skipped: [] }])
  }
  // A side whose rows carry no id at all, and one whose rows are not a list.
  assert.deepEqual(techSideReceipt({ heroes: [], scienceEffects: [{ val: 1 }, null, 7] }), { read: [], skipped: [] })
  assert.deepEqual(techSideReceipt({ heroes: [], scienceEffects: 'x' }), { read: [], skipped: [] })
  assert.deepEqual(techSideReceipt(undefined), { read: [], skipped: [] })
  // A bare hero list is a side with no technology rows: the boost is read, nothing is skipped.
  assert.deepEqual(techSideReceipt([{ id: TANK, effects: effects([75153, 0.3]) }]), {
    read: [{ id: 75153, name: 'Tank Hero Attack Boost', value: 0.3, unit: 'hero', slot: 1, heroId: TANK, where: 'staticFields' }],
    skipped: []
  })
})

test('technology rows: duplicates are summed, a row without a value stays visible', () => {
  const rows = techRowsOf({ scienceEffects: [{ id: 75150, val: 0.1 }, { id: 75150, val: 0.2 }, { id: 75150 }, { id: 76050 }, { id: 76050, val: NaN }, { id: 76050, val: 0.3 }] })
  assert.deepEqual([...rows.values()], [
    { id: 75150, value: 0.30000000000000004, rows: 3, rowsWithoutValue: 1, hasValue: true },
    { id: 76050, value: 0.3, rows: 3, rowsWithoutValue: 2, hasValue: true }
  ])
  assert.deepEqual([...techRowsOf({ scienceEffects: [{ id: 1 }] }).values()], [{ id: 1, value: 0, rows: 1, rowsWithoutValue: 1, hasValue: false }])
  assert.equal(techRowsOf({}).size, 0)
  assert.equal(techRowsOf(null).size, 0)
})

test('the channel table: the 78 ids of the research report, each in a known channel', () => {
  const ids = Object.keys(TECH_EFFECT_CLASS).map(Number)
  assert.equal(ids.length, 78)
  assert.equal(new Set(ids).size, 78)
  for (const id of ids) assert.ok(TECH_CHANNELS.includes(TECH_EFFECT_CLASS[id].channel), `id ${id}`)
  assert.deepEqual(ids.filter(id => TECH_EFFECT_CLASS[id].channel === 'engine').sort(), [75153, 75154, 75155, 76050])
  assert.deepEqual(ids.filter(id => TECH_EFFECT_CLASS[id].channel === 'T2').sort(), [76151, 76152, 76153])
  assert.deepEqual(ids.filter(id => TECH_EFFECT_CLASS[id].channel === 'T1').sort(),
    [75150, 75152, 75156, 75159, 75166, 75167, 75168, 75172, 75173, 75950, 75954, 75955, 75957, 75958, 75959, 75962, 75963, 75964, 75965, 75966, 75967])
  assert.deepEqual(techEffectClass(123456), { channel: 'unclassified', reason: '引擎不读该 id（未分类）', troop: null })
  // A skipped entry never carries a channel the engine reads, and always carries a reason.
  const skipped = techSideReceipt(sideA()).skipped
  assert.ok(skipped.every(s => typeof s.reason === 'string' && s.reason.length > 0))
  assert.deepEqual(skipped.filter(s => s.channel === 'engine'), [])
  assert.ok(Object.isFrozen(TECH_EFFECT_CLASS) && Object.isFrozen(TECH_TROOP_BOOST))
})
