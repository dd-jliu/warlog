// WL-DISPEL-2A: what the removal (dispel) switches do, against the path that has them off.
//
// `dispelInstances` is on by default since the owner's ruling of 2026-12-31, so this script runs
// one fixed set of battles in four modes -- with `dispelInstances: false` (the explicit-off
// control), as shipped (the default), with `dispelObservation: true` and with
// `dispelInstances: true` -- and prints, per battle, in which direction and by how much `wins`,
// `damage` and `seconds` move against the explicit-off path. The default row and the explicit
// `dispelInstances: true` row are the same run. With `--tests` it also runs the existing node
// suite with both switches forced on (scripts/dispel-force-on.mjs, which rewrites the two option
// reads at load time and never writes src/sim41-core.js) and lists the tests that go red, with
// the first lines of each failure.
//
// Run:  node scripts/dispel-default-on-delta.mjs                     the table
//       node scripts/dispel-default-on-delta.mjs --json out.json     the table, and every result object
//       node scripts/dispel-default-on-delta.mjs --default-only      only the default results, JSON on stdout
//       node scripts/dispel-default-on-delta.mjs --off-only          only the explicit-off results, JSON on stdout
//       node scripts/dispel-default-on-delta.mjs --tests             the table, then the forced-on suite
//       node scripts/dispel-default-on-delta.mjs --tests --tests-json out.json [--tests-tap out.tap]
//
// No corpus, no network and no path outside the repository: the battles are built in memory, and
// the suite run needs `npm run build` to have produced dist/server/index.js, like any node run.
import { spawnSync } from 'node:child_process'
import { readdirSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { simulate4 } from '../src/sim41-core.js'
import { plainBattle, dvaBattle, PLAIN_LINEUP, FIXED_LINEUP, REMOVAL_MODEL, RUN_OPTS, RUNS } from '../tests/helpers/v41-removal-battles.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

const hero = (id, skills) => ({
  id, hp: 100000000, soldiers: 100,
  skills: skills.map(([skillId, skillLv], k) => ({ skillId, skillLv, slot: k + 1 })),
  effects: [{ effectId: 50015, value: 10000 }]
})
const fillers = count => PLAIN_LINEUP.slice(0, count).map(([id, skills]) => hero(id, skills))
const fixed = () => FIXED_LINEUP.map(([id, skills]) => hero(id, skills))

// The four modes every battle is run in. `off` is the explicit `dispelInstances: false` control,
// the path the engine took before the default was flipped; `default` is what a caller that passes
// nothing gets; the two others name the switches of src/sim41-core.js explicitly.
export const MODES = [
  ['off', { dispelInstances: false }],
  ['default', {}],
  ['observation', { dispelObservation: true }],
  ['instances', { dispelInstances: true }]
]
// The mode every delta is measured against.
export const BASELINE_MODE = 'off'

// Carlie (50019) casts 501960 once at 1,144 ms, which puts 501921 (75968 -0.12) on up to five
// enemy heroes. The other side fields skills whose declared clauses purify 501921 from their own
// side: Murphy 500645, 50008's 500845, 50009's 500945, 50010's 501005 and 50015's 501545.
const PURIFIERS_501921 = [[50006, 500645], [50008, 500845], [50009, 500945], [50010, 501005], [50015, 501545]]
const CARLIE_SIDE = () => [hero(50019, [[501904, 30], [501960, 30]]), ...fixed().slice(1)]

export const BATTLES = {
  // No carried skill has any removal evidence: nothing in the removal path may run.
  plain: plainBattle,
  // DVA's 501745 grants ten 501740 / 501741 instances and every 501755 cast consumes one of each.
  dva: dvaBattle,
  // Lucius 502155 and Adam 502255 carry the clauses that name Schuyler's debuffs 501820 / 501821.
  // No modelled skill grants those two buffs, so nothing on the field ever carries them.
  schuylerDebuffs: () => [
    { heroes: [hero(50021, [[502155, 30]]), hero(50022, [[502255, 30]]), ...fillers(3)] },
    { heroes: fixed() }
  ],
  // 501921 is on the field (Carlie's 501960) and five own-side skills declare its purification.
  carlieDebuff: () => [
    { heroes: PURIFIERS_501921.map(([id, skillId]) => hero(id, [[skillId, 30]])) },
    { heroes: CARLIE_SIDE() }
  ],
  // The same field with DVA in the purifying side: 501755 consumes its own stacks and purifies
  // 501921 from itself and from its allies.
  carlieDebuffWithDva: () => [
    { heroes: [hero(50017, [[501755, 30], [501745, 1]]), ...PURIFIERS_501921.slice(1).map(([id, skillId]) => hero(id, [[skillId, 30]]))] },
    { heroes: CARLIE_SIDE() }
  ]
}

export const runBattle = (name, opts = {}) => simulate4(...BATTLES[name](), REMOVAL_MODEL, RUNS, { ...RUN_OPTS, ...opts })

const sum = list => list.reduce((n, v) => n + v, 0)
const pct = (now, was) => (was === 0 ? (now === 0 ? 0 : Infinity) : ((now - was) / Math.abs(was)) * 100)
const fmtPct = v => (v === 0 ? '0' : v === Infinity ? 'inf' : (v > 0 ? '+' : '') + v.toFixed(3) + '%')
const fmt = v => (Number.isInteger(v) ? String(v) : v.toFixed(3))

// How `other` differs from `base` in the three numbers the delta table reports.
export function deltaOf (base, other) {
  const cells = []
  for (let j = 0; j < 2; j++) for (let k = 0; k < base.damage[j].length; k++) {
    const was = base.damage[j][k], now = other.damage[j][k]
    if (now !== was) cells.push({ side: j, slot: k + 1, was, now, delta: now - was, percent: pct(now, was) })
  }
  return {
    wins: other.wins.map((v, k) => v - base.wins[k]),
    seconds: other.seconds - base.seconds,
    damage: [0, 1].map(j => ({ was: sum(base.damage[j]), now: sum(other.damage[j]), delta: sum(other.damage[j]) - sum(base.damage[j]), percent: pct(sum(other.damage[j]), sum(base.damage[j])) })),
    cells
  }
}

// Every battle in every mode, with the deltas of the other modes against the explicit-off one.
export function deltaTable () {
  return Object.keys(BATTLES).map(name => {
    const results = Object.fromEntries(MODES.map(([mode, opts]) => [mode, runBattle(name, opts)]))
    return {
      name,
      results,
      deltas: Object.fromEntries(MODES.filter(([mode]) => mode !== BASELINE_MODE).map(([mode]) => [mode, deltaOf(results[BASELINE_MODE], results[mode])])),
      tallies: Object.fromEntries(MODES.map(([mode]) => [mode, results[mode].removalObservation ?? null]))
    }
  })
}

function printTable (table) {
  const pad = (s, n) => String(s).padEnd(n)
  const lpad = (s, n) => String(s).padStart(n)
  console.log('dispel delta against the explicit-off path  (runs ' + RUNS + ', model seed ' + REMOVAL_MODEL.seed + ', trace on)')
  console.log('wins are side0-side1-draws; damage is the side total over its five heroes; a delta is the mode minus off')
  for (const row of table) {
    console.log('')
    console.log('== ' + row.name)
    console.log('  ' + pad('mode', 12) + lpad('wins', 9) + lpad('seconds', 9) + lpad('damage s0', 16) + lpad('damage s1', 16) + lpad('d% s0', 10) + lpad('d% s1', 10) + '  removals (casts/instances by id)')
    for (const [mode] of MODES) {
      const r = row.results[mode]
      const d = row.deltas[mode]
      const t = row.tallies[mode]
      const tally = t ? t.castsWithRemoval + '/' + t.instances + ' ' + JSON.stringify(t.instancesById) : '-'
      console.log('  ' + pad(mode, 12) + lpad(r.wins.join('-'), 9) + lpad(fmt(r.seconds), 9) +
        lpad(fmt(sum(r.damage[0])), 16) + lpad(fmt(sum(r.damage[1])), 16) +
        lpad(d ? fmtPct(d.damage[0].percent) : '', 10) + lpad(d ? fmtPct(d.damage[1].percent) : '', 10) + '  ' + tally)
      if (d) {
        const moved = []
        if (d.wins.some(v => v !== 0)) moved.push('wins ' + d.wins.map(v => (v > 0 ? '+' : '') + v).join('/'))
        if (d.seconds !== 0) moved.push('seconds ' + (d.seconds > 0 ? '+' : '') + fmt(d.seconds))
        for (const c of d.cells) moved.push('s' + c.side + ' slot' + c.slot + ' ' + fmt(c.was) + ' -> ' + fmt(c.now) + ' (' + fmtPct(c.percent) + ')')
        console.log('  ' + pad('', 12) + (moved.length ? moved.join('; ') : 'no change in wins, seconds or any hero damage'))
      }
    }
  }
}

// ── Forced-on suite ──────────────────────────────────────────────────────────

const KINDS = [
  ['shape', /removalObservation/],
  ['trace', /removal-instances|modeledTrigger|removalSkillId/],
  ['numeric', /damage|seconds|wins|\bhp\b/i]
]

// The failures of one TAP run: the failing test's file, name and the first lines of its error.
export function parseTap (text) {
  const lines = text.split('\n')
  const failures = []
  const counts = {}
  for (let i = 0; i < lines.length; i++) {
    const head = lines[i].match(/^(\s*)not ok \d+ - (.*)$/)
    if (head) {
      const record = { name: head[2], location: null, failureType: null, error: [] }
      failures.push(record)
      let errorIndent = null
      for (let n = i + 1; n < lines.length; n++) {
        const line = lines[n]
        if (/^(\s*)(ok|not ok) \d+ - /.test(line) || line.startsWith('# ')) break
        const loc = line.match(/^\s*location: '(.*)'$/)
        if (loc) { record.location = loc[1]; continue }
        const type = line.match(/^\s*failureType: '(.*)'$/)
        if (type) { record.failureType = type[1]; continue }
        const oneLine = line.match(/^\s*error: (".*"|'.*')$/)
        if (oneLine) { record.error.push(oneLine[1].slice(1, -1)); continue }
        if (errorIndent === null && /^\s*error: \|-\s*$/.test(line)) { errorIndent = line.length - line.trimStart().length; continue }
        if (errorIndent !== null) {
          if (line.trim() === '...') { errorIndent = -1; continue }
          if (errorIndent < 0) break
          if (line.trim()) record.error.push(line.slice(Math.min(errorIndent + 2, line.length - line.trimStart().length)))
        }
      }
      record.signals = KINDS.filter(([, re]) => re.test(record.error.join('\n'))).map(([kind]) => kind)
      continue
    }
    const count = lines[i].match(/^# (tests|pass|fail|skipped|cancelled|todo) (\d+)$/)
    if (count) counts[count[1]] = Number(count[2])
  }
  return { counts, failures }
}

export function runSuiteForcedOn () {
  const files = readdirSync(join(root, 'tests')).filter(name => name.endsWith('.node.mjs')).sort().map(name => join('tests', name))
  const preload = pathToFileURL(join(root, 'scripts', 'dispel-force-on.mjs')).href
  const run = spawnSync(process.execPath, ['--import', preload, '--test', '--test-reporter=tap', ...files], {
    cwd: root, encoding: 'utf8', maxBuffer: 1 << 29
  })
  if (run.error) throw run.error
  const parsed = parseTap(run.stdout ?? '')
  parsed.status = run.status
  parsed.stderr = (run.stderr ?? '').split('\n').filter(Boolean).slice(0, 20)
  parsed.tap = run.stdout ?? ''
  return parsed
}

function printSuite (suite) {
  const c = suite.counts
  console.log('')
  console.log('== existing node suite with both switches forced on')
  console.log('  exit ' + suite.status + '; tests ' + (c.tests ?? '?') + ', pass ' + (c.pass ?? '?') + ', fail ' + (c.fail ?? '?') + ', skipped ' + (c.skipped ?? '?'))
  for (const line of suite.stderr) console.log('  stderr: ' + line)
  for (const f of suite.failures) {
    const where = f.location ? relative(root, f.location.replace(/:\d+:\d+$/, '')) + f.location.slice(f.location.replace(/:\d+:\d+$/, '').length) : '(no location)'
    console.log('  x ' + where + '  [' + (f.signals.join(',') || 'unclassified') + ']  ' + f.name)
    for (const line of f.error.slice(0, 8)) console.log('      ' + line)
  }
}

function main () {
  const args = process.argv.slice(2)
  const flag = name => args.includes(name)
  const value = name => (args.includes(name) ? args[args.indexOf(name) + 1] : null)
  if (flag('--default-only') || flag('--off-only')) {
    const opts = flag('--off-only') ? { dispelInstances: false } : {}
    const out = Object.fromEntries(Object.keys(BATTLES).map(name => [name, runBattle(name, opts)]))
    process.stdout.write(JSON.stringify(out, null, 2) + '\n')
    return
  }
  const table = deltaTable()
  printTable(table)
  if (value('--json')) writeFileSync(value('--json'), JSON.stringify(table, null, 2) + '\n')
  if (flag('--tests')) {
    const suite = runSuiteForcedOn()
    printSuite(suite)
    if (value('--tests-json')) writeFileSync(value('--tests-json'), JSON.stringify({ ...suite, tap: undefined }, null, 2) + '\n')
    if (value('--tests-tap')) writeFileSync(value('--tests-tap'), suite.tap)
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main()
