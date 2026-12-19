// Offline comparison only: pass the actual admission arguments for each arm.
// No report lookup, engine execution, admission bypass or claim of gameplay equivalence.
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { isDeepStrictEqual } from 'node:util'
import { lineUp4 } from '../src/sim4.js'
import { openedLuciusAirOnlyScopes } from '../src/sim41-lucius-aircraft-scope.js'
import { openedMurphyBarrierScopes } from '../src/sim41-opened-report.js'
import { marshallRapidStartSides } from '../src/v41-marshall-rapid-start.js'

const indexes = [0, 1]
const MURPHY = 'murphy-barrier-window'
const LUCIUS = 'lucius-aircraft-recipient'
const MARSHALL = 'marshall-rapid-start'
const rules = [MURPHY, LUCIUS, MARSHALL]
const SCHEMA = 'warlog.v41.authored-admission-pair/v1'
const MAX_BYTES = 1024 * 1024
const codes = { 'same-checked-admissions': 0, 'invalid-input': 2,
  'refused-admission-change': 3, 'incomplete-admission-context': 4 }
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value)

class InputError extends TypeError {}

function scope(reports, side, rows) {
  if (reports == null) return { rows: null, reason: 'missing-report-context' }
  if (reports[side] == null) return { rows: null, reason: 'missing-side-report' }
  return { rows }
}

function checkedScopes(arm) {
  const { sides, openedReports, marshallOpenedReports } = arm ?? {}
  if (!Array.isArray(sides) || sides.length !== 2 ||
      indexes.some(i => !Array.isArray(sides[i]?.heroes) || sides[i].heroes.length !== 5 ||
        ![0, 1, 2, 3, 4].every(slot => object(sides[i].heroes[slot])))) {
    throw new InputError('Expected two five-hero working sides in each arm.')
  }
  for (const reports of [openedReports, marshallOpenedReports]) {
    if (reports != null && (!Array.isArray(reports) || reports.length !== 2 ||
        reports.some(report => report != null && !object(report)))) {
      throw new InputError('Expected a two-side opened-report array of objects or null, or no opened reports.')
    }
  }

  const murphy = openedMurphyBarrierScopes(sides, openedReports)
  const lucius = openedLuciusAirOnlyScopes(sides, openedReports)
  // Marshall's side gate has a separate host argument and needs the compiled
  // attack/slot roster. Never substitute openedReports for that argument.
  const marshall = marshallOpenedReports?.some(Boolean)
    ? marshallRapidStartSides(sides, marshallOpenedReports, sides.map(lineUp4))
    : [false, false]

  return indexes.map(side => ({
    [MURPHY]: scope(openedReports, side, murphy.filter(row => row.side === side)),
    [LUCIUS]: scope(openedReports, side, lucius.filter(row => row.side === side)),
    [MARSHALL]: scope(marshallOpenedReports, side, marshall[side] ? [true] : [])
  }))
}

const admitted = rows => rows === null ? null : rows.length > 0
function flags(scopes) {
  return scopes.map((byRule, side) => ({
    side,
    admitted: Object.fromEntries(rules.map(rule => [rule, admitted(byRule[rule].rows)])),
    unevaluated: Object.fromEntries(rules.filter(rule => byRule[rule].reason)
      .map(rule => [rule, byRule[rule].reason]))
  }))
}

/**
 * Compare opened-original admission for three V4.1 rules, side 0 then side 1.
 * Each arm is {sides, openedReports?, marshallOpenedReports?}. Report arrays
 * follow selected-side order, with null for an unavailable original.
 * Equal checked scopes do not certify an isolated edit: other rules, a rule's
 * later write/dispatch checks, models, seeds and all other inputs are untested.
 */
export function compareV41OpenedAdmissions(beforeArm, afterArm) {
  const before = checkedScopes(beforeArm), after = checkedScopes(afterArm)
  const changes = []
  for (const side of indexes) for (const rule of rules) {
    const a = before[side][rule].rows, b = after[side][rule].rows
    if (isDeepStrictEqual(a, b)) continue
    const beforeAdmitted = admitted(a), afterAdmitted = admitted(b)
    changes.push({ side, rule, beforeAdmitted, afterAdmitted,
      kind: a === null || b === null ? 'evaluation-availability'
        : beforeAdmitted !== afterAdmitted ? 'admission-flag' : 'admitted-scope' })
  }
  const arms = { before: flags(before), after: flags(after) }
  const incomplete = [...arms.before, ...arms.after].some(side => Object.keys(side.unevaluated).length > 0)
  return {
    status: changes.length ? 'refused-admission-change'
      : incomplete ? 'incomplete-admission-context' : 'same-checked-admissions',
    ...arms,
    changes
  }
}

async function readPair(args) {
  if (args.length !== 1 || args[0] !== '--stdin') {
    throw new InputError('Use --stdin with an explicit authored JSON pair, or see --help.')
  }
  const chunks = []
  let bytes = 0
  for await (const chunk of process.stdin) {
    bytes += chunk.length
    if (bytes > MAX_BYTES) throw new InputError('Authored JSON input exceeds 1 MiB.')
    chunks.push(chunk)
  }
  let input
  try { input = new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks)) }
  catch { throw new InputError('Expected UTF-8 authored JSON on stdin.') }
  if (!input.trim()) throw new InputError('Expected nonempty authored JSON on stdin.')
  let pair
  try { pair = JSON.parse(input) } catch { throw new InputError('Invalid JSON on stdin.') }
  if (!object(pair) || pair.schema !== SCHEMA || !object(pair.before) || !object(pair.after) ||
      Object.keys(pair).some(key => !['schema', 'before', 'after'].includes(key))) {
    throw new InputError('Expected {schema: "warlog.v41.authored-admission-pair/v1", before, after}.')
  }
  for (const arm of [pair.before, pair.after]) {
    if (Object.keys(arm).some(key => !['sides', 'openedReports', 'marshallOpenedReports'].includes(key))) {
      throw new InputError('Each arm must contain sides and only optional openedReports and marshallOpenedReports.')
    }
  }
  return pair
}

async function cli(args) {
  if (args.length === 1 && args[0] === '--help') {
    console.log('Usage: node scripts/compare-v41-opened-admissions.mjs --stdin < authored-pair.json')
    console.log('See docs/V41-OPENED-ADMISSION-COMPARATOR.md for the JSON schema and exit codes.')
    return
  }
  let result
  try {
    const { before, after } = await readPair(args)
    result = compareV41OpenedAdmissions(before, after)
  } catch (error) {
    result = { status: 'invalid-input', error: error instanceof InputError
      ? error.message : 'The authored arms or stdin could not be evaluated.' }
  }
  console.log(JSON.stringify(result))
  process.exitCode = codes[result.status]
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  await cli(process.argv.slice(2))
}
