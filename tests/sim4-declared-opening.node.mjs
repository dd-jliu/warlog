// The opening a skill with a cadence is compiled with (src/sim4.js loadoutOf):
//   node --test tests/sim4-declared-opening.node.mjs
// A cadence skill opens at its fitted interval, except when its source row declares an opening
// that differs from its repeat (cd !== iv) and the fitted entry shows exactly those two numbers:
// then it opens at the declared cd. A skill cast once always opens at the moment the log shows.
import test from 'node:test'
import assert from 'node:assert/strict'
import { loadoutOf } from '../src/sim4.js'
import { skillOf } from '../src/skillmodel.js'
import { heroSkills } from '../src/dict/heroskills.js'

const rowOf = id => Object.values(heroSkills).flatMap(hero => hero.skills || []).find(row => row.id === id)
const clockOf = id => {
  const compiled = loadoutOf({ id: skillOf(id).heroes[0], skills: [{ skillId: id, skillLv: 1, slot: 1 }] }).find(x => x.id === id)
  return [compiled.at, compiled.every]
}

test('a cadence skill whose row declares cd !== iv and whose fitted entry shows both opens at cd', () => {
  // 502605: the source row declares 1000 / 4000 and the fitted entry, counters left out, shows
  // firstCastMs 1000 and intervalMs 4000.
  assert.deepEqual([rowOf(502605).cd, rowOf(502605).iv], [1000, 4000])
  assert.deepEqual([skillOf(502605).firstCastMs, skillOf(502605).intervalMs], [1000, 4000])
  assert.deepEqual(clockOf(502605), [1000, 4000])
})

test('a cadence skill whose row declares cd === iv keeps the fitted interval as its opening', () => {
  for (const id of [500645, 502145]) {
    assert.equal(rowOf(id).cd, rowOf(id).iv)
    assert.equal(clockOf(id)[0], skillOf(id).intervalMs)
  }
  assert.deepEqual(clockOf(500645), [1600, 1600])
  assert.deepEqual(clockOf(502145), [1000, 1000])
})

test('cd !== iv with a fitted entry that does not show both declared numbers keeps the fitted interval', () => {
  // 501755 declares 1650 / 1350; the fit shows the opening 1650 but an interval of 675.
  assert.deepEqual([rowOf(501755).cd, rowOf(501755).iv], [1650, 1350])
  assert.deepEqual([skillOf(501755).firstCastMs, skillOf(501755).intervalMs], [1650, 675])
  assert.deepEqual(clockOf(501755), [675, 1350])
  // 502290 declares 2000 / 1000; the fit shows neither.
  assert.deepEqual([rowOf(502290).cd, rowOf(502290).iv], [2000, 1000])
  assert.deepEqual(clockOf(502290), [1998, 1000])
})

test('a skill cast once still opens at the moment the log shows and never repeats', () => {
  for (const id of [501314, 500825]) {
    assert.ok(!(skillOf(id).intervalMs > 0))
    assert.deepEqual(clockOf(id), [skillOf(id).firstCastMs, Infinity])
  }
})
