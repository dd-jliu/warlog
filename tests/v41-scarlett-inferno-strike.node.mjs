import test from 'node:test'
import assert from 'node:assert/strict'
import { heroSkills } from '../src/dict/heroskills.js'
import { builtinModel4, lineUp4 } from '../src/sim4.js'
import { simulate4WithEngine } from '../src/sim41.js'

const hero = id => ({ id, unitType: 1, hp: 30_000_000, weapon: 0, gear: [],
  effects: [{ effectId: 50015, value: 1000 }], skills: [] })
const defend = { heroes: [50007, 50008, 50013, 50014, 50017].map(hero),
  gorilla: { ...hero(1000000), unitType: 4 } }
const lineup = (skillId, skillLv) => ({
  heroes: [{ ...hero(50026), skills: [{ skillId, skillLv, slot: 1 }] }]
})
const rows = (a, engineVersion, seed = 981) => simulate4WithEngine(
  a, defend, { ...builtinModel4, cap: 10, seed }, 1, { engineVersion, trace: true }
).trace.filter(x => x.side === 0 && x.heroId === 50026)
const versions = ['v4', 'v4.1']

test('Without an explicit matching rank, lower-rank Inferno Strike carries are not estimated', () => {
  for (const [rank, cap] of [1, 1, 5, 10, 20].entries()) {
    const id = 502600 + rank
    assert.equal(heroSkills[50026].skills.find(s => s.id === id)?.ml, cap)
    const a = lineup(id, cap)
    assert.equal(lineUp4(a)[0].skills.some(s => s.id === id), false)
    for (const v of versions) assert.deepEqual(rows(a, v), [])
  }
})

test('the fitted five-star branch dispatches on the modeled clock and selects one enemy', () => {
  const id = 502605
  assert.equal(heroSkills[50026].skills.find(s => s.id === id)?.ml, 30)
  const a = lineup(id, 30)
  const compiled = lineUp4(a)[0].skills.find(s => s.id === id)
  assert.deepEqual([compiled.at, compiled.every, compiled.slots, compiled.gorilla, compiled.enemyCount],
    [1058, 4000, { 1: 249, 2: 115, 3: 31, 4: 54, 5: 9 }, 7, 1])
  for (const seed of [981, 1397, 2281]) {
    const native = rows(a, 'v4', seed)
    assert.deepEqual(native.map(x => [x.skillId, x.t]), [1058, 5058, 9058].map(t => [id, t]))
    assert.ok(native.every(x => x.hits.length === 1))
    assert.deepEqual(rows(a, 'v4.1', seed), native)
  }
})
