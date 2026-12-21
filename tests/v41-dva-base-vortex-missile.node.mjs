import test from 'node:test'
import assert from 'node:assert/strict'
import { heroSkills } from '../src/dict/heroskills.js'
import { builtinModel4, lineUp4 } from '../src/sim4.js'
import { simulate4WithEngine } from '../src/sim41.js'

const ids = [501700, 501701, 501702, 501703, 501704, 501705]
const caps = [1, 1, 5, 10, 20, 30]
const hero = id => ({ id, hp: 30_000_000, unitType: 1, weapon: 0, gear: [],
  effects: [{ effectId: 50015, value: 1000 }], skills: [] })
const attack = (skillId, skillLv, weapon = 0) => ({
  heroes: [{ ...hero(50017), weapon, skills: [{ skillId, skillLv, slot: 1 }] }]
})
const defend = { heroes: [50006, 50007, 50008, 50013, 50014].map(hero) }
const versions = ['v4', 'v4.1']
const events = (engineVersion, lineup) => simulate4WithEngine(
  lineup, defend, { ...builtinModel4, seed: 981, cap: 5 }, 1,
  { engineVersion, trace: true }
).trace.filter(r => r.side === 0 && r.heroId === 50017)

test('neither selected engine schedules any exact base Vortex Missile rank', () => {
  for (const [i, id] of ids.entries()) {
    assert.equal(heroSkills[50017].skills.find(s => s.id === id)?.ml, caps[i])
    const lineup = attack(id, caps[i])
    assert.equal(lineUp4(lineup)[0].skills.some(s => s.id === id), false)
    for (const version of versions) assert.deepEqual(events(version, lineup), [])
  }
})

test('exclusive normal is a positive control, not a base donor', () => {
  const lineup = attack(501755, 30, 30)
  assert.ok(lineUp4(lineup)[0].skills.some(s => s.id === 501755))
  for (const version of versions) {
    const rows = events(version, lineup)
    assert.ok(rows.length > 1)
    assert.ok(rows.every(row => row.skillId === 501755))
    assert.ok(rows.some(row => row.hits.length > 0))
  }
})
