// Rebuilds src/dict/staticstate.js, the static state a skill's ratio was measured in:
//   node scripts/staticstate.mjs path/to/reports.csv [--merge]
//
// A skill's damage per point of attack is the median over the non-critical hits the pool shows,
// and those hits already carry what the caster's own effects did to them: the troop-type hero
// attack boost (75153/75154/75155) and the counter boost (50151, only on a hit whose caster
// counters the troop type of its target). A simulator that multiplies a hit by those on top of
// that ratio counts them twice, so the engine divides by the mean the ratio was measured under -
// the same treatment src/dict/skillmodel.js gives the buff state and src/dict/counterstate.js the
// troop counter. This table is that mean, kept apart from the ratio table so that measuring it
// does not re-measure every ratio.
//
// Only the hits that went into the ratio count: a cast that declares its targets, a hit that
// damages, not a critical one, and a caster with an attack - effect 50015 for a hero, and for a
// drone 50082, or 50099 (droneFinalAttack) when the switch below is armed. The generator reports
// how many skills agree with the ratio table on the number of hits, so a report set that is not
// the one the ratio was measured on shows up instead of passing silently.
//
// --merge keeps the entries the file already has and adds only the ids it does not, which is how
// a second report set contributes the skills the first one never cast.
import { readFileSync, writeFileSync } from 'node:fs'
import { sideOfIndex } from '../src/analyze.js'
import { counterOf } from '../src/sim.js'
import { heroArmy } from '../src/lookup.js'
import { skillModel } from '../src/dict/skillmodel.js'

const args = process.argv.slice(2)
const path = args.find(a => !a.startsWith('--'))
const merge = args.includes('--merge')
if (!path) { console.error('usage: node scripts/staticstate.mjs <reports.csv> [--merge]'); process.exit(1) }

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
  if (field.length || row.length) rows.push(row)
  return rows
}

const ATTACK = 50015
// src/drone-unit.js reads the same pair: 50082 is before the panel's bonus round, 50099 after it.
const DRONE_ATTACK_BASE = 50082
const DRONE_ATTACK_FINAL = 50099
// The engine's switch, so a corpus pass can be re-run with the bonus included.
const DRONE_FINAL = process.env.WARLOG_DRONE_FINAL_ATTACK === '1' || process.argv.includes('--drone-final-attack')
const COUNTER_BOOST = 50151
const TROOP_BOOST = { tank: 75153, missile: 75154, air: 75155 }

const effectOf = (unit, id) => {
  const e = (unit?.effects || []).find(x => (x.effectId ?? x.id) === id)
  return e ? Number(e.value ?? e.val ?? 0) : 0
}
const hitAttackOf = unit => (unit?.unitType === 2
  ? (DRONE_FINAL ? effectOf(unit, DRONE_ATTACK_FINAL) || effectOf(unit, DRONE_ATTACK_BASE)
    : effectOf(unit, DRONE_ATTACK_BASE) || effectOf(unit, DRONE_ATTACK_FINAL))
  : unit?.unitType === 1 ? effectOf(unit, ATTACK) : 0)
// The engine gives a troop type to the five heroes only: the Gorilla and the drone carry none and
// so never meet a counter.
const armyOf = unit => (unit && unit.unitType === 1 ? heroArmy(unit.heroId) : null)
const round = (value, digits) => (Number.isFinite(value) ? Number(value.toFixed(digits)) : null)

const reports = parseCsv(readFileSync(path, 'utf8')).slice(1)
  .map(r => { try { return JSON.parse(r[2]) } catch { return null } }).filter(Boolean)
if (!reports.length) { console.error('no reports in ' + path); process.exit(1) }

const skills = new Map()
const get = id => {
  let s = skills.get(id)
  if (!s) skills.set(id, s = { n: 0, dealt: 0 })
  return s
}

for (const report of reports) {
  const units = new Map((report.units || []).map(u => [u.index, u]))
  // One cast is one action id: phase 1 declares the targets, the later phases resolve the hits.
  const casts = new Map()
  for (const a of report.actions || []) {
    if (a.skillId == null) continue
    let c = casts.get(a.id)
    if (!c) casts.set(a.id, c = { casterIndex: a.casterIndex, skillId: a.skillId, declare: null, resolve: [] })
    if (a.phase === 1) c.declare = a
    else c.resolve.push(a)
  }
  for (const c of casts.values()) {
    if (!c.declare) continue
    const caster = units.get(c.casterIndex)
    if (!caster || sideOfIndex(c.casterIndex) < 0) continue
    if (!(hitAttackOf(caster) > 0)) continue
    const attacker = armyOf(caster)
    const boostId = attacker ? TROOP_BOOST[attacker] : null
    const boost = boostId ? 1 + effectOf(caster, boostId) : 1
    const counterBoost = effectOf(caster, COUNTER_BOOST)
    const s = get(c.skillId)
    for (const a of c.resolve) for (const t of a.targets || []) {
      if (!(t.damage > 0) || t.crit) continue
      const defender = armyOf(units.get(t.index))
      // A cut of 1 leaves nothing, so it tells a countering hit from a free one without the table.
      const counters = !!(attacker && defender && counterOf(defender, attacker, { counter: 1 }) < 1)
      s.n++
      s.dealt += counters ? boost * (1 + counterBoost) : boost
    }
  }
}

let existing = {}
let runs = []
if (merge) {
  try { existing = (await import('../src/dict/staticstate.js')).staticState || {} } catch { existing = {} }
  try {
    const before = readFileSync(new URL('../src/dict/staticstate.js', import.meta.url), 'utf8')
    runs = before.split('\n').filter(l => /^\/\/ Run over \d+ reports: \d+ entries\.$/.test(l))
  } catch { runs = [] }
}

const out = { ...existing }
let agree = 0, differ = 0, untouched = 0, hits = 0, added = 0
for (const [id, s] of [...skills].sort((a, b) => b[1].n - a[1].n)) {
  if (!s.n) continue
  hits += s.n
  const declared = skillModel[id]?.damageOverAttack?.n
  if (declared == null) { untouched++; continue }
  if (declared === s.n) agree++; else differ++
  if (merge && id in existing) continue
  out[id] = [s.n, round(s.dealt / s.n, 4)]
  added++
}

runs.push('// Run over ' + reports.length + ' reports: ' + added + ' entries.')
const header = [
  '// Generated by scripts/staticstate.mjs. Do not edit by hand.',
  ...runs,
  '// Each entry is [hits, meanStaticDealt]: the non-critical hits a skill\'s ratio was measured on, and',
  '// the mean of what the caster\'s troop-type attack boost and counter boost did to them.',
  'export const staticState = ' + JSON.stringify(out),
  ''
].join('\n')
writeFileSync(new URL('../src/dict/staticstate.js', import.meta.url), header)

console.log('reports', reports.length, '| skills with hits', [...skills].filter(([, s]) => s.n).length, '| hits', hits)
console.log('skills the ratio table also counts: agree on the hit count', agree, '| differ', differ, '| not in the ratio table', untouched)
console.log(merge ? 'entries written ' + added + ', kept ' + Object.keys(existing).length : 'entries written ' + added)
console.log('wrote src/dict/staticstate.js')