// Offline per-rule attribution for the released V4.1 rules. One authored pair per rule,
// compared against the same fixed-seed V4 baseline, plus a control pair that must admit
// nothing. Reads only stdin and imports no fs. An arm difference is an engine difference on
// fixed input: it is never an accuracy claim and never a decision to change the default.
import { pathToFileURL } from 'node:url'
import { builtinModel4, lineUp4, simulate4 } from '../src/sim4.js'
import { simulate4WithEngine } from '../src/sim41.js'
import { openedLuciusAirOnlyScopes } from '../src/sim41-lucius-aircraft-scope.js'
import { marshallRapidStartSides } from '../src/v41-marshall-rapid-start.js'
import { compareArms, deltaOf } from './compare-v41-whole-battle.mjs'

const MAX_RUNS = 1000
const MIN_SEED = 1
const MAX_SEED = 4294967295
const MAX_CAP = 3600
const MAX_ARMS = 32
const MAX_INPUT = 1 << 20
const USAGE = 'Usage: node scripts/attribute-v41-rules.mjs --stdin'
const ENVELOPE_KEYS = ['runs', 'seed', 'cap', 'arms']
const ARM_KEYS = ['ruleId', 'pair', 'control', 'toggle']
const NOT_COMPARED = ['opening-hp']
// This runner never supplies openedReports, marshallOpenedReports or any opening
// assumption, so an admission that needs them is reported instead of being isolated.
const RUN_OPTIONS = { taken: true }

const KINDS = new Map([
  ['lucius-team-shield-window', 'lucius-team-shield-window'],
  ['lucius-aid-shield-window', 'lucius-aid-shield-window'],
  ['fiona-tactic-recurrence', 'fiona-tactic-recurrence'],
  ['tesla-tactic-repeat-estimate', 'tesla-tactic-repeat-estimate'],
  ['sarah-aircraft-buff-window', 'sarah-aircraft-buff-window'],
  ['mcgregor-self-marker-window', 'mcgregor-self-marker-window'],
  ['scarlett-shield-window', 'scarlett-shield-window'],
  ['adam-team-defense-window', 'adam-team-defense-window'],
  ['basic-star-addition', 'basic-star-addition'],
  ['murphy-barrier-window', 'murphy-barrier-window'],
  ['kimberly-inert-trigger-suppression', 'kimberly-inert-trigger-suppression'],
  ['williams-overwhelm-clock-suppression', 'williams-overwhelm-clock-suppression'],
  ['marshall-observed-tactic-clock', 'marshall-observed-tactic-clock'],
  ['scarlett-self-shield-share-excluded', 'scarlett-self-shield-share-excluded'],
  ['lucius-aircraft-recipient-excluded', 'lucius-aircraft-recipient-excluded'],
  ['marshall-attack-window-shortened', 'marshall-attack-window-shortened']
])
const BASES = new Map([
  ['observed-nominal-lucius-team-marker-window', 'lucius-team-marker-window'],
  ['table-projected-basic-star', 'basic-star-addition'],
  ['verified-no-opening-75650', 'dva-first-normal'],
  ['assumed-no-opening-75650', 'dva-first-normal'],
  ['inert-fake-periodic-trigger-clock-removed', 'kimberly-inert-trigger-suppression']
])
// Admissions that exist only with opened original reports, a saved-opening assumption or
// the built-in demo pair. An arm that admits one is not isolable by this runner.
const OPENED_CONTEXT = new Set(['murphy-barrier-window', 'kimberly-inert-trigger-suppression',
  'marshall-observed-tactic-clock', 'dva-clock-candidate', 'mcgregor-clock-candidate',
  'lucius-aircraft-recipient-excluded', 'marshall-attack-window-shortened'])

const plain = v => !!v && typeof v === 'object' && !Array.isArray(v)
const positiveInt = v => Number.isSafeInteger(v) && v > 0
const pairOf = v => Array.isArray(v) && v.length === 2 && v.every(plain)

/** Map one engineExperiment.applied entry to the rule ids it can mean. */
export function classify(entry) {
  if (!plain(entry)) return []
  if (typeof entry.kind === 'string') return KINDS.has(entry.kind) ? [KINDS.get(entry.kind)] : []
  if (typeof entry.basis === 'string' && BASES.has(entry.basis)) return [BASES.get(entry.basis)]
  // No kind and no basis: the two opening-clock candidate lanes, which this runner
  // cannot reach without opened context.
  if (entry.heroId === 50017 && entry.skillId === 501755) return ['dva-clock-candidate']
  if (entry.heroId === 50013 && entry.skillId === 501345) return ['mcgregor-clock-candidate']
  return []
}

export function knownRuleIds() {
  return [...new Set([...KINDS.values(), ...BASES.values(), 'dva-clock-candidate', 'mcgregor-clock-candidate'])]
}

function diffPaths(a, b, base = '', out = []) {
  if (Object.is(a, b)) return out
  const shape = v => v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v
  const sa = shape(a), sb = shape(b)
  if (sa !== sb || (sa !== 'object' && sa !== 'array')) { out.push(base || '<root>'); return out }
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const path = base ? base + '.' + key : key
    if (!Object.hasOwn(a, key) || !Object.hasOwn(b, key)) { out.push(path); continue }
    diffPaths(a[key], b[key], path, out)
  }
  return out
}

const under = (path, declared) => declared.some(d => path === d || path.startsWith(d + '.'))

/** Admissions that never appear in engineExperiment.applied. */
export function hiddenScopes(pair) {
  const lucius = openedLuciusAirOnlyScopes(pair, undefined)
  const marshall = marshallRapidStartSides(pair, undefined, pair.map(lineUp4))
  return {
    luciusAirOnlyScopes: Array.isArray(lucius) ? lucius.length : -1,
    marshallRapidStartSides: Array.isArray(marshall) ? marshall.filter(Boolean).length : -1
  }
}

/** The V4.1 scheduler must add nothing when no rule is admitted. */
function stockIdentical(pair, model, runs) {
  const alpha = simulate4WithEngine(pair[0], pair[1], model, runs, { ...RUN_OPTIONS, engineVersion: 'v4.1', trace: true })
  const stock = simulate4(pair[0], pair[1], model, runs, { ...RUN_OPTIONS, engineVersion: 'v4', trace: true })
  const { engineExperiment, ...rest } = alpha
  return { applied: engineExperiment?.applied ?? [], identical: JSON.stringify(rest) === JSON.stringify(stock) }
}

export function parseEnvelope(text) {
  if (typeof text !== 'string' || !text.trim() || Buffer.byteLength(text, 'utf8') > MAX_INPUT) throw Error('invalid-input')
  let data
  try { data = JSON.parse(text) } catch { throw Error('invalid-input') }
  if (!plain(data)) throw Error('invalid-input')
  for (const key of Object.keys(data)) if (!ENVELOPE_KEYS.includes(key)) throw Error('invalid-input')
  if (!positiveInt(data.runs) || data.runs > MAX_RUNS) throw Error('invalid-input')
  if (!Number.isSafeInteger(data.seed) || data.seed < MIN_SEED || data.seed > MAX_SEED) throw Error('invalid-input')
  if (data.cap !== undefined && !(Number.isFinite(data.cap) && data.cap > 0 && data.cap <= MAX_CAP)) throw Error('invalid-input')
  if (!Array.isArray(data.arms) || !data.arms.length || data.arms.length > MAX_ARMS) throw Error('invalid-input')
  for (const arm of data.arms) {
    if (!plain(arm)) throw Error('invalid-input')
    for (const key of Object.keys(arm)) if (!ARM_KEYS.includes(key)) throw Error('invalid-input')
    if (typeof arm.ruleId !== 'string' || !arm.ruleId) throw Error('invalid-input')
    if (!pairOf(arm.pair) || !pairOf(arm.control)) throw Error('invalid-input')
    if (!Array.isArray(arm.toggle) || !arm.toggle.length || !arm.toggle.every(t => typeof t === 'string' && t)) throw Error('invalid-input')
  }
  return { runs: data.runs, seed: data.seed, cap: data.cap, arms: data.arms }
}

export function attributeRules(env) {
  const model = { ...builtinModel4, ...(env.cap === undefined ? {} : { cap: env.cap }), seed: env.seed }
  const effective = { runs: env.runs, seed: env.seed, cap: env.cap === undefined ? builtinModel4.cap : env.cap }
  const arms = []
  for (const arm of env.arms) {
    const base = compareArms({ pair: arm.pair, runs: env.runs, seed: env.seed, cap: env.cap, options: RUN_OPTIONS })
    const applied = base.arms?.['v4.1']?.engine?.applied ?? []
    const ids = applied.map(classify)
    const admitted = [...new Set(ids.flat())]
    const hidden = hiddenScopes(arm.pair)
    const controlBase = compareArms({ pair: arm.control, runs: env.runs, seed: env.seed, cap: env.cap, options: RUN_OPTIONS })
    const controlApplied = controlBase.arms?.['v4.1']?.engine?.applied ?? []
    const controlHidden = hiddenScopes(arm.control)
    const controlStock = stockIdentical(arm.control, model, env.runs)
    const changedPaths = diffPaths(arm.pair, arm.control).sort()
    const outside = changedPaths.filter(p => !under(p, arm.toggle))
    const control = {
      admitted: controlApplied.map(classify).flat(),
      hiddenScopes: controlHidden,
      stockIdentical: controlStock.identical,
      changedPaths,
      outsideToggle: outside
    }
    const record = { ruleId: arm.ruleId, admitted, applied: applied.length, hiddenScopes: hidden, control, delta: null, changed: null, reason: null, status: null }
    let failure = null
    const fail = (status, reason) => { if (!failure) failure = { status, reason } }
    if (base.status === 'incomplete') fail('unevaluable', base.reason ?? 'arm-not-evaluable')
    if (hidden.luciusAirOnlyScopes !== 0 || hidden.marshallRapidStartSides !== 0) fail('not-isolable', 'hidden-scope-admitted')
    if (!applied.length) fail('not-isolable', 'no-rule-admitted')
    if (ids.some(list => list.length !== 1)) fail('not-isolable', 'unclassified-admission')
    if (admitted.some(id => OPENED_CONTEXT.has(id))) fail('not-isolable', 'requires-opened-context')
    if (admitted.length !== 1 || admitted[0] !== arm.ruleId) fail('not-isolable', 'not-single-declared-rule')
    if (controlBase.status === 'incomplete') fail('unevaluable', 'control-not-evaluable')
    if (control.admitted.length || controlApplied.length) fail('not-isolable', 'control-admits-a-rule')
    if (controlHidden.luciusAirOnlyScopes !== 0 || controlHidden.marshallRapidStartSides !== 0) fail('not-isolable', 'control-hidden-scope-admitted')
    if (!controlStock.identical) fail('not-isolable', 'control-not-stock-identical')
    if (outside.length) fail('not-isolable', 'control-differs-outside-toggle')
    if (failure) { record.status = failure.status; record.reason = failure.reason; arms.push(record); continue }
    record.status = 'attributed'
    record.reason = null
    record.changed = base.changed
    record.delta = base.delta
    record.inputDelta = controlBase.arms.v4.ok && base.arms.v4.ok
      ? deltaOf(controlBase.arms.v4.summary, base.arms.v4.summary) : null
    arms.push(record)
  }
  const attributed = arms.every(a => a.status === 'attributed')
  return {
    status: !attributed ? 'incomplete' : arms.some(a => a.changed) ? 'changed' : 'same',
    reason: attributed ? null : 'arm-not-attributed',
    effective, notCompared: NOT_COMPARED, arms
  }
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
  const out = attributeRules(env)
  process.stdout.write(JSON.stringify(out, null, 1) + '\n')
  if (out.status === 'incomplete') return 4
  return out.status === 'changed' ? 3 : 0
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().then(code => { process.exitCode = code })
}