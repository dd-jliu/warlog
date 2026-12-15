import { describe, it, expect } from 'vitest'
import { icons } from '../src/dict/icons.js'
import {
  drones,
  droneSkins,
  droneSpecialSkins,
  dronePacks,
  droneSkinsById,
  droneSkinAt,
  droneSkinFor,
  droneAppearanceAt,
  droneSkillAt
} from '../src/dict/drone.js'
import { drone, droneFace, droneIcon } from '../src/art.js'

describe('drone mapping', () => {
  it('has an icon for every level skin', () => {
    const missing = droneSkins.filter(s => s.icon && !icons[s.icon]).map(s => s.icon)
    expect(missing).toEqual([])
  })

  it('has an icon for the two special skins', () => {
    const missing = Object.values(droneSpecialSkins).map(s => s.icon).filter(icon => !icons[icon])
    expect(missing).toEqual([])
  })

  it('maps the skin ids a battle report carries', () => {
    expect(Object.keys(droneSkinsById).sort()).toEqual(['60000', '60001', '60002', '60101', '60102', '60103', '60104', '60105'])
    expect(droneSkinsById['60001'].zh).toBe('圣诞猎手')
    expect(droneSkinsById['60002'].zh).toBe('新春年兽')
    expect(droneSkinsById['60103'].zh).toBe('TD-4“幻影”')
  })

  it('wears the skin the report names, and the level skin without one', () => {
    expect(droneSkinFor(60002, 167).icon).toBe('icon_item_610134')
    expect(droneSkinFor(60001, 278).icon).toBe('icon_item_610125')
    expect(droneSkinFor(60103, 198).icon).toBe('FX_wurenji_pifu04')
    expect(droneSkinFor(undefined, 167).icon).toBe('FX_wurenji_pifu04')
    expect(droneSkinFor(60106, 167).icon).toBe('FX_wurenji_pifu04')
    expect(droneSkinFor(60002, 0).icon).toBe('icon_item_610134')
    expect(droneSkinFor(0, 0)).toBe(null)
  })

  it('picks the level skin by level', () => {
    expect([1, 49, 50, 99, 100, 149, 150, 199, 200, 249, 250, 278].map(l => droneSkinAt(l).icon)).toEqual([
      'FX_wurenji_pifu01', 'FX_wurenji_pifu01', 'FX_wurenji_pifu02', 'FX_wurenji_pifu02',
      'FX_wurenji_pifu03', 'FX_wurenji_pifu03', 'FX_wurenji_pifu04', 'FX_wurenji_pifu04',
      'FX_wurenji_pifu05', 'FX_wurenji_pifu05', 'FX_wurenji_pifu06', 'FX_wurenji_pifu06'
    ])
    expect(droneSkinAt(0)).toBe(null)
  })

  it('follows the appearance tiers of the level table', () => {
    expect([1, 9, 10, 19, 249, 250, 300].map(droneAppearanceAt)).toEqual([1201, 1201, 1202, 1202, 1225, 1226, 1226])
    expect(droneAppearanceAt(0)).toBe(0)
  })

  it('follows the skill tiers of the level table', () => {
    expect([1, 29, 30, 49, 50, 69, 70, 89, 90, 109, 110, 300].map(droneSkillAt)).toEqual([
      700100, 700100, 700101, 700101, 700102, 700102, 700103, 700103, 700104, 700104, 700105, 700105
    ])
    expect(droneSkillAt(0)).toBe(0)
  })

  it('names the drone the battle reports carry', () => {
    expect(drones['1000'].name).toBe('Tactical Drone')
    expect(drones['1000'].zh).toBe('战术无人机')
  })

  it('lists the drone download packs in table order', () => {
    expect(Object.keys(dronePacks)).toEqual(['301', '302', '303', '304', '305', '306', '307', '308'])
    expect(Object.values(dronePacks).map(p => p.packId)).toEqual([11000, 11001, 11002, 11003, 11004, 11005, 11006, 11007])
  })
})

describe('drone tiles', () => {
  it('draws the icon of the skin the level unlocks', () => {
    expect(droneFace(1)).toContain(icons.FX_wurenji_pifu01)
    expect(droneFace(278)).toContain(icons.FX_wurenji_pifu06)
    expect(droneFace(0)).toBe('')
    expect(droneIcon(278)).toContain(icons.FX_wurenji_pifu06)
  })

  it('draws the skin the report names', () => {
    expect(droneFace(167, 60002)).toContain(icons.icon_item_610134)
    expect(droneIcon(167, 60002)).toContain(icons.icon_item_610134)
    expect(droneFace(167, 60103)).toContain(icons.FX_wurenji_pifu04)
    expect(droneFace(167)).toContain(icons.FX_wurenji_pifu04)
  })

  it('names the skin next to the drone', () => {
    const html = drone({ drone: 167, droneSkin: 60002 }, null, '新春年兽')
    expect(html).toContain('新春年兽')
    expect(html).toContain(icons.icon_item_610134)
    expect(drone({ drone: 167, droneSkin: 60002 }, null)).not.toContain('新春年兽')
  })

  it('lays the drone out like the Gorilla: the icon first, the level next', () => {
    const html = drone({ drone: 278 }, null)
    expect(html).toContain('class="gor drone"')
    expect(html).toContain('Lv.278')
    expect(html.indexOf('drone-face')).toBeLessThan(html.indexOf('Lv.278'))
  })

  it('keeps the growth marker of the progress view on the level', () => {
    expect(drone({ drone: 10 }, key => '<button>' + key + '</button>')).toContain('<button>drone</button>')
    expect(drone({ drone: 10 })).not.toContain('<button>')
  })
})
