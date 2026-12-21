import test from 'node:test'
import assert from 'node:assert/strict'
import { heroSkills } from '../src/dict/heroskills.js'
import { builtinModel4, lineUp4 } from '../src/sim4.js'
import { simulate4WithEngine } from '../src/sim41.js'

const hero = id => ({ id, unitType: 1, hp: 30_000_000, weapon: 0, gear: [],
  effects: [{ effectId: 50015, value: 1000 }], skills: [] })
const defend = { heroes: [50007, 50008, 50013, 50014, 50017].map(hero) }
const lineup = (skillId, skillLv, weapon = 0) => ({
  heroes: [{ ...hero(50006), weapon, skills: [{ skillId, skillLv, slot: 1 }] }]
})
const rows = (a, engineVersion) => simulate4WithEngine(
  a, defend, { ...builtinModel4, cap: 6, seed: 981 }, 1, { engineVersion, trace: true }
).trace.filter(x => x.side === 0 && x.heroId === 50006)

test('each exact base Cannon Fire rank remains unscheduled in both selected engines', () => {
  for (const [rank, cap] of [1, 1, 5, 10, 20, 30].entries()) {
    const id = 500600 + rank
    assert.equal(heroSkills[50006].skills.find(s => s.id === id)?.ml, cap)
    const a = lineup(id, cap)
    assert.equal(lineUp4(a)[0].skills.some(s => s.id === id), false)
    for (const v of ['v4', 'v4.1']) assert.deepEqual(rows(a, v), [])
  }
})

test('exclusive Cannon Fire uses its measured 1600ms clock and hits in both engines', () => {
  const a = lineup(500645, 30, 30)
  const compiled = lineUp4(a)[0].skills.find(s => s.id === 500645)
  assert.deepEqual([compiled.at, compiled.every], [1600, 1600])
  for (const v of ['v4', 'v4.1']) {
    const events = rows(a, v)
    assert.deepEqual(events.map(x => [x.skillId, x.t]), [1600, 3200, 4800].map(t => [500645, t]))
    assert.ok(events.some(x => x.hits.length > 0))
  }
})
