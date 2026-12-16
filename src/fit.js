// Fits the v3 trial model on real reports and backtests it on reports the fit never saw. The loss
// is the Brier score plus the damage-share error, so a model has to call wins and damage shares
// at the same time. `rate` is solved in closed form, the hero factors move by the ratio of the
// real share to the predicted share, and the remaining globals are searched by coordinate descent.
// A candidate is kept only when the training loss drops, so the fit never ends up worse than the
// model it started from.
import { cleanReports, evaluate, prepare } from './evaluate.js'
import { builtinModel, attackOf, counterOf, critFactorOf, defenseOf, heroFactor, isV3, simulate } from './sim.js'
import { builtinModel4, isV4, simulate4 } from './sim4.js'
import { heroArmy } from './lookup.js'

// `rate` and `defScale` are scales, so they are searched relatively; the rest absolutely.
const KEYS = ['defScale', 'spread', 'frontBias', 'rate']
const STEP = { defScale: 0.5, spread: 0.05, frontBias: 0.05, rate: 0.1 }
const LIMIT = { spread: [0, 0.6], frontBias: [0, 1] }
const RELATIVE = new Set(['defScale', 'rate'])

// v4 has no front-row bias and no defence scale: the measured damage per point of attack
// already contains the mitigation. What is left to search is the troop counter, the spread and
// the rate.
const KEYS4 = ['counter', 'spread', 'rate']
const STEP4 = { counter: 0.05, spread: 0.05, rate: 0.1 }
const LIMIT4 = { spread: [0, 0.6], counter: [0, 1] }
const RELATIVE4 = new Set(['rate'])

const mean = list => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0)
const mitigate = (m, u) => m.defScale / (m.defScale + defenseOf(u))

// The evaluator a step scores with: the one a caller brought - a pool of worker threads, say -
// when there is one, the one that runs the simulator in this thread otherwise. Both return what
// `evaluate` returns, so every step can be handed one without changing what it computes.
const evaluatorOf = (simulateWith, evaluateWith) => evaluateWith || ((reports, model, runs) => evaluate(reports, model, runs, simulateWith))

export const score = (reports, model, runs = 150, simulateWith = simulate, evaluateWith) => {
  const m = evaluatorOf(simulateWith, evaluateWith)(reports, model, runs)
  return m.brier + m.damageMape
}

// The build fingerprint of one side: every hero with its id, level, star and weapon level, and
// every piece of gear with its id, level and promotion. Two reports that field the same build
// get the same fingerprint.
const fingerprint = side => JSON.stringify((side.heroes || []).map(h => [
  h.id,
  h.level || 0,
  h.star || 0,
  h.weapon || 0,
  (h.gear || []).map(g => [g.equipId || 0, g.equipLv || 0, g.promote || 0])
]))

// Reports that share a build stay on the same side of the split, so a build the fit has seen is
// not scored as if it were new. Reports are joined through any shared build, smallest groups are
// held out first, and the split falls back to every third report when one group holds more than
// two thirds of the pool: holding that group out would leave nothing to fit on.
export function split(reports) {
  // A report with an NPC or a monster on either side is dirty and never reaches the model.
  reports = cleanReports(reports)
  const parent = reports.map((_, i) => i)
  const find = i => {
    while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i] }
    return i
  }
  const owner = new Map()
  reports.forEach((r, i) => {
    for (const side of r.sides || []) {
      const key = fingerprint(side)
      const j = owner.get(key)
      if (j === undefined) owner.set(key, i)
      else {
        const a = find(i)
        const b = find(j)
        if (a !== b) parent[a] = b
      }
    }
  })
  const groups = new Map()
  reports.forEach((r, i) => {
    const g = find(i)
    if (!groups.has(g)) groups.set(g, [])
    groups.get(g).push(r)
  })
  const list = [...groups.values()].sort((x, y) => x.length - y.length || String(x[0].id).localeCompare(String(y[0].id)))
  const byReport = () => ({
    train: reports.filter((_, i) => i % 3 !== 2),
    test: reports.filter((_, i) => i % 3 === 2),
    by: 'report'
  })
  const largest = list.length ? Math.max(...list.map(g => g.length)) : 0
  if (list.length < 2 || largest > (reports.length * 2) / 3) {
    const out = byReport()
    return out.test.length ? out : { train: reports, test: reports, by: 'report' }
  }
  const test = []
  for (const g of list) {
    if (test.length >= reports.length / 3) break
    test.push(...g)
  }
  const held = new Set(test)
  const train = reports.filter(r => !held.has(r))
  return train.length && test.length ? { train, test, by: 'build' } : { train: reports, test: reports, by: 'report' }
}

// The rate that makes the model's damage per second match the damage the reports show: the
// geometric mean of heroDamage / (unit output x duration) over both sides of every training
// report. `unit output` is what the side deals at rate 1, which already folds in the average
// mitigation each hero meets: every hit lands on one of the opposing heroes, so it is the mean
// over them of the defence cut times the troop counter.
export function deriveRate(reports, model) {
  const logs = []
  for (const r of reports) {
    const { a, sides } = prepare(r)
    if (!(a.duration > 0)) continue
    for (const j of [0, 1]) {
      const total = a.sides[j].heroDamage
      if (!(total > 0)) continue
      const foe = sides[1 - j].heroes
      const unit = sides[j].heroes.reduce((s, u) => {
        const army = heroArmy(u.id)
        const cut = foe.length ? mean(foe.map(v => mitigate(model, v) * counterOf(army, heroArmy(v.id), model))) : 1
        return cut > 0 ? s + heroFactor(u.id, model) * attackOf(u) * critFactorOf(u) * cut : s
      }, 0)
      if (!(unit > 0)) continue
      logs.push(Math.log(total / (unit * a.duration)))
    }
  }
  return logs.length ? Math.exp(mean(logs)) : model.rate
}

// v4 has no closed form for the rate, and the damage is the wrong thing to match: a fight ends
// when one side is out of hit points, so its total damage is bounded by that side and barely
// moves with the rate (0.82 to 0.91 of the reported damage from rate 0.5 to rate 5). What the rate
// sets is how long a fight lasts, and the length falls close to 1 / rate, so a multiplicative
// correction on the ratio of the simulated length to the reported one converges in a few rounds.
export function deriveRate4(reports, model, { runs = 150, rounds = 4, simulateWith = simulate4, evaluateWith } = {}) {
  const evaluateAll = evaluatorOf(simulateWith, evaluateWith)
  let rate = model.rate > 0 ? model.rate : 1
  for (let k = 0; k < rounds; k++) {
    let real = 0
    let sim = 0
    let n = 0
    const m = { ...model, rate }
    for (const row of evaluateAll(reports, m, runs).rows) {
      if (!(row.duration > 0)) continue
      real += row.duration
      sim += row.seconds
      n++
    }
    if (!n || !(real > 0) || !(sim > 0)) break
    const next = (rate * sim) / real
    if (!Number.isFinite(next) || next <= 0) break
    const moved = Math.abs(next - rate) / rate
    rate = Math.min(Math.max(next, 0.05), 20)
    if (moved < 0.01) break
  }
  return rate
}

// The cap is the time limit after which a fight counts as a draw, for a simulator that draws
// there; v4 decides such a fight by the troops each side still has and never calls this. It is
// not searched against the
// loss: a cut-off fight scores as a half win, so the loss is indifferent to it and even prefers
// it, and a search shrinks the cap until every fight is a draw. It is derived instead, as the
// smallest limit on a ladder at which the model cuts off at most `tolerance` of the training
// fights. Demanding no cut-off at all is not usable: one long fight in a few thousand would push
// the cap to the top of the ladder.
export const CAP_LADDER = [60, 90, 120, 150, 180, 210, 240, 300, 360, 480, 600]

export function deriveCap(train, model, { runs = 150, ladder = CAP_LADDER, tolerance = 0.01, simulateWith = simulate, evaluateWith } = {}) {
  const evaluateAll = evaluatorOf(simulateWith, evaluateWith)
  const total = train.length * runs
  if (!total) return model.cap
  for (const cap of ladder) {
    const draws = evaluateAll(train, { ...model, cap }, runs).rows.reduce((s, r) => s + r.draws, 0)
    if (draws / total <= tolerance) return cap
  }
  return ladder[ladder.length - 1]
}

// One step of the hero factors: compare each hero's real share of its side's damage with the
// share the model predicts, move the factor by that ratio shrunk toward 1 with a pseudo-count of
// `shrink` observations, then renormalise so the geometric mean of the factors stays 1 and the
// scale stays in `rate`.
export function fitHeroes(reports, model, { runs = 150, shrink = 2, simulateWith = simulate } = {}) {
  const real = new Map()
  const pred = new Map()
  const seen = new Map()
  for (const r of reports) {
    const { a, sides } = prepare(r)
    const sim = simulateWith(sides[0], sides[1], model, runs)
    for (const j of [0, 1]) {
      const total = sim.damage[j].reduce((x, y) => x + y, 0)
      a.sides[j].heroes.forEach((h, k) => {
        if (!(h.share > 0) || !(total > 0)) return
        const share = sim.damage[j][k] / total
        if (!(share > 0)) return
        real.set(h.id, (real.get(h.id) || 0) + h.share)
        pred.set(h.id, (pred.get(h.id) || 0) + share)
        seen.set(h.id, (seen.get(h.id) || 0) + 1)
      })
    }
  }
  if (!seen.size) return model
  const hero = { ...model.hero }
  for (const [id, n] of seen) {
    const ratio = real.get(id) / pred.get(id)
    if (!(ratio > 0) || !Number.isFinite(ratio)) continue
    hero[id] = heroFactor(id, model) * Math.pow(ratio, n / (n + shrink))
  }
  const ids = Object.keys(hero).filter(id => hero[id] > 0)
  if (!ids.length) return model
  const g = Math.exp(mean(ids.map(id => Math.log(hero[id]))))
  for (const id of ids) hero[id] /= g
  return { ...model, hero }
}

// The troop type a side is mostly made of, or null when no type holds a clear majority.
const majorityArmy = side => {
  const count = { tank: 0, missile: 0, air: 0 }
  for (const h of side?.heroes || []) {
    const army = heroArmy(h.id)
    if (army && count[army] != null) count[army]++
  }
  const sorted = Object.entries(count).sort((x, y) => y[1] - x[1])
  return sorted[0][1] > 0 && sorted[0][1] > sorted[1][1] ? sorted[0][0] : null
}

// One step of the hero factors per opposing troop type: the same comparison as fitHeroes, for the
// shares a hero deals against a side that is mostly one troop type. The correction multiplies the
// pooled factor. Only heroes the pool has seen `minSeen` times are touched and a cell needs
// `minCell` observations of its own, so a hero the pool barely knows keeps one factor; and the
// corrections of a context are renormalised to a geometric mean of 1, so that context as a whole
// does not move and the rate keeps its meaning.
export function fitHeroesByArmy(reports, model, { runs = 150, shrink = 2, minSeen = 20, minCell = 5, simulateWith = simulate } = {}) {
  const real = new Map(), pred = new Map(), cellSeen = new Map(), heroSeen = new Map()
  for (const r of reports) {
    const { a, sides } = prepare(r)
    const sim = simulateWith(sides[0], sides[1], model, runs)
    for (const j of [0, 1]) {
      const total = sim.damage[j].reduce((x, y) => x + y, 0)
      const ctx = majorityArmy(sides[1 - j])
      a.sides[j].heroes.forEach((h, k) => {
        if (!(h.share > 0) || !(total > 0)) return
        const share = sim.damage[j][k] / total
        if (!(share > 0)) return
        heroSeen.set(h.id, (heroSeen.get(h.id) || 0) + 1)
        if (!ctx) return
        const key = h.id + '|' + ctx
        real.set(key, (real.get(key) || 0) + h.share)
        pred.set(key, (pred.get(key) || 0) + share)
        cellSeen.set(key, (cellSeen.get(key) || 0) + 1)
      })
    }
  }
  // Start from the corrections the model already carries: each step moves what the model still
  // gets wrong, not what it was wrong about before.
  const by = {}
  for (const [id, m] of Object.entries(model.heroBy || {})) {
    for (const [ctx, f] of Object.entries(m || {})) if (typeof f === 'number' && f > 0) (by[id] ||= {})[ctx] = f
  }
  for (const [key, n] of cellSeen) {
    const [id, ctx] = key.split('|')
    // heroSeen is keyed by the hero id the report carries, which is a number; the key of a cell is
    // a string, so it has to be read back as one.
    if ((heroSeen.get(Number(id)) || 0) < minSeen || n < minCell) continue
    const ratio = real.get(key) / pred.get(key)
    if (!(ratio > 0) || !Number.isFinite(ratio)) continue
    ;(by[id] ||= {})[ctx] = (by[id][ctx] || 1) * Math.pow(ratio, n / (n + shrink))
  }
  const contexts = new Set()
  for (const m of Object.values(by)) for (const ctx of Object.keys(m)) contexts.add(ctx)
  for (const ctx of contexts) {
    const ids = Object.keys(by).filter(id => by[id][ctx] != null)
    if (!ids.length) continue
    const g = Math.exp(mean(ids.map(id => Math.log(by[id][ctx]))))
    for (const id of ids) by[id][ctx] /= g
  }
  return { ...model, heroBy: by }
}

// Whether a stored model can be the starting point of a fit. A model fitted before the engine
// gained a switch was fitted without it, and the search only moves the parameters it knows, so
// the fit would never turn that switch on. Such a model is still what the page runs now, so the
// backtest compares against it all the same; only the starting point changes. The id is the fit's
// own and the hero factors are per hero, so neither is asked for.
export const canStartFrom = (model, builtin) => {
  if (!model) return false
  return Object.entries(builtin).every(([key, value]) => key === 'id' || key === 'hero' || typeof value === 'object' || key in model)
}

// The parameters a model version is fitted with, the simulator that scores it and the way its
// rate is derived.
const specOf = model => (isV4(model)
  ? { version: 4, base: builtinModel4, simulate: simulate4, keys: KEYS4, step: STEP4, limit: LIMIT4, relative: RELATIVE4, derive: (reports, m, opts) => deriveRate4(reports, m, opts) }
  : { version: 3, base: builtinModel, simulate, keys: KEYS, step: STEP, limit: LIMIT, relative: RELATIVE, derive: (reports, m) => deriveRate(reports, m) })

export function fit(train, { base = builtinModel, rounds = 3, runs = 150, rateRuns = Math.min(30, runs), shrink = 2, simulateWith, evaluateWith, contextFactors = true } = {}) {
  // A report with an NPC or a monster on either side is dirty and never reaches the model.
  train = cleanReports(train)
  const spec = specOf(base)
  const run = simulateWith || spec.simulate
  // The rate solve only needs the ratio of the simulated length to the reported one, and that
  // ratio is stable at a fraction of the runs: thirty runs over the whole training set land
  // within 0.2% of the rate a hundred and fifty give, at a fifth of the cost. It is more than
  // half of everything a fit simulates, so it is solved at its own run count.
  const derive = (reports, m) => spec.derive(reports, m, { runs: rateRuns, simulateWith: run, evaluateWith })
  // A model of another version cannot be the starting point: it rebuilds attributes the report
  // already carries, and the search would move parameters that version does not have.
  const known = spec.version === 4 ? isV4(base) : isV3(base)
  let best = known ? { ...base, hero: { ...(base.hero || {}) } } : { ...spec.base, hero: {} }
  // v3 scores a fight that runs out of time as a draw, so the search runs at a cap that does not
  // cut fights off and a candidate is never rewarded for turning a fight into a draw. v4 decides
  // such a fight by the troops each side still has, so its cap is the time limit of the game and
  // the fit leaves it alone - a stored model that carries an older, shorter cap moves to it.
  if (spec.version === 3) best = { ...best, cap: deriveCap(train, best, { runs, simulateWith: run, evaluateWith }) }
  else best = { ...best, cap: spec.base.cap }
  let bestLoss = score(train, best, runs, run, evaluateWith)
  const accept = candidate => {
    const loss = score(train, candidate, runs, run, evaluateWith)
    if (loss < bestLoss) { best = candidate; bestLoss = loss }
  }
  for (let round = 0; round < rounds; round++) {
    const withHeroes = fitHeroes(train, best, { runs, shrink, simulateWith: run })
    accept({ ...withHeroes, rate: derive(train, withHeroes) })
    // v4 reads a hero factor per opposing troop type; the candidate is kept only when the training
    // loss drops, like every other step.
    if (spec.version === 4 && contextFactors) {
      const byArmy = fitHeroesByArmy(train, best, { runs, shrink, simulateWith: run })
      accept({ ...byArmy, rate: derive(train, byArmy) })
    }
    for (const key of spec.keys) {
      const step = spec.step[key] / 2 ** round
      const [lo, hi] = spec.limit[key] || [0, Infinity]
      const anchor = key === 'rate' ? derive(train, best) : best[key]
      const values = spec.relative.has(key)
        ? (key === 'rate' ? [anchor, anchor * (1 + step), anchor * (1 - step)] : [anchor * (1 + step), anchor * (1 - step)])
        : [anchor + step, anchor - step]
      for (const value of values) {
        if (!(value > 0) || value < lo || value > hi) continue
        const candidate = { ...best, [key]: value }
        // Every other key changes the unit output or the mitigation, so the rate is derived again.
        if (key !== 'rate') candidate.rate = derive(train, candidate)
        accept(candidate)
      }
    }
  }
  // The parameters moved, so the fights may need a different limit.
  if (spec.version === 3) {
    const cap = deriveCap(train, best, { runs, simulateWith: run, evaluateWith })
    if (cap !== best.cap) { best = { ...best, cap }; bestLoss = score(train, best, runs, run, evaluateWith) }
  }
  return { model: best, trainLoss: bestLoss }
}
