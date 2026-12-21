import test from 'node:test'
import assert from 'node:assert/strict'
import { builtinModel4, lineUp4 } from '../src/sim4.js'
import { simulate4WithEngine } from '../src/sim41.js'

const ids = [501500, 501501, 501502, 501503, 501504, 501505]
const caps = [1, 1, 5, 10, 20, 30]
const versions = ['v4', 'v4.1']
const hero = (id, hp = 30_000_000) => ({
  id, hp, unitType: 1, weapon: 0, gear: [],
  effects: [{effectId: 50015, value: 1000}], skills: []
})
const lineup = i => ({heroes: [{...hero(50015), skills: [{skillId: ids[i], skillLv: caps[i], slot: 1}]}]})
const defender = depleted => ({
  heroes: [hero(50006, 100_000), hero(50007), hero(50008), hero(50013, depleted ? 0 : 30_000_000), hero(50014)],
  gorilla: {...hero(1000000), unitType: 4}
})
const timeline = (engineVersion, i, depleted) => simulate4WithEngine(
  lineup(i), defender(depleted), {...builtinModel4, seed: 981, cap: 5}, 1, {engineVersion, trace: true}
).trace.filter(e => e.side === 0 && e.heroId === 50015 && e.skillId === ids[i])
  .map(e => [e.t, e.hits.map(y => y.slot)])

test('only the exact fitted five-star base carry dispatches in either selected engine', () => {
  for (const [i,id] of ids.entries()) {
    const compiled = lineUp4(lineup(i))[0].skills.filter(s => s.id === id)
    assert.equal(compiled.length, i === 5 ? 1 : 0)
    for (const version of versions) {
      assert.deepEqual(timeline(version, i, false), i === 5 ? [[1350,[4]], [2700,[4]], [4050,[4]]] : [])
    }
  }
})

test('the fitted base strike has no fallback when the only weighted slot is empty', () => {
  const skill = lineUp4(lineup(5))[0].skills.find(s => s.id === 501505)
  assert.deepEqual([skill.slots, skill.gorilla, skill.enemyCount, skill.rule ?? null], [{4: 7}, 0, 1, null])
  for (const version of versions) assert.deepEqual(timeline(version, 5, true), [[1350,[]], [2700,[]], [4050,[]]])
})
