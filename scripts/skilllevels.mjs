// Rebuilds src/dict/skilllevels.js, what a skill's level does to the damage it deals:
//   node scripts/skilllevels.mjs path/to/reports.csv
//
// The skill table declares a level curve for some skills, base + growth * (level - 1), but the
// action log does not follow it: fitted on the log and scored on the levels it was not fitted on,
// that curve predicts the measured damage far worse than predicting nothing at all. The level
// itself carries what signal there is, so the shape used here is the level alone,
// damage ~ (level / reference) ^ exponent.
//
// Each entry is [referenceLevel, exponent, lowLevel, highLevel]. The reference level is the
// hit-weighted median skill level the skill's ratio in src/dict/skillmodel.js was measured at,
// taken over exactly the hits that script measures: a non-critical hit of a cast that declares its
// targets, by a caster that carries an attack. A skill therefore keeps that ratio at its reference
// level. The exponent is fitted in log space over the per-level medians and shrunk toward 0, the
// no-level answer, by the weight of the evidence. It is never negative: a level that lowered the
// damage a skill deals is not a thing the game does, and a fit that says so is fitting something
// else. A skill is kept only when its fit beats the no-level answer on the levels it was not
// fitted on, and a level outside the range the log shows is held at the edge of that range, so
// nothing is extrapolated.
//
// Regenerate this whenever src/dict/skillmodel.js is regenerated: the reference level is the level
// the ratios in that file were measured at.
import { readFileSync, writeFileSync } from 'node:fs'
import { skillModel } from '../src/dict/skillmodel.js'

const path = process.argv[2]
if (!path) { console.error('usage: node scripts/skilllevels.mjs <reports.csv>'); process.exit(1) }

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

const num = v => (typeof v === 'number' && Number.isFinite(v) ? v : 0)
const median = list => {
  if (!list.length) return null
  const sorted = [...list].sort((a, b) => a - b)
  return sorted[Math.min(sorted.length - 1, Math.floor(0.5 * sorted.length))]
}
// The attack a hit is measured against, as scripts/skillmodel.mjs measures it.
const ATTACK = 50015
// src/drone-unit.js reads the same pair: 50082 is before the panel's bonus round, 50099 after it.
const DRONE_ATTACK_BASE = 50082
const DRONE_ATTACK_FINAL = 50099
// The engine's switch, so a corpus pass can be re-run with the bonus included.
const DRONE_FINAL = process.env.WARLOG_DRONE_FINAL_ATTACK === '1' || process.argv.includes('--drone-final-attack')
const effectOf = (unit, id) => {
  const e = (unit.effects || []).find(x => (x.effectId ?? x.id) === id)
  return e ? num(e.value ?? e.val) : 0
}
const hitAttackOf = unit => (unit?.unitType === 2
  ? (DRONE_FINAL ? effectOf(unit, DRONE_ATTACK_FINAL) || effectOf(unit, DRONE_ATTACK_BASE)
    : effectOf(unit, DRONE_ATTACK_BASE) || effectOf(unit, DRONE_ATTACK_FINAL))
  : unit?.unitType === 1 ? effectOf(unit, ATTACK) : 0)

const rows = parseCsv(readFileSync(path, 'utf8'))
const reports = rows.slice(1).map(r => { try { return JSON.parse(r[2]) } catch { return null } }).filter(Boolean)
if (!reports.length) { console.error('no reports in ' + path); process.exit(1) }

// skill -> level -> the ratios measured at that level
const seen = new Map()
for (const report of reports) {
  const units = new Map((report.units || []).map(u => [u.index, u]))
  const levelOf = new Map()
  for (const u of report.units || []) for (const s of u.skills || []) levelOf.set(u.index + '|' + s.skillId, num(s.skillLv))
  // One cast is one action id: phase 1 declares the targets, the later phases resolve the hits.
  const casts = new Map()
  for (const a of report.actions || []) {
    if (a.skillId == null) continue
    let c = casts.get(a.id)
    if (!c) casts.set(a.id, c = { casterIndex: a.casterIndex, skillId: a.skillId, declare: false, resolve: [] })
    if (a.phase === 1) c.declare = true
    else c.resolve.push(a)
  }
  for (const c of casts.values()) {
    if (!c.declare) continue
    const caster = units.get(c.casterIndex)
    const attack = hitAttackOf(caster)
    if (!(attack > 0)) continue
    const level = levelOf.get(c.casterIndex + '|' + c.skillId)
    if (!level) continue
    for (const a of c.resolve) for (const t of a.targets || []) {
      if (!(t.damage > 0) || t.crit) continue
      const g = seen.get(c.skillId) || (seen.set(c.skillId, new Map()).get(c.skillId))
      const list = g.get(level) || (g.set(level, []).get(level))
      list.push(t.damage / attack)
    }
  }
}

// How far a thin skill is pulled back toward the no-level answer.
const PRIOR_HITS = 50
// A level below this many hits says nothing on its own.
const MIN_HITS = 5
// Weighted least squares of log(median ratio) on log(level), shrunk toward no effect and never
// negative.
function fit(points) {
  let sw = 0, sx = 0, sy = 0, sxx = 0, sxy = 0
  for (const p of points) { sw += p.w; sx += p.w * p.x; sy += p.w * p.y; sxx += p.w * p.x * p.x; sxy += p.w * p.x * p.y }
  if (!(sw > 0)) return null
  const den = sw * sxx - sx * sx
  if (!(Math.abs(den) > 1e-12)) return null
  const slope = (sw * sxy - sx * sy) / den
  const k = Math.max(0, (sw * slope) / (sw + PRIOR_HITS))
  return { a: (sy - k * sx) / sw, k }
}
function fitFlat(points) {
  let sw = 0, sy = 0
  for (const p of points) { sw += p.w; sy += p.w * p.y }
  return sw > 0 ? { a: sy / sw, k: 0 } : null
}
// How far the fit and the no-level answer each miss on the levels they were not fitted on.
function heldOut(points) {
  let eFit = 0, eFlat = 0, w = 0
  for (let i = 0; i < points.length; i++) {
    const held = points[i]
    const rest = points.filter((_, j) => j !== i)
    const f = fit(rest)
    const flat = fitFlat(rest)
    if (!f || !flat) continue
    eFit += held.w * Math.abs(held.y - (f.a + f.k * held.x))
    eFlat += held.w * Math.abs(held.y - flat.a)
    w += held.w
  }
  return w > 0 ? { eFit, eFlat, w } : null
}

const out = {}
const kept = { eFit: 0, eFlat: 0, w: 0 }
let tested = 0, keptCount = 0, dropped = 0, negative = 0
console.log('skill    lvls  hits  exponent  held-out fit  held-out flat  verdict')
for (const id of Object.keys(skillModel).map(Number).sort((a, b) => a - b)) {
  const levels = seen.get(id)
  if (!levels) continue
  const all = []
  for (const [level, list] of levels) for (let i = 0; i < list.length; i++) all.push(level)
  if (!all.length) continue
  const points = []
  for (const [level, list] of levels) {
    if (list.length < MIN_HITS || !(level > 0)) continue
    const m = median(list)
    if (!(m > 0)) continue
    points.push({ level, x: Math.log(level), y: Math.log(m), w: list.length })
  }
  if (points.length < 3) continue
  tested++
  const reference = median(all)
  const full = fit(points)
  const held = heldOut(points)
  const line = (k, verdict) => console.log(
    String(id).padEnd(8) + String(points.length).padStart(4) + String(held ? held.w : 0).padStart(6)
    + '  ' + (k == null ? 'n/a' : k.toFixed(4)).padStart(8)
    + '  ' + (held ? (held.eFit / held.w).toFixed(3) : 'n/a').padStart(12)
    + '  ' + (held ? (held.eFlat / held.w).toFixed(3) : 'n/a').padStart(13)
    + '  ' + verdict)
  if (!full || !held) { dropped++; line(null, 'dropped, too thin'); continue }
  if (!(full.k > 0)) { dropped++; negative++; line(full.k, 'dropped, no positive effect'); continue }
  if (!(held.eFit < held.eFlat)) { dropped++; line(full.k, 'dropped, no level is better'); continue }
  const low = Math.min(...points.map(p => p.level))
  const high = Math.max(...points.map(p => p.level))
  out[id] = [reference, Number(full.k.toFixed(4)), low, high]
  keptCount++
  kept.eFit += held.eFit; kept.eFlat += held.eFlat; kept.w += held.w
  line(full.k, 'kept')
}

const header = [
  '// Generated by scripts/skilllevels.mjs from ' + reports.length + ' reports. Do not edit by hand.',
  '// Each entry is [referenceLevel, exponent, lowLevel, highLevel]: the damage a skill deals moves',
  '// as (level / referenceLevel) ^ exponent, a level outside lowLevel..highLevel is held at the edge',
  '// of that range, and a skill keeps the ratio src/dict/skillmodel.js measured at its reference',
  '// level. A skill that is not listed does not move with its level.',
  'export const skillLevels = ' + JSON.stringify(out),
  ''
].join('\n')
writeFileSync(new URL('../src/dict/skilllevels.js', import.meta.url), header)

console.log('reports ' + reports.length + ' | skills with enough levels ' + tested + ' | kept ' + keptCount + ' | dropped ' + dropped + ' (of which a negative exponent ' + negative + ')')
if (kept.w > 0) console.log('held-out error over the kept skills: fit x' + Math.exp(kept.eFit / kept.w).toFixed(3) + ' against no level x' + Math.exp(kept.eFlat / kept.w).toFixed(3))
console.log('wrote src/dict/skilllevels.js')
