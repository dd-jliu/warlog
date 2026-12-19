import { describe, it, expect } from 'vitest'
import { toPlayer, restoreSimulationInputs, isPlayer, parsePlayers, mergePlayers, dropPlayer, playerKey, playerLabel, armyLabel, armyMajority } from '../src/players.js'
import { heroes } from '../src/dict/heroes.js'
import { gunzipSync } from 'node:zlib'
import { backup } from '../src/backup.js'
import { read } from '../src/read.js'
import { demo520 } from '../src/sample520.js'

const identityFixture = () => ({
  reportId: '1000000000000000001', side: 0, name: 'Test', server: 1664, power: 57_711_001, ape: 42,
  heroes: [50022, 50015, 50013, 50021, 50016].map(id => ({ id, name: heroes[id].name, skills: [], gear: [] }))
})

describe('player records', () => {
  it('drops every battle outcome field', () => {
    const p = toPlayer(demo520, 0)
    expect(p.lost).toBeUndefined()
    expect(p.duration).toBeUndefined()
    expect(p.heroes.every(h => h.damage === undefined && h.crit === undefined)).toBe(true)
    expect(JSON.stringify(p)).not.toMatch(/"(lost|damage|crit|duration)"/)
  })

  it('keeps the army the player brought', () => {
    const side = demo520.sides[1]
    const p = toPlayer(demo520, 1)
    expect(p.reportId).toBe(demo520.id)
    expect(p.side).toBe(1)
    expect(p.name).toBe(side.name)
    expect(p.power).toBe(side.power)
    expect(p.soldiers).toBe(side.soldiers)
    expect(p.heroes).toHaveLength(5)
    expect(p.heroes[0].gear).toEqual(side.heroes[0].gear)
    expect(p.heroes[0].skills).toEqual(side.heroes[0].skills)
    expect(p.heroes[0].hp).toBe(side.heroes[0].hp)
  })

  it('restores missing battle inputs from the matching report after a swap', () => {
    const report = read(gunzipSync(Buffer.from(backup[demo520.id], 'base64')))
    const player = toPlayer(report, 1)
    const legacy = {
      ...player,
      heroes: player.heroes.toReversed().map(hero => ({ ...hero, soldiers: undefined })),
      gorilla: { ...player.gorilla, soldiers: undefined, effects: undefined },
      droneUnit: undefined
    }
    const restored = restoreSimulationInputs(legacy, report)
    expect(restored.heroes).toEqual(player.heroes.toReversed())
    expect(restored.gorilla.soldiers).toBeGreaterThan(0)
    expect(restored.gorilla.soldiers).toBe(player.gorilla.soldiers)
    expect(restored.gorilla.effects).toEqual(player.gorilla.effects)
    expect(restored.droneUnit).toEqual(player.droneUnit)
    expect(legacy.gorilla.soldiers).toBeUndefined()
    expect(restoreSimulationInputs(legacy, { ...report, id: '0000000000000000001' })).toBe(legacy)
  })

  it('carries the attack a drone deals its damage with', () => {
    const report = read(gunzipSync(Buffer.from(backup[demo520.id], 'base64')))
    const player = toPlayer(report, 1)
    const drone = report.units.find(u => u.unitType === 2 && u.index === 12)
    expect(player.droneUnit.attack).toBe(drone.effects.find(e => e.effectId === 50082).value)
    // A record stored before the drone dealt damage carries no attack; the report fills it in.
    const legacy = { ...player, droneUnit: { id: player.droneUnit.id, level: player.droneUnit.level, skills: player.droneUnit.skills } }
    expect(restoreSimulationInputs(legacy, report).droneUnit).toEqual(player.droneUnit)
  })

  it('reads the drone skin off the unit', () => {
    const report = read(gunzipSync(Buffer.from(backup[demo520.id], 'base64')))
    const drone = report.units.find(u => u.unitType === 2 && u.index === 12)
    expect(toPlayer(report, 1).droneSkin).toBe(drone.skinId)
    // A report parsed before the side carried the skin has it on the unit only, and a record
    // without it shows the skin the level unlocks instead of the one the player wears.
    const legacy = { ...report, sides: report.sides.map(({ droneSkin, ...rest }) => rest) }
    expect(toPlayer(legacy, 1).droneSkin).toBe(drone.skinId)
    // A record stored without the skin takes it from the report again.
    const stored = { ...toPlayer(legacy, 1), droneSkin: undefined }
    expect(restoreSimulationInputs(stored, report).droneSkin).toBe(drone.skinId)
  })

  it('prefixes Gorilla line-ups with G and preserves display and exact position order', () => {
    const p = identityFixture()
    expect(playerLabel(p)).toBe('Test #1664 · GASMLT · 57.71')
    const modern = { ...p, ape: undefined, gorilla: { id: 1000000 } }
    expect(playerKey(modern)).toBe(playerKey(p))
    expect(playerLabel({ ...p, gorilla: null })).toBe('Test #1664 · ASMLT · 57.71')
    expect(playerKey({ ...p, gorilla: null })).toBe(playerKey({ ...p, ape: undefined }))
    expect(playerLabel({ ...p, heroes: p.heroes.toReversed() })).toBe('Test #1664 · GTLMSA · 57.71')
    expect(playerKey({ ...p, heroes: p.heroes.toReversed() })).not.toBe(playerKey(p))
  })

  it('recomputes stale keys without conflating line-ups with and without Gorilla', () => {
    const withGorilla = { ...identityFixture(), key: 'test_ASMLT_57.71' }
    const without = { ...withGorilla, side: 1, gorilla: null }
    const merged = mergePlayers([], [withGorilla, without])
    expect(merged.map(p => p.key)).toEqual([playerKey(withGorilla), playerKey(without)])
    expect(new Set(merged.map(p => p.key)).size).toBe(2)
    expect(dropPlayer(merged, playerKey(withGorilla))).toEqual([{ ...without, key: playerKey(without) }])
    expect(parsePlayers(JSON.stringify([withGorilla, without]), { snapshots: true }).map(p => p.key))
      .toEqual(merged.map(p => p.key))
  })

  it('collapses the same army seen in another report', () => {
    const a = identityFixture()
    const same = { ...structuredClone(a), reportId: '1000000000000000002', side: 1 }
    const merged = mergePlayers([a], [same])
    expect(merged).toHaveLength(1)
    expect(merged[0].reportId).toBe(same.reportId)
    expect(dropPlayer(merged, playerKey(a))).toHaveLength(0)
  })

  it('keeps a different army as a different player', () => {
    const a = identityFixture()
    const b = { ...a, side: 1, heroes: a.heroes.toReversed() }
    expect(mergePlayers([a], [b, a])).toHaveLength(2)
    expect(mergePlayers([a], [{ ...a, name: 'Edited' }])).toHaveLength(2)
    expect(dropPlayer([a, b], playerKey(a))).toEqual([b])
  })

  it('reads an exported library and skips what is not a player', () => {
    const p = toPlayer(demo520, 1)
    expect(parsePlayers(JSON.stringify({ v: 1, players: [p] }))).toHaveLength(1)
    expect(parsePlayers(JSON.stringify([p, p, { reportId: '1', side: 0, heroes: [] }]))).toHaveLength(1)
    expect(() => parsePlayers('not json')).toThrow()
    expect(() => parsePlayers('{"v":1}')).toThrow()
  })

  it('marks the troop type of a line-up', () => {
    const idOf = name => Number(Object.keys(heroes).find(id => heroes[id].name === name))
    const line = ids => ({ heroes: ids.map(id => ({ id })) })
    const M = idOf('Tesla'), A = idOf('DVA'), T = idOf('Mason')
    expect(armyLabel(line([M, M, M, M, M]))).toBe('missile')
    expect(armyLabel(line([M, M, M, M, A]))).toBe('4M+1A')
    expect(armyLabel(line([M, M, M, A, T]))).toBe('3M+1A+1T')
    expect(armyLabel(line([M, M, A, A, T]))).toBe('2M+2A+1T')
    expect(armyLabel(line([T, T, T, T, 999999999]))).toBe('4T+1?')
    expect(armyMajority(line([M, M, M, A, T]))).toEqual(['missile'])
    expect(armyMajority(line([M, M, A, A, T]))).toEqual(['missile', 'air'])
    expect(armyMajority(line([T, T, T, T, T]))).toEqual(['tank'])
  })

  it('rejects records that are not players', () => {
    expect(isPlayer(null)).toBe(false)
    expect(isPlayer({ reportId: '123', side: 0, heroes: [] })).toBe(false)
    expect(isPlayer({ reportId: demo520.id, side: 2, heroes: toPlayer(demo520, 0).heroes })).toBe(false)
    expect(isPlayer(toPlayer(demo520, 0))).toBe(true)
  })
})
