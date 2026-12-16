// Fits the trial model on the sample pool and activates it when the backtest beats the model
// that is active now. Run it from CI on a schedule, or by hand:
//   SUPABASE_URL=... SUPABASE_SERVICE_KEY=... node scripts/fit.mjs
// SUPABASE_KEY is accepted as well and means the same thing here: the fitter reads reports and
// writes models, and the RLS policies in the README let only a service key do either.
// WARLOG_FIT_VERSION=3 fits the v3 flat-output model instead. The page simulates with v4, so the
// fitter fits v4 by default: a v3 model the pool activates is one the page ignores.
// WARLOG_FIT_ACTIVATE=always stores the fit even when the held-out reports prefer the active model;
// the comparison is printed and stored either way, so what the switch cost stays on record.
import { readReports, activeModel, saveModel, configured } from '../src/pool.js'
import { createPool } from './fit-pool.mjs'
import { fit, split, canStartFrom } from '../src/fit.js'
import { evaluate } from '../src/evaluate.js'
import { builtinModel, isV3, simulate } from '../src/sim.js'
import { builtinModel4, isV4, simulate4 } from '../src/sim4.js'

const serviceKey = process.env.SUPABASE_SERVICE_KEY
const env = {
  SUPABASE_URL: process.env.SUPABASE_URL,
  // src/pool.js reads reports and writes models with SUPABASE_KEY, so that is where the key the
  // fitter is allowed to use goes: the service key when there is one, the plain key otherwise.
  SUPABASE_KEY: serviceKey || process.env.SUPABASE_KEY,
  SUPABASE_SERVICE_KEY: serviceKey,
}
if (!configured(env)) { console.error('SUPABASE_URL and SUPABASE_SERVICE_KEY (or SUPABASE_KEY) are required'); process.exit(1) }

// The role a Supabase key carries, or null when the key is not a JWT and says nothing about it.
const keyRole = key => {
  try {
    const payload = JSON.parse(Buffer.from(key.split('.')[1], 'base64url').toString('utf8'))
    return typeof payload.role === 'string' ? payload.role : null
  } catch { return null }
}

// Both versions fit a factor per hero on top of the global parameters, so a handful of reports
// would fit the noise instead of the game. Below this the fitter does nothing at all.
const MIN_REPORTS = 12
const VERSION = process.env.WARLOG_FIT_VERSION === '3' ? 3 : 4
// The scheduled run keeps the gate; only a dispatch that asks for it activates a losing fit.
const FORCE = process.env.WARLOG_FIT_ACTIVATE === 'always'
const isCurrent = VERSION === 4 ? isV4 : isV3
const fallback = VERSION === 4 ? builtinModel4 : builtinModel
const simulateWith = VERSION === 4 ? simulate4 : simulate

const brief = m => ({ reports: m.reports, decided: m.decided, accuracy: m.accuracy, brier: m.brier, damageMape: m.damageMape, durationMae: m.durationMae })
const loss = m => m.brier + m.damageMape

const reports = await readReports(env)
// An empty pool from a key without SELECT on reports is not an empty pool, it is a key that was
// never allowed to look: the policies in the README give anon an INSERT on reports and nothing
// else, so PostgREST answers such a read with no rows at all and the fitter would idle forever.
if (reports.length === 0) {
  const role = keyRole(env.SUPABASE_KEY)
  if (role && role !== 'service_role') {
    console.error('this key has no SELECT permission on the reports table (role ' + role + '); the RLS policies in the README only give anon INSERT')
    process.exit(1)
  }
}
if (reports.length < MIN_REPORTS) { console.log('only ' + reports.length + ' reports in the pool; at least ' + MIN_REPORTS + ' are needed to fit'); process.exit(0) }

const { train, test, by } = split(reports)
// A model of another version is not a starting point, and it is not what the page may use, so the
// fit starts from the built-in model of the version being fitted. Neither is a model stored before
// the engine gained a switch: it was fitted without that switch and the search would never turn it
// on. The stored model still is what the page runs now, so the backtest compares against it.
// WARLOG_FIT_FROM=builtin starts the fit from the built-in model even when the stored one is a
// legal starting point: a search only keeps a candidate that lowers the training loss, so a
// parameter the stored model sits on may never move. The backtest still compares against the
// stored model, and the new model is activated only when it wins.
const stored = await activeModel(env)
const active = isCurrent(stored?.model) ? stored.model : fallback
const fromBuiltin = process.env.WARLOG_FIT_FROM === 'builtin'
const fromStored = !fromBuiltin && isCurrent(stored?.model) && canStartFrom(stored.model, fallback)
const base = fromStored ? stored.model : fallback
if (stored && !isCurrent(stored.model)) console.log('the active model ' + stored.id + ' is not v' + VERSION + '; starting from the built-in model')
if (stored && isCurrent(stored.model) && fromBuiltin) console.log('WARLOG_FIT_FROM=builtin: fitting from the built-in model and comparing against ' + stored.id)
if (stored && isCurrent(stored.model) && !fromBuiltin && !fromStored) {
  const missing = Object.keys(fallback).filter(key => key !== 'id' && key !== 'hero' && !(key in stored.model))
  console.log('the active model ' + stored.id + ' predates the engine (no ' + missing.join(', ') + '); fitting from the built-in model and comparing against ' + stored.id)
}

// The whole training set is scored about eighty times, so the pool spreads the reports over the
// cores and returns what src/evaluate.js returns. WARLOG_FIT_WORKERS=0 keeps it in this thread.
const pool = createPool(reports, { version: VERSION })
const scoreWith = pool ? pool.evaluate : (list, model, runs) => evaluate(list, model, runs, simulateWith)
let fitted, before, after
try {
  fitted = fit(train, { base, simulateWith, evaluateWith: pool ? pool.evaluate : undefined })
  before = scoreWith(test, active, 200)
  after = scoreWith(test, fitted.model, 200)
} finally {
  pool?.close()
}

console.log('reports', reports.length, 'train', train.length, 'test', test.length, 'split by', by)
console.log('active ', active.id, JSON.stringify(brief(before)), 'loss', loss(before).toFixed(4), 'cap', active.cap)
console.log('fitted ', JSON.stringify(brief(after)), 'loss', loss(after).toFixed(4), 'cap', fitted.model.cap)

// The switch is automatic, so the held-out reports have to say the new model is better.
const better = loss(after) < loss(before)
if (!better && !FORCE) { console.log('the fitted model is not better on the held-out reports; keeping ' + active.id); process.exit(0) }
if (!better) console.log('WARLOG_FIT_ACTIVATE=always: the fitted model is not better on the held-out reports and is activated anyway')

const model = { ...fitted.model, id: 'fit-' + new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '') }
await saveModel(env, model, { train: train.length, test: test.length, split: by, before: brief(before), after: brief(after), forced: !better })
console.log('activated', model.id)
