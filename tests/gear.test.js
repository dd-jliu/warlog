import { describe, it, expect } from 'vitest'
import { gearName, gearRank, gearRankText } from '../src/gear.js'

describe('gear', () => {
  it('decodes the promotion code into stars and tier', () => {
    expect(gearRank(24)).toEqual({ stars: 4, tier: 4 })
    expect(gearRank(25)).toEqual({ stars: 5, tier: 0 })
    expect(gearRank(14)).toEqual({ stars: 2, tier: 4 })
    expect(gearRank(4)).toEqual({ stars: 0, tier: 4 })
    expect(gearRank(undefined)).toEqual({ stars: 0, tier: 0 })
  })

  it('renders the rank', () => {
    expect(gearRankText(24)).toBe('4 星 4 阶')
    expect(gearRankText(25)).toBe('5 星')
  })

  it('names equipment and falls back to the id', () => {
    expect(gearName(410100)).toBeTruthy()
    expect(gearName(410100)).not.toBe('#410100')
    expect(gearName(999999)).toBe('#999999')
  })
})
