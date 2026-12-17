import { describe, it, expect } from 'vitest'
import { gunzipSync } from 'node:zlib'
import { read } from '../src/read.js'
import { backup } from '../src/backup.js'
import { effects } from '../src/dict/effects.js'
import { buffChart, buffName, buffPanel, buffRows, buffValue } from '../src/buffs.js'

const reports = () => Object.keys(backup).map(id =>
  read(new Uint8Array(gunzipSync(Buffer.from(backup[id], 'base64')))))

describe('effect dictionary', () => {
  it('names the buffs the battle mail shows', () => {
    expect(effects[75250].name).toBe('Boost Hero Defense')
    expect(effects[50060].name).toBe('Hero & Overlord HP')
  })

  it('covers every effect id in the embedded reports', () => {
    const missing = new Set()
    for (const r of reports()) {
      for (const side of r.sides) for (const b of side.buffs) if (!effects[b.id]) missing.add(b.id)
    }
    expect([...missing]).toEqual([])
  })
})

describe('buff values', () => {
  it('prints ratios as percentages and plain numbers with a sign', () => {
    expect(buffValue(75250, 0.08)).toBe('+8.00%')
    expect(buffValue(50060, 483974.78)).toBe('+483,975')
    expect(buffValue(50060, 0)).toBe('0')
    expect(buffValue(50069, 0.4)).toBe('0')
    expect(buffValue(75250, 0.00001)).toBe('0.00%')
    expect(buffValue(75250, undefined)).toBe('—')
  })

  it('falls back to the id when no label can be verified', () => {
    expect(buffName(999999)).toBe('#999999')
  })

  it.each([
    [75350, 'Truck Attack Boost', '货车攻击强化', 'LKW-Sturmverstärkung'],
    [75351, 'Truck Defense Boost', '货车防御强化', 'LKW-Sicherungsverstärkung'],
    [76151, 'Tank Hero Damage Reduction', '坦克英雄伤害减免', 'Schadensreduzierung für Panzerhelden'],
    [76152, 'Missile Hero Damage Reduction', '导弹英雄伤害减免', 'Schadensreduzierung für Raketenfahrzeughelden'],
    [76153, 'Aircraft Hero Damage Reduction', '飞机英雄伤害减免', 'Schadensreduzierung für Flugzeughelden'],
  ])('renders the verified research effect %i in both buff views', (id, en, zh, de) => {
    const sides = [
      { name: 'A', buffs: [{ id, val: 0.075, src: 'science' }] },
      { name: 'B', buffs: [{ id, val: 0.05, src: 'science' }] },
    ]
    expect(buffName(id)).toBe(en)
    for (const [lang, label] of [['en', en], ['zh', zh], ['de', de]]) {
      for (const html of [buffPanel({ sides: sides.slice(0, 1) }, lang),
        buffPanel({ sides }, lang), buffChart(sides, lang)]) {
        expect(html).toContain(label)
        expect(html).toContain('title="#' + id + '"')
        expect(html).toContain('+7.50%')
        expect(html).not.toContain('>#' + id + '<')
      }
    }
  })
})

describe('buff rows', () => {
  const sides = [
    { buffs: [{ id: 75250, val: 0.08, src: 'skin' }, { id: 50060, val: 1000, src: 'skin' }] },
    { buffs: [{ id: 75250, val: 0.03, src: 'skin' }] }
  ]

  it('adds the same effect up inside one source and keeps a missing side empty', () => {
    const rows = buffRows(sides)
    expect(rows).toHaveLength(2)
    expect(rows.find(r => r.id === 75250).sum).toEqual([0.08, 0.03])
    expect(rows.find(r => r.id === 50060).has).toEqual([true, false])
  })

  it('drops the extra entries the report repeats from otherEffects', () => {
    const repeated = [0, 1].map(() => ({ buffs: [{ id: 76150, val: 0.05, src: 'other' }, { id: 76150, val: 0.05, src: 'extra' }] }))
    expect(buffRows(repeated).map(r => r.src)).toEqual(['other'])
  })

  it('prints one side alone without a comparison', () => {
    const html = buffPanel({ sides: [{ name: 'J3ndou', ...sides[0] }] })
    expect(html).toContain('buffs n1')
    expect(html).toContain('+8.00%')
    expect(html).not.toContain('win')
  })
})
