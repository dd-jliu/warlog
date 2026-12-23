import { describe, it, expect } from 'vitest'
import { gunzipSync } from 'node:zlib'
import { read } from '../src/read.js'
import { backup } from '../src/backup.js'
import { parsePlayers, toPlayer } from '../src/players.js'

const decode = id => new Uint8Array(gunzipSync(Buffer.from(backup[id], 'base64')))
const WITH_STRENGTHEN = '1447880387786606626'
const WITHOUT_STRENGTHEN = '1447880372473194069'

const snapshot = player => parsePlayers(JSON.stringify({ v: 1, players: [player] }), { snapshots: true })[0]

// Simulates a report parsed before the hero/side strengthen fields existed.
const withoutStrengthen = report => ({
  ...report,
  sides: report.sides.map(({ weaponStrengTotalLv, ...side }) => ({
    ...side,
    heroes: side.heroes.map(({ weaponStrengthen, ...hero }) => hero)
  }))
})

describe('unique weapon strengthen data', () => {
  it('attaches each unit strengthen list to the side hero with the same unitIndex', () => {
    const report = read(decode(WITH_STRENGTHEN))
    const units = new Map(report.units.map(unit => [unit.index, unit]))
    let withEntries = 0
    for (const side of report.sides) {
      for (const hero of side.heroes) {
        const unit = units.get(hero.unitIndex)
        expect(Array.isArray(hero.weaponStrengthen)).toBe(true)
        expect(hero.weaponStrengthen).toEqual(unit.weaponStrengthen)
        if (hero.weaponStrengthen.length) withEntries++
      }
    }
    expect(withEntries).toBeGreaterThan(0)
    expect(report.sides[0].heroes[1].weaponStrengthen).toEqual([{ slot: 1, lv: 1 }])
    expect(report.sides[1].heroes[1].weaponStrengthen).toEqual([
      { slot: 1, lv: 50 }, { slot: 2, lv: 25 }, { slot: 3, lv: 50 }
    ])
    expect(report.sides.map(side => side.weaponStrengTotalLv)).toEqual([1, 126])
  })

  it('keeps hero strengthen data and the side total through a snapshot round-trip', () => {
    const report = read(decode(WITH_STRENGTHEN))
    for (const side of [0, 1]) {
      const player = toPlayer(report, side)
      expect(player.weaponStrengTotalLv).toBe(report.sides[side].weaponStrengTotalLv)
      expect(player.heroes.map(hero => hero.weaponStrengthen))
        .toEqual(report.sides[side].heroes.map(hero => hero.weaponStrengthen))
      const restored = snapshot(player)
      expect(restored.weaponStrengTotalLv).toBe(player.weaponStrengTotalLv)
      expect(restored.heroes.map(hero => hero.weaponStrengthen))
        .toEqual(player.heroes.map(hero => hero.weaponStrengthen))
      for (const hero of restored.heroes) {
        for (const entry of hero.weaponStrengthen) {
          expect(Number.isFinite(entry.slot)).toBe(true)
          expect(Number.isFinite(entry.lv)).toBe(true)
        }
      }
    }
  })

  it('gives a hero whose unit has no strengthen entries an empty list and no invented values', () => {
    const report = read(decode(WITH_STRENGTHEN))
    expect(report.sides[0].heroes[0].weaponStrengthen).toEqual([])
    const player = toPlayer(report, 0)
    expect(player.heroes[0].weaponStrengthen).toEqual([])
    expect(snapshot(player).heroes[0].weaponStrengthen).toEqual([])
  })

  it('reads a report with no strengthen entries without NaN or throws', () => {
    const report = read(decode(WITHOUT_STRENGTHEN))
    for (const side of report.sides) {
      for (const hero of side.heroes) expect(hero.weaponStrengthen).toEqual([])
      expect(Number.isFinite(side.weaponStrengTotalLv)).toBe(true)
    }
    const player = toPlayer(report, 0)
    expect(player.heroes.every(hero => Array.isArray(hero.weaponStrengthen) && hero.weaponStrengthen.length === 0)).toBe(true)
    expect(snapshot(player).heroes.every(hero => Array.isArray(hero.weaponStrengthen) && hero.weaponStrengthen.length === 0)).toBe(true)
  })

  it('loads reports and snapshots that predate the fields as no data without throwing', () => {
    const report = read(decode(WITH_STRENGTHEN))
    const fromLegacy = toPlayer(withoutStrengthen(report), 1)
    expect(fromLegacy.weaponStrengTotalLv).toBeUndefined()
    expect(fromLegacy.heroes.every(hero => hero.weaponStrengthen === undefined)).toBe(true)
    expect(JSON.stringify(fromLegacy)).not.toMatch(/weaponStrengthen|weaponStrengTotalLv/)

    const current = toPlayer(report, 1)
    const oldSnapshot = structuredClone(current)
    delete oldSnapshot.weaponStrengTotalLv
    for (const hero of oldSnapshot.heroes) delete hero.weaponStrengthen
    const loaded = snapshot(oldSnapshot)
    expect(loaded).toEqual(oldSnapshot)
    expect(loaded.weaponStrengTotalLv).toBeUndefined()
    expect(loaded.heroes.every(hero => hero.weaponStrengthen === undefined && !('weaponStrengthen' in hero))).toBe(true)
  })
})
