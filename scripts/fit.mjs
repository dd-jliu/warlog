// Fits the trial model on the sample pool and activates it when the backtest beats the model
// that is active now. Run it from CI on a schedule, or by hand:
//   SUPABASE_URL=... SUPABASE_KEY=... node scripts/fit.mjs
// WARLOG_FIT_VERSION=3 fits the v3 flat-output model instead. The page simulates with v4, so the
// fitter fits v4 by default: a v3 model the pool activates is one the page ignores.
import { readReports, activeModel, saveModel, configured } from '../src/pool.js'
import { fit, split, canStartFrom } from '../src/fit.js'
import { evaluate } from '../src/evaluate.js'
import { builtinModel, isV3, simulate } from '../src/sim.js'
import { builtinModel4, isV4, simulate4 } from '../src/sim4.js'

const env = { SUPABASE_URL: process.env.SUPABASE_URL, SUPABASE_KEY: process.env.SUPABASE_KEY }
if (!configured(env)) { console.error('SUPABASE_URL and SUPABASE_KEY are required'); process.exit(1) }

// Both versions fit a factor per hero on top of the global parameters, so a handful of reports
// would fit the noise instead of the game. Below this the fitter does nothing at all.
const MIN_REPORTS = 12
const VERSION = process.env.WARLOG_FIT_VERSION === '3' ? 3 : 4
const isCurrent = VERSION === 4 ? isV4 : isV3
const fallback = VERSION === 4 ? builtinModel4 : builtinModel
const simulateWith = VERSION === 4 ? simulate4 : simulate

const brief = m => ({ reports: m.reports, decided: m.decided, accuracy: m.accuracy, brier: m.brier, damageMape: m.damageMape, durationMae: m.durationMae })
const loss = m => m.brier + m.damageMape

const reports = await readReports(env)
if (reports.length < MIN_REPORTS) { console.log('only ' + reports.length + ' reports in the pool; at least ' + MIN_REPORTS + ' are needed to fit'); process.exit(0) }

const { train, test, by } = split(reports)
// A model of another version is not a starting point, and it is not what the page may use, so the
// fit starts from the built-in model of the version being fitted. Neither is a model stored before
// the engine gained a switch: it was fitted without that switch and the search would never turn it
// on. The stored model still is what the page runs now, so the backtest compares against it.
const stored = await activeModel(env)
const active = isCurrent(stored?.model) ? stored.model : fallback
const fromStored = isCurrent(stored?.model) && canStartFrom(stored.model, fallback)
const base = fromStored ? stored.model : fallback
if (stored && !isCurrent(stored.model)) console.log('the active model ' + stored.id + ' is not v' + VERSION + '; starting from the built-in model')
if (stored && isCurrent(stored.model) && !fromStored) {
  const missing = Object.keys(fallback).filter(key => key !== 'id' && key !== 'hero' && !(key in stored.model))
  console.log('the active model ' + stored.id + ' predates the engine (no ' + missing.join(', ') + '); fitting from the built-in model and comparing against ' + stored.id)
}

const fitted = fit(train, { base, simulateWith })
const before = evaluate(test, active, 200, simulateWith)
const after = evaluate(test, fitted.model, 200, simulateWith)

console.log('reports', reports.length, 'train', train.length, 'test', test.length, 'split by', by)
console.log('active ', active.id, JSON.stringify(brief(before)), 'loss', loss(before).toFixed(4))
console.log('fitted ', JSON.stringify(brief(after)), 'loss', loss(after).toFixed(4))

// The switch is automatic, so the held-out reports have to say the new model is better.
if (!(loss(after) < loss(before))) { console.log('the fitted model is not better on the held-out reports; keeping ' + active.id); process.exit(0) }

const model = { ...fitted.model, id: 'fit-' + new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '') }
await saveModel(env, model, { train: train.length, test: test.length, split: by, before: brief(before), after: brief(after) })
console.log('activated', model.id)
