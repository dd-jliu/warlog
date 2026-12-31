// WL-DISPEL-2A: which own-side units a purify cast takes the debuff from, in the frozen corpus.
//
// The independent replay (scripts/removal-replay.mjs) counts own-side removals per skill and
// buff, not per cast. The engine's `own` clause takes the buff from every other living unit of
// the caster's side that carries it, so this audit measures how often the wire does the same: it
// replays buff adds and removals in order, groups the own-side removal rows of the declared pairs
// into casts (same report, millisecond, caster, skill and buff), and for each cast compares the
// units it cleansed with the units of the caster's side that held the buff just before it.
//
// A "carrier" is a unit holding at least one live instance of the buff; expiry is not applied,
// because the replay found no removal of an expired instance in this corpus. Two casts of one
// skill by one caster inside the same millisecond would be read as one cast; the shortest
// declared interval among these skills is 675 ms, so the corpus cannot contain one.
//
// Run:  node scripts/dispel-own-target-audit.mjs <decoded-dir> [--json out.json]
//   or:  REMOVAL_REPLAY_DECODED_DIR=<decoded-dir> node scripts/dispel-own-target-audit.mjs
// The corpus location comes from the argument or the environment only, and a set-but-unreadable
// path is a hard error. No absolute path, account name or session id is embedded. Deterministic:
// the same input prints the same text.
import { writeFileSync } from 'node:fs'
import { resolveDecodedDir, loadReports } from './removal-replay.mjs'
import { REMOVAL_CLAUSES } from '../src/sim41-removal-declarations.js'

// The declared (skill, buff) pairs: the replay's enableCandidates zone, as the gate records it.
export const declaredPairs = () => new Set(REMOVAL_CLAUSES.flatMap(clause => clause.evidence.map(e => `${clause.skillId}:${e.id}`)))

// Unit index -> report side, by the fixed index ranges the replay uses: heroes 1-5 are side 0
// and 6-10 side 1, drones 11 / 12, gorillas 13 / 14. A hero id is not used, because both sides
// can field the same hero.
export function unitSidesOf (report) {
  const sides = new Map()
  const types = new Map()
  for (const u of report.units) {
    types.set(u.index, u.unitType)
    if (u.unitType === 1) sides.set(u.index, u.index <= 5 ? 0 : 1)
    else if (u.unitType === 2) sides.set(u.index, u.index === 11 ? 0 : 1)
    else if (u.unitType === 4) sides.set(u.index, u.index === 13 ? 0 : 1)
  }
  return { sides, types }
}

// One report -> its own-side casts. A cast is { time, caster, skill, buff, targets, heroCarriers,
// gorillaCarriers, heroLeft, gorillaLeft, selfOnly }.
export function auditReport (report, pairs = declaredPairs()) {
  const { sides, types } = unitSidesOf(report)
  const live = new Map()
  const casts = new Map()
  const actions = [...(report.actions || [])].sort((a, b) => a.order - b.order)
  const carriersOf = (buffId, side) => {
    const out = []
    for (const [key, n] of live) {
      const [index, id] = key.split('|').map(Number)
      if (n > 0 && id === buffId && sides.get(index) === side) out.push(index)
    }
    return out.sort((a, b) => a - b)
  }
  for (const a of actions) {
    if (a.phase !== 3 && a.phase !== 7) continue
    const side = sides.get(a.casterIndex)
    for (const t of a.targets || []) for (const bc of t.buffChanges || []) {
      if (a.phase === 3) {
        if (bc.remove) continue
        const key = `${t.index}|${bc.buffId}`
        live.set(key, (live.get(key) || 0) + 1)
        continue
      }
      if (!bc.remove) continue
      if (pairs.has(`${a.skillId}:${bc.buffId}`) && sides.get(t.index) === side) {
        const key = `${a.time}|${a.casterIndex}|${a.skillId}|${bc.buffId}`
        if (!casts.has(key)) {
          const carriers = carriersOf(bc.buffId, side)
          casts.set(key, {
            time: a.time, caster: a.casterIndex, skill: a.skillId, buff: bc.buffId, targets: [],
            heroCarriers: carriers.filter(index => types.get(index) === 1),
            gorillaCarriers: carriers.filter(index => types.get(index) === 4)
          })
        }
        casts.get(key).targets.push(t.index)
      }
      const key = `${t.index}|${bc.buffId}`
      const left = (live.get(key) || 0) - 1
      if (left <= 0) live.delete(key)
      else live.set(key, left)
    }
  }
  return [...casts.values()].map(cast => {
    const targets = new Set(cast.targets)
    const heroLeft = cast.heroCarriers.filter(index => !targets.has(index))
    return {
      ...cast,
      targets: [...targets].sort((a, b) => a - b),
      heroLeft,
      gorillaLeft: cast.gorillaCarriers.filter(index => !targets.has(index)),
      selfOnly: targets.size === 1 && targets.has(cast.caster)
    }
  })
}

// Every report -> the totals, the per-skill rows and the casts themselves.
export function auditCorpus (reports, pairs = declaredPairs()) {
  const casts = reports.flatMap(report => auditReport(report, pairs))
  const blank = () => ({ casts: 0, multi: 0, multiAll: 0, multiLeft: 0, multiSelfOnly: 0, gorilla: 0, gorillaLeft: 0 })
  const total = blank()
  const bySkill = new Map()
  for (const cast of casts) {
    const rows = [total, bySkill.get(cast.skill) ?? (bySkill.set(cast.skill, blank()), bySkill.get(cast.skill))]
    const multi = cast.heroCarriers.length >= 2
    for (const row of rows) {
      row.casts++
      if (multi) {
        row.multi++
        if (cast.heroLeft.length) { row.multiLeft++; if (cast.selfOnly) row.multiSelfOnly++ } else row.multiAll++
      }
      if (cast.gorillaCarriers.length) { row.gorilla++; if (cast.gorillaLeft.length) row.gorillaLeft++ }
    }
  }
  return { total, bySkill: Object.fromEntries([...bySkill.entries()].sort((a, b) => a[0] - b[0])), casts }
}

function main () {
  const decodedDir = resolveDecodedDir(process.argv[2])
  if (!decodedDir) {
    console.error('Usage: node scripts/dispel-own-target-audit.mjs <decoded-dir> [--json out.json]')
    console.error('  or set REMOVAL_REPLAY_DECODED_DIR')
    process.exit(1)
  }
  const jsonAt = process.argv.indexOf('--json')
  const outputPath = jsonAt > 0 ? process.argv[jsonAt + 1] : null
  const { total, bySkill, casts } = auditCorpus(loadReports(decodedDir))
  const line = (label, row) => console.log('  ' + label.padEnd(10) + String(row.casts).padStart(6) + String(row.multi).padStart(7) + String(row.multiAll).padStart(8) + String(row.multiLeft).padStart(8) + String(row.multiSelfOnly).padStart(9) + String(row.gorilla).padStart(8) + String(row.gorillaLeft).padStart(8))
  console.log('own-side purify casts in the corpus (declared pairs only)')
  console.log('  a cast is one report + millisecond + caster + skill + buff; a carrier is a unit of the caster\'s side holding the buff')
  console.log('  ' + 'skill'.padEnd(10) + 'casts'.padStart(6) + 'multi'.padStart(7) + 'all'.padStart(8) + 'left'.padStart(8) + 'selfOnly'.padStart(9) + 'gorilla'.padStart(8) + 'gLeft'.padStart(8))
  line('all', total)
  for (const [skill, row] of Object.entries(bySkill)) line(skill, row)
  console.log('  multi: two or more hero carriers; all: every hero carrier was cleansed; left: at least one hero carrier was not;')
  console.log('  selfOnly: of those, the caster was the only unit cleansed; gorilla / gLeft: the caster side\'s Gorilla held the buff / was not cleansed')
  if (outputPath) writeFileSync(outputPath, JSON.stringify({ total, bySkill, casts }, null, 2) + '\n')
}

const isMain = process.argv[1] && (
  process.argv[1].endsWith('/dispel-own-target-audit.mjs') ||
  process.argv[1].endsWith('\\dispel-own-target-audit.mjs')
)
if (isMain) main()
