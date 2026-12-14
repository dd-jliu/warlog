// Rebuilds src/dict/castinterval.js, the interval a skill repeats on:
//   node scripts/castinterval.mjs path/to/reports.csv path/to/lw_hero_skill.json
//
// The interval comes from the skill table, not from the action log. The log mixes in everything
// the engine does not model - attack speed above all - so the same skill shows a different gap
// from one report to the next. The one case where the log wins is a skill whose interval is the
// same in every report: there the log is measuring the interval itself, and the table field
// means something else (a skill whose table says 10000 but that is cast every 9090 ms in every
// report, for one).
//
// The table dump the dictionary pipeline writes carries its keys as plain names; an older dump
// wraps them, so both shapes are read here.
import { readFileSync, writeFileSync } from 'node:fs'
import { skillModel } from '../src/dict/skillmodel.js'

const [csvPath, tablePath] = process.argv.slice(2)
if (!csvPath || !tablePath) { console.error('usage: node scripts/castinterval.mjs <reports.csv> <lw_hero_skill.json>'); process.exit(1) }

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

const median = list => {
  if (!list.length) return null
  const sorted = [...list].sort((x, y) => x - y)
  return sorted[Math.floor(sorted.length / 2)]
}

const clean = k => k.replace(/^b'/, '').replace(/'$/, '')
const table = JSON.parse(readFileSync(tablePath, 'utf8'))
const index = table[Object.keys(table).find(k => clean(k) === 'index')]
const data = table[Object.keys(table).find(k => clean(k) === 'data')]
const pos = {}
for (const [k, v] of Object.entries(index)) pos[clean(k)] = Array.isArray(v) ? v[0] : v
const field = (row, name) => {
  const i = pos[name]
  if (!i || !row) return undefined
  const v = row[String(i)]
  if (typeof v !== 'string') return v
  const m = v.match(/^b'(.*)'$/s)
  return m ? m[1] : v
}
// The interval the skill table declares, in milliseconds; null when it declares none.
const declaredMs = id => {
  const n = Number(field(data[String(id)], 'attack_interval'))
  return Number.isFinite(n) && n > 0 ? n : null
}

const reports = parseCsv(readFileSync(csvPath, 'utf8')).slice(1)
  .map(r => { try { return JSON.parse(r[2]) } catch { return null } }).filter(Boolean)
if (!reports.length) { console.error('no reports in ' + csvPath); process.exit(1) }

// skill -> report -> the gaps between two moments the same caster cast at.
const perSkill = new Map()
for (const report of reports) {
  const units = new Map((report.units || []).map(u => [u.index, u]))
  // One cast is one action id: phase 1 declares the targets, the later phases resolve the hits.
  const casts = new Map()
  for (const a of report.actions || []) {
    if (a.skillId == null) continue
    let c = casts.get(a.id)
    if (!c) casts.set(a.id, c = { casterIndex: a.casterIndex, skillId: a.skillId, times: [], declare: false })
    if (a.time != null) c.times.push(a.time)
    if (a.phase === 1) c.declare = true
  }
  const moments = new Map()
  for (const c of casts.values()) {
    if (!c.declare || !units.has(c.casterIndex)) continue
    const key = c.casterIndex + ':' + c.skillId
    if (!moments.has(key)) moments.set(key, new Set())
    moments.get(key).add(c.times.length ? Math.min(...c.times) : 0)
  }
  for (const [key, set] of moments) {
    const skillId = Number(key.split(':')[1])
    const sorted = [...set].sort((x, y) => x - y)
    if (sorted.length < 2) continue
    const gaps = []
    for (let i = 1; i < sorted.length; i++) gaps.push(sorted[i] - sorted[i - 1])
    if (!perSkill.has(skillId)) perSkill.set(skillId, new Map())
    const perReport = perSkill.get(skillId)
    if (!perReport.has(report.id)) perReport.set(report.id, [])
    perReport.get(report.id).push(...gaps)
  }
}

const out = {}
const counts = { table: 0, log: 0 }
for (const id of Object.keys(skillModel).map(Number)) {
  const s = skillModel[id]
  // A skill the log never caught twice stays a one-off: the table says how often it repeats, not
  // when it first goes off, and the log is the only thing that knows the latter.
  if (!(s.intervalMs > 0)) continue
  const perReport = perSkill.get(id)
  const medians = []
  if (perReport) for (const gaps of perReport.values()) if (gaps.length >= 2) medians.push(median(gaps))
  const declared = declaredMs(id)
  let ms = s.intervalMs, from = 'log'
  // Fixed means every report that saw the skill at least twice agrees, within 2%. One report
  // cannot show that an interval is fixed, so a thin skill takes the table.
  if (declared != null) {
    const fixed = medians.length >= 2 && (() => {
      const lo = Math.min(...medians), hi = Math.max(...medians), mid = median(medians)
      return mid > 0 && (hi - lo) / mid <= 0.02
    })()
    if (!fixed) { ms = declared; from = 'table' }
  }
  out[id] = [ms, from]
  counts[from]++
}

const header = [
  '// Generated by scripts/castinterval.mjs from ' + reports.length + ' reports and the skill table. Do not edit by hand.',
  '// Each entry is [intervalMs, source]: the interval a skill repeats on, and whether it is the one',
  '// the skill table declares or the one the action log shows in every report.',
  'export const castInterval = ' + JSON.stringify(out),
  ''
].join('\n')
writeFileSync(new URL('../src/dict/castinterval.js', import.meta.url), header)

console.log('reports', reports.length, '| skills with an interval', Object.keys(out).length, '| from the table', counts.table, '| from the log', counts.log)
console.log('wrote src/dict/castinterval.js')
