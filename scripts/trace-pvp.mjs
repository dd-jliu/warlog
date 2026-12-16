// Read-only offline diagnostic. No raw report, player name, or browser state is exported.
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { analyze, sideOfIndex } from '../src/analyze.js'
import { toPlayer, restoreSimulationInputs } from '../src/players.js'
import { isPvP } from '../src/pool.js'
import { read } from '../src/read.js'
import { builtinModel4, simulate4 } from '../src/sim4.js'

const WINDOW_MS = 5000
const USAGE = 'Usage: node scripts/trace-pvp.mjs [--seed 1397] [--json] FILE.bin [FILE.bin ...]'
const linkablePhases = new Set([2, 3, 5, 6, 7, 8, 9])
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex')
const opening = time => (time ?? 0) >= 0 && (time ?? 0) < WINDOW_MS
const positive = entry => Number(entry.damage) > 0

function tally(rows, keyOf) {
  const out = {}
  for (const row of rows) {
    const key = keyOf(row)
    out[key] = (out[key] ?? 0) + 1
  }
  return out
}

function project(a, sequence) {
  return {
    id: a.id ?? null, timeMs: a.time ?? null, order: a.order ?? null, sequence,
    phase: a.phase ?? null, casterIndex: a.casterIndex ?? null, skillId: a.skillId ?? null,
    effectId: a.effectId ?? null, bulletIndex: a.bulletIndex ?? null,
    ...(a.casterState != null && { casterState: a.casterState }),
    ...(a.actionParamType != null && { actionParamType: a.actionParamType }),
    targets: (a.targets ?? []).map(t => ({
      index: t.index ?? null,
      ...Object.fromEntries(['damage', 'miss', 'crit', 'shieldTotal', 'shieldChange', 'dotDamageOnce']
        .filter(k => t[k] != null).map(k => [k, t[k]])),
      ...(t.buffChanges?.length && { buffs: t.buffChanges.map(b => ({ id: b.buffId, remove: b.remove ?? false })) }),
      ...(t.dotDamageDetail?.length && { dot: t.dotDamageDetail.map(d => ({
        buffId: d.buffId, damage: d.damage, startTime: d.startTime, dotTimes: d.dotTimes
      })) })
    }))
  }
}

const actionKey = a => [a.id, a.casterIndex, a.skillId].every(Number.isInteger)
  ? [a.id, a.casterIndex, a.skillId].join(':') : null
const branchKey = (a, key) => key + ':' + a.effectId

// An exact key establishes a logged relationship, not simulated eligibility or cause.
export function indexReplay(actions) {
  const rows = actions.map(project).sort((a, b) => (a.timeMs ?? 0) - (b.timeMs ?? 0)
    || (a.order ?? a.sequence) - (b.order ?? b.sequence) || a.sequence - b.sequence)
  const declarations = rows.filter(a => a.phase === 1).map(declaration => ({ declaration, linked: [] }))
  const keys = new Set(), byBranch = new Map(), parent = new Map(), unmatched = []
  for (const group of declarations) {
    const key = actionKey(group.declaration)
    if (key == null) continue
    keys.add(key)
    const b = branchKey(group.declaration, key)
    if (!byBranch.has(b)) byBranch.set(b, [])
    byBranch.get(b).push(group)
  }
  for (const row of rows) {
    if (row.phase === 1) continue
    const key = actionKey(row)
    const candidates = key == null ? [] : byBranch.get(branchKey(row, key)) ?? []
    const reason = row.phase === 4 ? 'periodic'
      : !linkablePhases.has(row.phase) ? 'context-phase'
      : key == null ? 'incomplete-key'
      : candidates.length > 1 ? 'ambiguous-declaration'
      : !candidates.length ? (keys.has(key) ? 'effect-mismatch' : 'no-declaration')
      : null
    if (reason) unmatched.push({ reason, row })
    else {
      candidates[0].linked.push(row)
      parent.set(row, candidates[0].declaration)
    }
  }
  return { rows, declarations, parent, unmatched }
}

function reportIndex(side, slot) {
  if ((side !== 0 && side !== 1) || !Number.isInteger(slot)) return null
  return slot >= 1 && slot <= 5 ? slot + 5 * side : slot === 6 ? 13 + side : slot === 7 ? 11 + side : null
}

const positiveTargets = row => row.targets.filter(positive)
const replayDirect = rows => rows.filter(a => a.phase === 2 && a.targets.some(positive)).map(a => ({
  ...a, targets: positiveTargets(a)
}))
const simDirect = trace => trace.filter(a => a.hits.some(positive)).map(a => ({
  timeMs: a.t, casterIndex: reportIndex(a.side, a.slot), skillId: a.skillId,
  targets: a.hits.filter(positive).map(h => ({
    index: reportIndex(1 - a.side, h.slot), damage: h.damage, absorbed: h.absorbed
  }))
}))
const signature = a => a == null ? null : {
  timeMs: a.timeMs, casterIndex: a.casterIndex, skillId: a.skillId, targets: a.targets.map(t => t.index)
}

export function firstDivergence(replay, simulated) {
  for (let i = 0; i < Math.max(replay.length, simulated.length); i++) {
    const log = signature(replay[i]), sim = signature(simulated[i])
    const differences = !log || !sim ? ['missing row']
      : Object.keys(log).filter(k => JSON.stringify(log[k]) !== JSON.stringify(sim[k]))
    if (differences.length) return { ordinal: i + 1, differences, replay: log, simulated: sim }
  }
  return null
}

// Find strict declaration/impact inversions on one target with consecutive recorded
// shield-affecting observations and matching shield arithmetic. Not an HP reconstruction.
export function shieldReversals(log) {
  const previous = new Map(), found = []
  for (const row of log.rows.filter(a => opening(a.timeMs))) for (const t of row.targets) {
    if (!Number.isInteger(t.index) || (!positive(t) && t.shieldTotal == null && !Number(t.shieldChange))) continue
    const last = previous.get(t.index)
    const declaration = log.parent.get(row)
    previous.set(t.index, { row, t, declaration })
    if (!last || !declaration || !last.declaration || row.phase !== 2 || last.row.phase !== 2
      || !positive(t) || !positive(last.t) || !(t.shieldChange > 0) || !(last.t.shieldChange > 0)
      || [row.timeMs, last.row.timeMs, declaration.timeMs, last.declaration.timeMs,
        t.shieldTotal, last.t.shieldTotal].some(v => !Number.isFinite(v))
      || !(declaration.timeMs < last.declaration.timeMs && last.declaration.timeMs < last.row.timeMs
        && last.row.timeMs < row.timeMs)
      || Math.abs(last.t.shieldTotal - last.t.shieldChange - t.shieldTotal) > 1e-6) continue
    const point = (decl, impact, target) => ({
      id: decl.id, casterIndex: decl.casterIndex, skillId: decl.skillId,
      declarationMs: decl.timeMs, impactMs: impact.timeMs,
      shieldTotal: target.shieldTotal, shieldChange: target.shieldChange
    })
    found.push({ targetIndex: t.index, firstImpact: point(last.declaration, last.row, last.t),
      secondImpact: point(declaration, row, t) })
  }
  return found
}

function targetKind(a) {
  const casterSide = sideOfIndex(a.casterIndex)
  const sides = new Set(a.targets.map(t => sideOfIndex(t.index)))
  if (!sides.size) return 'empty'
  if (casterSide < 0 || sides.has(-1)) return 'unknown'
  if (sides.size > 1) return 'mixed'
  return sides.has(casterSide) ? 'friendly' : 'enemy'
}

export function skillEvidence(log, simulated) {
  const branches = log.declarations.filter(g => g.declaration.skillId === 502715)
  const groups = new Map()
  for (const g of branches) {
    const a = g.declaration
    const key = a.timeMs == null || a.casterIndex == null ? a.sequence : [a.casterIndex, a.timeMs].join(':')
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(g)
  }
  const attacks = branches.filter(g => targetKind(g.declaration) === 'enemy')
  const repetitions = log.declarations.filter(g => g.declaration.skillId === 501555).flatMap(g =>
    replayDirect(g.linked).filter(a => new Set(a.targets.map(t => t.index)).size < a.targets.length)
      .map(impact => ({ declaration: g.declaration, impact })))
  return {
    airspace502715: {
      distinctIdFriendlyEnemyPairs: [...groups.values()].filter(g => g.length === 2
        && g[0].declaration.id !== g[1].declaration.id
        && g.map(x => targetKind(x.declaration)).sort().join('/') === 'enemy/friendly').length,
      branchesByTargetKind: tally(branches, g => targetKind(g.declaration)),
      enemyDeclared: attacks.flatMap(g => g.declaration.targets).length,
      enemyDirectPositive: attacks.flatMap(g => replayDirect(g.linked).flatMap(a => a.targets)).length,
      groups: [...groups.values()],
      simulatedEvents: simulated.filter(a => a.skillId === 502715).map(a => ({
        timeMs: a.t, casterIndex: reportIndex(a.side, a.slot), positiveTargets: a.hits.filter(positive).length
      }))
    },
    repeatedTargets501555: repetitions,
    shieldReversals: shieldReversals(log)
  }
}

function metrics(direct) {
  return {
    rows: direct.length,
    byCasterSide: [0, 1, -1].map(side => {
      const targets = direct.filter(a => sideOfIndex(a.casterIndex) === side).flatMap(a => a.targets)
      return { side, positiveTargets: targets.length, damageFieldSum: targets.reduce((n, t) => n + Number(t.damage), 0) }
    })
  }
}

export function validatePvP(report) {
  if (!isPvP(report)) throw Error('Not a two-player PvP replay (NPC/monster side).')
  if (report.droppedActions) throw Error('Parser truncated the action stream; refusing an incomplete trace.')
  if (!report.actions?.length) throw Error('No action stream to compare.')
}

function audit(report, seed) {
  validatePvP(report)
  const sides = [0, 1].map(i => restoreSimulationInputs(toPlayer(report, i), report))
  const model = { ...builtinModel4, seed }
  const sim = simulate4(sides[0], sides[1], model, 1, { trace: true, taken: true, support: true })
  if (!Array.isArray(sim?.trace)) throw Error('V4 did not return a trace.')
  const log = indexReplay(report.actions)
  const recorded = replayDirect(log.rows), simulated = simDirect(sim.trace)
  const replayWindow = recorded.filter(a => opening(a.timeMs)), simWindow = simulated.filter(a => opening(a.timeMs))
  return {
    reportSuffix: String(report.id).slice(-4), version: report.version ?? null, droppedActions: report.droppedActions,
    outcomes: { replaySide: analyze(report).winner, replaySeconds: report.duration, simulatedWins: sim.wins, simulatedSeconds: sim.seconds },
    model: { id: model.id, version: model.version, seed, runs: 1, inputs: 'restoreSimulationInputs(toPlayer(report, side), report), S0/S1' },
    lineup: sides.map((p, side) => ({
      side, heroIdsInSlotOrder: p.heroes.map(h => h.id),
      heroesWithStartingHp: p.heroes.filter(h => h.hp > 0).length,
      heroesWithTroopCounts: p.heroes.filter(h => h.soldiers != null).length,
      droneAttackPresent: p.droneUnit?.attack > 0, gorillaPresent: !!p.gorilla
    })),
    phaseRows: tally(log.rows, a => a.phase),
    declarationsWithoutTime: log.declarations.filter(g => g.declaration.timeMs == null).length,
    unmatchedByPhaseAndReason: tally(log.unmatched, x => x.row.phase + ':' + x.reason),
    firstDirect: { replay: signature(recorded[0]), simulated: signature(simulated[0]) },
    opening: {
      intervalMs: [0, WINDOW_MS],
      replay: metrics(replayWindow), simulated: metrics(simWindow),
      firstOrdinalDivergence: firstDivergence(replayWindow, simWindow),
      declarations: log.declarations.filter(g => opening(g.declaration.timeMs)),
      unmatched: log.unmatched.filter(x => opening(x.row.timeMs)),
      replayDirect: replayWindow, simulatedDirect: simWindow
    },
    evidence: skillEvidence(log, sim.trace)
  }
}

const CAVEATS = [
  'Opening interval is [0, 5000) ms; undefined replay times sort as 0 but are kept as null. Follow-through rows for opening declarations can extend beyond the interval.',
  'Ordinal compares positive phase-2 rows to simulated damaging events, not matched casts. Real ties use replay order; v4 tie order and hit selection use its seed.',
  'An exact branch join preserves the recorded sequence, not causality. BulletIndex is the recorded field (when present), not the static effect table projectile ID.',
  'No live/fitted model, replay RNG, reconstructed HP or cast-level state. Replay damage/shield fields and simulator damage/absorption are separate channels.'
]

function source() {
  const git = (...args) => execFileSync('git', ['--no-optional-locks', ...args], {
    cwd: fileURLToPath(new URL('../', import.meta.url)), encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore']
  }).trim()
  const runtime = { node: process.version, diagnosticSha256: sha256(readFileSync(fileURLToPath(import.meta.url))) }
  try {
    return { ...runtime, gitHead: git('rev-parse', 'HEAD'), trackedSourceChanges: !!git('status', '--porcelain', '--untracked-files=no', '--', 'src') }
  } catch { return { ...runtime, gitHead: null, trackedSourceChanges: null } }
}

function printSummary(r) {
  const counts = m => m.rows + ' rows, ' + m.byCasterSide.reduce((n, s) => n + s.positiveTargets, 0) + ' positive target entries'
  console.log('\nReplay …' + r.reportSuffix + ' (v' + r.version + ', sha256 ' + r.sha256 + ')')
  console.log('Lineup/input coverage:', JSON.stringify(r.lineup))
  console.log('Model:', JSON.stringify(r.model), '| outcomes:', JSON.stringify(r.outcomes))
  console.log('First positive direct:', JSON.stringify(r.firstDirect))
  console.log('Opening [0, 5000) ms: replay ' + counts(r.opening.replay) + '; simulated ' + counts(r.opening.simulated))
  console.log('First ordinal divergence:', JSON.stringify(r.opening.firstOrdinalDivergence))
  console.log('Unmatched/context rows by phase and reason:', JSON.stringify(r.unmatchedByPhaseAndReason))
  const air = r.evidence.airspace502715
  console.log('502715:', air.distinctIdFriendlyEnemyPairs, 'friendly/enemy pairs;',
    air.enemyDirectPositive + '/' + air.enemyDeclared, 'positive/declared enemy target entries; modeled event hits:',
    air.simulatedEvents.map(a => a.positiveTargets).join(',') || 'none')
  console.log('501555 rows with repeated direct targets:', r.evidence.repeatedTargets501555.length)
  console.log('Same-target shield inversions in opening:', r.evidence.shieldReversals.length)
  for (const e of r.evidence.shieldReversals) console.log(JSON.stringify(e))
}

function main(argv) {
  if (argv.includes('--help') || argv.includes('-h')) return console.log(USAGE)
  let seed = builtinModel4.seed, json = false
  const files = []
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === '--') { files.push(...argv.slice(i + 1)); break }
    if (arg === '--json') json = true
    else if (arg === '--seed') {
      const raw = argv[++i] ?? ''
      seed = Number(raw)
      if (!/^\d+$/.test(raw) || seed < 1 || seed > 0xffffffff) throw Error('Seed must be an integer from 1 to 4294967295.')
    } else if (arg.startsWith('-')) throw Error('Unknown option: ' + arg)
    else files.push(arg)
  }
  if (!files.length) throw Error('Supply at least one local BIN path.')
  const execution = source(), reports = [], rejected = []
  files.forEach((f, index) => {
    try {
      const bytes = readFileSync(f)
      reports.push({ inputNumber: index + 1, sha256: sha256(bytes), ...audit(read(bytes), seed) })
    } catch (e) {
      rejected.push({ inputNumber: index + 1, reason: e.code ?? e.message })
    }
  })
  if (json) console.log(JSON.stringify({ execution, caveats: CAVEATS, reports, rejected }))
  else {
    console.log('Execution:', JSON.stringify(execution))
    for (const r of reports) printSummary(r)
    for (const e of rejected) console.error('Input #' + e.inputNumber + ' rejected: ' + e.reason)
    for (const caveat of CAVEATS) console.log('Note: ' + caveat)
  }
  if (rejected.length) process.exitCode = 1
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  try { main(process.argv.slice(2)) } catch (e) {
    console.error(e.message + '\n' + USAGE)
    process.exitCode = 1
  }
}
