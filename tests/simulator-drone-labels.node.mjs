import test from 'node:test'
import assert from 'node:assert/strict'
import { simStats, statsPanel } from '../src/stats.js'

const sides = ['Left', 'Right'].map(name => ({
  name, heroes: [], droneUnit: { id: 1000, level: 1 }
}))
const headings = html => [...html.matchAll(/<div class=gs-sub>([^<]*)<\/div>/g)].map(m => m[1])
const values = (html, side) => html.split('<div class="gs-cell ' + side + '" title="无人机">')
  .slice(1).map(cell => cell.match(/<div class=gs-body><b>([^<]*)<\/b>/)?.[1])

test('Simulator labels direct hit damage, with an explicit unmodeled incoming lane', () => {
  const result = { damage: [[], []], taken: [[], []], damageSupport: [35, 0],
    takenSupport: [85, 200] }
  const html = simStats(sides, result)
  assert.deepEqual(headings(html), ['无人机命中伤害', '无人机承伤（未建模）'])
  assert.deepEqual(values(html, 'a'), ['35', '—'])
  assert.deepEqual(values(html, 'b'), ['0', '—'])
  const missing = simStats(sides, { damage: [[], []], taken: [[], []] })
  assert.deepEqual(values(missing, 'a'), ['—', '—'])
  assert.deepEqual(values(missing, 'b'), ['—', '—'])
})

test('the real report keeps its equivalent labels and actual settlement credit', () => {
  const analysis = { sides: sides.map(({ name }, j) => ({ name, heroes: [],
    support: [{ unitType: 2, level: 1, damage: j ? 0 : 78, injured: j ? 5 : 51 }]
  })) }
  const report = { version: 8, type: 8, sides: [{ npc: false, monster: 0 }, { npc: false, monster: 0 }] }
  const html = statsPanel(analysis, report, 'en')
  assert.deepEqual(headings(html), ['无人机等价输出', '无人机等价承伤'])
  assert.deepEqual(values(html, 'a'), ['78', '51'])
  assert.deepEqual(values(html, 'b'), ['0', '5'])
})
