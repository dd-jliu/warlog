import { describe, it, expect } from 'vitest'
import { components } from '../src/dict/components.js'
import { icons } from '../src/dict/icons.js'
import { componentPercent, componentTile, componentTiles } from '../src/art.js'
import { droneComponents } from '../src/read.js'

describe('drone components', () => {
  it('covers six slots with twelve levels each', () => {
    const slots = new Set(), levels = new Set()
    for (const v of Object.values(components)) {
      slots.add(v.slot)
      levels.add(v.level)
      expect(v.name).toBeTruthy()
      expect(v.zh).toBeTruthy()
      expect(v.de).toBeTruthy()
    }
    expect(Object.keys(components).length).toBe(72)
    expect([...slots].sort()).toEqual([1, 2, 3, 4, 5, 6])
    expect([...levels].sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
  })

  it('ships an icon for every component', () => {
    const missing = Object.values(components).map(v => v.icon).filter(i => !icons[i])
    expect(missing).toEqual([])
  })

  it('decodes the report ids into slot order', () => {
    expect(droneComponents({ equipId: [1309, 1109, 1609], exp: [3, 1, 2] })).toEqual([
      { id: 1109, slot: 1, level: 9, exp: 1 },
      { id: 1309, slot: 3, level: 9, exp: 3 },
      { id: 1609, slot: 6, level: 9, exp: 2 },
    ])
    expect(droneComponents({})).toEqual([])
  })

  it('renders the icon and the level', () => {
    const html = componentTile({ id: 1109, level: 9 }, 'Radar')
    expect(html).toContain('class="gtile q6"')
    expect(html).toContain(icons.item_uav_equip_1108)
    expect(html).toContain('<em>Lv.9</em>')
    expect(html).toContain('title="Radar · Lv.9"')
    expect(html).not.toContain('class=pct')
    expect(componentTiles([{ id: 1109, level: 9 }, { id: 1609, level: 9 }]).match(/class="gtile /g).length).toBe(2)
  })

  it('turns the experience into a percentage of the next level', () => {
    expect(componentPercent({ id: 1109, level: 9, exp: 9155 })).toBe(70)
    expect(componentPercent({ id: 1109, level: 9, exp: 0 })).toBe(0)
    expect(componentPercent({ id: 1109, level: 9, exp: 13122 })).toBe(100)
    expect(componentPercent({ id: 1109, level: 9, exp: 99999 })).toBe(100)
    const html = componentTile({ id: 1109, level: 9, exp: 9155 }, 'Radar')
    expect(html).toContain('<b class=pct>70%</b>')
    expect(html).toContain('title="Radar · Lv.9 · 70%"')
  })

  it('has no percentage without an experience bar', () => {
    expect(componentPercent({ id: 1105, level: 5, exp: 100 })).toBe(null)
    expect(componentPercent({ id: 1112, level: 12, exp: 0 })).toBe(null)
    expect(componentPercent({ id: 1109, level: 9 })).toBe(null)
    expect(componentTile({ id: 1105, level: 5, exp: 100 }, 'Radar')).not.toContain('class=pct')
  })
})
