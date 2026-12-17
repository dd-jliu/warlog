import { describe, expect, it } from 'vitest'
import { battleTimeMs, mergeSquadSnapshots, orderSquadTimeline, squadIdentity, squadTimeline } from '../src/squad-history.js'
import { toPlayer } from '../src/players.js'

const fixture = (n, fields = {}) => ({
  reportId: String(1447880402030460990n + BigInt(n)),
  side: 0,
  name: 'J3ndou',
  server: 1664,
  importedAt: '2026-12-10T10:00:00Z',
  power: 57_000_000,
  heroes: ['Adam', 'Swift', 'McGregor', 'Lucius', 'Tesla'].map((name, i) => ({
    id: i + 1, name, gear: i === 1 ? [{ equipId: 420100, equipLv: 40, promote: 20 }] : []
  })),
  ...fields
})

describe('squad growth history', () => {
  it('ranks snapshots by power without import times and compares every point with the lowest-power snapshot', () => {
    const first = fixture(1, { importedAt: undefined, drone: 166, tech: 10_000_000, science: [{ scienceTabId: 2, progress: 81 }] })
    first.heroes[1].level = 174
    first.heroes[1].skills = [{ skillId: 50001, skillLv: 29 }]
    const upgrade = structuredClone(first)
    upgrade.reportId = fixture(2).reportId
    upgrade.heroes[1].gear[0].promote = 25
    upgrade.heroes[1].level = 175
    upgrade.heroes[1].skills[0].skillLv = 30
    const newer = structuredClone(upgrade)
    newer.reportId = fixture(3).reportId
    newer.power = 60_000_000
    newer.importedAt = '2026-01-01T10:00:00Z'
    newer.science[0].progress = 85
    newer.drone = 170
    newer.tech = 9_000_000
    newer.heroes[1].weapon = 30
    expect(squadIdentity(first)).toBe(squadIdentity(newer))
    const timeline = squadTimeline(newer, [upgrade, newer, first, fixture(4, { server: 1672 })])
    expect(timeline.map(n => n.player.reportId)).toEqual([first.reportId, upgrade.reportId, newer.reportId])
    expect(timeline[0].changes).toEqual([])
    expect(timeline[1].changes).toContainEqual(expect.objectContaining({ key: 'gear.2.1.stars', from: 4, to: 5, up: true }))
    expect(timeline[2].changes).toEqual(expect.arrayContaining([
      expect.objectContaining({ key: 'hero.2.level', from: 174, to: 175, up: true }),
      expect.objectContaining({ key: 'skill.2.50001', from: 29, to: 30, up: true }),
      expect.objectContaining({ key: 'research.2', from: 81, to: 85, up: true }),
      expect.objectContaining({ key: 'drone', from: 166, to: 170, up: true }),
      expect.objectContaining({ key: 'tech', from: 10_000_000, to: 9_000_000, up: false })
    ]))
    expect(timeline[2].changes.some(c => c.key === 'hero.2.weapon')).toBe(false)
  })

  it('keeps Gorilla and non-Gorilla line-ups in separate histories', () => {
    const first = fixture(1)
    const gorilla = fixture(2, { gorilla: { id: 100 } })
    const newer = fixture(3, { ape: 42, power: 59000000 })
    expect(squadIdentity(first)).not.toBe(squadIdentity(gorilla))
    expect(squadIdentity(newer)).toBe(squadIdentity(gorilla))
    expect(squadTimeline(gorilla, [first, gorilla, newer]).map(row => row.player.reportId))
      .toEqual([gorilla.reportId, newer.reportId])
  })

  it('orders dated reports by battle time and puts undated reports in power order', () => {
    const later = fixture(1, { battleTime: '1796983200', power: 55_000_000 })
    const earlier = fixture(2, { battleTime: '1796896800', power: 60_000_000 })
    const undatedLow = fixture(3, { power: 52_000_000 })
    const undatedHigh = fixture(4, { power: 63_000_000 })
    const timeline = squadTimeline(later, [undatedHigh, later, earlier, undatedLow])
    expect(orderSquadTimeline(timeline).map(({ player }) => player.reportId))
      .toEqual([earlier.reportId, later.reportId, undatedLow.reportId, undatedHigh.reportId])
    expect(timeline.at(-1).player.reportId).toBe(undatedHigh.reportId)
  })

  it('merges exact report sides and keeps records without power out of the ranked comparison', () => {
    const latest = fixture(2, { battleTime: '1796983200' })
    const older = fixture(3, { power: 55_000_000 })
    const unknown = fixture(4, { power: undefined })
    expect(squadTimeline(latest, [unknown, older]).map(row => row.player.reportId)).toEqual([older.reportId, latest.reportId])
    expect(squadTimeline(unknown, [])[0].player).toEqual(unknown)
    expect(mergeSquadSnapshots([older, { ...older, side: 1 }], [{ ...older, battleTime: latest.battleTime }]))
      .toEqual([{ ...older, battleTime: latest.battleTime }, { ...older, side: 1 }])
    expect(battleTimeMs('1796983200000')).toBe(Date.parse('2026-12-11T10:00:00Z'))
    expect(battleTimeMs('0')).toBeNull()
    expect(toPlayer({ id: latest.reportId, battleTime: latest.battleTime, sides: [latest] }, 0).battleTime).toBe(latest.battleTime)
  })
})
