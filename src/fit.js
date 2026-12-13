// Fits the v3 trial model on real reports and backtests it on reports the fit never saw. The loss
// is the Brier score plus the damage-share error, so a model has to call wins and damage shares
// at the same time. `rate` is solved in closed form, the hero factors move by the ratio of the
// real share to the predicted share, and the remaining globals are searched by coordinate descent.
// A candidate is kept only when the training loss drops, so the fit never ends up worse than the
// model it started from.
import { evaluate, prepare } from './evaluate.js'
import { builtinModel, attackOf, counterOf, critFactorOf, defenseOf, heroFactor, isV3, simulate } from './sim.js'
import { heroArmy } from './lookup.js'

// `rate` and `defScale` are scales, so they are searched relatively; the rest absolutely.
const KEYS = ['defScale', 'spread', 'frontBias', 'rate']
const STEP = { defScale: 0.5, spread: 0.05, frontBias: 0.05, rate: 0.1 }
const LIMIT = { spread: [0, 0.6], frontBias: [0, 1] }
const RELATIVE = new Set(['defScale', 'rate'])

const mean = list => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0)
const mitigate = (m, u) => m.defScale / (m.defScale + defenseOf(u))

export const score = (reports, model, runs = 150) => {
  const m = evaluate(reports, model, runs)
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

// The cap is the time limit after which a fight counts as a draw. It is not searched against the
// loss: a cut-off fight scores as a half win, so the loss is indifferent to it and even prefers
// it, and a search shrinks the cap until every fight is a draw. It is derived instead, as the
// smallest limit on a ladder at which the model cuts off at most `tolerance` of the training
// fights. Demanding no cut-off at all is not usable: one long fight in a few thousand would push
// the cap to the top of the ladder.
export const CAP_LADDER = [60, 90, 120, 150, 180, 210, 240, 300, 360, 480, 600]

export function deriveCap(train, model, { runs = 150, ladder = CAP_LADDER, tolerance = 0.01 } = {}) {
  const fights = train.map(r => prepare(r).sides)
  const total = fights.length * runs
  if (!total) return model.cap
  for (const cap of ladder) {
    const m = { ...model, cap }
    let draws = 0
    for (const [a, b] of fights) draws += simulate(a, b, m, runs).wins[2]
    if (draws / total <= tolerance) return cap
  }
  return ladder[ladder.length - 1]
}

// One step of the hero factors: compare each hero's real share of its side's damage with the
// share the model predicts, move the factor by that ratio shrunk toward 1 with a pseudo-count of
// `shrink` observations, then renormalise so the geometric mean of the factors stays 1 and the
// scale stays in `rate`.
export function fitHeroes(reports, model, { runs = 150, shrink = 2 } = {}) {
  const real = new Map()
  const pred = new Map()
  const seen = new Map()
  for (const r of reports) {
    const { a, sides } = prepare(r)
    const sim = simulate(sides[0], sides[1], model, runs)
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

export function fit(train, { base = builtinModel, rounds = 3, runs = 150, shrink = 2 } = {}) {
  // A model of another version has no defScale and rebuilds attributes the report already
  // carries, so it cannot be the starting point.
  let best = isV3(base) ? { ...base, hero: { ...base.hero } } : { ...builtinModel, hero: {} }
  // The search runs at a cap that does not cut fights off, so a candidate is never rewarded for
  // turning a fight into a draw.
  best = { ...best, cap: deriveCap(train, best, { runs }) }
  let bestLoss = score(train, best, runs)
  const accept = candidate => {
    const loss = score(train, candidate, runs)
    if (loss < bestLoss) { best = candidate; bestLoss = loss }
  }
  for (let round = 0; round < rounds; round++) {
    const withHeroes = fitHeroes(train, best, { runs, shrink })
    accept({ ...withHeroes, rate: deriveRate(train, withHeroes) })
    for (const key of KEYS) {
      const step = STEP[key] / 2 ** round
      const [lo, hi] = LIMIT[key] || [0, Infinity]
      const anchor = key === 'rate' ? deriveRate(train, best) : best[key]
      const values = RELATIVE.has(key)
        ? (key === 'rate' ? [anchor, anchor * (1 + step), anchor * (1 - step)] : [anchor * (1 + step), anchor * (1 - step)])
        : [anchor + step, anchor - step]
      for (const value of values) {
        if (!(value > 0) || value < lo || value > hi) continue
        const candidate = { ...best, [key]: value }
        // Every other key changes the unit output or the mitigation, so the closed-form rate is
        // derived again.
        if (key !== 'rate') candidate.rate = deriveRate(train, candidate)
        accept(candidate)
      }
    }
  }
  // The parameters moved, so the fights may need a different limit.
  const cap = deriveCap(train, best, { runs })
  if (cap !== best.cap) { best = { ...best, cap }; bestLoss = score(train, best, runs) }
  return { model: best, trainLoss: bestLoss }
}
