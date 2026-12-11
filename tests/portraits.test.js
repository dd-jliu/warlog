import { describe, it, expect } from 'vitest'
import { face, portrait, gor } from '../src/art.js'
import { heroes } from '../src/dict/heroes.js'
import { portraits } from '../src/dict/portraits.js'
import { demo520 } from '../src/sample520.js'
import { demo445 } from '../src/sample445.js'

describe('hero portraits', () => {
  it('resolves a portrait for every hero in the bundled samples', () => {
    const missing = []
    for (const demo of [demo520, demo445]) {
      for (const side of demo.sides) for (const h of side.heroes) if (!face(h.id)) missing.push(h.id + ' ' + h.name)
    }
    expect(missing).toEqual([])
  })

  it('uses the asset name the hero dictionary carries', () => {
    expect(portrait(heroes[50006].icon)).toBe(portraits.hero_icon_Audie_Murphy)
    expect(face(50006)).toContain('<img class=face')
    expect(face('no-such-hero')).toBe('')
  })

  it('falls back to the base portrait for awaken and unique variants', () => {
    expect(portrait('hero_icon_Katyusha_awaken')).toBe(portraits.hero_icon_Katyusha)
  })

  it('renders gorilla skill icons by slot', () => {
    const side = { gorilla: { id: 1000000, name: 'Test', hp: 1, damage: 2, power: 3, skills: [
      { skillId: 800014, skillLv: 25, slot: 3 },
      { skillId: 800024, skillLv: 25, slot: 1 },
    ] } }
    const html = gor(side)
    expect(html).toContain(portraits.ljq_zhuzai_jineng_xingxing_01)
    expect(html).toContain(portraits.ljq_zhuzai_jineng_xingxing_03)
    expect(html.indexOf(portraits.ljq_zhuzai_jineng_xingxing_01)).toBeLessThan(html.indexOf(portraits.ljq_zhuzai_jineng_xingxing_03))
    expect(html).not.toContain('800024')
  })
})
