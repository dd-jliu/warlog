import { describe, it, expect } from 'vitest'
import { simulate, lineUp, builtinModel } from '../src/sim.js'

const hero = (hp, weapon = 0, gear = []) => ({ hp, weapon, gear })
const team = (hp = 1e6, n = 5) => Array.from({ length: n }, () => hero(hp))

describe('simulator', () => {
  it('is deterministic for a fixed seed', () => {
    expect(simulate(team(), team(), builtinModel, 50)).toEqual(simulate(team(), team(), builtinModel, 50))
  })

  it('gives the stronger side the win and counts every run', () => {
    const sim = simulate(team(2e6), team(1e6), builtinModel, 200)
    expect(sim.wins[0]).toBeGreaterThan(sim.wins[1])
    expect(sim.wins[0] + sim.wins[1] + sim.wins[2]).toBe(200)
  })

  it('a hero that is dead from the start deals no damage', () => {
    // Gear on an even slot raises hp; a negative hp weight makes that hero start dead while
    // its output stays normal, so only the death can explain the missing damage.
    const model = { ...builtinModel, gearHp: -1 }
    const dead = hero(1e6, 0, [{ equipId: 100200, equipLv: 40, promote: 0 }])
    const sim = simulate([dead, ...team(1e6, 4)], team(1e6), model, 100)
    expect(sim.damage[0][0]).toBe(0)
    expect(sim.damage[0][1]).toBeGreaterThan(0)
  })

  it('scales the output with the model parameters', () => {
    const fast = lineUp(team(), builtinModel)
    const slow = lineUp(team(), { ...builtinModel, tempo: 120 })
    expect(slow[0][1]).toBeCloseTo(fast[0][1] / 2, 6)
  })

  it('counts odd gear slots as damage and even slots as hp', () => {
    const plain = lineUp([hero(1e6)], builtinModel)
    const armed = lineUp([hero(1e6, 0, [{ equipId: 100300, equipLv: 40, promote: 0 }])], builtinModel)
    const armoured = lineUp([hero(1e6, 0, [{ equipId: 100200, equipLv: 40, promote: 0 }])], builtinModel)
    expect(armed[0][1]).toBeGreaterThan(plain[0][1])
    expect(armoured[0][0]).toBeGreaterThan(plain[0][0])
  })
})
