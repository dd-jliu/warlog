import { describe, it, expect } from 'vitest'
import { icons } from '../src/dict/icons.js'
import { equipment } from '../src/dict/equipment.js'
import { chips } from '../src/dict/chips.js'
import { science } from '../src/dict/science.js'

describe('icon assets', () => {
  it('covers every drone chip and research branch icon', () => {
    const missing = []
    for (const [id, v] of Object.entries(chips)) if (v.icon && !icons[v.icon]) missing.push('chip ' + id + ' ' + v.icon)
    for (const [id, v] of Object.entries(science)) if (v.icon && !icons[v.icon]) missing.push('science ' + id + ' ' + v.icon)
    expect(missing).toEqual([])
  })

  it('covers the equipment icons the extracted asset pack ships', () => {
    const missing = Object.values(equipment).map(v => v.icon).filter(i => i && !icons[i]).sort()
    // icon_530100..icon_530400 are not in the asset pack
    expect(missing).toEqual(['icon_530100', 'icon_530200', 'icon_530300', 'icon_530400'])
  })
})
