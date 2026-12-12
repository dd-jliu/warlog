import { describe, it, expect } from 'vitest'
import { gunzipSync } from 'node:zlib'
import { read } from '../src/read.js'
import { backup } from '../src/backup.js'
import { scienceRows, scienceCompare, detailCompare } from '../src/analysis.js'
import { buffChart, buffRows } from '../src/buffs.js'

const load = id => read(new Uint8Array(gunzipSync(Buffer.from(backup[id], 'base64'))))

describe('comparison charts', () => {
  const id = Object.keys(backup)[0]
  const report = load(id)
  const sides = report.sides

  it('puts the same research branch on one row for both sides', () => {
    const rows = scienceRows(sides)
    const ids = sides.flatMap(s => (s.science || []).map(t => t.scienceTabId))
    expect(rows.map(r => r.id)).toEqual([...new Set(ids)].sort((a, b) => a - b))
    for (const row of rows) expect(row.progress).toHaveLength(2)
    // A branch only one side has still gets two cells, the missing one being null.
    const only = rows.filter(r => r.progress.includes(null))
    expect(only.length).toBeGreaterThan(0)
    for (const row of only) expect(row.progress.filter(v => v != null)).toHaveLength(1)
  })

  it('renders one bar cell per side for every research row', () => {
    const html = scienceCompare(report)
    expect(html).toContain('class="cmp n2"')
    expect((html.match(/<div class="c /g) || []).length).toBe(scienceRows(sides).length * 2)
    expect((html.match(/<div class=n /g) || []).length).toBe(scienceRows(sides).length)
  })

  it('keeps one row per buff and source for both sides', () => {
    const rows = buffRows(sides)
    expect(rows.length).toBeGreaterThan(0)
    const keys = rows.map(r => r.src + '|' + r.id)
    expect(new Set(keys).size).toBe(keys.length)
    for (const row of rows) {
      expect(row.sum).toHaveLength(2)
      expect(row.has).toHaveLength(2)
    }
  })

  it('renders one bar cell per side for every buff row', () => {
    const html = buffChart(sides)
    expect(html).toContain('class="cmp n2"')
    expect((html.match(/<div class="c /g) || []).length).toBe(buffRows(sides).length * 2)
  })

  it('marks the higher side with an arrow and puts the defender value before its bar', () => {
    const lead = scienceRows(sides).filter(r => r.progress.every(v => v != null) && r.progress[0] !== r.progress[1])
    const html = scienceCompare(report)
    expect((html.match(/<i class=up>/g) || []).length).toBe(lead.length)
    expect(html).toMatch(/<div class="c b[^"]*"><b>/)
    expect(html).not.toMatch(/<div class="c b[^"]*"><span class=track>/)
    const buffLead = buffRows(sides).filter(r => r.has.every(Boolean) && r.sum[0] !== r.sum[1])
    const buffHtml = buffChart(sides)
    expect((buffHtml.match(/<i class=up>/g) || []).length).toBe(buffLead.length)
    expect(buffHtml).toMatch(/<div class="c b[^"]*"><b>/)
  })

  it('shows nothing when a side has no research or buffs', () => {
    expect(scienceCompare({ sides: [{ name: 'a' }, { name: 'b' }] })).toBe('')
    expect(buffChart([{ name: 'a' }, { name: 'b' }])).toBe('')
    expect(detailCompare({ sides: [{ name: 'a' }, { name: 'b' }] })).toContain('双方加成对比')
  })
})
