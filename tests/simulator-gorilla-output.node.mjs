import test from 'node:test'
import assert from 'node:assert/strict'
import { builtinModel4 } from '../src/sim4.js'
import { simulate4AsyncWithEngine } from '../src/sim41.js'
import { SIMULATOR_BATTLE_COUNT } from '../src/simulator-result.js'
import { simStats, statsPanel } from '../src/stats.js'

const gorillaId = 1000000
const sides = ['Left', 'Right'].map((name, j) => ({
  name,
  heroes: [{ id: 50019, name: name + ' hero', hp: 100000, soldiers: 100, skills: [] }],
  gorilla: { id: gorillaId, name: name + ' Gorilla', hp: 50000, soldiers: 20,
    effects: [{ effectId: 52012, value: 10000 }, { effectId: 52014, value: 20000 }],
    skills: [{ skillId: 800004, skillLv: 25, slot: 2 }] },
  droneUnit: { id: 1000, level: 1, attack: 10000, skills: [] }
}))
// Each unit is listed in the damage and damage-taken columns, in that order.
const values = (html, side, name) => html.split('<div class="gs-cell ' + side + '" title="' + name + '">')
  .slice(1).map(cell => cell.match(/<div class=gs-body><b>([^<]*)<\/b>/)?.[1])

test('the simulated Gorilla has unknown direct damage, distinct from incoming hits and measured zeros', () => {
  const html = simStats(sides, { damage: [[0], [100]], taken: [[100], [0]],
    damageSupport: [0, 202], takenSupport: [61, 0] })
  assert.deepEqual(values(html, 'a', 'Left Gorilla'), ['—', '61'])
  assert.deepEqual(values(html, 'b', 'Right Gorilla'), ['—', '0'])
  assert.deepEqual(values(html, 'a', 'Left hero'), ['0', '100'])
  assert.deepEqual(values(html, 'b', 'Right hero'), ['100', '0'])
  assert.deepEqual(values(html, 'a', '无人机'), ['0', '—'])
  assert.deepEqual(values(html, 'b', '无人机'), ['202', '—'])
})

for (const engineVersion of ['v4', 'v4.1']) {
  test(engineVersion + ' normal async result does not turn an unsimulated Gorilla attack into zero', async () => {
    const model = { ...builtinModel4, cap: 2, seed: 1397 }
    const result = await simulate4AsyncWithEngine(...structuredClone(sides), model, SIMULATOR_BATTLE_COUNT,
      { engineVersion, taken: true, support: true }, { pause: async () => {} })
    assert.equal(result.runs, SIMULATOR_BATTLE_COUNT)
    assert.equal(result.engineExperiment?.effective ?? 'v4', engineVersion)
    assert.equal(result.trace, undefined)
    const html = simStats(sides, result)
    assert.deepEqual(values(html, 'a', 'Left Gorilla'), ['—', '0'])
    assert.deepEqual(values(html, 'b', 'Right Gorilla'), ['—', '0'])
  })
}

test('the separate real-report renderer still shows recorded Gorilla damage, including a real zero', () => {
  const analysis = { sides: sides.map(({ name, gorilla }, j) => ({
    name, heroes: [], support: [{ name: gorilla.name, heroId: gorillaId, unitType: 4,
      damage: j ? 0 : 405, injured: j ? 100 : 61 }]
  })) }
  const report = { version: 8, type: 8, sides: [{ npc: false, monster: 0 }, { npc: false, monster: 0 }] }
  const html = statsPanel(analysis, report, 'en')
  assert.deepEqual(values(html, 'a', 'Left Gorilla'), ['405', '61'])
  assert.deepEqual(values(html, 'b', 'Right Gorilla'), ['0', '100'])
})
