// Scores a model against real reports. A battle is random, so a model is judged on how well
// its distribution matches what the reports show, not on whether it calls one fight:
//   brier       - squared error of the win probability on decided fights (0 is perfect, 0.25 is a coin flip)
//   accuracy    - share of decided fights whose winner the model favours
//   damageMape  - mean relative error of each hero's share of its side's damage
//   durationMae - mean absolute error of the fight length in seconds
import { analyze } from './analyze.js'
import { toPlayer } from './players.js'
import { simulate, builtinModel } from './sim.js'
import { isPvP } from './pool.js'

const mean = list => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0)

// A report with an NPC or a monster on either side is dirty: such a side carries no final
// attributes and no skills the pool has measured, so a model can neither be calibrated nor scored
// on it. The pool never stores one (src/pool.js); every path that feeds the model drops them here.
export const cleanReports = reports => (Array.isArray(reports) ? reports : []).filter(isPvP)

// The analysis and the two player records of a report, derived once per report object and reused
// by every candidate model: a fit runs hundreds of candidates and must not re-read the action log
// for each of them. The simulator only ever sees the player record, which carries no outcome
// field, so no model can be scored against numbers it was given.
const prepared = new WeakMap()
export function prepare(report) {
  let p = prepared.get(report)
  if (!p) {
    const sides = [0, 1].map(j => {
      const s = report.sides?.[j]
      return s && Array.isArray(s.heroes) ? toPlayer(report, j) : { heroes: [] }
    })
    prepared.set(report, p = { a: analyze(report), sides })
  }
  return p
}

// The row one report contributes: what the model predicted for it against what the report shows.
// It is split out of the evaluation so a caller that simulated the report somewhere else - a
// worker thread, say - can still turn the result into the same row.
export function rowOf(report, sim) {
  const { a } = prepare(report)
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
  return {
    id: report.id,
    winner: a.winner,
    pA,
    brier: decided ? (pA - (a.winner === 0 ? 1 : 0)) ** 2 : null,
    correct: decided ? (pA > 0.5 ? 0 : 1) === a.winner : null,
    damageMape: mean(errs),
    duration: a.duration,
    seconds: sim.seconds,
    // The runs that ended with both sides level, which count as a draw; a v3 fit derives its cap
    // from them.
    draws: sim.wins[2]
  }
}

// The metrics a list of rows gives.
export function summarize(rows) {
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

// The simulator is a parameter so a version that is not the one src/sim.js ships can be scored
// with the same metrics.
export function evaluate(reports, model = builtinModel, runs = 200, simulateWith = simulate) {
  const rows = cleanReports(reports).map(r => {
    const { sides } = prepare(r)
    return rowOf(r, simulateWith(sides[0], sides[1], model, runs))
  })
  return summarize(rows)
}
