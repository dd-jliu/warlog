import test from 'node:test'
import assert from 'node:assert/strict'
import { builtinModel4, lineUp4 } from '../src/sim4.js'
import { simulate4WithEngine } from '../src/sim41.js'

const ids = [501610, 501611, 501612, 501613, 501614, 501615]
const caps = [1, 1, 5, 10, 20, 30]
const hero = (id, hp = 30_000_000) => ({
  id, hp, unitType: 1, weapon: 0, gear: [],
  effects: [{effectId: 50015, value: 1000}], skills: []
})
const withGrid = i => ({...hero(50016), skills: [{skillId: ids[i], slot: 2, skillLv: caps[i]}]})
const attack = i => ({heroes: [hero(50021), hero(50022), hero(50023), withGrid(i), hero(50025)]})
const defend = dead => ({
  heroes: [50006, 50007, 50008, 50013, 50014].map((id, i) => hero(id, dead.includes(i+1) ? 0 : 30_000_000)),
  gorilla: {...hero(1000000), unitType: 4}
})
const engine = (engineVersion, lineup, defenders) => simulate4WithEngine(
  lineup, defenders, {...builtinModel4, seed: 981, cap: 25}, 1, {engineVersion, trace: true}
)
const ownGrid = (result, id) => result.trace.filter(r => r.side === 0 && r.heroId === 50016 && r.skillId === id)
const versions = ['v4', 'v4.1']

test('only the exact fitted five-star base carry compiles and dispatches', () => {
  for (const [i, id] of ids.entries()) {
    const compiled = lineUp4(attack(i))[3].skills.filter(s => s.id === id)
    assert.equal(compiled.length, i === 5 ? 1 : 0)
    for (const version of versions) {
      const timeline = ownGrid(engine(version, attack(i), defend([])), id).map(row => row.t)
      assert.deepEqual(timeline, i === 5 ? [9090, 19090] : [])
    }
  }
})

test('in the pinned model the five-star base cast has only rear weights and no substitute', () => {
  const skill = lineUp4(attack(5))[3].skills.find(s => s.id === 501615)
  assert.deepEqual([skill.slots, skill.gorilla, skill.enemyCount], [{3: 4, 4: 4, 5: 4}, 0, 3])
  for (const dead of [[], [5], [4,5], [3,4,5]]) {
    for (const version of versions) {
      const first = ownGrid(engine(version, attack(5), defend(dead)), 501615)[0]
      assert.equal(first.t, 9090)
      assert.deepEqual(first.hits.map(hit => hit.slot).sort((a,b) => a-b), [3,4,5].filter(s => !dead.includes(s)))
    }
  }
})
