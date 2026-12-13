// Fits the trial model on the sample pool and activates it when the backtest beats the model
// that is active now. Run it from CI on a schedule, or by hand:
//   SUPABASE_URL=... SUPABASE_KEY=... node scripts/fit.mjs
import { readReports, activeModel, saveModel, configured } from '../src/pool.js'
import { fit, split } from '../src/fit.js'
import { evaluate } from '../src/evaluate.js'
import { builtinModel, isV3 } from '../src/sim.js'

const env = { SUPABASE_URL: process.env.SUPABASE_URL, SUPABASE_KEY: process.env.SUPABASE_KEY }
if (!configured(env)) { console.error('SUPABASE_URL and SUPABASE_KEY are required'); process.exit(1) }

// v3 fits a factor per hero on top of the global parameters, so a handful of reports would fit
// the noise instead of the game. Below this the fitter does nothing at all.
const MIN_REPORTS = 12

const brief = m => ({ reports: m.reports, decided: m.decided, accuracy: m.accuracy, brier: m.brier, damageMape: m.damageMape, durationMae: m.durationMae })
const loss = m => m.brier + m.damageMape

const reports = await readReports(env)
if (reports.length < MIN_REPORTS) { console.log('only ' + reports.length + ' reports in the pool; at least ' + MIN_REPORTS + ' are needed to fit'); process.exit(0) }

const { train, test, by } = split(reports)
// A model of another version rebuilds attributes the report already carries. It is not a
// starting point, and it is not what the page may use, so the fit starts from the built-in model.
const stored = await activeModel(env)
const current = isV3(stored?.model) ? stored.model : builtinModel
if (stored && !isV3(stored.model)) console.log('the active model ' + stored.id + ' is not v3; starting from the built-in model')

const fitted = fit(train, { base: current })
const before = evaluate(test, current)
const after = evaluate(test, fitted.model)

console.log('reports', reports.length, 'train', train.length, 'test', test.length, 'split by', by)
console.log('active ', current.id, JSON.stringify(brief(before)), 'loss', loss(before).toFixed(4))
console.log('fitted ', JSON.stringify(brief(after)), 'loss', loss(after).toFixed(4))

// The switch is automatic, so the held-out reports have to say the new model is better.
if (!(loss(after) < loss(before))) { console.log('the fitted model is not better on the held-out reports; keeping ' + current.id); process.exit(0) }

const model = { ...fitted.model, id: 'fit-' + new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '') }
await saveModel(env, model, { train: train.length, test: test.length, split: by, before: brief(before), after: brief(after) })
console.log('activated', model.id)
