import { describe, it, expect } from 'vitest'
import { timelineSvg } from '../src/timeline.js'
import { simulate4, builtinModel4 } from '../src/sim4.js'

const eff = (effectId, value) => ({ effectId, value })
const hero = (hp = 1e6) => ({
  id: 50021,
  hp,
  skills: [{ skillId: 502145 }],
  effects: [eff(50015, 1e5), eff(50017, 2e4), eff(50011, 0.4), eff(50012, 2.1)]
})
const team = (hp = 1e6) => Array.from({ length: 5 }, () => hero(hp))

const bucket = (t, hpA, hpB, dA, dB) => ({
  t,
  samples: 10,
  hp: [[hpA, hpA], [hpB, hpB]],
  damage: [dA, dB],
  casts: [1, 1],
  alive: [2, 2]
})
const series = {
  bucketMs: 1000,
  buckets: [bucket(0, 1e6, 1e6, 10, 20), bucket(1000, 6e5, 8e5, 30, 40), bucket(2000, 2e5, 5e5, 50, 5)]
}

describe('timeline', () => {
  it('draws nothing without buckets', () => {
    expect(timelineSvg(null)).toBe('')
    expect(timelineSvg({ bucketMs: 1000, buckets: [] })).toBe('')
  })

  it('draws one line per side and one bar per side and second', () => {
    const svg = timelineSvg(series, [2e6, 2e6])
    expect(svg.startsWith('<svg')).toBe(true)
    expect(svg.endsWith('</svg>')).toBe(true)
    expect(svg.match(/<polyline/g)).toHaveLength(2)
    expect(svg.match(/<rect/g)).toHaveLength(series.buckets.length * 2)
  })

  it('keeps both hit-point lines inside their row', () => {
    const svg = timelineSvg(series, [2e6, 2e6])
    for (const m of svg.matchAll(/points="([^"]+)"/g)) {
      for (const pair of m[1].split(' ')) {
        const y = Number(pair.split(',')[1])
        expect(y).toBeGreaterThanOrEqual(18)
        expect(y).toBeLessThanOrEqual(96)
      }
    }
    // A side that lost more hit points ends lower.
    const [a, b] = [...svg.matchAll(/points="([^"]+)"/g)].map(m => m[1].split(' ').map(p => Number(p.split(',')[1])))
    expect(a[2]).toBeGreaterThan(a[0])
    expect(b[2]).toBeGreaterThan(b[0])
    expect(a[2]).toBeGreaterThan(b[2])
  })

  it('labels the seconds and both rows', () => {
    const svg = timelineSvg(series, [2e6, 2e6])
    expect(svg).toContain('>0秒<')
    expect(svg).toContain('>2秒<')
    expect(svg).toContain('剩余生命')
    expect(svg).toContain('每秒伤害')
  })

  it('draws the timeline a simulated fight records', () => {
    const sim = simulate4(team(2e6), team(1e6), builtinModel4, 10, { bucketMs: 1000 })
    expect(sim.series.buckets.length).toBeGreaterThan(0)
    expect(timelineSvg(sim.series, [10e6, 5e6])).toContain('<polyline')
  })
})
