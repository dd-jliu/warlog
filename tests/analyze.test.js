import { describe, it, expect } from 'vitest'
import { gunzipSync } from 'node:zlib'
import { read } from '../src/read.js'
import { analyze, sideOfIndex, advice, mirror, compareReports } from '../src/analyze.js'
import { backup } from '../src/backup.js'

const decode = id => new Uint8Array(gunzipSync(Buffer.from(backup[id], 'base64')))
const load = id => analyze(read(decode(id)))

describe('analyze', () => {
  const ids = Object.keys(backup)

  it('maps unit indexes to sides', () => {
    expect([1, 5, 11, 13].map(sideOfIndex)).toEqual([0, 0, 0, 0])
    expect([6, 10, 12, 14].map(sideOfIndex)).toEqual([1, 1, 1, 1])
    expect(sideOfIndex(23)).toBe(-1)
  })

  for (const id of ids) {
    it('analyses ' + id, () => {
      const a = load(id)
      expect(a.actions).toBeGreaterThan(0)
      expect(a.sides).toHaveLength(2)
      expect([0, 1, null]).toContain(a.winner)
      expect(a.timeline.length).toBeGreaterThan(0)
      for (const s of a.sides) {
        expect(s.heroes).toHaveLength(5)
        expect(s.damage).toBeGreaterThan(0)
        expect(s.critRate).toBeGreaterThanOrEqual(0)
        expect(s.critRate).toBeLessThanOrEqual(1)
        for (const h of s.heroes) {
          expect(h.skills.length).toBeGreaterThan(0)
          if (h.critRate != null) {
            expect(h.critRate).toBeGreaterThanOrEqual(0)
            expect(h.critRate).toBeLessThanOrEqual(1)
          }
        }
      }
    })
  }

  it('reads the winner from the troops left', () => {
    const a = load('1447880387786606626')
    expect(a.sides[0].remaining).toBe(143)
    expect(a.sides[1].remaining).toBe(0)
    expect(a.winner).toBe(0)
  })

  it('keeps hero damage and crit rates consistent', () => {
    const a = load('1447880387786606626')
    const s = a.sides[0]
    expect(s.heroes.reduce((n, h) => n + h.damage, 0)).toBe(s.heroDamage)
    const swift = s.heroes.find(h => h.name === 'Swift')
    expect(swift.damage).toBe(68921408)
    expect(swift.critRate).toBeCloseTo(65 / 99, 5)
  })

  it('sums skill damage from the action log', () => {
    const a = load('1447880387786606626')
    const adam = a.sides[0].heroes.find(h => h.name === 'Adam')
    expect(adam.skills[0].skillId).toBe(502245)
    expect(Math.round(adam.skills[0].damage)).toBe(12149422)
  })

  it('trusts fightResult over the troop count', () => {
    const report = read(decode('1447880381188964544'))
    expect(analyze(report).winner).toBe(1)
    expect(analyze({ ...report, fightResult: 1 }).winner).toBe(0)
  })

  it('scales skill damage to the unit total', () => {
    const a = load('1447880387786606626')
    const swift = a.sides[0].heroes.find(h => h.name === 'Swift')
    expect(swift.logDamage).toBeGreaterThan(swift.damage)
    const total = swift.skills.reduce((n, k) => n + k.damage, 0)
    expect(Math.abs(total - swift.damage)).toBeLessThan(1)
  })

  it('keeps the monster id of a side', () => {
    const report = read(decode('1447880387786606626'))
    const a = analyze({ ...report, sides: [{ ...report.sides[0], monster: 1031026 }, report.sides[1]] })
    expect(a.sides[0].monster).toBe(1031026)
    expect(a.sides[1].monster).toBe(0)
  })

  it('gives advice with both numbers', () => {
    const a = load('1447880387786606626')
    const list = advice(a, 0)
    expect(list.length).toBeGreaterThan(0)
    for (const n of list) expect(n.score).toBeGreaterThan(0)
    for (const g of list.filter(n => n.kind === 'gap')) {
      expect(g.mine).toBeGreaterThanOrEqual(0)
      expect(g.theirs).toBeGreaterThanOrEqual(0)
    }
  })

  it('compares the same hero on both sides', () => {
    const a = load('1447880387786606626')
    const list = mirror(a, 0)
    expect(list.map(m => m.name)).toContain('Lucius')
    for (const m of list) {
      expect(m.mine.share).toBeGreaterThanOrEqual(0)
      expect(m.theirs.share).toBeGreaterThanOrEqual(0)
      expect(m.mine.gearScore).toBeGreaterThan(0)
    }
  })

  it('compares two reports by player name', () => {
    const ra = read(decode('1447880387786606626'))
    const rb = read(decode('1447880381188964544'))
    const c = compareReports(ra, rb)
    const j = c.pairs.find(p => p.name === 'J3ndou')
    expect(j).toBeTruthy()
    expect(j.resultA).toBe('win')
    expect(j.resultB).toBe('win')
    expect(j.rows.length).toBeGreaterThan(5)
    expect(j.heroes.length).toBeGreaterThan(0)
    for (const r of j.rows) expect(r.diff).toBe(j.rows.find(x => x.key === r.key).b - j.rows.find(x => x.key === r.key).a)
  })

  it('reports the widest power gap and the damage focus', () => {
    const a = load('1447880387786606626')
    const kinds = a.notes.map(n => n.kind)
    expect(kinds).toContain('gap')
    expect(kinds).toContain('focus')
    const focus = a.notes.find(n => n.kind === 'focus')
    expect(focus.hero).toBe('Swift')
    expect(focus.share).toBeGreaterThan(0.6)
    const gap = a.notes.find(n => n.kind === 'gap')
    expect(gap.pct).toBeGreaterThan(0)
    expect(gap.pct).toBeLessThan(100)
  })

  it('keeps one event per cast for the timeline', () => {
    const a = load('1447880387786606626')
    expect(a.events.length).toBe(a.actions)
    const hits = a.events.filter(e => e.hits > 0)
    expect(hits.length).toBeGreaterThan(0)
    for (const ev of hits) {
      expect(ev.t).toBeGreaterThanOrEqual(0)
      expect([0, 1, -1]).toContain(ev.side)
      expect(ev.damage).toBeGreaterThanOrEqual(0)
      expect(ev.crits).toBeLessThanOrEqual(ev.hits)
    }
    expect(a.timeline.every(b => Number.isInteger(b.t))).toBe(true)
  })
})
