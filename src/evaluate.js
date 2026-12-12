// Scores a model against real reports. A battle is random, so a model is judged on how well
// its distribution matches what the reports show, not on whether it calls one fight:
//   brier       - squared error of the win probability on decided fights (0 is perfect, 0.25 is a coin flip)
//   accuracy    - share of decided fights whose winner the model favours
//   damageMape  - mean relative error of each hero's share of its side's damage
//   durationMae - mean absolute error of the fight length in seconds
import { analyze } from './analyze.js'
import { simulate, builtinModel } from './sim.js'

const mean = list => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0)

export function evaluate(reports, model = builtinModel, runs = 200) {
  const rows = []
  for (const r of reports) {
    const a = analyze(r)
    const sim = simulate(r.sides[0].heroes, r.sides[1].heroes, model, runs)
    const pA = (sim.wins[0] + sim.wins[2] / 2) / sim.runs
    const decided = a.winner === 0 || a.winner === 1
    const errs = []
    for (const j of [0, 1]) {
      const total = sim.damage[j].reduce((x, y) => x + y, 0)
      a.sides[j].heroes.forEach((h, k) => {
        if (!(h.share > 0)) return
        errs.push(Math.abs((total > 0 ? sim.damage[j][k] / total : 0) - h.share) / h.share)
      })
    }
    rows.push({
      id: r.id,
      winner: a.winner,
      pA,
      brier: decided ? (pA - (a.winner === 0 ? 1 : 0)) ** 2 : null,
      correct: decided ? (pA > 0.5 ? 0 : 1) === a.winner : null,
      damageMape: mean(errs),
      duration: a.duration,
      seconds: sim.seconds
    })
  }
  const decided = rows.filter(r => r.brier != null)
  return {
    reports: rows.length,
    decided: decided.length,
    accuracy: decided.length ? decided.filter(r => r.correct).length / decided.length : null,
    brier: mean(decided.map(r => r.brier)),
    damageMape: mean(rows.map(r => r.damageMape)),
    durationMae: mean(rows.map(r => Math.abs(r.seconds - r.duration))),
    rows
  }
}
