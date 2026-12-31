// Buff removal (dispel), increment one: the first real removal behaviour, DVA's stack consumption
// under `dispelInstances`. 501745 grants ten instances of 501740 and of 501741 and every 501755
// cast removes the oldest one of each. `dispelInstances` is on by default since the owner's
// ruling of 2026-12-31, so DVA's numbers move unless a caller passes `dispelInstances: false`;
// this file pins the default behaviour, the explicit-off control and the instance helpers it
// rests on.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { simulate4 } from '../src/sim41-core.js'
import { liveInstancesOf, summedEffectsOf, grantInstances, removeOldestInstance } from '../src/sim41-removal-instances.js'
import { REMOVAL_STACKING_IDS, REMOVAL_INSTANCE_GRANTS, removalInstanceGrantOf } from '../src/sim41-removal-declarations.js'
import { plainBattle, dvaBattle, REMOVAL_MODEL, RUN_OPTS, RUNS } from './helpers/v41-removal-battles.mjs'

const baseline = JSON.parse(readFileSync(new URL('./fixtures/v41-removal-default-baseline.json', import.meta.url), 'utf8'))
const run = (pair, opts = {}, model = REMOVAL_MODEL, runs = RUNS) => simulate4(pair[0], pair[1], model, runs, { ...RUN_OPTS, ...opts })
const near = (actual, expected, message) => assert.ok(Math.abs(actual - expected) < 1e-9, `${message}: ${actual} is not ${expected}`)

test('by default 75952 decays by 0.03 per 501755 cast and reaches zero after ten casts', () => {
  const pair = dvaBattle()
  // The default performs the removals; naming the switch changes nothing, and an explicit false
  // returns the object the engine returned before this increment.
  const result = run(pair)
  assert.deepStrictEqual(run(pair, { dispelInstances: true }), result)
  const off = run(pair, { dispelInstances: false })
  assert.deepStrictEqual(off, baseline.dva)
  const events = result.trace.filter(e => e.modeledTrigger === 'removal-instances' && e.removalSkillId === 501755)
  // The battle casts 501755 fifteen times; the first ten find a live stack and each emits one
  // event, the last five find nothing and emit none (tests/sim41-removal-event-gate.node.mjs).
  assert.equal(result.trace.filter(e => e.skillId === 501755).length, 15)
  assert.equal(events.length, 10)
  assert.ok(events.every(e => e.removed.length > 0))
  events.forEach((e, n) => {
    assert.deepStrictEqual(e.removed, [501740, 501741], `cast ${n + 1}`)
    // Ten instances granted, one removed per cast: 9, 8, ... 0 left.
    assert.equal(e.instancesAfter[501740], 9 - n, `cast ${n + 1} 501740 instances`)
    assert.equal(e.instancesAfter[501741], 9 - n, `cast ${n + 1} 501741 instances`)
    near(e.effectsAfter[75952] ?? 0, 0.03 * (9 - n), `cast ${n + 1} live 75952`)
  })
  // The removal counter is the number of casts with a live stack, over every run.
  assert.equal(result.removalObservation.castsWithRemoval, 10 * RUNS)
  assert.equal(result.removalObservation.instances, 20 * RUNS)
  assert.deepStrictEqual(result.removalObservation.instancesById, { 501740: 10 * RUNS, 501741: 10 * RUNS })
  // The default really is different from the explicit-off path: with the switch off the stock
  // engine holds one 501740 entry (+0.03 for the whole fight), with it on ten that are consumed
  // one per cast, so DVA's total damage moves. This is an expectation about the ruling of
  // 2026-12-31, not about a fitted number.
  assert.notEqual(result.damage[0][0], off.damage[0][0], 'DVA damage must move once the stacks are consumed')
  for (const key of ['wins', 'runs', 'seconds']) assert.deepStrictEqual(result[key], off[key], key)
})

test('a non-DVA battle is byte-identical to the baseline by default and with the switch off', () => {
  const pair = plainBattle()
  const result = run(pair)
  assert.deepStrictEqual(result, baseline.plain)
  assert.equal(JSON.stringify(result), JSON.stringify(baseline.plain))
  assert.ok(!('removalObservation' in result))
  assert.deepStrictEqual(run(pair, { dispelInstances: false }), baseline.plain)
  // DVA's battle is no longer the pre-increment object by default; with the switch off it is.
  assert.notDeepStrictEqual(run(dvaBattle()), baseline.dva)
  assert.deepStrictEqual(run(dvaBattle(), { dispelInstances: false }), baseline.dva)
})

test('an instance that has run out is neither counted nor removed', () => {
  const effects = new Map([[75952, 0.03]])
  const entry = { until: 3000, effects, instances: [{ until: 1000, effects }, { until: 2000, effects }, { until: 3000, effects }] }
  assert.deepStrictEqual(liveInstancesOf(entry, 500).map(i => i.until), [1000, 2000, 3000])
  assert.deepStrictEqual(liveInstancesOf(entry, 1000).map(i => i.until), [2000, 3000])
  assert.deepStrictEqual(liveInstancesOf(entry, 3000), [])
  near(summedEffectsOf(entry, 500).get(75952), 0.09, 'three live instances')
  near(summedEffectsOf(entry, 1500).get(75952), 0.06, 'two live instances')
  assert.equal(summedEffectsOf(entry, 3000).size, 0)
  // A removal at or after every instance's expiry must leave them all alone and report nothing
  // removed; a removal while the oldest has run out takes the oldest instance that is still live.
  assert.equal(removeOldestInstance(entry, 3000), false)
  assert.equal(entry.instances.length, 3)
  assert.equal(removeOldestInstance(entry, 1500), true)
  assert.deepStrictEqual(entry.instances.map(i => i.until), [1000, 3000])
  // A plain stock entry is its own single instance, and expires the same way.
  const plain = { until: 1000, effects }
  assert.equal(liveInstancesOf(plain, 999).length, 1)
  assert.equal(liveInstancesOf(plain, 1000).length, 0)
  assert.equal(liveInstancesOf(null, 0).length, 0)
})

test('a removal takes exactly one instance, the oldest live one', () => {
  const a = new Map([[75952, 0.03]]), b = new Map([[75952, 0.05]])
  const entry = { until: 9000, effects: a, instances: [{ until: 9000, effects: a }, { until: 9000, effects: b }] }
  assert.equal(removeOldestInstance(entry, 0), true)
  assert.equal(entry.instances.length, 1)
  assert.equal(entry.instances[0].effects, b)
  near(summedEffectsOf(entry, 0).get(75952), 0.05, 'one instance left')
  assert.equal(removeOldestInstance(entry, 0), true)
  assert.equal(entry.instances.length, 0)
  assert.equal(removeOldestInstance(entry, 0), false)
})

test('a declared stacking grant is capped, and a grant at the cap adds nothing (ASSUMPTION)', () => {
  const effects = new Map([[75952, 0.03]])
  const first = grantInstances(undefined, { at: 0, every: 99999999, effects, count: 10, cap: 10 })
  assert.equal(first.instances.length, 10)
  // The stock readers still find the top-level fields.
  assert.equal(first.until, 99999999)
  assert.equal(first.effects, effects)
  near(summedEffectsOf(first, 0).get(75952), 0.3, 'ten instances')
  // A second grant at the cap adds nothing and keeps the ten live instances as they are.
  const second = grantInstances(first, { at: 100, every: 99999999, effects, count: 10, cap: 10 })
  assert.equal(second.instances.length, 10)
  assert.deepStrictEqual(second.instances.map(i => i.until), new Array(10).fill(99999999))
  // A grant after a removal refills only the room that is left.
  const afterRemoval = { ...first, instances: first.instances.slice(0, 7) }
  const refill = grantInstances(afterRemoval, { at: 100, every: 500, effects, count: 10, cap: 10 })
  assert.equal(refill.instances.length, 10)
  assert.equal(refill.instances.filter(i => i.until === 600).length, 3)
  // An expired predecessor is not carried over.
  const expired = grantInstances({ until: 10, effects }, { at: 100, every: 500, effects, count: 2, cap: 10 })
  assert.equal(expired.instances.length, 2)
  assert.deepStrictEqual([...REMOVAL_STACKING_IDS].sort((a, b) => a - b), [501740, 501741])
  assert.deepStrictEqual(removalInstanceGrantOf(501745), REMOVAL_INSTANCE_GRANTS[0])
  assert.equal(removalInstanceGrantOf(501755), null)
})
