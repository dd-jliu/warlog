// Offline whole-battle A/B: one authored pair, one model, one seed and one run count,
// evaluated through engineVersion v4 and v4.1. Reads only stdin and imports no fs.
// An arm difference is an engine difference on fixed input, never an accuracy claim.
import { pathToFileURL } from 'node:url'
import { builtinModel4, simulate4 } from '../src/sim4.js'
import { simulate4WithEngine } from '../src/sim41.js'

const BOOLEAN_OPTIONS = ['taken', 'allowOpeningSpeedAssumption', 'allowSavedOpeningAssumption']
const ARRAY_OPTIONS = ['openedReports', 'marshallOpenedReports']
const OPTION_KEYS = [...BOOLEAN_OPTIONS, ...ARRAY_OPTIONS]
const ENVELOPE_KEYS = ['pair', 'runs', 'seed', 'cap', 'options']
const MAX_RUNS = 1000
// The engine turns the seed into a 32-bit value and treats 0 as 1, so only this range makes
// the stated seed equal the seed the generator actually starts from.
const MIN_SEED = 1
const MAX_SEED = 4294967295
// The engine multiplies the cap by 1000 without a ceiling, so a cap above this is refused.
const MAX_CAP = 3600
const MAX_INPUT = 1 << 20
const USAGE = 'Usage: node scripts/compare-v41-whole-battle.mjs --stdin'
// Opening HP is not compared: this runner reads no HP series from either arm.
const NOT_COMPARED = ['opening-hp']

const plain = v => !!v && typeof v === 'object' && !Array.isArray(v)
const positiveInt = v => Number.isSafeInteger(v) && v > 0
// Per-side hero rows: two sides, each with at least one finite entry.
const heroRows = v => Array.isArray(v) && v.length === 2
  && v.every(side => Array.isArray(side) && side.length > 0 && side.every(Number.isFinite))

export function parseEnvelope(text) {
  if (typeof text !== 'string' || !text.trim() || Buffer.byteLength(text, 'utf8') > MAX_INPUT) throw Error('invalid-input')
  let data
  try { data = JSON.parse(text) } catch { throw Error('invalid-input') }
  if (!plain(data)) throw Error('invalid-input')
  for (const key of Object.keys(data)) if (!ENVELOPE_KEYS.includes(key)) throw Error('invalid-input')
  if (!Array.isArray(data.pair) || data.pair.length !== 2 || !data.pair.every(plain)) throw Error('invalid-input')
  if (!positiveInt(data.runs) || data.runs > MAX_RUNS) throw Error('invalid-input')
  if (!Number.isSafeInteger(data.seed) || data.seed < MIN_SEED || data.seed > MAX_SEED) throw Error('invalid-input')
  if (data.cap !== undefined && !(Number.isFinite(data.cap) && data.cap > 0 && data.cap <= MAX_CAP)) throw Error('invalid-input')
  const options = data.options ?? {}
  if (!plain(options)) throw Error('invalid-input')
  for (const key of Object.keys(options)) {
    if (!OPTION_KEYS.includes(key)) throw Error('invalid-input')
    if (BOOLEAN_OPTIONS.includes(key) && typeof options[key] !== 'boolean') throw Error('invalid-input')
    if (ARRAY_OPTIONS.includes(key) && !Array.isArray(options[key])) throw Error('invalid-input')
  }
  return { pair: data.pair, runs: data.runs, seed: data.seed, cap: data.cap, options }
}

const modelFor = env => ({ ...builtinModel4, ...(env.cap === undefined ? {} : { cap: env.cap }), seed: env.seed })

// The values the engine really runs with, so a reader never has to infer a default.
export function effectiveOf(env) {
  return { runs: env.runs, seed: env.seed, cap: env.cap === undefined ? builtinModel4.cap : env.cap }
}

const winsOf = wins => Array.isArray(wins) && wins.length === 3 && wins.every(Number.isFinite)
  ? { side0: wins[0], side1: wins[1], draw: wins[2] } : null

// The trace keeps the first run only, so the first-run totals are a first-run observation.
const hitsOf = trace => Array.isArray(trace) && trace.length > 0 && trace.every(a => Array.isArray(a?.hits))
  ? trace.reduce((n, a) => n + a.hits.length, 0) : null

const firstActionOf = entry => entry && ['side', 'slot', 'heroId', 'skillId'].every(k => Number.isSafeInteger(entry[k]))
  ? { side: entry.side, slot: entry.slot, heroId: entry.heroId, skillId: entry.skillId } : null

export function summarize(res) {
  return {
    runs: Number.isFinite(res?.runs) ? res.runs : null,
    wins: winsOf(res?.wins),
    seconds: Number.isFinite(res?.seconds) ? res.seconds : null,
    // Model gross values produced by this simulation, never a game measurement.
    grossDamage: heroRows(res?.damage) ? res.damage : null,
    grossTaken: heroRows(res?.taken) ? res.taken : null,
    opening: {
      firstActionMs: Number.isFinite(res?.trace?.[0]?.t) ? res.trace[0].t : null,
      firstAction: firstActionOf(res?.trace?.[0])
    },
    firstRun: {
      actions: Array.isArray(res?.trace) ? res.trace.length : null,
      hits: hitsOf(res?.trace)
    }
  }
}

// An arm that produced no simulated battle must not read as an unchanged arm.
export function unevaluableReason(summary) {
  if (!summary) return 'no-summary'
  if (!(summary.runs > 0)) return 'no-run-count'
  if (!summary.wins) return 'no-win-counters'
  if (summary.seconds === null) return 'no-duration'
  if (!heroRows(summary.grossDamage)) return 'no-hero-damage'
  if (!(summary.firstRun.actions > 0)) return 'no-simulated-actions'
  if (summary.firstRun.hits === null) return 'no-first-run-hits'
  if (summary.opening.firstActionMs === null) return 'no-opening-time'
  // A clock and a hit list without an actor would describe an opening nobody can identify.
  if (summary.opening.firstAction === null) return 'no-opening-actor'
  return null
}

const diffTree = (a, b) => {
  if (!heroRows(a) || !heroRows(b)) return null
  if (a[0].length !== b[0].length || a[1].length !== b[1].length) return null
  return b.map((side, i) => side.map((v, j) => v - a[i][j]))
}
const diff = (x, y) => (typeof x === 'number' && typeof y === 'number') ? y - x : null

// a is the V4 summary, b is the V4.1 summary; every entry is b minus a.
export function deltaOf(a, b) {
  return {
    wins: a.wins && b.wins
      ? { side0: diff(a.wins.side0, b.wins.side0), side1: diff(a.wins.side1, b.wins.side1), draw: diff(a.wins.draw, b.wins.draw) }
      : null,
    seconds: diff(a.seconds, b.seconds),
    grossDamage: diffTree(a.grossDamage, b.grossDamage),
    grossTaken: diffTree(a.grossTaken, b.grossTaken),
    opening: {
      firstActionMs: diff(a.opening.firstActionMs, b.opening.firstActionMs),
      firstActionSame: JSON.stringify(a.opening.firstAction) === JSON.stringify(b.opening.firstAction)
    },
    firstRun: {
      actions: diff(a.firstRun.actions, b.firstRun.actions),
      hits: diff(a.firstRun.hits, b.firstRun.hits)
    }
  }
}

const numbersOf = v => {
  if (typeof v === 'number') return [v]
  if (Array.isArray(v)) return v.flatMap(numbersOf)
  if (v && typeof v === 'object') return Object.values(v).flatMap(numbersOf)
  return []
}

const deltaNumbers = delta => [
  ...numbersOf(delta.wins), delta.seconds, ...numbersOf(delta.grossDamage), ...numbersOf(delta.grossTaken),
  delta.opening.firstActionMs, delta.firstRun.actions, delta.firstRun.hits
].filter(v => typeof v === 'number')

const deltaComplete = (delta, a, b) => delta.wins !== null && delta.seconds !== null && delta.grossDamage !== null
  && ((a.grossTaken === null && b.grossTaken === null) || delta.grossTaken !== null)

const rosterOf = pair => pair.map(side => Array.isArray(side?.heroes)
  ? side.heroes.map(h => Number.isSafeInteger(h?.id) ? h.id : null) : null)

export function compareArms(env) {
  const model = modelFor(env)
  const effective = effectiveOf(env)
  const arms = {}
  for (const engineVersion of ['v4', 'v4.1']) {
    let summary = null
    let engine = null
    try {
      const res = simulate4WithEngine(env.pair[0], env.pair[1], model, env.runs, { ...env.options, engineVersion, trace: true })
      summary = summarize(res)
      engine = engineVersion === 'v4.1' && res?.engineExperiment
        ? { requested: res.engineExperiment.requested ?? null, effective: res.engineExperiment.effective ?? null,
            reason: res.engineExperiment.reason ?? null, applied: res.engineExperiment.applied ?? [] }
        : null
    } catch (error) {
      arms[engineVersion] = { ok: false, reason: 'engine-error: ' + String(error?.message ?? error) }
      continue
    }
    const reason = unevaluableReason(summary)
    arms[engineVersion] = reason ? { ok: false, reason, summary, engine } : { ok: true, summary, engine }
  }
  const roster = rosterOf(env.pair)
  const base = { effective, notCompared: NOT_COMPARED, roster, arms }
  if (!arms.v4.ok || !arms['v4.1'].ok) {
    return { status: 'incomplete', reason: 'arm-not-evaluable', changed: null, delta: null, ...base }
  }
  const delta = deltaOf(arms.v4.summary, arms['v4.1'].summary)
  if (!deltaComplete(delta, arms.v4.summary, arms['v4.1'].summary)) {
    return { status: 'incomplete', reason: 'arm-shape-mismatch', changed: null, delta, ...base }
  }
  const changed = deltaNumbers(delta).some(v => v !== 0) || delta.opening.firstActionSame === false
  return { status: changed ? 'changed' : 'same', reason: null, changed, delta, ...base }
}

// The V4 arm must stay exactly the stock call, so a difference can only come from the engine.
export function stockV4(env) {
  return summarize(simulate4(env.pair[0], env.pair[1], modelFor(env), env.runs, { ...env.options, engineVersion: 'v4', trace: true }))
}

async function main() {
  if (!process.argv.includes('--stdin')) { process.stderr.write(USAGE + '\n'); return 2 }
  const chunks = []
  let size = 0
  for await (const chunk of process.stdin) {
    size += chunk.length
    if (size > MAX_INPUT) { process.stderr.write('invalid-input\n'); return 2 }
    chunks.push(chunk)
  }
  let env
  try { env = parseEnvelope(Buffer.concat(chunks).toString('utf8')) } catch { process.stderr.write('invalid-input\n'); return 2 }
  const out = compareArms(env)
  process.stdout.write(JSON.stringify(out, null, 1) + '\n')
  if (out.status === 'incomplete') return 4
  return out.changed ? 3 : 0
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().then(code => { process.exitCode = code })
}
