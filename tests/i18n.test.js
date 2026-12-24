import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { init, playerCard } from '../src/player-card.js'

// The page translates by replacing the Chinese phrases it knows, so every Chinese string the
// card writes has to be in the phrase table. This test keeps that true.
const known = new Map()
for (const block of readFileSync(resolve('src/lang.js'), 'utf8').matchAll(/`([^`]*)`/g)) {
  for (const line of block[1].split('\n')) {
    if (!line.includes('|')) continue
    const parts = line.split('|')
    if (parts.length >= 3 && !known.has(parts[0])) known.set(parts[0], parts.slice(1))
  }
}

const hero = (id, name, extra = {}) => ({ id, name, level: 50, star: 5, hp: 1000, weapon: 20, wp: 100, skills: [], gear: [], ...extra })
const player = {
  reportId: '1447880387786606626', side: 0, name: 'Test', server: 123, power: 3200000, tech: 1000, science: [],
  chips: [], components: [], soldiers: 1000000, chip: 10, drone: 180, decor: 0, form: 0,
  heroes: [hero(1, 'A', { weaponStrengthen: [{ slot: 1, lv: 22 }, { slot: 2, lv: 20 }, { slot: 3, lv: 12 }] }), hero(2, 'B'), hero(3, 'C'), hero(4, 'D'), hero(5, 'E')],
  gorilla: { id: 1000000, name: 'Mooncake', hp: 12449978, power: 6529838, rankLv: 43, skills: [], train: { bond: { level: 40, grade: 10, tier: 4 }, jointAttack: 250, defenseSupport: 250, survivalTraining: 219 } }
}

const chinese = html => [...new Set(html.replace(/<[^>]*>/g, '\n').split('\n').map(t => t.trim()).filter(t => /[\u4e00-\u9fff]/.test(t)))]

describe('the language of the player card', () => {
  it('writes no Chinese the phrase table does not know', () => {
    const stale = { ...player, gorilla: { ...player.gorilla, train: undefined } }
    const pages = ['sim', 'analysis', 'squad'].flatMap(mode => [
      playerCard({ state: init(player), index: 0, mode, library: [] }),
      playerCard({ state: init(stale), index: 0, mode, library: [] })
    ])
    const missing = chinese(pages.join('\n')).filter(text => ![...known.keys()].some(key => text.includes(key)))
    expect(missing).toEqual([])
  })

  it('knows the note that asks for the report again', () => {
    const note = '这份存档没有主宰训练数据，重新导入战报可以补齐。'
    expect(known.get(note)).toBeTruthy()
    expect(known.get(note)[0]).not.toBe(note)
    expect(known.get(note)[1]).not.toBe(note)
  })

  it('names the Gorilla section in every language', () => {
    expect(known.get('Gorilla · 无人机与辅助单位')).toEqual(['Gorilla & drone', 'Gorilla und Drohne'])
  })

  it('names the weapon strengthen badges in every language', () => {
    const page = playerCard({ state: init(player), index: 0, mode: 'sim' })
    for (const [label, en, de] of [
      ['专武攻击强化', 'Exclusive weapon attack boost', 'Spezialwaffen-Angriffsverstärkung'],
      ['专武生命强化', 'Exclusive weapon HP boost', 'Spezialwaffen-LP-Verstärkung'],
      ['专武防御强化', 'Exclusive weapon defense boost', 'Spezialwaffen-Verteidigungsverstärkung']
    ]) {
      expect(page).toContain(`aria-label="${label} `)
      expect(known.get(label)).toEqual([en, de])
    }
  })
})