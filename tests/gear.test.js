import { describe, it, expect } from 'vitest'
import { gearName, gearRank, gearRankText, gearSlot, swapGear } from '../src/gear.js'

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

describe('gear swap', () => {
  const heroes = () => [
    { gear: [{ equipId: 410100, equipLv: 40, promote: 25 }, { equipId: 410200, equipLv: 40, promote: 24 }] },
    { gear: [{ equipId: 510100, equipLv: 40, promote: 25 }, { equipId: 410300, equipLv: 30, promote: 4 }] },
  ]

  it('reads the slot from the equipment id', () => {
    expect(gearSlot({ equipId: 410100 })).toBe(1)
    expect(gearSlot({ equipId: 510400 })).toBe(4)
  })

  it('swaps two weapons of the same slot and keeps the order', () => {
    const h = heroes()
    expect(swapGear(h, { k: 0, m: 0 }, { k: 1, m: 0 })).toBe('swapped')
    expect(h[0].gear.map(g => g.equipId)).toEqual([510100, 410200])
    expect(h[1].gear.map(g => g.equipId)).toEqual([410100, 410300])
  })

  it('refuses different slots and the same tile', () => {
    const h = heroes()
    expect(swapGear(h, { k: 0, m: 0 }, { k: 1, m: 1 })).toBe('type')
    expect(swapGear(h, { k: 0, m: 0 }, { k: 0, m: 0 })).toBe('same')
    expect(h[0].gear[0].equipId).toBe(410100)
  })
})
