import { describe, it, expect } from 'vitest'
import { gunzipSync } from 'node:zlib'
import { read } from '../src/read.js'
import { backup } from '../src/backup.js'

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

  it('rejects truncated input', () => {
    expect(() => read(new Uint8Array([1, 2, 3]))).toThrow()
  })
})
