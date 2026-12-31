// The own-side target audit of the removal (dispel) declarations:
// scripts/dispel-own-target-audit.mjs groups the corpus's own-side purify rows into casts and
// compares the units a cast cleansed with the units of the caster's side that held the buff just
// before it. The corpus itself is not read here: the reports below are built in memory with the
// same shape, and pin the grouping, the side rule and the counting.
import test from 'node:test'
import assert from 'node:assert/strict'
import { auditReport, auditCorpus, declaredPairs, unitSidesOf } from '../scripts/dispel-own-target-audit.mjs'

const units = [
  ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(index => ({ index, unitType: 1 })),
  { index: 11, unitType: 2 },
  { index: 13, unitType: 4 }
]
const add = (order, time, casterIndex, skillId, target, buffId) => ({
  order, time, phase: 3, casterIndex, skillId,
  targets: [{ index: target, buffChanges: [{ buffId, remove: false, buffDuration: '99999999' }] }]
})
const remove = (order, time, casterIndex, skillId, target, buffId) => ({
  order, time, phase: 7, casterIndex, skillId,
  targets: [{ index: target, buffChanges: [{ buffId, remove: true, buffDuration: '99999999' }] }]
})

// Three heroes of side 0 hold 501921. At 2,000 ms the caster (hero 1) cleanses itself and hero 2
// in two rows of one cast and leaves hero 3; at 3,000 ms it cleanses the last one.
const reportA = {
  id: 'a', units,
  actions: [
    add(1, 1000, 6, 501960, 1, 501921), add(2, 1000, 6, 501960, 2, 501921), add(3, 1000, 6, 501960, 3, 501921),
    remove(4, 2000, 1, 500645, 1, 501921), remove(5, 2000, 1, 500645, 2, 501921),
    remove(6, 3000, 1, 500645, 3, 501921)
  ]
}
// Two heroes and the Gorilla of side 0 hold 501921, hero 6 of side 1 holds it too, and hero 1
// holds a Murphy charge. At 2,000 ms hero 1 cleanses only itself; the charge row (not a declared
// pair) and the row against hero 6 (the other side) are not own-side casts of a declared pair.
// At 2,500 ms hero 2 casts the same skill and cleanses hero 1, which no longer holds the buff.
const reportB = {
  id: 'b', units,
  actions: [
    add(1, 1000, 6, 501960, 1, 501921), add(2, 1000, 6, 501960, 2, 501921), add(3, 1000, 6, 501960, 13, 501921),
    add(4, 1000, 1, 501960, 6, 501921), add(5, 1000, 6, 501960, 1, 500640),
    remove(6, 2000, 1, 500645, 1, 501921),
    remove(7, 2000, 1, 500705, 1, 500640),
    remove(8, 2000, 1, 500645, 6, 501921),
    remove(9, 2500, 2, 500645, 1, 501921)
  ]
}

test('the audit reads the declared pairs, and neither the ASSUMPTION zone nor the blacklist', () => {
  const pairs = declaredPairs()
  assert.equal(pairs.size, 61)
  for (const key of ['501755:501740', '501755:501741', '501755:501921', '500645:501921', '502190:501820']) assert.ok(pairs.has(key), key)
  for (const key of ['501755:500640', '501755:500641', '724045:501820', '500661:501820']) assert.ok(!pairs.has(key), key)
})

test('a unit\'s side comes from its index range, never from its hero', () => {
  const { sides, types } = unitSidesOf({ units })
  assert.deepStrictEqual([1, 5, 6, 10, 11, 13].map(index => sides.get(index)), [0, 0, 1, 1, 0, 0])
  assert.deepStrictEqual([1, 11, 13].map(index => types.get(index)), [1, 2, 4])
  // A side that brings only the Gorilla of index 14 is side 1's.
  assert.equal(unitSidesOf({ units: [{ index: 14, unitType: 4 }] }).sides.get(14), 1)
  assert.equal(unitSidesOf({ units: [{ index: 12, unitType: 2 }] }).sides.get(12), 1)
})

test('rows of one millisecond, caster, skill and buff are one cast, compared with the carriers before it', () => {
  assert.deepStrictEqual(auditReport(reportA), [
    {
      time: 2000, caster: 1, skill: 500645, buff: 501921, targets: [1, 2],
      heroCarriers: [1, 2, 3], gorillaCarriers: [], heroLeft: [3], gorillaLeft: [], selfOnly: false
    },
    {
      // The caster no longer holds the buff, so cleansing the last carrier is not a self-only cast.
      time: 3000, caster: 1, skill: 500645, buff: 501921, targets: [3],
      heroCarriers: [3], gorillaCarriers: [], heroLeft: [], gorillaLeft: [], selfOnly: false
    }
  ])
  assert.deepStrictEqual(auditReport(reportB), [
    {
      time: 2000, caster: 1, skill: 500645, buff: 501921, targets: [1],
      heroCarriers: [1, 2], gorillaCarriers: [13], heroLeft: [2], gorillaLeft: [13], selfOnly: true
    },
    {
      time: 2500, caster: 2, skill: 500645, buff: 501921, targets: [1],
      heroCarriers: [2], gorillaCarriers: [13], heroLeft: [2], gorillaLeft: [13], selfOnly: false
    }
  ])
  // The rows are read in `order`, not in array order.
  const shuffled = { ...reportA, actions: [...reportA.actions].reverse() }
  assert.deepStrictEqual(auditReport(shuffled), auditReport(reportA))
  // Only the pairs it is given are casts.
  assert.deepStrictEqual(auditReport(reportA, new Set()), [])
  assert.deepStrictEqual(auditReport(reportA, new Set(['500645:501921'])), auditReport(reportA))
})

test('the totals count the casts with several hero carriers, and the Gorilla apart', () => {
  const { total, bySkill, casts } = auditCorpus([reportA, reportB])
  assert.equal(casts.length, 4)
  assert.deepStrictEqual(total, { casts: 4, multi: 2, multiAll: 0, multiLeft: 2, multiSelfOnly: 1, gorilla: 2, gorillaLeft: 2 })
  assert.deepStrictEqual(Object.keys(bySkill), ['500645'])
  assert.deepStrictEqual(bySkill[500645], total)
  assert.deepStrictEqual(auditCorpus([]).total, { casts: 0, multi: 0, multiAll: 0, multiLeft: 0, multiSelfOnly: 0, gorilla: 0, gorillaLeft: 0 })
})
