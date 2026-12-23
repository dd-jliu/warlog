import { describe, it, expect } from 'vitest'
import { readFileSync, existsSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { read } from '../src/read.js'
import { backup } from '../src/backup.js'
import { parsePlayers, toPlayer, fillSquadFromReport } from '../src/players.js'
import { init, playerCard } from '../src/player-card.js'
import { weaponBuffBadges, weaponBuffSlots, weaponBuffIcon } from '../src/art.js'
import { weaponBuffIcons } from '../src/dict/weaponbuffs.js'

const hero = (id, name, extra = {}) => ({ id, name, level: 175, star: 26, hp: 1000, weapon: 30, wp: 100, skills: [], gear: [], ...extra })
const player = heroes => ({
  reportId: '1447880387786606626', side: 0, name: 'Test', server: 123, power: 3200000, tech: 1000, science: [],
  chips: [], components: [], soldiers: 1000000, chip: 10, drone: 180, decor: 0, form: 0, heroes
})
const card = (p, mode) => playerCard({ state: init(p), index: 0, mode })
const badgeData = html => [...html.matchAll(/<span class="wbuff" data-slot="(\d+)" aria-label="[^"]*"><span class="wbuff-hex">[\s\S]*?<\/span><b class="wbuff-lv">(\d+)<\/b><\/span>/g)]
  .map(m => ({ slot: Number(m[1]), lv: Number(m[2]) }))

describe('unique weapon strengthen badge slots', () => {
  it('keeps only slots 1-3 with a positive level, sorted ascending and one per slot', () => {
    expect(weaponBuffSlots([{ slot: 3, lv: 12 }, { slot: 1, lv: 22 }, { slot: 2, lv: 20 }]))
      .toEqual([{ slot: 1, lv: 22 }, { slot: 2, lv: 20 }, { slot: 3, lv: 12 }])
    expect(weaponBuffSlots([
      { slot: 1, lv: 0 }, { slot: 2, lv: -5 }, { slot: 4, lv: 9 }, { slot: 0, lv: 9 },
      { slot: 1, lv: 22 }, { slot: 1, lv: 99 }, { slot: 'x', lv: 5 }, null, { slot: 3, lv: 12 }
    ])).toEqual([{ slot: 1, lv: 22 }, { slot: 3, lv: 12 }])
    for (const missing of [undefined, null, [], 'x', 5, {}]) expect(weaponBuffSlots(missing)).toEqual([])
  })
})

describe('unique weapon strengthen badges', () => {
  it('renders all three slots in order with their levels, only the glyph area and the number', () => {
    const html = weaponBuffBadges([{ slot: 3, lv: 12 }, { slot: 1, lv: 22 }, { slot: 2, lv: 20 }])
    expect(badgeData(html)).toEqual([{ slot: 1, lv: 22 }, { slot: 2, lv: 20 }, { slot: 3, lv: 12 }])
    expect(html).toContain('class="wbuffs"')
    expect((html.match(/class="wbuff"/g) || []).length).toBe(3)
    // No visible text label, only the number.
    expect(html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()).toBe('22 20 12')
  })

  it('renders a single badge for a hero with only slot 1', () => {
    const html = weaponBuffBadges([{ slot: 1, lv: 7 }])
    expect(badgeData(html)).toEqual([{ slot: 1, lv: 7 }])
    expect(html).toContain('data-slot="1"')
    expect(html).not.toContain('data-slot="2"')
    expect(html).not.toContain('data-slot="3"')
  })

  it('renders nothing for absent or legacy strengthen data and never throws', () => {
    for (const missing of [undefined, null, [], 'x', {}, [{ slot: 1, lv: 0 }]]) {
      expect(weaponBuffBadges(missing)).toBe('')
      expect(weaponBuffBadges(missing, 30)).toBe('')
    }
    const p = player([hero(50016, 'Tesla'), hero(50006, 'Murphy'), hero(50008, 'Nimitz'), hero(50019, 'Carlie'), hero(50007, 'Williams')])
    expect(card(p, 'sim')).not.toContain('wbuff')
    expect(card(p, 'squad')).not.toContain('wbuff')
  })

  it('renders no badges and no empty markup for a hero without a unique weapon', () => {
    const p = player([
      hero(50016, 'Tesla', { weapon: 30, weaponStrengthen: [{ slot: 1, lv: 22 }] }),
      hero(50006, 'Murphy', { weapon: 0, weaponStrengthen: [{ slot: 1, lv: 9 }, { slot: 2, lv: 9 }] }),
      hero(40006, 'Scarlett', { weapon: 0 }),
      hero(50019, 'Carlie', { weapon: 0, weaponStrengthen: [{ slot: 3, lv: 4 }] }),
      hero(50007, 'Williams', { weapon: 0 })
    ])
    expect(weaponBuffBadges([{ slot: 1, lv: 9 }], 0)).toBe('')
    expect(weaponBuffBadges([{ slot: 1, lv: 9 }], undefined)).toBe(weaponBuffBadges([{ slot: 1, lv: 9 }]))
    for (const mode of ['sim', 'squad']) {
      const html = card(p, mode)
      expect(badgeData(html)).toEqual([{ slot: 1, lv: 22 }])
      expect((html.match(/class="wbuff"/g) || []).length).toBe(1)
      expect((html.match(/class="wbuffs"/g) || []).length).toBe(1)
      expect(html).not.toContain('wbuff-glyph')
    }
  })

  it('keeps the number and emits no image when a slot has no registered icon', () => {
    // This commit ships no badge bitmaps: the registry and the map are empty.
    expect(weaponBuffIcons).toEqual({})
    const map = JSON.parse(readFileSync(resolve('tools/dict/weapon-buffs-map.json'), 'utf8'))
    expect(Object.keys(map).filter(k => !k.startsWith('_'))).toEqual([])
    const assets = existsSync(resolve('assets/weapon-buffs'))
      ? readdirSync(resolve('assets/weapon-buffs')).filter(f => /\.(webp|png|gif|jpg|jpeg)$/i.test(f))
      : []
    expect(assets).toEqual([])
    expect(weaponBuffIcon(1)).toBe('')

    const html = weaponBuffBadges([{ slot: 1, lv: 22 }, { slot: 2, lv: 20 }, { slot: 3, lv: 12 }])
    expect(badgeData(html)).toEqual([{ slot: 1, lv: 22 }, { slot: 2, lv: 20 }, { slot: 3, lv: 12 }])
    expect(html).toContain('class="wbuff-hex"')
    expect(html).not.toContain('<img')
    expect(html).not.toContain('src=')
    expect(html).not.toContain('src=""')
  })

  it('uses a registered slot icon when one is wired in, and degrades per slot', () => {
    const saved = weaponBuffIcons['1']
    weaponBuffIcons['1'] = 'data:image/webp;base64,AAAA'
    try {
      const html = weaponBuffBadges([{ slot: 1, lv: 22 }, { slot: 2, lv: 20 }])
      expect(html).toContain('<img class="wbuff-icon" alt="" src="data:image/webp;base64,AAAA">')
      expect((html.match(/<img/g) || []).length).toBe(1)
      expect(badgeData(html)).toEqual([{ slot: 1, lv: 22 }, { slot: 2, lv: 20 }])
      expect(html).not.toContain('src=""')
    } finally {
      if (saved === undefined) delete weaponBuffIcons['1']
      else weaponBuffIcons['1'] = saved
    }
  })

  it('shows the badges on both the simulation page and the squad page', () => {
    const p = player([
      hero(50016, 'Tesla', { weapon: 30, weaponStrengthen: [{ slot: 1, lv: 22 }, { slot: 2, lv: 20 }, { slot: 3, lv: 12 }] }),
      hero(50008, 'Nimitz', { weapon: 20, weaponStrengthen: [{ slot: 1, lv: 1 }] }),
      hero(50006, 'Murphy', { weapon: 0, weaponStrengthen: [] }),
      hero(50019, 'Carlie', { weapon: 10, weaponStrengthen: [] }),
      hero(50007, 'Williams', { weapon: 10 })
    ])
    for (const mode of ['sim', 'squad']) {
      const html = card(p, mode)
      expect(badgeData(html)).toEqual([
        { slot: 1, lv: 22 }, { slot: 2, lv: 20 }, { slot: 3, lv: 12 }, { slot: 1, lv: 1 }
      ])
      expect((html.match(/class="wbuffs"/g) || []).length).toBe(2)
      // The badge row sits after the weapon card inside the same stack.
      expect((html.match(/class="wstack"/g) || []).length).toBe(2)
    }
  })

  it('backfills a legacy squad record from its report so /squad gets the strengthen data', () => {
    const report = read(new Uint8Array(gunzipSync(Buffer.from(backup['1447880387786606626'], 'base64'))))
    const source = toPlayer(report, 1)
    const legacy = structuredClone(source)
    delete legacy.weaponStrengTotalLv
    for (const h of legacy.heroes) delete h.weaponStrengthen
    // A legacy snapshot round-trips without inventing the absent field.
    const loaded = parsePlayers(JSON.stringify({ v: 1, players: [legacy] }), { snapshots: true })[0]
    expect(loaded.heroes.every(h => h.weaponStrengthen === undefined)).toBe(true)
    // /squad renders nothing for it before the repair.
    expect(card(loaded, 'squad')).not.toContain('wbuff')
    // fillSquadFromReport (restore and squad repair path) brings the hero strengthens back.
    const filled = fillSquadFromReport(loaded, source)
    expect(filled.heroes.map(h => h.weaponStrengthen)).toEqual(source.heroes.map(h => h.weaponStrengthen))
    expect(filled.weaponStrengTotalLv).toBe(source.weaponStrengTotalLv)
    const expected = source.heroes.flatMap(h => h.weaponStrengthen)
      .filter(e => e.slot >= 1 && e.slot <= 3 && e.lv > 0).length
    expect(expected).toBeGreaterThan(0)
    for (const mode of ['sim', 'squad']) {
      const html = card(filled, mode)
      const badges = badgeData(html)
      expect(badges.length).toBe(expected)
      expect(html).not.toContain('src=""')
    }
    // Entries a saved record already carries are not overwritten.
    const edited = structuredClone(source)
    edited.heroes[1].weaponStrengthen = [{ slot: 1, lv: 99 }]
    expect(fillSquadFromReport(edited, source).heroes[1].weaponStrengthen).toEqual([{ slot: 1, lv: 99 }])
  })

  it('draws the hexagon plate and outlined level in the page CSS without moving the weapon card', () => {
    const page = readFileSync(resolve('src/page.html'), 'utf8')
    expect(page).toMatch(/\.wbuffs\{[^}]*justify-content:center/)
    expect(page).toMatch(/\.wbuff-hex\{[^}]*clip-path:polygon\(50% 0/)
    expect(page).toMatch(/\.wbuff-lv\{[^}]*text-shadow:/)
    expect(page).toMatch(/\.wcard\{[^}]*width:58px;height:58px/)
  })
})
