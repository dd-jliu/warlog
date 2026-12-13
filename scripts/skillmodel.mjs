// Rebuilds src/dict/skillmodel.js, the skill table v4 simulates from, out of an export of the
// sample pool:
//   node scripts/skillmodel.mjs path/to/reports.csv
// The export is the CSV the reports table gives (id,version,payload,created_at). Every report is
// already in the shape src/read.js produces, so the table only describes what the action log shows.
import { readFileSync, writeFileSync } from 'node:fs'
import { sideOfIndex } from '../src/analyze.js'

const path = process.argv[2]
if (!path) { console.error('usage: node scripts/skillmodel.mjs <reports.csv>'); process.exit(1) }

// RFC 4180: a quoted field may hold commas, quotes and newlines.
function parseCsv(text) {
  const rows = []
  let row = [], field = '', i = 0, quoted = false
  while (i < text.length) {
    const c = text[i]
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i += 2; continue }
        quoted = false; i++; continue
      }
      field += c; i++; continue
    }
    if (c === '"') { quoted = true; i++; continue }
    if (c === ',') { row.push(field); field = ''; i++; continue }
    if (c === '\n') { row.push(field); rows.push(row); row = []; field = ''; i++; continue }
    if (c === '\r') { i++; continue }
    field += c; i++
  }
  if (field.length || row.length) { row.push(field); rows.push(row) }
  return rows
}

// The attack a hit is measured against: effect 50015, the unit's final attack in the report.
const ATTACK = 50015

const quantile = (list, p) => {
  if (!list.length) return null
  const sorted = [...list].sort((x, y) => x - y)
  return sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))]
}
const round = (value, digits) => (Number.isFinite(value) ? Number(value.toFixed(digits)) : null)
const bump = (map, key) => map.set(key, (map.get(key) || 0) + 1)
const histogram = map => Object.fromEntries([...map].sort((a, b) => String(a[0]).localeCompare(String(b[0]))))

const effectOf = (unit, id) => {
  const e = (unit.effects || []).find(x => (x.effectId ?? x.id) === id)
  return e ? (e.value ?? e.val ?? 0) : 0
}
const roleOf = unit => (unit?.unitType === 2 ? 'drone' : unit?.unitType === 4 ? 'gorilla' : unit?.unitType === 1 ? 'hero' : 'other')

// Where a declared target sits: null when it is on the caster's own side, otherwise the enemy
// formation slot 1-5 or the role of the unit that is not a hero.
const enemySlot = (casterSide, index, unit) => {
  const side = sideOfIndex(index)
  if (side < 0) return 'summon'
  if (side === casterSide) return null
  const role = roleOf(unit)
  if (role !== 'hero') return role
  return casterSide === 0 ? index - 5 : index
}

const rows = parseCsv(readFileSync(path, 'utf8'))
const reports = rows.slice(1).map(r => { try { return JSON.parse(r[2]) } catch { return null } }).filter(Boolean)
if (!reports.length) { console.error('no reports in ' + path); process.exit(1) }

const skills = new Map()
const get = id => {
  let s = skills.get(id)
  if (!s) {
    skills.set(id, s = {
      heroes: new Set(), casters: new Set(), casts: 0, castsWithDamage: 0, hits: 0, critHits: 0,
      gaps: [], zeroGaps: 0, enemyTargets: new Map(), allyTargets: new Map(), enemySlots: new Map(),
      ratios: [], buffs: new Map(), last: new Map()
    })
  }
  return s
}

let skipped = 0
for (const report of reports) {
  const units = new Map((report.units || []).map(u => [u.index, u]))
  // One cast is one action id: phase 1 declares the targets, the later phases resolve the hits.
  const casts = new Map()
  for (const a of report.actions || []) {
    if (a.skillId == null) continue
    let c = casts.get(a.id)
    if (!c) casts.set(a.id, c = { casterIndex: a.casterIndex, skillId: a.skillId, time: a.time, declare: null, resolve: [] })
    if (a.phase === 1) c.declare = a
    else c.resolve.push(a)
  }
  for (const c of casts.values()) {
    if (!c.declare) continue
    const caster = units.get(c.casterIndex)
    const casterSide = sideOfIndex(c.casterIndex)
    if (!caster || casterSide < 0) { skipped++; continue }
    const s = get(c.skillId)
    const who = report.id + ':' + c.casterIndex
    s.casts++
    s.heroes.add(caster.heroId)
    s.casters.add(who)
    const last = s.last.get(who)
    if (last != null && c.time != null) {
      const gap = c.time - last
      s.gaps.push(gap)
      if (gap === 0) s.zeroGaps++
    }
    if (c.time != null) s.last.set(who, c.time)

    let enemies = 0, allies = 0
    for (const t of c.declare.targets || []) {
      const slot = enemySlot(casterSide, t.index, units.get(t.index))
      if (slot == null) { allies++; continue }
      enemies++
      bump(s.enemySlots, slot)
    }
    bump(s.enemyTargets, enemies)
    bump(s.allyTargets, allies)

    const attack = effectOf(caster, ATTACK)
    let damaged = false
    for (const t of c.resolve.flatMap(a => a.targets || [])) {
      if (t.damage > 0) {
        damaged = true
        s.hits++
        if (t.crit) s.critHits++
        else if (attack > 0) s.ratios.push(t.damage / attack)
      }
      for (const b of t.buffChanges || []) {
        let entry = s.buffs.get(b.buffId)
        if (!entry) s.buffs.set(b.buffId, entry = { n: 0, removes: 0, durations: [], effects: new Map() })
        entry.n++
        if (b.remove) entry.removes++
        // The reader hands an int64 over as a string, so a duration is converted before it is measured.
        if (b.buffDuration != null) entry.durations.push(Number(b.buffDuration))
        for (const ch of b.effectChanges || []) {
          const id = ch.effectId ?? ch.id
          let value = entry.effects.get(id)
          if (!value) entry.effects.set(id, value = { n: 0, values: [] })
          value.n++
          value.values.push(ch.value ?? ch.val ?? 0)
        }
      }
    }
    if (damaged) s.castsWithDamage++
  }
}

const table = {}
for (const [id, s] of [...skills].sort((a, b) => b[1].casts - a[1].casts)) {
  table[id] = {
    heroes: [...s.heroes].sort((a, b) => a - b),
    casts: s.casts,
    casters: s.casters.size,
    castsWithDamage: s.castsWithDamage,
    intervalMs: round(quantile(s.gaps, 0.5), 0),
    zeroGapShare: s.gaps.length ? round(s.zeroGaps / s.gaps.length, 3) : null,
    hits: s.hits,
    critHits: s.critHits,
    enemyTargets: histogram(s.enemyTargets),
    allyTargets: histogram(s.allyTargets),
    enemySlots: histogram(s.enemySlots),
    damageOverAttack: {
      n: s.ratios.length,
      p25: round(quantile(s.ratios, 0.25), 4),
      median: round(quantile(s.ratios, 0.5), 4),
      p75: round(quantile(s.ratios, 0.75), 4)
    },
    buffs: Object.fromEntries([...s.buffs].sort((a, b) => a[0] - b[0]).map(([buffId, e]) => [buffId, {
      n: e.n,
      removes: e.removes,
      durationMs: round(quantile(e.durations, 0.5), 0),
      effects: Object.fromEntries([...e.effects].sort((a, b) => a[0] - b[0]).map(([effectId, v]) => [effectId, { n: v.n, value: round(quantile(v.values, 0.5), 4) }]))
    }]))
  }
}

const header = [
  '// Generated by scripts/skillmodel.mjs from ' + reports.length + ' reports. Do not edit by hand.',
  '// What the action log shows for each skill: how often it is cast, who it targets, how much a',
  '// non-critical hit deals per point of attack, and which buffs it applies.',
  'export const skillModel = ' + JSON.stringify(table),
  ''
].join('\n')
writeFileSync(new URL('../src/dict/skillmodel.js', import.meta.url), header)

console.log('reports', reports.length, '| skills', Object.keys(table).length, '| casts', Object.values(table).reduce((n, s) => n + s.casts, 0), '| casts skipped', skipped)
console.log('wrote src/dict/skillmodel.js')
