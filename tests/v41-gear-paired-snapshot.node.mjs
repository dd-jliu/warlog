import test from 'node:test'
import assert from 'node:assert/strict'
import { validateGearPairedSnapshots } from '../scripts/audit-v41-gear-paired-snapshot.mjs'

const statsBySlot = [
  {50011: .25, 50012: 1.5, 50151: 0},
  {76058: .25, 50153: 0, 50154: 0},
  {50011: .25, 76057: 0, 50152: 0},
  {76059: .25, 50153: 0, 50154: 0}
]
const fixture = (slot = 1) => {
  const snapshot = {
    captureKey: 'before', kind: 'opening-final',
    context: {
      gameBuild: 'fixture-1.0.328', mode: 'fixture-pvp', wearerKey: 'hero-wearer-fixture',
      lineupKey: 'fixtures-fixed-lineup', modifiersKey: 'fixtures-fixed-modifiers', statPrecision: 'fixture-number',
      heroId: 50009, side: 0, slot: 2, level: 150, rank: 5, awakening: 0, exclusiveLevel: 30, troops: 500
    },
    gear: Object.fromEntries([1, 2, 3, 4].map(n => [n, { equipId: 510000 + n * 100, equipLv: 9, promote: 25 }])),
    stats: { hp: 100_000, 50015: 1000, 50017: 100, ...statsBySlot[slot - 1] }
  }
  const after = structuredClone(snapshot)
  after.captureKey = 'after'
  after.gear[slot].equipLv = 10
  after.stats.hp += 7
  const restored = { ...structuredClone(snapshot), captureKey: 'restored' }
  return { before: snapshot, after, restored }
}

for (const slot of [1, 2, 3, 4]) test(`slot ${slot}: exact known boundary returns only the observed final delta`, () => {
  const p = fixture(slot)
  const original = structuredClone(p)
  assert.deepEqual(validateGearPairedSnapshots(p), {
    status: 'observed-final-stat-delta', slot, changedTupleFields: ['equipLv'],
    delta: { hp: 7, 50015: 0, 50017: 0, ...Object.fromEntries(Object.keys(statsBySlot[slot - 1]).map(key => [key, 0])) }
  })
  assert.deepEqual(p, original)
})

test('a same-slot replacement with changed promotion reports the composite, not an inferred per-axis value', () => {
  const p = fixture(4)
  p.before.gear[4] = { equipId: 410400, equipLv: 40, promote: 24 }
  p.after.gear[4] = { equipId: 510400, equipLv: 40, promote: 25 }
  p.restored.gear[4] = structuredClone(p.before.gear[4])
  p.after.stats[50154] = .125
  const result = validateGearPairedSnapshots(p)
  assert.deepEqual(result.changedTupleFields, ['equipId', 'promote'])
  assert.equal(result.delta[50154], .125)
  p.after.gear[4] = { equipId: 410400, equipLv: 40, promote: 23 }
  assert.deepEqual(validateGearPairedSnapshots(p).changedTupleFields, ['promote'])
})

test('each context and wearer mismatch fails even with an otherwise valid boundary', () => {
  for (const [field, value] of Object.entries({
    gameBuild:'later', mode:'other', wearerKey:'different', lineupKey:'shifted', modifiersKey:'buff-changed', statPrecision:'rounded',
    heroId:50007, side:1, slot:3, level:149, rank:4, awakening:1, exclusiveLevel:0, troops:499
  })) {
    const p = fixture()
    p.after.context[field] = value
    assert.deepEqual(validateGearPairedSnapshots(p), {status:'hold', reason:'changed-context', field})
  }
  const p = fixture()
  p.restored.captureKey = p.before.captureKey
  assert.deepEqual(validateGearPairedSnapshots(p), {status:'hold', reason:'reused-capture'})
})

test('unknown, missing, wrong-slot, out-of-range and orphan tuples do not qualify', () => {
  for (const piece of [
    {equipId:540100,equipLv:9,promote:0}, {equipId:510200,equipLv:9,promote:25},
    {equipId:510100,equipLv:41,promote:25}, {equipId:510100,equipLv:9,promote:26},
    {equipId:311100,equipLv:30,promote:10}, {equipId:510100,equipLv:'10',promote:25},
    {equipId:510100,equipLv:9}
  ]) {
    const p = fixture()
    p.after.gear[1] = piece
    assert.deepEqual(validateGearPairedSnapshots(p), {status:'hold', reason:'unsupported-gear-state', field:'1'})
  }
})

test('the only observed change must be one exact occupied entry, and the complete gear must swap back', () => {
  const many = fixture()
  many.after.gear[3].equipLv = 10
  assert.equal(validateGearPairedSnapshots(many).reason, 'multiple-changed-slots')
  const none = fixture()
  none.after.gear = none.before.gear
  assert.equal(validateGearPairedSnapshots(none).reason, 'no-changed-slot')
  const removal = fixture()
  removal.after.gear[1] = null
  assert.equal(validateGearPairedSnapshots(removal).reason, 'expected-two-exact-items')
  const badRestore = fixture()
  badRestore.restored.gear[4].equipLv = 11
  assert.equal(validateGearPairedSnapshots(badRestore).reason, 'gear-not-restored')
})

test('missing is not zero, source components are not final inputs, and every observed field must round-trip', () => {
  const absent = fixture(3)
  delete absent.after.stats[50152]
  assert.deepEqual(validateGearPairedSnapshots(absent), {status:'hold', reason:'unobserved-final-field', field:'50152'})
  const nan = fixture()
  nan.restored.stats[50015] = NaN
  assert.equal(validateGearPairedSnapshots(nan).reason, 'unobserved-final-field')
  const changed = fixture()
  changed.restored.stats.hp += 1
  assert.deepEqual(validateGearPairedSnapshots(changed), {status:'hold', reason:'stat-not-restored', field:'hp'})
  const extra = fixture()
  extra.before.stats[76150] = 0
  assert.deepEqual(validateGearPairedSnapshots(extra), {status:'hold', reason:'unobserved-final-field', field:'76150'})
  const itemComponent = fixture()
  itemComponent.after.stats[50008] = 250
  assert.equal(validateGearPairedSnapshots(itemComponent).reason, 'unsupported-final-field')
})
