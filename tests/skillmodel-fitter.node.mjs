// The fitter's time and expiry semantics, exercised on hand-built reports:
//   node --test tests/skillmodel-fitter.node.mjs
// buffDuration is an absolute expiry timestamp, a row without a time is the opening only when no
// timed row precedes it, and a remove row is a receipt. Each of those has a test here.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  applyTimesOf, buffExpiry, buffLifetime, fitReports, mergeColumns, readDict, renderDict, SEMANTIC_COLUMNS
} from '../scripts/skillmodel.mjs'

const SENTINEL = 99999999
const ATTACK = 50015

// A report with one hero on each side. Side 0 sits in indices 1-5, side 1 in 6-10.
function report(actions, id = 'r1') {
  const unit = (index, heroId, attack) => ({ index, unitType: 1, heroId, maxHp: 1e9, effects: [{ effectId: ATTACK, value: attack }] })
  const units = []
  for (let index = 1; index <= 10; index++) units.push(unit(index, 50000 + index, 1000))
  return { id, units, actions }
}
// One cast of `skill` by the hero in slot 1: phase 1 declares the target, phase 3 applies the buff.
function cast(id, skill, time, buff, target = 6) {
  return [
    { id, order: id * 2 - 1, phase: 1, skillId: skill, casterIndex: 1, time, targets: [{ index: target }] },
    {
      id, order: id * 2, phase: 3, skillId: skill, casterIndex: 1, time,
      targets: [{ index: target, buffChanges: [{ buffId: buff.buffId, buffDuration: buff.buffDuration, remove: buff.remove, effectChanges: buff.effects || [] }] }]
    }
  ]
}

test('buffDuration is the expiry: the lifetime is expiry minus the apply time', () => {
  assert.equal(buffExpiry(18190, '24190'), 24190)
  assert.equal(buffLifetime(18190, '24190', false), 6000)
  assert.equal(buffLifetime(9688, '15688', false), 6000)
  // A row without an expiry expires where it was applied, and evidences no lifetime.
  assert.equal(buffExpiry(500, null), 500)
  assert.equal(buffLifetime(500, null, false), null)
})

test('a lifetime is never measured from an unknown apply time or from a remove row', () => {
  assert.equal(buffLifetime(null, '24190', false), null)
  assert.equal(buffLifetime(18190, '24190', true), null)
})

test('the fitted duration is the lifetime, not the expiry timestamp', () => {
  const { table } = fitReports([report([
    ...cast(1, 501315, 10082, { buffId: 501315, buffDuration: '16082' }),
    ...cast(2, 501315, 18190, { buffId: 501315, buffDuration: '24190' })
  ])])
  assert.equal(table[501315].buffs[501315].durationMs, 6000)
})

test('the sentinel 99999999 is fitted as the lifetime it is, at any apply time', () => {
  const { table } = fitReports([report([
    ...cast(1, 500825, 264, { buffId: 500825, buffDuration: String(264 + SENTINEL) }),
    ...cast(2, 500825, 5000, { buffId: 500825, buffDuration: String(5000 + SENTINEL) }),
    ...cast(3, 500825, 90000, { buffId: 500825, buffDuration: String(90000 + SENTINEL) })
  ])])
  assert.equal(table[500825].buffs[500825].durationMs, SENTINEL)
  // A row whose raw expiry is flat 99999999 at t = 0 is the same lifetime.
  const flat = fitReports([report(cast(1, 501745, 0, { buffId: 501740, buffDuration: String(SENTINEL) }))])
  assert.equal(flat.table[501745].buffs[501740].durationMs, SENTINEL)
})

test('a row without a time is the opening only when no timed row precedes it', () => {
  const rows = [{ id: 1 }, { id: 2 }, { id: 3, time: 500 }, { id: 4 }]
  const times = applyTimesOf(rows)
  assert.deepEqual(rows.map(r => times.get(r)), [0, 0, 500, null])
})

test('an opening buff row is measured from t = 0, an unknown one is left out and counted', () => {
  const actions = [
    ...cast(1, 500615, undefined, { buffId: 500615, buffDuration: '8000' }),
    ...cast(2, 500615, 1000, { buffId: 500615, buffDuration: '9000' }),
    // No time on a row that follows a timed row: unknown, and 0 is not a stand-in for it.
    ...cast(3, 500615, undefined, { buffId: 500615, buffDuration: '99999999' })
  ]
  const { table, left } = fitReports([report(actions)])
  assert.equal(left.buffRowsWithoutApplyTime, 1)
  // Samples are 8000 (opening) and 8000 (1000 -> 9000); the unknown row would have been 99999999.
  assert.equal(table[500615].buffs[500615].durationMs, 8000)
  assert.equal(table[500615].buffs[500615].durationMsValues, undefined)
})

test('a cast whose rows all have an unknown time stays out of the cadence', () => {
  const actions = [
    ...cast(1, 500615, 1000, { buffId: 500615, buffDuration: '9000' }),
    ...cast(2, 500615, undefined, { buffId: 500615, buffDuration: '9000' }),
    ...cast(3, 500615, undefined, { buffId: 500615, buffDuration: '9000' })
  ]
  const { table, left } = fitReports([report(actions)])
  assert.equal(left.castsWithoutTime, 2)
  assert.equal(table[500615].casts, 3)
  assert.equal(table[500615].intervalMs, null)
  assert.equal(table[500615].firstCastMs, 1000)
})

test('a remove row repeats a stale raw and evidences no lifetime', () => {
  const applied = cast(1, 501315, 1000, { buffId: 501315, buffDuration: '7000' })
  const removed = cast(2, 501315, 20000, { buffId: 501315, buffDuration: '7000', remove: true })
  const { table, left } = fitReports([report([...applied, ...removed])])
  assert.equal(left.removeRows, 1)
  assert.equal(table[501315].buffs[501315].removes, 1)
  assert.equal(table[501315].buffs[501315].durationMs, 6000)
})

test('an expired buff is not live: the buff state is measured over the window it really lasts', () => {
  // A buff that doubles what the caster deals while it lasts, applied at 1000, expiring at 3000.
  // Effect 75950 is one src/buffmodel.js scales dealt damage by; the buff sits on the caster.
  const buff = (time, raw) => cast(1, 500615, time, { buffId: 500615, buffDuration: raw, effects: [{ effectId: 75950, value: 1 }] }, 1)
  const hit = (id, time) => [
    { id, order: id * 2 - 1, phase: 1, skillId: 500615, casterIndex: 1, time, targets: [{ index: 6 }] },
    { id, order: id * 2, phase: 2, skillId: 500615, casterIndex: 1, time, targets: [{ index: 6, damage: 1000 }] }
  ]
  const { table } = fitReports([report([...buff(1000, '3000'), ...hit(2, 2000), ...hit(3, 3500)])])
  assert.equal(table[500615].buffState.n, 2)
  assert.equal(table[500615].buffState.dealt, 1.5)
})

test('a row whose lifetimes are not one constant carries its members and the median', () => {
  const { table } = fitReports([report([
    ...cast(1, 502215, 1000, { buffId: 502225, buffDuration: String(1000 + 7420) }),
    ...cast(2, 502215, 2000, { buffId: 502225, buffDuration: String(2000 + 7420) }),
    ...cast(3, 502215, 3000, { buffId: 502225, buffDuration: String(3000 + 8800) })
  ])])
  assert.deepEqual(table[502215].buffs[502225].durationMsValues, { 7420: 2, 8800: 1 })
  assert.equal(table[502215].buffs[502225].durationMs, 7420)
})

test('mergeColumns moves only the named columns and says what it could not move', () => {
  const base = {
    1: { casts: 5, buffState: { n: 5, dealt: 1, taken: 1 }, buffs: { 10: { n: 5, durationMs: 16082 } }, shields: { n: 1, durationMs: 26186 } },
    2: { casts: 7, buffState: { n: 7, dealt: 1, taken: 1 }, buffs: { 20: { n: 7, durationMs: 99999999 } } }
  }
  const fitted = {
    1: { casts: 99, buffState: { n: 99, dealt: 2, taken: 3 }, buffs: { 10: { n: 99, durationMs: 6000 } }, shields: { n: 9, durationMs: 8000 } },
    2: { casts: 88, buffState: { n: 88, dealt: 4, taken: 5 }, buffs: { 21: { n: 88, durationMs: 3000 } } },
    3: { casts: 1, buffs: {} }
  }
  const { table, moved } = mergeColumns(base, fitted, SEMANTIC_COLUMNS)
  assert.equal(table[1].casts, 5)
  assert.deepEqual(table[1].buffState, { n: 99, dealt: 2, taken: 3 })
  assert.equal(table[1].buffs[10].durationMs, 6000)
  assert.equal(table[1].shields.durationMs, 8000)
  // Skill 2 keeps its published duration: the fit never saw buff 20.
  assert.equal(table[2].buffs[20].durationMs, 99999999)
  assert.equal(table[3], undefined)
  assert.deepEqual(moved, { durationMs: 2, buffState: 2, skillsNotInFit: 0, rowsNotInFit: 1 })
  // The base is not written through.
  assert.equal(base[1].buffs[10].durationMs, 16082)
})

test('a merged dict says so in its header and round-trips', () => {
  const text = renderDict({ 1: { casts: 1 } }, 147, { columns: SEMANTIC_COLUMNS, baseLabel: 'dc18802' })
  assert.match(text, /MIXED PROVENANCE/)
  assert.match(text, /dc18802/)
  assert.deepEqual(readDict(text), { 1: { casts: 1 } })
})
