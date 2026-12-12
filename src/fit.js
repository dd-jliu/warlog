// Fits the global parameters of the trial model on real reports by coordinate search, then
// backtests the result on reports the fit never saw. The loss is the Brier score plus the
// damage-share error, so a model has to call wins and damage shares at the same time.
import { evaluate } from './evaluate.js'
import { builtinModel } from './sim.js'

const KEYS = ['critRate', 'critMult', 'spread', 'frontBias', 'tempo', 'weapon', 'gearDamage', 'gearHp', 'blend']
const STEP = { critRate: 0.05, critMult: 0.2, spread: 0.05, frontBias: 0.05, tempo: 6, weapon: 0.005, gearDamage: 0.002, gearHp: 0.002, blend: 0.05 }
const LIMIT = { critRate: [0, 1], critMult: [1, 4], spread: [0, 0.6], frontBias: [0, 1], tempo: [10, 240], weapon: [0, 0.05], gearDamage: [0, 0.03], gearHp: [0, 0.03], blend: [0, 1] }

export const score = (reports, model, runs = 150) => {
  const m = evaluate(reports, model, runs)
  return m.brier + m.damageMape
}

// Every third report is held out, so the backtest never sees the fit.
export function split(reports) {
  const train = [], test = []
  reports.forEach((r, i) => (i % 3 === 2 ? test : train).push(r))
  return test.length ? { train, test } : { train: reports, test: reports }
}

export function fit(train, { base = builtinModel, rounds = 3, runs = 150 } = {}) {
  let best = { ...base }
  let bestLoss = score(train, best, runs)
  for (let round = 0; round < rounds; round++) {
    for (const key of KEYS) {
      const step = STEP[key] / 2 ** round
      const [lo, hi] = LIMIT[key]
      for (const dir of [1, -1]) {
        const value = best[key] + dir * step
        if (value < lo || value > hi) continue
        const candidate = { ...best, [key]: value }
        const loss = score(train, candidate, runs)
        if (loss < bestLoss) { best = candidate; bestLoss = loss }
      }
    }
  }
  return { model: best, trainLoss: bestLoss }
}
