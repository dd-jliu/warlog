import { describe, it, expect } from 'vitest'
import { weaponTile, weaponTier } from '../src/art.js'
import { icons } from '../src/dict/icons.js'

describe('weapon tile', () => {
  it('picks the tier from the weapon level', () => {
    expect([weaponTier(1), weaponTier(9)]).toEqual([1, 1])
    expect([weaponTier(10), weaponTier(19)]).toEqual([2, 2])
    expect([weaponTier(20), weaponTier(29)]).toEqual([3, 3])
    expect([weaponTier(30), weaponTier(45)]).toEqual([4, 4])
  })

  it('renders the level, the quality colour and five pips', () => {
    const html = weaponTile(50006, 20)
    expect(html).toContain('class="wtile q5"')
    expect(html).toContain('Lv.20')
    expect(html.match(/<i[ >]/g).length).toBe(5)
    expect(html).not.toContain('class=off')
  })

  it('falls back to the generic weapon icon while no hero is mapped', () => {
    expect(weaponTile(50006, 20)).toContain(icons.icon_hero_weapons)
  })
})
