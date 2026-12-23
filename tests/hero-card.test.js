import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { heroStars, starRow, weaponTier, weaponIcon, weaponCard, portrait, face, paths } from '../src/art.js'
import { weapons } from '../src/dict/weapons.js'
import { icons } from '../src/dict/icons.js'
import { portraits } from '../src/dict/portraits.js'
import { init, playerCard } from '../src/player-card.js'

const hero = (id, name, extra = {}) => ({ id, name, level: 175, star: 26, hp: 1000, weapon: 30, wp: 100, skills: [], gear: [], ...extra })
const player = {
  reportId: '1447880387786606626', side: 0, name: 'Test', server: 123, power: 3200000, tech: 1000, science: [],
  chips: [], components: [], soldiers: 1000000, chip: 10, drone: 180, decor: 0, form: 0,
  heroes: [
    hero(50016, 'Tesla', { level: 175, star: 26, weapon: 30 }),
    hero(50006, 'Murphy', { level: 100, star: 5, weapon: 0 }),
    hero(40006, 'Scarlett', { level: 80, star: 11, weapon: 8 }),
    hero(50019, 'Carlie', { level: 60, star: 1, weapon: 1 }),
    hero(50007, 'Williams', { level: 90, star: 16, weapon: 10 }),
  ],
  gorilla: { id: 1000000, name: 'Mooncake', hp: 12449978, power: 6529838, rankLv: 43, skills: [], train: { bond: { level: 40, grade: 10, tier: 4 }, jointAttack: 250, defenseSupport: 250, survivalTraining: 219 } }
}

// A tiny read-only tag scanner for the rendered card markup: it records nesting and the
// source offsets of every element, enough to assert where the level and the star row sit
// without shipping a DOM dependency or matching brittle whole-string literals.
const VOID_TAGS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr', 'path'])
function parseNodes(html) {
  const root = { tag: '#root', classes: [], start: 0, end: html.length, parent: null, children: [] }
  const stack = [root]
  const re = /<(\/?)([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^"'>])*)>/g
  let m
  while ((m = re.exec(html))) {
    const [raw, closing, rawTag, attrs] = m
    const tag = rawTag.toLowerCase()
    if (closing) {
      for (let i = stack.length - 1; i > 0; i--) {
        if (stack[i].tag !== tag) continue
        stack[i].end = m.index + raw.length
        stack.length = i
        break
      }
      continue
    }
    const cls = attrs.match(/\bclass\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/)
    const parent = stack[stack.length - 1]
    const node = { tag, classes: ((cls && (cls[1] || cls[2] || cls[3])) || '').split(/\s+/).filter(Boolean), start: m.index, end: null, parent, children: [] }
    parent.children.push(node)
    if (/\/\s*$/.test(attrs) || VOID_TAGS.has(tag)) node.end = m.index + raw.length
    else stack.push(node)
  }
  return root
}
function findByClass(node, cls, out = []) {
  for (const child of node.children) {
    if (child.classes.includes(cls)) out.push(child)
    findByClass(child, cls, out)
  }
  return out
}
const isDescendant = (node, ancestor) => {
  for (let p = node.parent; p; p = p.parent) if (p === ancestor) return true
  return false
}
// The rules of the inline <style> block as { selector, body } pairs.
function styleRules(html) {
  const style = (html.match(/<style[^>]*>([\s\S]*?)<\/style>/) || [])[1] || ''
  const rules = []
  const re = /([^{}]+)\{([^{}]*)\}/g
  let m
  while ((m = re.exec(style))) rules.push({ selector: m[1].trim(), body: m[2] })
  return rules
}
const selectorParts = selector => selector.split(',').map(s => s.trim()).filter(Boolean)
const classSelector = cls => new RegExp('(^|[\\s>+~])\\.' + cls + '\\b')

describe('hero stars', () => {
  it('maps rank to 0-5 stars with floor((rank-1)/5)', () => {
    expect([1, 6, 11, 16, 21, 26].map(heroStars)).toEqual([0, 1, 2, 3, 4, 5])
    for (const rank of [1, 2, 3, 4, 5]) expect(heroStars(rank)).toBe(0)
    for (const rank of [6, 7, 8, 9, 10]) expect(heroStars(rank)).toBe(1)
    for (const rank of [11, 12, 13, 14, 15]) expect(heroStars(rank)).toBe(2)
    for (const rank of [16, 17, 18, 19, 20]) expect(heroStars(rank)).toBe(3)
    for (const rank of [21, 22, 23, 24, 25]) expect(heroStars(rank)).toBe(4)
    for (const rank of [26, 27, 28, 29, 30]) expect(heroStars(rank)).toBe(5)
  })

  it('clamps out-of-range and missing ranks to 0..5', () => {
    for (const rank of [0, -1, -99, undefined, null, NaN, 'x']) expect(heroStars(rank)).toBe(0)
    for (const rank of [31, 99, 1000]) expect(heroStars(rank)).toBe(5)
  })

  it('draws exactly the star count as gold SVG stars', () => {
    const empty = starRow(1)
    expect(empty).toContain('data-stars="0"')
    expect(empty).not.toContain('<svg')
    for (const rank of [1, 6, 11, 16, 21, 26]) {
      const n = heroStars(rank)
      const html = starRow(rank)
      expect(html).toContain('data-stars="' + n + '"')
      expect((html.match(/<svg class="hstar"/g) || []).length).toBe(n)
      if (n) expect(html).toContain(paths.star)
    }
    expect(starRow(undefined)).toContain('data-stars="0"')
  })
})

describe('unique weapon icons', () => {
  it('picks the tier from the weapon level', () => {
    for (const level of [0, undefined, null, -3, 'x']) expect(weaponTier(level)).toBe(-1)
    for (const level of [1, 9]) expect(weaponTier(level)).toBe(0)
    for (const level of [10, 19]) expect(weaponTier(level)).toBe(1)
    for (const level of [20, 29]) expect(weaponTier(level)).toBe(2)
    for (const level of [30, 99]) expect(weaponTier(level)).toBe(3)
  })

  it('inlines the four tiers of all 15 mapped heroes from the confirmed map', () => {
    const map = JSON.parse(readFileSync(resolve('tools/dict/weapons-map.json'), 'utf8'))
    const ids = Object.keys(map).filter(k => !k.startsWith('_'))
    expect(ids.sort()).toEqual(['50006', '50007', '50008', '50009', '50010', '50013', '50014', '50015', '50016', '50017', '50018', '50019', '50020', '50021', '50022'])
    for (const id of ids) {
      expect(weapons[id]).toHaveLength(4)
      expect(new Set(weapons[id]).size).toBe(4)
      map[id].forEach((cell, tier) => {
        const file = 'assets/weapons/cell_' + String(cell).padStart(2, '0') + '.webp'
        const expected = 'data:image/webp;base64,' + readFileSync(resolve(file)).toString('base64')
        expect(weapons[id][tier]).toBe(expected)
      })
    }
  })

  it('switches icon at weapon level 10, 20 and 30, also for descending icon names', () => {
    expect(weaponIcon(50016, 0)).toBe('')
    expect(weaponIcon(50016, 1)).toBe(weapons['50016'][0])
    expect(weaponIcon(50016, 9)).toBe(weapons['50016'][0])
    expect(weaponIcon(50016, 10)).toBe(weapons['50016'][1])
    expect(weaponIcon(50016, 19)).toBe(weapons['50016'][1])
    expect(weaponIcon(50016, 20)).toBe(weapons['50016'][2])
    expect(weaponIcon(50016, 29)).toBe(weapons['50016'][2])
    expect(weaponIcon(50016, 30)).toBe(weapons['50016'][3])
    // Carlie's Lua rows go 04, 03, 02, 01 as the level rises; the tier order follows the level.
    expect(weaponIcon(50019, 1)).toBe(weapons['50019'][0])
    expect(weaponIcon(50019, 30)).toBe(weapons['50019'][3])
    expect(weapons['50019'][0]).not.toBe(weapons['50019'][3])
    expect(weaponIcon(40006, 20)).toBe('')
    expect(weaponIcon('no-such-hero', 20)).toBe('')
  })
})

describe('weapon card', () => {
  it('shows the weapon image, level and hero portrait overlay', () => {
    const html = weaponCard(50016, 20)
    expect(html).toContain('class="wcard"')
    expect(html).toContain(weapons['50016'][2])
    expect(html).toContain('class="wimg"')
    expect(html).toContain('<span class="wlv" translate="no">Lv.20</span>')
    expect(html).toContain('class="whero"')
    expect(html).toContain(portraits.hero_icon_Tesla)
    expect(html).not.toContain('class=badge')
  })

  it('uses the maxed portrait and the tier-4 icon at level 30', () => {
    const html = weaponCard(50016, 30)
    expect(html).toContain(weapons['50016'][3])
    expect(html).toContain(portraits.hero_icon_Tesla_zw)
    expect(html).toContain('Lv.30')
  })

  it('renders no card when the hero has no weapon, and never a broken image', () => {
    for (const level of [0, undefined, null, -1]) expect(weaponCard(50016, level)).toBe('')
    // Unmapped hero: the generic weapon icon stands in for the missing mapping.
    const fallback = weaponCard(40006, 8)
    expect(fallback).toContain(icons.icon_hero_weapons)
    expect(fallback).toContain('Lv.8')
    expect(fallback).toContain(portraits.hero_icon_MissHot)
    expect(fallback).not.toContain('src=""')
    // Mapped hero id the dictionary does not know: generic icon, no avatar overlay, no broken src.
    const unknown = weaponCard(999999, 20)
    expect(unknown).toContain(icons.icon_hero_weapons)
    expect(unknown).toContain('Lv.20')
    expect(unknown).not.toContain('class="whero"')
    expect(unknown).not.toContain('src=""')
  })

  it('keeps a placeholder instead of an empty image when even the generic icon is absent', () => {
    const saved = icons.icon_hero_weapons
    delete icons.icon_hero_weapons
    try {
      const html = weaponCard(40006, 8)
      expect(html).toContain('class="wimg wnone"')
      expect(html).not.toContain('<img class="wimg"')
      expect(html).not.toContain('src=""')
      expect(html).toContain('Lv.8')
    } finally {
      icons.icon_hero_weapons = saved
    }
  })
})

describe('portrait fallback for prefixed unique and awaken names', () => {
  it('resolves the last path segment after stripping the variant suffix, case-insensitively', () => {
    expect(portrait('Nimitz_Unique/hero_icon_Nimitz_zw')).toBe(portraits.hero_icon_Nimitz)
    expect(portrait('McGregor_Unique/hero_icon_Ewan_McGregor_ur')).toBe(portraits.hero_icon_Ewan_McGregor)
    expect(portrait('Tesla_Awaken/hero_icon_Tesla_awaken')).toBe(portraits.hero_icon_Tesla)
    expect(portrait('DVA_Awaken/hero_icon_DVA_awaken')).toBe(portraits.hero_icon_dva)
    expect(portrait('no_such/hero_icon_nope_zw')).toBe('')
  })

  it('renders a maxed weapon portrait instead of an empty face', () => {
    expect(face(50008, 30)).toContain(portraits.hero_icon_Nimitz)
    expect(face(50008, 30)).toContain('<img class=face')
  })
})

describe('hero card and weapon card on both pages', () => {
  const pages = mode => playerCard({ state: init(player), index: 0, mode })

  it('draws the square hero card with the level inside and stars below in sim and squad', () => {
    for (const mode of ['sim', 'squad']) {
      const html = pages(mode)
      expect((html.match(/class="hcard"/g) || []).length).toBe(5)
      expect(html).toContain('<span class="hlv" translate="no">Lv.175</span>')
      expect(html).toContain('<span class="hlv" translate="no">Lv.100</span>')
      // rank 26 -> 5 stars, 5 -> 0, 11 -> 2, 1 -> 0, 16 -> 3
      expect(html).toContain('data-stars="5"')
      expect(html).toContain('data-stars="3"')
      expect(html).toContain('data-stars="2"')
      expect(html).toContain('data-stars="0"')
      expect((html.match(/<svg class="hstar"/g) || []).length).toBe(5 + 0 + 2 + 0 + 3)
      expect(html).toContain('<small>前1</small>')
      expect(html).not.toContain('前1 · Lv.')
    }
  })

  it('adds a weapon card for each hero with a weapon and hides it at weapon level 0', () => {
    for (const mode of ['sim', 'squad']) {
      const html = pages(mode)
      expect((html.match(/class="wcard"/g) || []).length).toBe(4)
      expect(html).toContain('Lv.30')
      expect(html).toContain('Lv.8')
      expect(html).toContain('Lv.1')
      expect(html).toContain('Lv.10')
      expect(html).toContain(weapons['50016'][3])
      expect(html).toContain(weapons['50019'][0])
      expect(html).toContain(weapons['50007'][1])
      expect(html).toContain(icons.icon_hero_weapons)
      expect(html).not.toContain('src=""')
    }
  })

  it('shows the converted 0-5 stars in the squad table and keeps it off the simulator card', () => {
    const squad = pages('squad')
    expect(squad).toContain('英雄数据')
    expect(squad).toContain('<div>5 ★')
    expect(squad).toContain('<div>0 ★')
    expect(squad).toContain('<div>2 ★')
    expect(squad).not.toContain('26 ★')
    expect(pages('sim')).not.toContain('英雄数据')
  })
  it('keeps the level inside the portrait face and the star row after the face in sim and squad', () => {
    for (const mode of ['sim', 'squad']) {
      const html = pages(mode)
      const tree = parseNodes(html)
      const cards = findByClass(tree, 'hcard')
      expect(cards).toHaveLength(5)
      const levels = []
      for (const card of cards) {
        const faces = findByClass(card, 'hface')
        const stars = findByClass(card, 'hstars')
        const lvs = findByClass(card, 'hlv')
        expect(faces).toHaveLength(1)
        expect(stars).toHaveLength(1)
        expect(lvs).toHaveLength(1)
        const [faceEl] = faces, [starsEl] = stars, [lvEl] = lvs
        // Lv. must be a descendant of the portrait face so it overlays the lower-left corner.
        expect(isDescendant(lvEl, faceEl)).toBe(true)
        expect(lvEl.start).toBeGreaterThan(faceEl.start)
        expect(lvEl.end).toBeLessThanOrEqual(faceEl.end)
        // The star row must be a card child outside the face, after the face closes in document order.
        expect(isDescendant(starsEl, faceEl)).toBe(false)
        expect(isDescendant(starsEl, card)).toBe(true)
        expect(starsEl.start).toBeGreaterThanOrEqual(faceEl.end)
        expect(html.slice(lvEl.start, lvEl.end).replace(/<[^>]*>/g, '')).toMatch(/^Lv\.\d+$/)
        levels.push(html.slice(lvEl.start, lvEl.end).replace(/<[^>]*>/g, ''))
      }
      expect(levels).toEqual(['Lv.175', 'Lv.100', 'Lv.80', 'Lv.60', 'Lv.90'])
    }
  })

  it('keeps the level positioned inside the face and keeps the star row out of the face in CSS', () => {
    const page = readFileSync(resolve('src/page.html'), 'utf8')
    const rules = styleRules(page)
    const withClass = cls => rules.filter(r => selectorParts(r.selector).some(sel => classSelector(cls).test(sel)))
    const lvRules = withClass('hlv')
    expect(lvRules.length).toBeGreaterThan(0)
    const lvCss = lvRules.map(r => r.body).join(';')
    expect(lvCss).toMatch(/position\s*:\s*absolute/)
    expect(lvCss).toMatch(/(?:^|;)\s*left\s*:/)
    expect(lvCss).toMatch(/(?:^|;)\s*bottom\s*:/)
    const starRules = withClass('hstars')
    expect(starRules.length).toBeGreaterThan(0)
    for (const rule of starRules) {
      expect(rule.body).not.toMatch(/position\s*:\s*absolute/)
      for (const sel of selectorParts(rule.selector)) expect(sel).not.toMatch(/\.hface\b/)
    }
    // No rule may relocate or hide the star row inside the face.
    for (const rule of rules) {
      const joined = selectorParts(rule.selector).join(', ')
      expect(joined).not.toMatch(/\.hface\b.*\.hstars\b|\.hstars\b.*\.hface\b/)
    }
    for (const rule of withClass('hface')) expect(rule.body).not.toMatch(/hstars/)
  })
})

