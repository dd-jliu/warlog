// The diagnostic event of the removal (dispel) path is emitted only by a cast that removed
// something. The sha pin in tests/v41-swift-interval-order.node.mjs only proves the source of
// src/sim41-core.js; this file proves the condition itself, with one run per battle so that the
// trace and the removal counter cover the same run. Both switches stay off by default and no
// corpus is read.
import test from 'node:test'
import assert from 'node:assert/strict'
import { simulate4 } from '../src/sim41-core.js'
import { BATTLES } from '../scripts/dispel-default-on-delta.mjs'
import { REMOVAL_MODEL, RUN_OPTS } from './helpers/v41-removal-battles.mjs'

const run = (name, opts = {}) => simulate4(...BATTLES[name](), REMOVAL_MODEL, 1, { ...RUN_OPTS, ...opts })
const removalEvents = result => result.trace.filter(e => e.modeledTrigger === 'removal-instances')
const emptyTally = { castsWithRemoval: 0, instances: 0, instancesById: {} }

test('a cast that removes nothing emits no removal event', () => {
  const result = run('dva', { dispelInstances: true })
  const casts = result.trace.filter(e => e.skillId === 501755)
  const events = removalEvents(result)
  // The battle casts 501755 fifteen times. The first ten find a live stack and each emits one
  // event; the last five find nothing, change nothing, count nothing and leave no event.
  assert.equal(casts.length, 15)
  assert.equal(events.length, 10)
  assert.deepStrictEqual(events.map(e => e.t), casts.slice(0, 10).map(e => e.t))
  for (const e of events) assert.ok(e.removed.length > 0, `event at ${e.t}`)
  // The five casts after the stack is gone are in the trace and carry no removal event.
  const later = casts.slice(10).map(e => e.t)
  assert.equal(later.length, 5)
  for (const t of later) assert.equal(events.filter(e => e.t === t).length, 0, `cast at ${t}`)
  // The same battle with only the observation switch on counts what a removal would take and
  // emits nothing, and a battle with no declared clause emits nothing with either switch on.
  assert.equal(removalEvents(run('dva', { dispelObservation: true })).length, 0)
  assert.equal(removalEvents(run('plain', { dispelInstances: true })).length, 0)
  // A purify cast that finds no live carrier emits nothing either: in carlieDebuff only the
  // first two purify casts remove 501921, and every later one is silent.
  const carlie = run('carlieDebuff', { dispelInstances: true })
  assert.equal(removalEvents(carlie).length, 2)
  assert.equal(carlie.trace.filter(e => [500845, 501545, 500945, 501005, 500645].includes(e.skillId)).length > 2, true)
})

test('when a cast removes instances, one event per cast carries exactly the instances it removed', () => {
  for (const name of Object.keys(BATTLES)) {
    const result = run(name, { dispelInstances: true })
    const events = removalEvents(result)
    const tally = result.removalObservation ?? emptyTally
    // One event for every cast that removed something, and no other.
    assert.equal(events.length, tally.castsWithRemoval, name)
    // The events between them name every removed instance exactly once.
    assert.equal(events.reduce((n, e) => n + e.removed.length, 0), tally.instances, name)
    const byId = {}
    for (const e of events) for (const id of e.removed) byId[id] = (byId[id] ?? 0) + 1
    assert.deepStrictEqual(byId, tally.instancesById, name)
    for (const e of events) {
      assert.ok(e.removed.length > 0, `${name} event at ${e.t}`)
      // The event names the casting skill in its own field, never in `skillId`.
      assert.equal(e.skillId, undefined, name)
      assert.equal(Number.isSafeInteger(e.removalSkillId), true, name)
    }
  }
  // DVA's pair: every event of 501755 removed one 501740 and one 501741.
  const dva = removalEvents(run('dva', { dispelInstances: true }))
  assert.equal(dva.length, 10)
  for (const e of dva) {
    assert.equal(e.removalSkillId, 501755)
    assert.deepStrictEqual(e.removed, [501740, 501741])
  }
  // The own-side purification: 500845 at 1,250 ms takes 501921 from its four allies, 501545 at
  // 1,350 ms takes the last one.
  const carlie = removalEvents(run('carlieDebuff', { dispelInstances: true }))
  assert.deepStrictEqual(carlie.map(e => [e.t, e.removalSkillId, e.removed]), [
    [1250, 500845, [501921, 501921, 501921, 501921]],
    [1350, 501545, [501921]]
  ])
})
