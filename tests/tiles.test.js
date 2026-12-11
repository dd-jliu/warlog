import { describe, it, expect } from 'vitest'
import { face, gearStars, gearTile, gearTiles, heroSkillSlots, skillTile, skillTiles, starStyle, weaponMaxed } from '../src/art.js'
import { icons } from '../src/dict/icons.js'
import { portraits } from '../src/dict/portraits.js'
import { skillIcons } from '../src/dict/skillicons.js'
import { skills as skillTable } from '../src/dict/skills.js'
import { weaponFaces } from '../src/dict/weaponfaces.js'

describe('unique weapon', () => {
  it('swaps the portrait once the weapon reaches level 30', () => {
    expect(weaponMaxed(29)).toBe(false)
    expect(weaponMaxed(30)).toBe(true)
    expect(face(50016, 29)).toContain(portraits.hero_icon_Tesla)
    expect(face(50016, 30)).toContain(portraits.hero_icon_Tesla_zw)
  })

  it('keeps the normal portrait when the maxed asset is not in the pack', () => {
    expect(weaponFaces[50013]).toBe('McGregor_Unique/hero_icon_Ewan_McGregor_ur')
    expect(face(50013, 30)).toContain(portraits.hero_icon_Ewan_McGregor)
  })
})

describe('weapon tiles', () => {
  const slots = html => html.match(/<i(?: class=off)?>/g) || []
  const filled = html => (html.match(/<i>/g) || []).length

  it('shows the icon and the star row only', () => {
    const html = gearTile({ equipId: 410100, equipLv: 40, promote: 25 })
    expect(html).toContain('class="gtile q5"')
    expect(html).toContain(icons.icon_410100)
    expect(html).not.toContain('Lv.')
    expect(html).not.toContain('class=pips')
  })

  it('always draws five slots and fills one per star', () => {
    expect(gearStars(25)).toBe(5)
    expect(gearStars(24)).toBe(4)
    expect(gearStars(14)).toBe(2)
    expect(gearStars(4)).toBe(0)
    expect(gearStars(undefined)).toBe(0)
    for (const [promote, stars] of [[25, 5], [24, 4], [14, 2], [4, 0], [999, 5]]) {
      const html = gearTile({ equipId: 410100, equipLv: 40, promote })
      expect(slots(html).length).toBe(5)
      expect(filled(html)).toBe(stars)
    }
  })

  it('inlines both star sprites once as CSS variables', () => {
    const css = starStyle()
    expect(css).toContain(icons.Common_icon_stars)
    expect(css).toContain(icons.cfm_xinshou_xingxing_1)
  })

  it('renders one tile per slot', () => {
    const html = gearTiles([{ equipId: 410100, equipLv: 1, promote: 0 }, { equipId: 410200, equipLv: 2, promote: 5 }])
    expect(html.match(/class="gtile /g).length).toBe(2)
  })
})

describe('hero skills', () => {
  const list = [
    { skillId: 502245, skillLv: 36, slot: 1 },
    { skillId: 502255, skillLv: 36, slot: 2 },
    { skillId: 502265, skillLv: 36, slot: 3 },
    { skillId: 502230, skillLv: 1, slot: 4 },
    { skillId: 502280, skillLv: 1, slot: 5 },
    { skillId: 502290, skillLv: 1, slot: 7 },
  ]

  it('keeps the four slots the game shows, in order', () => {
    expect(heroSkillSlots(list).map(v => v.slot)).toEqual([1, 2, 3, 4])
    expect(heroSkillSlots([...list].reverse()).map(v => v.slot)).toEqual([1, 2, 3, 4])
  })

  it('renders the icon and the level only', () => {
    const [, , iconId] = skillTable[502245]
    const html = skillTile({ skillId: 502245, skillLv: 36, slot: 1 })
    expect(html).toContain(skillIcons[iconId])
    expect(html).toContain('<em>Lv.36</em>')
    expect(html).not.toContain('class=pips')
    expect(html).not.toMatch(/<i[ >]/)
  })

  it('falls back to a blank tile for an unknown skill', () => {
    const html = skillTile({ skillId: 99999999, skillLv: 3, slot: 1 })
    expect(html).toContain('class=noimg')
    expect(html).toContain('Lv.3')
  })

  it('renders four tiles for a full hero', () => {
    expect(skillTiles(list).match(/<span class=stile>/g).length).toBe(4)
  })
})
