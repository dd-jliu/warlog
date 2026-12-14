import { describe, expect, it } from 'vitest'
import { battleTimeMs, mergeSquadSnapshots, squadIdentity, squadTimeline } from '../src/squad-history.js'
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
  it('groups the same lineup across power changes and keeps equal-power gear upgrades', () => {
    const first = fixture(1)
    const upgrade = fixture(2, { importedAt: '2026-12-11T10:00:00Z' })
    upgrade.heroes[1].gear[0].promote = 25
    const newer = fixture(3, { power: 60_000_000, importedAt: '2026-12-12T10:00:00Z' })
    expect(squadIdentity(first)).toBe(squadIdentity(newer))
    const timeline = squadTimeline(newer, [upgrade, newer, first, fixture(4, { server: 1672 })])
    expect(timeline.map(n => n.player.reportId)).toEqual([first.reportId, upgrade.reportId, newer.reportId])
    expect(timeline[1].changes).toContainEqual({ kind: 'gearStars', label: { hero: 'Swift', gear: 420100 }, from: 4, to: 5 })
  })

  it('uses the game time before import time, retains unknown dates, and merges exact report sides', () => {
    const latest = fixture(2, { battleTime: '1796983200' })
    const older = fixture(3, { importedAt: '2026-12-10T09:00:00Z' })
    const unknown = fixture(4, { importedAt: undefined })
    expect(squadTimeline(latest, [unknown, older]).map(row => row.source)).toEqual(['import', 'battle', 'unknown'])
    expect(mergeSquadSnapshots([older, { ...older, side: 1 }], [{ ...older, battleTime: latest.battleTime }]))
      .toEqual([{ ...older, battleTime: latest.battleTime }, { ...older, side: 1 }])
    expect(battleTimeMs('1796983200000')).toBe(Date.parse('2026-12-11T10:00:00Z'))
    expect(battleTimeMs('0')).toBeNull()
    expect(toPlayer({ id: latest.reportId, battleTime: latest.battleTime, sides: [latest] }, 0).battleTime).toBe(latest.battleTime)
  })
})
