import { describe, it, expect } from 'vitest'
import { gunzipSync } from 'node:zlib'
import { read } from '../src/read.js'
import { backup } from '../src/backup.js'
import { parsePlayers, toPlayer } from '../src/players.js'

const decode = id => new Uint8Array(gunzipSync(Buffer.from(backup[id], 'base64')))

describe('read', () => {
  const ids = Object.keys(backup)

  it('embeds six reports', () => {
    expect(ids).toHaveLength(6)
  })

  for (const id of ids) {
    it('parses ' + id, () => {
      const r = read(decode(id))
      expect(r.id).toBe(id)
      expect(r.duration).toBeGreaterThan(0)
      expect(r.sides).toHaveLength(2)
      for (const side of r.sides) {
        expect(side.heroes).toHaveLength(5)
        expect(typeof side.power).toBe('number')
        expect(side.soldiers).toBeGreaterThan(0)
        for (const hero of side.heroes) {
          expect(typeof hero.id).toBe('number')
          expect(hero.hp).toBeGreaterThan(0)
        }
      }
    })
  }

  it('preserves an optional battleTime from the BIN header in the saved player payload', () => {
    const base = decode(ids[0])
    expect(read(base).battleTime).toBeUndefined()
    const time = 1796983200
    const field = [0x18]
    let n = time
    for (; n > 127; n = Math.floor(n / 128)) field.push((n & 127) | 128)
    field.push(n)
    const bytes = new Uint8Array(base.length + field.length)
    bytes.set(base)
    bytes.set(field, base.length)
    const player = toPlayer(read(bytes), 0)
    expect(parsePlayers(JSON.stringify([player]), { snapshots: true })[0].battleTime).toBe(String(time))
  })

  it('keeps every combatant, not only the ten heroes', () => {
    const r = read(decode(ids[0]))
    expect(r.units.length).toBeGreaterThanOrEqual(10)
    for (const u of r.units) {
      expect(typeof u.hp).toBe('number')
      expect(typeof u.maxHp).toBe('number')
      expect(Array.isArray(u.effects)).toBe(true)
      expect(Array.isArray(u.skills)).toBe(true)
      expect(Array.isArray(u.soldierBeforeStart)).toBe(true)
    }
  })

  it('keeps the army figures and the buff breakdown of a side', () => {
    for (const id of ids) {
      const r = read(decode(id))
      for (const side of r.sides) {
        expect(Array.isArray(side.extraPowers)).toBe(true)
        expect(Array.isArray(side.powerTabMap)).toBe(true)
        expect(Array.isArray(side.soldierBeforeStart)).toBe(true)
        expect(Array.isArray(side.injuredRateBreakdown)).toBe(true)
        expect(Array.isArray(side.deadRateBreakdown)).toBe(true)
        expect(Array.isArray(side.dominatorTrain)).toBe(true)
        expect(Array.isArray(side.deco)).toBe(true)
        expect(Array.isArray(side.honorWall)).toBe(true)
        // The Overlord fights like any other unit, so it carries its own attributes and skills.
        if (side.gorilla) {
          expect(typeof side.gorilla.hp).toBe('number')
          expect(Array.isArray(side.gorilla.effects)).toBe(true)
          expect(Array.isArray(side.gorilla.skills)).toBe(true)
        }
      }
    }
  })

  it('reports how many actions the reader dropped', () => {
    for (const id of ids) {
      const r = read(decode(id))
      // The count has to travel with the report, or a truncated log looks complete.
      expect('droppedActions' in r).toBe(true)
      expect(typeof r.droppedActions).toBe('number')
      // No snapshot reaches the 20,000 cap, so a complete log reports nothing dropped.
      expect(r.droppedActions).toBe(0)
      expect(r.actions.length).toBeLessThan(20000)
    }
  })

  it('counts the actions past the 20,000 cap', () => {
    const base = decode(ids[0])
    const extra = 5
    // Field 2 of LwBattleDetail is actions; an empty entry is the smallest valid one.
    const actions = new Uint8Array((20000 + extra) * 2)
    for (let k = 0; k < 20000 + extra; k++) actions[k * 2] = 0x12
    const varint = v => {
      const out = []
      for (; v > 127; v = Math.floor(v / 128)) out.push((v & 127) | 128)
      out.push(v)
      return out
    }
    // Field 12 of LwBattleReport is detail, and a later one replaces the earlier.
    const detail = [0x62, ...varint(actions.length), ...actions]
    const bytes = new Uint8Array(base.length + detail.length)
    bytes.set(base)
    bytes.set(detail, base.length)
    const r = read(bytes)
    expect(r.actions).toHaveLength(20000)
    expect(r.droppedActions).toBe(extra)
  })

  it('rejects truncated input', () => {
    expect(() => read(new Uint8Array([1, 2, 3]))).toThrow()
  })
})
