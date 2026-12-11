import { describe, it, expect } from 'vitest'
import { gunzipSync } from 'node:zlib'
import { heroes } from '../src/dict/heroes.js'
import { legacyHeroes } from '../src/dict/legacy.js'
import { equipment } from '../src/dict/equipment.js'
import { chips } from '../src/dict/chips.js'
import { skills } from '../src/dict/skills.js'
import { skillIcons } from '../src/dict/skillicons.js'
import { read } from '../src/read.js'
import { backup } from '../src/backup.js'

const reports = () => Object.keys(backup).map(id =>
  read(new Uint8Array(gunzipSync(Buffer.from(backup[id], 'base64')))))

describe('hero dictionary', () => {
  it('maps the ids the hand-written table got wrong', () => {
    expect(heroes[50019].name).toBe('Carlie')
    expect(heroes[50020].name).toBe('Morrison')
  })

  it('carries the localized names from the game locale', () => {
    expect(heroes[50006].name).toBe('Murphy')
    expect(heroes[50006].zh).toBeTruthy()
    expect(heroes[50006].de).toBeTruthy()
  })

  it('covers every hero in the embedded reports', () => {
    const missing = new Set()
    for (const r of reports()) {
      for (const side of r.sides) {
        for (const hero of side.heroes) {
          if (!heroes[hero.id] && !legacyHeroes[hero.id]) missing.add(hero.id)
        }
      }
    }
    expect([...missing]).toEqual([])
  })
})

describe('equipment dictionary', () => {
  it('names every gear id in the embedded reports', () => {
    const ids = new Set()
    for (const r of reports()) {
      for (const side of r.sides) for (const hero of side.heroes) for (const g of hero.gear) ids.add(g.equipId)
    }
    expect([...ids].filter(id => !equipment[id] || !equipment[id].name)).toEqual([])
  })
})

describe('hero skill icons', () => {
  it('has an icon for every skill the embedded reports show', () => {
    const missing = new Set()
    for (const r of reports()) {
      for (const side of r.sides) {
        for (const hero of side.heroes) {
          for (const v of hero.skills || []) {
            if (v.slot < 1 || v.slot > 4) continue
            const sprite = skills[v.skillId]?.[2]
            if (!sprite || !skillIcons[sprite]) missing.add(v.skillId)
          }
        }
      }
    }
    expect([...missing]).toEqual([])
  })
})

describe('chip dictionary', () => {
  it('has an icon for every chip id in the embedded reports', () => {
    const ids = new Set()
    for (const r of reports()) {
      for (const side of r.sides) for (const c of side.chips || []) ids.add(c.cfgId)
    }
    expect([...ids].filter(id => !chips[id] || !chips[id].icon)).toEqual([])
  })
})
