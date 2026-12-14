import { describe, it, expect } from 'vitest'
import { counterStateOf, relativeCounter, counterOver } from '../src/counterstate.js'
import { counterOf } from '../src/sim.js'
import { counterState } from '../src/dict/counterstate.js'

const model = { counter: 0.2 }
const ids = Object.keys(counterState).map(Number)
const never = ids.find(id => counterState[id][1] === 0 && counterState[id][0] >= 5)
const always = ids.find(id => counterState[id][1] === 1 && counterState[id][0] >= 5)
// A tank is countered by an aircraft and counters nothing against a tank.
const COUNTERED = ['tank', 'air']
const FREE = ['tank', 'tank']

describe('the counter state a ratio was measured in', () => {
  it('reads the hits and the countered share of a skill, and nothing for one it does not cover', () => {
    expect(counterStateOf(500955)).toEqual({ hits: counterState[500955][0], countered: counterState[500955][1] })
    expect(counterStateOf(999999)).toBeNull()
    // Every entry is a share of its own hits.
    for (const id of ids) {
      const s = counterStateOf(id)
      expect(s.hits).toBeGreaterThan(0)
      expect(s.countered).toBeGreaterThanOrEqual(0)
      expect(s.countered).toBeLessThanOrEqual(1)
    }
  })

  it('leaves a skill whose hits were never countered exactly as it was', () => {
    expect(relativeCounter(...COUNTERED, model, never)).toBe(counterOf(...COUNTERED, model))
    expect(relativeCounter(...FREE, model, never)).toBe(counterOf(...FREE, model))
  })

  it('gives a skill measured only on countered hits its counter back on a free hit', () => {
    // The ratio already carries the cut, so a countered hit lands as the ratio says...
    expect(relativeCounter(...COUNTERED, model, always)).toBeCloseTo(1, 12)
    // ...and a free hit lands for more than the ratio says.
    expect(relativeCounter(...FREE, model, always)).toBeCloseTo(1 / (1 - model.counter), 12)
  })

  it('keeps the mean over a skill\'s own hits at 1, whatever the counter is set to', () => {
    for (const counter of [0, 0.0375, 0.2, 0.5, 1]) {
      const m = { counter }
      for (const id of ids) {
        const p = counterStateOf(id).countered
        const mean = p * relativeCounter(...COUNTERED, m, id) + (1 - p) * relativeCounter(...FREE, m, id)
        expect(mean).toBeCloseTo(1, 10)
      }
    }
  })

  it('falls back to the plain counter for a skill it does not cover', () => {
    expect(relativeCounter(...COUNTERED, model, 999999)).toBe(counterOf(...COUNTERED, model))
    expect(relativeCounter(...FREE, model, 999999)).toBe(1)
    // A unit without a troop type is never cut, so its hit lands for the share the ratio was
    // measured without: above 1 whenever the ratio carries a counter.
    const p = counterStateOf(500955).countered
    expect(relativeCounter(null, 'air', model, 500955)).toBeCloseTo(1 / (1 - model.counter * p), 12)
  })
})

describe('the counter over a share the caller measured itself', () => {
  it('is the plain counter when nothing of the sort was measured', () => {
    expect(counterOver(...COUNTERED, model, 0)).toBe(counterOf(...COUNTERED, model))
    expect(counterOver(...FREE, model, 0)).toBe(1)
  })

  it('keeps the mean over the hits a cell was measured on at 1, whatever the counter is set to', () => {
    for (const counter of [0, 0.0375, 0.2, 0.5, 1]) {
      const m = { counter }
      for (const p of [0, 0.25, 0.5, 1]) {
        const mean = p * counterOver(...COUNTERED, m, p) + (1 - p) * counterOver(...FREE, m, p)
        expect(mean).toBeCloseTo(1, 10)
      }
    }
  })

  it('leaves a hit alone when the cut is total and every hit of the cell was countered', () => {
    expect(counterOver(...COUNTERED, { counter: 1 }, 1)).toBe(1)
  })
})
