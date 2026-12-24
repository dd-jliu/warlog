import { describe, it, expect } from 'vitest'
import { gunzipSync } from 'node:zlib'
import { read } from '../src/read.js'
import { backup } from '../src/backup.js'
import { toPlayer } from '../src/players.js'
import {
  fillFromReport, fillWeaponStrengthen, lacksWeaponStrengthen, lacksLegacySquadData, lacksSquadData
} from '../src/squad-backfill.js'
import { init, playerCard } from '../src/player-card.js'

const REPORT_ID = '1447880387786606626'
const embeddedReport = () => read(new Uint8Array(gunzipSync(Buffer.from(backup[REPORT_ID], 'base64'))))
const reportWithTime = report => ({ ...report, battleTime: '1735000000000' })

// Every field the runtime refill may recover on a legacy record.
const stripRefillFields = p => {
  const legacy = structuredClone(p)
  delete legacy.weaponStrengTotalLv
  delete legacy.battleTime
  delete legacy.droneSkin
  if (legacy.gorilla) delete legacy.gorilla.train
  for (const h of legacy.heroes) {
    delete h.weaponStrengthen
    delete h.soldiers
    delete h.reportHp
  }
  return legacy
}

// The record with the in-scope fields removed, so everything else can be compared as a whole.
const withoutRefillFields = p => {
  const { weaponStrengTotalLv, battleTime, droneSkin, ...rest } = p
  const gorilla = rest.gorilla ? (({ train, ...g }) => g)(rest.gorilla) : rest.gorilla
  return {
    ...rest,
    ...(rest.gorilla ? { gorilla } : {}),
    heroes: rest.heroes.map(({ weaponStrengthen, soldiers, reportHp, ...h }) => h)
  }
}
const withoutWeaponFields = p => {
  const { weaponStrengTotalLv, ...rest } = p
  return { ...rest, heroes: rest.heroes.map(({ weaponStrengthen, ...h }) => h) }
}
const card = p => playerCard({ state: init(p), index: 0, mode: 'squad' })
const badges = html => (html.match(/class="wbuff"/g) || []).length

describe('legacy squad refill', () => {
  it('refills every missing legacy field and weapon field through the runtime entry point', async () => {
    const report = reportWithTime(embeddedReport())
    const source = toPlayer(report, 1)
    const legacy = stripRefillFields(source)
    expect(legacy.gorilla.train).toBeUndefined()
    expect(legacy.battleTime).toBeUndefined()
    expect(legacy.droneSkin).toBeUndefined()
    expect(legacy.weaponStrengTotalLv).toBeUndefined()
    expect(legacy.heroes.every(h => h.soldiers === undefined && h.reportHp === undefined)).toBe(true)
    expect(legacy.heroes.every(h => !Array.isArray(h.weaponStrengthen))).toBe(true)
    expect(lacksSquadData(legacy)).toBe(true)
    const before = structuredClone(legacy)

    let calls = 0
    const ensureReport = async id => {
      calls++
      expect(id).toBe(legacy.reportId)
      return report
    }
    const filled = await fillFromReport(legacy, ensureReport)
    expect(calls).toBe(1)
    expect(filled).not.toBe(legacy)
    expect(legacy).toStrictEqual(before)

    // Every in-scope field takes the report side's own value.
    expect(filled.gorilla.train).toEqual(source.gorilla.train)
    expect(filled.heroes.map(h => h.soldiers)).toEqual(source.heroes.map(h => h.soldiers))
    expect(filled.heroes.map(h => h.reportHp)).toEqual(source.heroes.map(h => h.reportHp))
    expect(filled.battleTime).toBe(source.battleTime)
    expect(filled.droneSkin).toBe(source.droneSkin)
    expect(filled.heroes.map(h => h.weaponStrengthen)).toEqual(source.heroes.map(h => h.weaponStrengthen))
    expect(filled.weaponStrengTotalLv).toBe(source.weaponStrengTotalLv)

    // Every other field is exactly the one the record already had (no extra field added).
    expect(withoutRefillFields(filled)).toStrictEqual(withoutRefillFields(before))
    expect(lacksWeaponStrengthen(filled)).toBe(false)
    expect(lacksLegacySquadData(filled)).toBe(false)
    expect(lacksSquadData(filled)).toBe(false)

    // The weapon fields are still produced by the badge path alone.
    const badgeOnly = fillWeaponStrengthen(legacy, report)
    expect(badgeOnly).not.toBe(legacy)
    expect(badgeOnly.heroes.map(h => h.weaponStrengthen)).toEqual(source.heroes.map(h => h.weaponStrengthen))
    expect(badgeOnly.weaponStrengTotalLv).toBe(source.weaponStrengTotalLv)
    expect(badgeOnly.gorilla.train).toBeUndefined()
    expect(badgeOnly.battleTime).toBeUndefined()
    expect(badgeOnly.droneSkin).toBeUndefined()
    expect(badgeOnly.heroes.every(h => h.soldiers === undefined && h.reportHp === undefined)).toBe(true)

    // A second pass is a no-op and does not read the report again.
    const again = await fillFromReport(filled, ensureReport)
    expect(again).toBe(filled)
    expect(calls).toBe(1)

    // The refilled record renders its badges on the squad card.
    expect(badges(card(filled))).toBeGreaterThan(0)
  })

  it('never overwrites an existing value, including an empty array and zero', async () => {
    const report = reportWithTime(embeddedReport())
    const source = toPlayer(report, 1)
    const legacy = stripRefillFields(source)
    legacy.battleTime = 0
    legacy.droneSkin = 0
    legacy.weaponStrengTotalLv = 0
    legacy.gorilla.train = { kept: true }
    for (const hero of legacy.heroes) {
      hero.soldiers = 0
      hero.weaponStrengthen = []
      hero.reportHp = { opening: String(hero.hp), max: String(hero.hp) }
    }
    // One field is still missing, so the refill runs.
    delete legacy.heroes[4].soldiers
    const before = structuredClone(legacy)

    const filled = await fillFromReport(legacy, async () => report)
    expect(filled).not.toBe(legacy)
    expect(legacy).toStrictEqual(before)
    // Only the missing hero soldier count is filled.
    expect(filled.heroes[4].soldiers).toBe(source.heroes[4].soldiers)
    const expected = structuredClone(before)
    expected.heroes[4].soldiers = source.heroes[4].soldiers
    expect(filled).toStrictEqual(expected)
    // Existing values keep their exact identity, including [] and 0.
    expect(filled.battleTime).toBe(0)
    expect(filled.droneSkin).toBe(0)
    expect(filled.weaponStrengTotalLv).toBe(0)
    expect(filled.gorilla.train).toEqual({ kept: true })
    for (const hero of filled.heroes) {
      expect(hero.weaponStrengthen).toEqual([])
      expect(hero.reportHp).toEqual({ opening: String(hero.hp), max: String(hero.hp) })
    }
    for (const hero of filled.heroes.slice(0, 4)) expect(hero.soldiers).toBe(0)
  })

  it('leaves the record untouched when the report is missing or carries nothing to fill', async () => {
    const report = reportWithTime(embeddedReport())
    const legacy = stripRefillFields(toPlayer(report, 1))
    const before = structuredClone(legacy)

    let calls = 0
    const missing = await fillFromReport(legacy, async () => { calls++; throw Error('not on device') })
    expect(calls).toBe(1)
    expect(missing).toBe(legacy)
    expect(legacy).toStrictEqual(before)

    const bare = { id: legacy.reportId, sides: { [legacy.side]: { heroes: legacy.heroes.map(h => ({ id: h.id })) } } }
    expect(await fillFromReport(legacy, async () => bare)).toBe(legacy)
    expect(legacy).toStrictEqual(before)
  })

  it('does no work for a complete record, even one whose report carries no battleTime', async () => {
    for (const report of [embeddedReport(), reportWithTime(embeddedReport())]) {
      for (const side of [0, 1]) {
        const complete = toPlayer(report, side)
        expect(lacksSquadData(complete)).toBe(false)
        let lookups = 0
        const kept = await fillFromReport(complete, async () => { lookups++; return report })
        expect(kept).toBe(complete)
        expect(lookups).toBe(0)
      }
    }
  })

  it('keeps the badge backfill unchanged: a record missing only the weapon fields gains exactly those two', async () => {
    const report = embeddedReport()
    const source = toPlayer(report, 1)
    const weaponOnly = structuredClone(source)
    delete weaponOnly.weaponStrengTotalLv
    for (const h of weaponOnly.heroes) delete h.weaponStrengthen
    const before = structuredClone(weaponOnly)

    let calls = 0
    const filled = await fillFromReport(weaponOnly, async id => { calls++; expect(id).toBe(weaponOnly.reportId); return report })
    expect(calls).toBe(1)
    expect(filled).not.toBe(weaponOnly)
    expect(filled.heroes.map(h => h.weaponStrengthen)).toEqual(source.heroes.map(h => h.weaponStrengthen))
    expect(filled.weaponStrengTotalLv).toBe(source.weaponStrengTotalLv)
    expect(withoutWeaponFields(filled)).toStrictEqual(withoutWeaponFields(before))
    expect(lacksSquadData(filled)).toBe(false)

    const again = await fillFromReport(filled, async () => { calls++; return report })
    expect(again).toBe(filled)
    expect(calls).toBe(1)
  })

  it('triggers on each missing legacy field and not on malformed records', () => {
    const report = reportWithTime(embeddedReport())
    const complete = toPlayer(report, 1)
    expect(lacksSquadData(complete)).toBe(false)
    expect(lacksSquadData({ heroes: 'x' })).toBe(false)
    expect(lacksSquadData(null)).toBe(false)
    expect(lacksWeaponStrengthen({ heroes: [{ id: 1 }] })).toBe(true)

    const cases = [
      p => { delete p.gorilla.train },
      p => { delete p.heroes[0].soldiers },
      p => { delete p.heroes[2].reportHp },
      p => { delete p.droneSkin },
      p => { delete p.weaponStrengTotalLv },
      p => { delete p.heroes[1].weaponStrengthen }
    ]
    for (const mutate of cases) {
      const p = structuredClone(complete)
      mutate(p)
      expect(lacksSquadData(p)).toBe(true)
    }
    // A timestamp-less report makes a complete record lack battleTime; that alone is not
    // distinguishable from a legacy record, so it does not trigger a lookup.
    const noTime = toPlayer(embeddedReport(), 1)
    expect(noTime.battleTime).toBeUndefined()
    expect(lacksSquadData(noTime)).toBe(false)
  })
})
