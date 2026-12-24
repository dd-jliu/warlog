import { describe, it, expect } from 'vitest'
import { readFileSync, existsSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { read } from '../src/read.js'
import { backup } from '../src/backup.js'
import { parsePlayers, toPlayer, fillSquadFromReport } from '../src/players.js'
import { fillFromReport, fillWeaponStrengthen, lacksWeaponStrengthen, lacksSquadData } from '../src/squad-backfill.js'
import { init, playerCard } from '../src/player-card.js'
import { weaponBuffBadges, weaponBuffSlots, weaponBuffIcon } from '../src/art.js'
import { weaponBuffIcons } from '../src/dict/weaponbuffs.js'

const hero = (id, name, extra = {}) => ({ id, name, level: 175, star: 26, hp: 1000, weapon: 30, wp: 100, skills: [], gear: [], ...extra })
const player = heroes => ({
  reportId: '1447880387786606626', side: 0, name: 'Test', server: 123, power: 3200000, tech: 1000, science: [],
  chips: [], components: [], soldiers: 1000000, chip: 10, drone: 180, decor: 0, form: 0, heroes
})
const card = (p, mode) => playerCard({ state: init(p), index: 0, mode })
const badgeData = html => [...html.matchAll(/<span class="wbuff" data-slot="(\d+)" aria-label="[^"]*"><span class="wbuff-hex(?: has-icon)?">[\s\S]*?<\/span><b class="wbuff-lv">(\d+)<\/b><\/span>/g)]
  .map(m => ({ slot: Number(m[1]), lv: Number(m[2]) }))

const embeddedReport = () => read(new Uint8Array(gunzipSync(Buffer.from(backup['1447880387786606626'], 'base64'))))
const legacyFromReport = (report, side) => {
  const source = toPlayer(report, side)
  const legacy = structuredClone(source)
  delete legacy.weaponStrengTotalLv
  // Fields the old repair path would have recovered, but this backfill must leave alone.
  delete legacy.battleTime
  delete legacy.droneSkin
  if (legacy.gorilla) delete legacy.gorilla.train
  for (const h of legacy.heroes) {
    delete h.weaponStrengthen
    delete h.soldiers
    delete h.reportHp
  }
  return { source, legacy }
}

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

  it('rejects numeric strings, booleans and non-integers without throwing', () => {
    expect(weaponBuffSlots([
      { slot: '1', lv: 7 }, { slot: 1, lv: '7' }, { slot: 2, lv: '0x5' },
      { slot: 3, lv: true }, { slot: 1, lv: 3.5 }, { slot: 1.5, lv: 4 },
      { slot: '2', lv: 5 }, { slot: 2, lv: NaN }, { slot: 2, lv: Infinity },
      { slot: 1, lv: null }, { slot: 1, lv: undefined }, { slot: null, lv: 4 }
    ])).toEqual([])
    expect(weaponBuffSlots([{ slot: 3, lv: 12 }, { slot: 1, lv: 22 }]))
      .toEqual([{ slot: 1, lv: 22 }, { slot: 3, lv: 12 }])
    const p = player([
      hero(50016, 'Tesla', { weapon: 30, weaponStrengthen: [
        { slot: '1', lv: '7' }, { slot: 1, lv: '0x5' }, { slot: 2, lv: true },
        { slot: 3, lv: 3.5 }, { slot: '2', lv: 1 }
      ] }),
      hero(50006, 'Murphy'), hero(50008, 'Nimitz'), hero(50019, 'Carlie'), hero(50007, 'Williams')
    ])
    for (const mode of ['sim', 'squad']) {
      const html = card(p, mode)
      expect(html).not.toContain('wbuff')
      expect(html).not.toContain('NaN')
    }
  })
})

describe('unique weapon strengthen badges', () => {
  it('renders all three slots in order with their levels, only the glyph area and the number', () => {
    const html = weaponBuffBadges([{ slot: 3, lv: 12 }, { slot: 1, lv: 22 }, { slot: 2, lv: 20 }], 30)
    expect(badgeData(html)).toEqual([{ slot: 1, lv: 22 }, { slot: 2, lv: 20 }, { slot: 3, lv: 12 }])
    expect(html).toContain('class="wbuffs"')
    expect((html.match(/class="wbuff"/g) || []).length).toBe(3)
    // No visible text label, only the number.
    expect(html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()).toBe('22 20 12')
  })

  it('renders a single badge for a hero with only slot 1', () => {
    const html = weaponBuffBadges([{ slot: 1, lv: 7 }], 30)
    expect(badgeData(html)).toEqual([{ slot: 1, lv: 7 }])
    expect(html).toContain('data-slot="1"')
    expect(html).not.toContain('data-slot="2"')
    expect(html).not.toContain('data-slot="3"')
  })

  it('renders nothing for absent or legacy strengthen data and never throws', () => {
    for (const missing of [undefined, null, [], 'x', {}, [{ slot: 1, lv: 0 }]]) {
      expect(weaponBuffBadges(missing, 30)).toBe('')
      expect(weaponBuffBadges(missing)).toBe('')
    }
    const p = player([hero(50016, 'Tesla'), hero(50006, 'Murphy'), hero(50008, 'Nimitz'), hero(50019, 'Carlie'), hero(50007, 'Williams')])
    expect(card(p, 'sim')).not.toContain('wbuff')
    expect(card(p, 'squad')).not.toContain('wbuff')
  })

  it('renders no badges and no wrapper markup when the weapon level is absent, zero, negative or non-numeric', () => {
    for (const level of [undefined, null, 0, -1, '30', true, false, NaN, Infinity, {}]) {
      expect(weaponBuffBadges([{ slot: 1, lv: 9 }], level)).toBe('')
    }
    expect(weaponBuffBadges([{ slot: 1, lv: 9 }], 1)).toContain('class="wbuffs"')
    const p = player([
      hero(50016, 'Tesla', { weapon: undefined, weaponStrengthen: [{ slot: 1, lv: 22 }] }),
      hero(50006, 'Murphy', { weapon: '30', weaponStrengthen: [{ slot: 2, lv: 9 }] }),
      hero(50008, 'Nimitz', { weapon: -5, weaponStrengthen: [{ slot: 3, lv: 4 }] }),
      hero(50019, 'Carlie', { weapon: 0, weaponStrengthen: [{ slot: 1, lv: 4 }] }),
      hero(50007, 'Williams', { weapon: 10, weaponStrengthen: [{ slot: 1, lv: 3 }] })
    ])
    for (const mode of ['sim', 'squad']) {
      const html = card(p, mode)
      expect(badgeData(html)).toEqual([{ slot: 1, lv: 3 }])
      expect((html.match(/class="wbuffs"/g) || []).length).toBe(1)
      expect((html.match(/class="wstack"/g) || []).length).toBe(1)
    }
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
    expect(weaponBuffBadges([{ slot: 1, lv: 9 }], undefined)).toBe('')
    for (const mode of ['sim', 'squad']) {
      const html = card(p, mode)
      expect(badgeData(html)).toEqual([{ slot: 1, lv: 22 }])
      expect((html.match(/class="wbuff"/g) || []).length).toBe(1)
      expect((html.match(/class="wbuffs"/g) || []).length).toBe(1)
      expect(html).not.toContain('wbuff-glyph')
    }
  })

  it('registers all three badge bitmaps and renders one non-empty image per badge', () => {
    // All three slots are mapped to the shipped 64x64 WebP badges.
    expect(Object.keys(weaponBuffIcons).sort()).toEqual(['1', '2', '3'])
    const map = JSON.parse(readFileSync(resolve('tools/dict/weapon-buffs-map.json'), 'utf8'))
    expect(Object.keys(map).filter(k => !k.startsWith('_')).sort()).toEqual(['1', '2', '3'])
    for (const slot of [1, 2, 3]) {
      expect(weaponBuffIcon(slot)).toMatch(/^data:image\/webp;base64,[A-Za-z0-9+/]+=*$/)
    }
    expect(existsSync(resolve('assets/weapon-buffs'))).toBe(true)
    const assets = readdirSync(resolve('assets/weapon-buffs')).filter(f => /\.(webp|png|gif|jpg|jpeg)$/i.test(f)).sort()
    expect(assets).toEqual(['slot_1.webp', 'slot_2.webp', 'slot_3.webp'])
    for (const f of assets) expect(readFileSync(resolve('assets/weapon-buffs', f)).length).toBeGreaterThan(0)

    const html = weaponBuffBadges([{ slot: 1, lv: 22 }, { slot: 2, lv: 20 }, { slot: 3, lv: 12 }], 30)
    expect(badgeData(html)).toEqual([{ slot: 1, lv: 22 }, { slot: 2, lv: 20 }, { slot: 3, lv: 12 }])
    // One image per badge, each with a non-empty src; no empty src anywhere.
    expect((html.match(/<img class="wbuff-icon" alt="" src="[^"]+">/g) || []).length).toBe(3)
    expect((html.match(/<img/g) || []).length).toBe(3)
    for (const m of html.matchAll(/<img[^>]*\bsrc="([^"]*)"/g)) expect(m[1]).not.toBe('')
    expect(html).not.toContain('src=""')
    // The image is the whole badge and the number stays directly beneath it.
    expect((html.match(/<span class="wbuff-hex has-icon"><img class="wbuff-icon" alt="" src="[^"]+"><\/span><b class="wbuff-lv">\d+<\/b>/g) || []).length).toBe(3)
    expect(html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()).toBe('22 20 12')
  })

  it('keeps the CSS plate as the fallback and does not apply it when an icon is registered', () => {
    const page = readFileSync(resolve('src/page.html'), 'utf8')
    // Fallback: a slot without an icon still gets the CSS-drawn hexagon plate.
    expect(page).toMatch(/\.wbuff-hex\{[^}]*background:linear-gradient\([^)]*\)/)
    expect(page).toMatch(/\.wbuff-hex\{[^}]*clip-path:polygon\(50% 0/)
    // Registered icon: the CSS plate is switched off and the image itself fills the badge.
    expect(page).toMatch(/\.wbuff-hex\.has-icon\{[^}]*background:none[^}]*clip-path:none\}/)
    expect(page).toMatch(/\.wbuff-icon\{[^}]*height:18px/)
    expect(page).not.toMatch(/\.wbuff-icon\{[^}]*width:11px/)

    const saved = { ...weaponBuffIcons }
    for (const k of Object.keys(weaponBuffIcons)) delete weaponBuffIcons[k]
    try {
      expect(weaponBuffIcon(1)).toBe('')
      expect(weaponBuffIcon(2)).toBe('')
      expect(weaponBuffIcon(3)).toBe('')
      const html = weaponBuffBadges([{ slot: 1, lv: 22 }, { slot: 2, lv: 20 }, { slot: 3, lv: 12 }], 30)
      expect(badgeData(html)).toEqual([{ slot: 1, lv: 22 }, { slot: 2, lv: 20 }, { slot: 3, lv: 12 }])
      expect((html.match(/<span class="wbuff-hex"><\/span>/g) || []).length).toBe(3)
      expect(html).toContain('class="wbuff-hex"')
      expect(html).not.toContain('<img')
      expect(html).not.toContain('src=')
      expect(html).not.toContain('src=""')
    } finally {
      for (const k of Object.keys(weaponBuffIcons)) delete weaponBuffIcons[k]
      Object.assign(weaponBuffIcons, saved)
    }
  })

  it('uses a registered slot icon when one is wired in, and degrades per slot', () => {
    const saved = { ...weaponBuffIcons }
    for (const k of Object.keys(weaponBuffIcons)) delete weaponBuffIcons[k]
    weaponBuffIcons['1'] = 'data:image/webp;base64,AAAA'
    try {
      const html = weaponBuffBadges([{ slot: 1, lv: 22 }, { slot: 2, lv: 20 }], 30)
      expect(html).toContain('<img class="wbuff-icon" alt="" src="data:image/webp;base64,AAAA">')
      expect((html.match(/<img/g) || []).length).toBe(1)
      expect(badgeData(html)).toEqual([{ slot: 1, lv: 22 }, { slot: 2, lv: 20 }])
      expect(html).not.toContain('src=""')
    } finally {
      for (const k of Object.keys(weaponBuffIcons)) delete weaponBuffIcons[k]
      Object.assign(weaponBuffIcons, saved)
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
    const report = embeddedReport()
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

  it('fills the weapon fields and the legacy squad fields through the runtime entry point used by /squad and pickPlayer', async () => {
    const report = embeddedReport()
    const { source, legacy } = legacyFromReport(report, 1)
    // A legacy record is missing both the weapon fields and the legacy squad fields.
    expect(legacy.gorilla?.train).toBeUndefined()
    expect(legacy.battleTime).toBeUndefined()
    expect(legacy.droneSkin).toBeUndefined()
    expect(legacy.heroes.every(h => h.soldiers === undefined && h.reportHp === undefined)).toBe(true)
    expect(card(legacy, 'squad')).not.toContain('wbuff')
    const before = structuredClone(legacy)

    let calls = 0
    const ensureReport = async id => {
      calls++
      expect(id).toBe(legacy.reportId)
      return report
    }
    const filled = await fillFromReport(legacy, ensureReport)
    expect(calls).toBe(1)
    expect(filled).not.toBe(legacy)
    // The two weapon fields are filled exactly like the report side.
    expect(filled.heroes.map(h => h.weaponStrengthen)).toEqual(source.heroes.map(h => h.weaponStrengthen))
    expect(filled.weaponStrengTotalLv).toBe(source.weaponStrengTotalLv)
    // The legacy squad fields are recovered from the same report side.
    expect(filled.gorilla?.train).toEqual(source.gorilla.train)
    expect(filled.droneSkin).toBe(source.droneSkin)
    expect(filled.heroes.map(h => h.soldiers)).toEqual(source.heroes.map(h => h.soldiers))
    expect(filled.heroes.map(h => h.reportHp)).toEqual(source.heroes.map(h => h.reportHp))
    // This embedded report carries no battleTime, so the field stays absent.
    expect(source.battleTime).toBeUndefined()
    expect(filled.battleTime).toBeUndefined()
    // Nothing else changed: every other field keeps the value the record already had.
    const withoutBackfilledFields = p => {
      const { weaponStrengTotalLv, droneSkin, ...rest } = p
      const gorilla = rest.gorilla ? (({ train, ...g }) => g)(rest.gorilla) : rest.gorilla
      return {
        ...rest,
        ...(rest.gorilla ? { gorilla } : {}),
        heroes: rest.heroes.map(({ weaponStrengthen, soldiers, reportHp, ...h }) => h)
      }
    }
    expect(withoutBackfilledFields(filled)).toEqual(withoutBackfilledFields(before))
    expect(lacksSquadData(filled)).toBe(false)
    // The saved record now renders the report's badges on /squad.
    const expected = source.heroes.flatMap(h => h.weaponStrengthen)
      .filter(e => Number.isInteger(e.slot) && e.slot >= 1 && e.slot <= 3 && Number.isInteger(e.lv) && e.lv > 0).length
    expect(expected).toBeGreaterThan(0)
    expect(badgeData(card(filled, 'squad')).length).toBe(expected)

    // A second pass is a no-op and does no extra report lookup (the /squad trigger stops too).
    expect(lacksWeaponStrengthen(filled)).toBe(false)
    const again = await fillFromReport(filled, ensureReport)
    expect(again).toBe(filled)
    expect(calls).toBe(1)
  })

  it('leaves a record untouched when the report is missing, has no strengthen data, or fields already exist', async () => {
    const report = embeddedReport()
    const { source, legacy } = legacyFromReport(report, 1)

    // Report not on this device: no throw, record unchanged, no badges.
    let calls = 0
    const missing = await fillFromReport(legacy, async () => { calls++; throw Error('not on device') })
    expect(calls).toBe(1)
    expect(missing).toBe(legacy)
    expect(card(missing, 'squad')).not.toContain('wbuff')

    // Report without strengthen fields: nothing is filled.
    const bare = { id: legacy.reportId, sides: { [legacy.side]: { heroes: legacy.heroes.map(h => ({ id: h.id })) } } }
    expect(await fillFromReport(legacy, async () => bare)).toBe(legacy)

    // Existing values are never overwritten; only the missing hero and side field are filled.
    const partial = structuredClone(legacy)
    partial.weaponStrengTotalLv = 7
    partial.heroes[1].weaponStrengthen = [{ slot: 1, lv: 99 }]
    const merged = fillWeaponStrengthen(partial, report)
    expect(merged.weaponStrengTotalLv).toBe(7)
    expect(merged.heroes[1].weaponStrengthen).toEqual([{ slot: 1, lv: 99 }])
    expect(merged.heroes.map(h => h.weaponStrengthen)).toEqual([
      source.heroes[0].weaponStrengthen, [{ slot: 1, lv: 99 }], ...source.heroes.slice(2).map(h => h.weaponStrengthen)
    ])

    // A record with no missing fields never asks for the report at all (L4 trigger).
    let lookups = 0
    const complete = toPlayer(report, 1)
    const kept = await fillFromReport(complete, async () => { lookups++; return report })
    expect(kept).toBe(complete)
    expect(lookups).toBe(0)
    expect(lacksWeaponStrengthen(complete)).toBe(false)
    expect(lacksWeaponStrengthen({ heroes: 'x' })).toBe(false)
    expect(lacksWeaponStrengthen({ heroes: [{ id: 1 }] })).toBe(true)
  })

  it('draws the hexagon plate and outlined level in the page CSS without moving the weapon card', () => {
    const page = readFileSync(resolve('src/page.html'), 'utf8')
    expect(page).toMatch(/\.wbuffs\{[^}]*justify-content:center/)
    expect(page).toMatch(/\.wbuff-hex\{[^}]*clip-path:polygon\(50% 0/)
    expect(page).toMatch(/\.wbuff-lv\{[^}]*text-shadow:/)
    expect(page).toMatch(/\.wcard\{[^}]*width:58px;height:58px/)
  })
})
