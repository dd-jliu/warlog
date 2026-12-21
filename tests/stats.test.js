import { describe, it, expect } from 'vitest'
import { gunzipSync } from 'node:zlib'
import { read } from '../src/read.js'
import { analyze } from '../src/analyze.js'
import { statsPanel, simStats, short } from '../src/stats.js'
import { toPlayer } from '../src/players.js'
import { simulate4, builtinModel4 } from '../src/sim4.js'
import { backup } from '../src/backup.js'

const decode = id => new Uint8Array(gunzipSync(Buffer.from(backup[id], 'base64')))
const sum = (list, pick) => list.reduce((n, x) => n + (pick(x) || 0), 0)

describe('statistics panel', () => {
  const report = read(decode(Object.keys(backup)[0]))
  const a = analyze(report)

  it('cuts a number down to one decimal, as the game does', () => {
    expect(short(14295066)).toBe('14.2M')
    expect(short(43918400)).toBe('43.9M')
    expect(short(3698233)).toBe('3.6M')
    expect(short(872)).toBe('872')
    expect(short(null)).toBe('—')
  })

  it('reads the four troop counts under the labels of the game', () => {
    let seen = 0
    for (const [j, s] of report.sides.entries()) {
      const d = s.lostDetail || []
      if (!d.length) { expect(a.sides[j].units).toBeNull(); continue }
      seen++
      expect(a.sides[j].units).toEqual({
        killed: sum(d, t => t.dead),
        hospital: sum(d, t => t.injured),
        injured: sum(d, t => t.wounded),
        survive: sum(d, t => t.total) - sum(d, t => t.lost)
      })
    }
    expect(seen).toBeGreaterThan(0)
  })

  it('draws every unit of both sides and the drone, once for damage and once for damage taken', () => {
    const html = statsPanel(a, report)
    for (const label of ['阵亡', '住院', '轻伤', '存活', '输出', '承伤', '无人机等价输出', '无人机等价承伤']) expect(html).toContain(label)
    const rows = Math.max(...a.sides.map(s => s.heroes.length + s.support.filter(u => u.unitType === 4).length))
    expect(html.match(/gs-cell/g).length).toBe((rows + 1) * 2 * 2)
  })

  it('puts both sides on one scale, so the biggest bar is full and none is longer', () => {
    const html = statsPanel(a, report)
    expect(html).toContain('width:100.0%')
    for (const m of html.matchAll(/width:([\d.]+)%/g)) expect(Number(m[1])).toBeLessThanOrEqual(100)
  })

  it('draws the Gorilla and the drone of a simulated fight and leaves the troops out', () => {
    const sides = [0, 1].map(j => toPlayer(report, j))
    const sim = simulate4(sides[0], sides[1], builtinModel4, 20, { taken: true, support: true })
    const html = simStats(sides, sim)
    expect(html).toContain('模拟含兵力、猩猩承伤、护盾与无人机命中伤害；无人机承伤未建模')
    const troopBand = html.match(/<div class=gs-band>兵力<\/div>(.*?)<div class=gs-two>/s)?.[1]
    expect(troopBand).toMatch(/^<p class=gs-note data-sim-troop-settlement="unavailable">[^<]+<\/p>$/)
    expect(troopBand).toContain('不能给出存活人数或下一场可参战人数')
    expect(troopBand).not.toMatch(/[0-9—]/)
    expect(html).toContain('<div class=gs-sub>无人机命中伤害</div>')
    expect(html).toContain('<div class=gs-sub>无人机承伤（未建模）</div>')
    // The rows of both sides line up, so the taller side sets the count; the drone has its own band.
    const rows = Math.max(...sides.map(p => p.heroes.length + (p.gorilla ? 1 : 0)))
    expect(html.match(/gs-cell/g).length).toBe((rows + 1) * 2 * 2)
  })

  it('averages what a hero took over the runs', () => {
    const sides = [0, 1].map(j => toPlayer(report, j))
    const sim = simulate4(sides[0], sides[1], builtinModel4, 20, { taken: true, support: true })
    expect(sim.taken).toHaveLength(2)
    expect(sim.taken[0]).toHaveLength(sides[0].heroes.length)
    // What a side took is its heroes plus its Gorilla, against what the other side dealt: its
    // heroes and its drone.
    expect(sum(sim.taken[0], v => v) + sim.takenSupport[0]).toBeCloseTo(sum(sim.damage[1], v => v) + sim.damageSupport[1], 0)
    expect(sum(sim.taken[1], v => v) + sim.takenSupport[1]).toBeCloseTo(sum(sim.damage[0], v => v) + sim.damageSupport[0], 0)
  })
})
