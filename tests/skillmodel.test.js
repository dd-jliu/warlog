import { describe, it, expect } from 'vitest'
import { skillModel } from '../src/dict/skillmodel.js'
import { skillOf, skillIds, castIntervalMs, damageOverAttack, targetsEnemies, targetsAllies, buffsOf } from '../src/skillmodel.js'

describe('skill model', () => {
  it('covers the skills the sample pool casts', () => {
    expect(skillIds().length).toBeGreaterThan(100)
  })

  it('keeps a usable record for every skill', () => {
    for (const [id, s] of Object.entries(skillModel)) {
      expect(Number(id)).toBeGreaterThan(0)
      expect(s.casts).toBeGreaterThan(0)
      expect(s.heroes.length).toBeGreaterThan(0)
      expect(s.casters).toBeGreaterThan(0)
      expect(s.castsWithDamage).toBeLessThanOrEqual(s.casts)
      expect(s.hits).toBeGreaterThanOrEqual(s.critHits)
    }
  })

  it('describes an attacking skill', () => {
    expect(skillOf(502145)).toBeTruthy()
    expect(castIntervalMs(502145)).toBeGreaterThan(0)
    expect(targetsEnemies(502145)).toBe(true)
    expect(damageOverAttack(502145)).toBeGreaterThan(0)
  })

  it('describes a support skill that never damages', () => {
    expect(targetsAllies(502180)).toBe(true)
    expect(targetsEnemies(502180)).toBe(false)
    expect(damageOverAttack(502180)).toBeNull()
  })

  it('reads the buffs a skill applies', () => {
    const buffs = buffsOf(502155)
    expect(buffs.length).toBeGreaterThan(0)
    for (const b of buffs) expect(Number.isInteger(b.buffId)).toBe(true)
    // A buff that is only removed carries no effect, so at least one has to, not every one.
    const withEffects = buffs.filter(b => b.effects.length > 0)
    expect(withEffects.length).toBeGreaterThan(0)
    for (const b of withEffects) for (const e of b.effects) expect(Number.isInteger(e.effectId)).toBe(true)
  })

  it('knows nothing about a skill the pool never shows', () => {
    expect(skillOf(1)).toBeNull()
    expect(castIntervalMs(1)).toBeNull()
    expect(damageOverAttack(1)).toBeNull()
    expect(targetsEnemies(1)).toBe(false)
    expect(targetsAllies(1)).toBe(false)
    expect(buffsOf(1)).toEqual([])
  })
})
