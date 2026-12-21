import { describe, expect, it } from 'vitest'
import { soldierSettlement } from '../src/soldier-settlement.js'
import { read } from '../src/read.js'
import { analyze } from '../src/analyze.js'
import { analysisPage } from '../src/analysis.js'
import { simStats, statsPanel } from '../src/stats.js'
import { toPlayer } from '../src/players.js'
import { deidentify } from '../src/pool.js'

const solved = (state, value) => ({ state, value })
const loss = (props = {}) => ({ soldierId: 3014, total: 100, lost: 32, injured: 18, wounded: 10, dead: 4, ...props })
const reportSide = (props = {}) => ({ soldiers: 100, lostDetail: [loss()], ...props })
const mp = (p) => soldierSettlement(reportSide(p))
const conflictSide = () => reportSide({ soldiers: 3094, soldierCount: 2700,
  lostDetail: [loss({ total: 3094, lost: 393, injured: 220, wounded: 103, dead: 70 })] })
const cat = (...chunks) => Buffer.concat(chunks.flat().filter(x => x != null))
function vint(x) {
  let n = BigInt.asUintN(64, BigInt(x))
  const bytes = []
  while (n > 127n) { bytes.push(Number(n & 127n) | 128); n >>= 7n }
  return Buffer.from([...bytes, Number(n)])
}
const i = (key, x) => x == null ? null : cat(vint(key * 8), vint(x))
const m = (key, ...chunks) => {
  const b = cat(...chunks)
  return cat(vint(key * 8 + 2), vint(b.length), b)
}
const adjustmentFields = [[22, 'woundedToRemainDetail'], [27, 'seasonPvpDeadReduce']]
function fixture(s0, s1, mode = 8) {
  const ids = [50009, 50006, 50007, 50013, 50018, 50010, 50016, 50021, 50020, 50014]
  const sides = [s0, s1].map((s, j) => m(6, m(1, m(1, Buffer.from('synthetic-id-' + j)), m(2, Buffer.from(j === 0 ? 'North' : 'South'))),
    i(6, 13000), i(13, s.loaded ?? s.soldiers), i(14, s.soldiers), i(15, s.soldierCount),
    m(12, i(1, 3014), i(6, s.loaded ?? s.soldiers)),
    (s.lostDetail ?? []).map(r => m(7, i(1, r.soldierId), i(2, r.lost), i(3, r.injured), i(4, r.wounded), i(5, r.dead), i(6, r.total), i(7, r.degrade))),
    adjustmentFields.flatMap(([tag, field]) => (s[field] ?? []).map(r => m(tag, i(1, r.soldierId), i(2, r.count))))))
  const units = ids.map((id, n) => m(8, i(1, id), i(3, n + 1), i(4, 100 + n), i(7, 3000), i(9, 2400), i(16, 1)))
  return read(cat(i(1, 1234567890123456789n), i(2, mode), i(5, 1), i(20, 8), i(16, 6672), sides, units))
}

describe('report-only integer soldier settlement', () => {
  it('maps flags from wire-named rows and keeps explicit survivor and zeros', () => {
    const model = mp({ soldierCount: 0, lostDetail: [loss({ lost: 100, injured: 80, wounded: 20, dead: 0 })] })
    expect(model.units).toEqual({
      killed: solved('observed', 0), hospital: solved('observed', 80),
      light: solved('observed', 20), survive: solved('observed', 0)
    })
    expect(model.issues).toEqual([])
  })

  it('uses only actual entry and keyed loss rows; never uses loaded, max, generic losses or a rate', () => {
    const side = { ...reportSide({ soldiers: 1303,
      lostDetail: [loss({ total: 1303, lost: 1303, injured: 653, wounded: 417, dead: 233 })] }),
      get maxSoldierCount() { throw new Error('Capacity is not entry') },
      get soldierBeforeStart() { throw new Error('Loaded is not entry') },
      get lost() { throw new Error('Legacy aggregate may zero-fill') },
      get deadRate() { throw new Error('Outcome rates are not input') } }
    expect(soldierSettlement(side)).toMatchObject({ entry: 1303, units: { survive: solved('derived', 0) } })
  })

  it('does not arbitrate the explicit 2700 versus the calculated 2701', () => {
    const model = soldierSettlement(conflictSide())
    expect(model.units.survive).toEqual({ state: 'conflict', value: null, reported: 2700, fromLoss: 2701 })
    expect(model.issues).toContain('survivors')
    expect(model.units.killed).toEqual(solved('observed', 70))
  })

  it('can derive one missing bucket or multiple forced zeros, not an ambiguous positive residual', () => {
    const one = mp({ lostDetail: [loss({ dead: undefined })] })
    const forced = mp({ lostDetail: [loss({ lost: 18, wounded: undefined, dead: undefined })] })
    const ambiguous = mp({ lostDetail: [loss({ wounded: undefined, dead: undefined })] })
    expect(one.units.killed).toEqual(solved('derived', 4))
    expect(forced.units.killed).toEqual(solved('derived', 0))
    expect(forced.units.light).toEqual(solved('derived', 0))
    expect(ambiguous.units.killed).toEqual(solved('unknown', null))
    expect(ambiguous.units.light).toEqual(solved('unknown', null))
    expect(ambiguous.units.survive).toEqual(solved('derived', 68))
  })

  it('does not infer all-zero categories from equal entry and credited survivors', () => {
    const s = mp({ soldierCount: 100, lost: 0, lostDetail: [loss({ lost: undefined, dead: undefined, injured: undefined, wounded: undefined })] })
    expect(s.units).toEqual({
      killed: solved('unknown', null), hospital: solved('unknown', null),
      light: solved('unknown', null), survive: solved('observed', 100)
    })
  })

  it('keeps independent raw counts but abstains with a missing or conflicting entry scope', () => {
    const missing = mp({ soldiers: undefined, maxSoldierCount: 100, lostDetail: [loss({ dead: undefined })] })
    const mismatch = mp({ soldiers: 80, maxSoldierCount: 100, lostDetail: [loss({ dead: undefined })] })
    expect(missing.entry).toBeNull()
    expect(missing.units.hospital).toEqual(solved('observed', 18))
    expect(missing.units.killed).toEqual(solved('unknown', null))
    expect(mismatch.issues).toContain('entry-scope')
    expect(mismatch.units.survive).toEqual(solved('unknown', null))
  })

  it('only apportions a uniquely closed residual inside the same soldier type', () => {
    const first = loss({ total: 30, lost: 10, injured: 6, wounded: 4, dead: undefined })
    const second = loss({ soldierId: 5014, total: 70, lost: 22, injured: 12, wounded: 8, dead: 2 })
    const model = mp({ lostDetail: [first, second] })
    expect(model.units.killed).toEqual(solved('derived', 2))
    expect(model.units.survive).toEqual(solved('derived', 68))
    const crossed = mp({ lostDetail: [{ ...first, wounded: 5 }, { ...second, wounded: 7 }] })
    expect(crossed.issues).toContain('loss-partition')
    expect(crossed.units.killed).toEqual(solved('unknown', null))
    expect(crossed.units.survive).toEqual(solved('unknown', null))
  })

  it('does not silently deduplicate a soldier ID and keeps a valid reported survivor', () => {
    const duplicate = mp({ soldierCount: 23, lostDetail: [loss({ total: 50 }), loss({ total: 50 })] })
    expect(duplicate.issues).toContain('invalid-rows')
    expect(duplicate.units.survive).toEqual(solved('observed', 23))
    expect(duplicate.units.killed).toEqual(solved('unknown', null))
  })

  it.each(['0', 3.8, -1, Infinity, Number.MAX_SAFE_INTEGER + 1])('does not coerce invalid count %j', n => {
    const model = mp({ soldierCount: n, lostDetail: [loss({ dead: n })] })
    expect(model.issues).toContain('invalid-count')
    expect(model.units.killed).toEqual(solved('unknown', null))
    expect(model.units.survive).toEqual(solved('unknown', null))
  })

  it.each([1, -6])('withholds calculation for the separate signed adjustment %j', degrade => {
    const model = mp({ lostDetail: [loss({ dead: undefined, degrade })] })
    expect(model.adjusted).toBe(true)
    expect(model.issues).not.toContain('invalid-count')
    expect(model.units.killed).toEqual(solved('unknown', null))
    expect(model.units.hospital).toEqual(solved('observed', 18))
  })
})

describe('Warlog display, synthetic BIN through the real report entry point', () => {
  const partial = reportSide({ soldierCount: 68, lostDetail: [loss({ wounded: undefined, dead: undefined })] })
  const r = fixture(conflictSide(), partial)

  it('uses one settlement source on the actual analysis page and preserves both conflicting numbers', () => {
    const html = analysisPage(r, 0, 'en')
    expect(html.match(/data-troop-settlement/g)).toHaveLength(1)
    expect(html).not.toContain('data-sim-troop-settlement')
    expect(html.match(/data-troop-kind=/g)).toHaveLength(8)
    expect(html).toContain('data-troop-state="conflict"')
    expect(html).toContain('Recorded survivors: 2,700 · Entry minus losses: 2,701')
    expect(html).toContain('Troops at entry: 3,094')
    expect(html).not.toContain('兵力剩余')
    expect(html).toContain('data-troop-kind="light" data-troop-state="unknown"')
  })

  it.each([
    ['zh', '未记录', '按记录推算', '记录不一致', '实际入场: 3,094'],
    ['en', 'Not recorded', 'Calculated', 'Counts differ', 'Troops at entry: 3,094'],
    ['de', 'Nicht erfasst', 'Berechnet', 'Werte weichen ab', 'Truppen zu Beginn: 3.094']
  ])('renders the localized states in %s', (language, unknown, derived, conflict, entry) => {
    const raw = fixture(conflictSide(), reportSide({ lostDetail: [loss({ dead: undefined })] }))
    const html = statsPanel(analyze(raw), raw, language)
    expect(html).toContain(derived)
    expect(html).toContain(conflict)
    expect(html).toContain(entry)
    expect(statsPanel(analyze(r), r, language)).toContain(unknown)
  })

  it('does not trust zero-filled analysis summaries or invent simulated settlement from troop estimates', () => {
    const a = analyze(r)
    expect(a.sides[0].units.survive).toBe(2701)
    a.sides[0].units = { killed: 7654321, hospital: 7654321, injured: 7654321, survive: 7654321 }
    expect(statsPanel(a, r)).not.toContain('7,654,321')
    const sides = [{ name: 'North', heroes: [] }, { name: 'South', heroes: [] }]
    for (const troopFields of [{}, { troops: [0, 43.4], troopsStart: [111, 222] }]) {
      const html = simStats(sides, { damage: [[], []], taken: [[], []], ...troopFields })
      const troopBand = html.match(/<div class=gs-band>兵力<\/div>(.*?)<div class=gs-two>/s)?.[1]
      expect(troopBand).toMatch(/^<p class=gs-note data-sim-troop-settlement="unavailable">[^<]+<\/p>$/)
      expect(troopBand).toContain('不能给出存活人数或下一场可参战人数')
      expect(troopBand).not.toMatch(/[0-9—]/)
      expect(html).not.toContain('data-troop-settlement')
    }
  })

  it('treats a wire-negative adjustment as recorded rather than changing four-bucket counts', () => {
    const adjusted = reportSide({ lostDetail: [loss({ total: 100, lost: 100, injured: 80, wounded: 20, dead: undefined, degrade: -6 })] })
    const raw = fixture(adjusted, reportSide())
    expect(raw.sides[0].lostDetail[0].degrade).toBe(-6)
    const decoded = soldierSettlement(raw.sides[0])
    expect(decoded.units.hospital).toEqual(solved('observed', 80))
    expect(decoded.units.survive).toEqual(solved('unknown', null))
    expect(decoded.issues).toEqual([])
    expect(statsPanel(analyze(raw), raw, 'en')).toContain('An additional adjustment is recorded.')
  })

  it.each(adjustmentFields)('preserves wire adjustment #%i (%s) and declines settlement arithmetic', (_tag, field) => {
    const input = reportSide({ lostDetail: [loss({ wounded: undefined, dead: undefined })] })
    const adjustments = [{ soldierId: 3014, count: 3 }, { soldierId: 5014, count: 0 }]
    const baseline = fixture(input, reportSide())
    const raw = fixture({ ...input, [field]: adjustments }, reportSide())
    for (const [, k] of adjustmentFields) {
      expect(Object.hasOwn(baseline.sides[0], k)).toBe(false)
      expect(Object.hasOwn(raw.sides[0], k)).toBe(k === field)
      expect(Object.hasOwn(raw.sides[1], k)).toBe(false)
    }
    expect(raw.sides[0][field]).toEqual(adjustments)
    expect(deidentify(raw).sides[0][field]).toEqual(adjustments)
    expect(soldierSettlement(baseline.sides[0]).units.survive).toEqual(solved('derived', 68))
    expect(soldierSettlement(raw.sides[0])).toMatchObject({ adjusted: true, issues: [], units: {
      hospital: solved('observed', 18), light: solved('unknown', null), killed: solved('unknown', null),
      survive: solved('unknown', null)
    } })
    const html = statsPanel(analyze(raw), raw, 'en')
    expect(html).toContain('data-troop-kind="survive" data-troop-state="unknown"')
    expect(html).toContain('An additional adjustment is recorded.')
    expect(toPlayer(raw, 0)).toEqual(toPlayer(baseline, 0))

    // With adjustments, a differing but valid recorded #15 is still observed.
    const explicit = fixture({ ...input, soldierCount: 69, [field]: adjustments }, reportSide())
    expect(soldierSettlement(explicit.sides[0])).toMatchObject({ adjusted: true, issues: [],
      units: { hospital: solved('observed', 18), survive: solved('observed', 69) }
    })
  })

  it('keeps Champions Duel troop analysis observed-only, even with adjustment records', () => {
    const input = reportSide({ woundedToRemainDetail: [{ soldierId: 3014, count: 3 }] })
    const report = fixture(input, reportSide(), 24)
    expect(report.sides[0].woundedToRemainDetail).toEqual(input.woundedToRemainDetail)
    const html = statsPanel(analyze(report), report, 'en')
    expect(html).toContain('data-troop-mode="observed-only"')
    expect(html).not.toContain('data-troop-settlement')
    expect(html).not.toContain('Calculated')
  })

  it('changes the display but not the real player records when settlement alone changes', () => {
    const a = fixture(reportSide(), reportSide())
    const b = fixture(reportSide({ soldierCount: 59, lostDetail: [loss({ lost: 41, injured: 20, wounded: 10, dead: 11 })] }), reportSide())
    expect(toPlayer(a, 0)).toEqual(toPlayer(b, 0))
    expect(statsPanel(analyze(a), a)).not.toBe(statsPanel(analyze(b), b))
  })
})
