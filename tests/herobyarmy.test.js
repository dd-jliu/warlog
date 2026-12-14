import { describe, it, expect } from 'vitest'
import { gunzipSync } from 'node:zlib'
import { read } from '../src/read.js'
import { backup } from '../src/backup.js'
import { fitHeroesByArmy } from '../src/fit.js'
import { builtinModel4, simulate4 } from '../src/sim4.js'

const reports = Object.keys(backup).map(id => read(new Uint8Array(gunzipSync(Buffer.from(backup[id], 'base64')))))
const step = (opts = {}) => fitHeroesByArmy(reports, builtinModel4, { runs: 5, minSeen: 1, minCell: 1, simulateWith: simulate4, ...opts })

describe('a hero factor per opposing troop type', () => {
  it('writes a correction for the heroes the pool has seen', () => {
    const m = step()
    const entries = Object.entries(m.heroBy).flatMap(([id, ctx]) => Object.entries(ctx).map(([c, f]) => [Number(id), c, f]))
    expect(entries.length).toBeGreaterThan(0)
    for (const [, ctx, f] of entries) {
      expect(['tank', 'missile', 'air']).toContain(ctx)
      expect(f).toBeGreaterThan(0)
      expect(Number.isFinite(f)).toBe(true)
    }
  })

  it('leaves every hero alone when the pool has seen none of them enough', () => {
    expect(step({ minSeen: 100000 }).heroBy).toEqual({})
    expect(step({ minCell: 100000 }).heroBy).toEqual({})
  })

  it('keeps the geometric mean of a context at 1, so that context does not move', () => {
    const m = step()
    const byContext = new Map()
    for (const ctx of Object.values(m.heroBy)) {
      for (const [c, f] of Object.entries(ctx)) byContext.set(c, [...(byContext.get(c) || []), f])
    }
    for (const list of byContext.values()) {
      const g = Math.exp(list.reduce((s, f) => s + Math.log(f), 0) / list.length)
      expect(g).toBeCloseTo(1, 9)
    }
  })

  it('starts from the corrections the model already carries', () => {
    const once = step()
    const twice = fitHeroesByArmy(reports, once, { runs: 5, minSeen: 1, minCell: 1, simulateWith: simulate4 })
    expect(Object.keys(twice.heroBy).sort()).toEqual(Object.keys(once.heroBy).sort())
  })
})
