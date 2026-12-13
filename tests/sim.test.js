import { describe, it, expect } from 'vitest'
import { simulate, lineUp, strength, heroFactor, isV2, builtinModel } from '../src/sim.js'

const hero = (hp, weapon = 0, gear = [], skills = []) => ({ id: 50001, hp, weapon, gear, skills })
const team = (hp = 1e6, n = 5) => Array.from({ length: n }, () => hero(hp))

describe('simulator', () => {
  it('is a v2 model', () => {
    expect(isV2(builtinModel)).toBe(true)
    expect(isV2({ ...builtinModel, version: 1 })).toBe(false)
    expect(isV2(null)).toBe(false)
  })

  it('is deterministic for a fixed seed', () => {
    expect(simulate(team(), team(), builtinModel, 50)).toEqual(simulate(team(), team(), builtinModel, 50))
  })

  it('gives the stronger side the win and counts every run', () => {
    const sim = simulate(team(2e6), team(1e6), builtinModel, 200)
    expect(sim.wins[0]).toBeGreaterThan(sim.wins[1])
    expect(sim.wins[0] + sim.wins[1] + sim.wins[2]).toBe(200)
  })

  it('a hero without hit points is dead from the start: no damage, never targeted', () => {
    // The report sends no hit points for some heroes. Such a hero must not deal damage, and the
    // other side must not waste a hit on it: a fight against it alone ends before the first second.
    const dead = hero(null)
    expect(lineUp([dead], builtinModel)[0][0]).toBe(0)
    const sim = simulate([dead], team(1e6, 1), builtinModel, 50)
    expect(sim.wins).toEqual([0, 50, 0])
    expect(sim.damage[0][0]).toBe(0)
    expect(sim.damage[1][0]).toBe(0)
  })

  it('reads a side as a player record as well as a list of heroes', () => {
    const list = team()
    expect(lineUp({ heroes: list }, builtinModel)).toEqual(lineUp(list, builtinModel))
  })

  it('scales the output with the model rate', () => {
    const fast = lineUp(team(), builtinModel)
    const slow = lineUp(team(), { ...builtinModel, rate: builtinModel.rate / 2 })
    expect(slow[0][1]).toBeCloseTo(fast[0][1] / 2, 6)
  })

  it('counts odd gear slots as damage and even slots as hp', () => {
    const plain = lineUp([hero(1e6)], builtinModel)
    const armed = lineUp([hero(1e6, 0, [{ equipId: 100300, equipLv: 40, promote: 0 }])], builtinModel)
    const armoured = lineUp([hero(1e6, 0, [{ equipId: 100200, equipLv: 40, promote: 0 }])], builtinModel)
    expect(armed[0][1]).toBeGreaterThan(plain[0][1])
    expect(armoured[0][0]).toBeGreaterThan(plain[0][0])
  })

  it('multiplies the output by the weapon level and the skill count', () => {
    const bare = strength(hero(1e6), builtinModel)
    expect(strength(hero(1e6, 10), builtinModel)).toBeCloseTo(bare * (1 + 10 * builtinModel.weapon), 6)
    expect(strength(hero(1e6, 0, [], [{}, {}, {}]), builtinModel)).toBeCloseTo(bare * (1 + 3 * builtinModel.skills), 6)
  })

  it('uses the fitted hero factor, and 1 for a hero the model does not list', () => {
    const model = { ...builtinModel, hero: { 50001: 2.5 } }
    expect(heroFactor(50001, model)).toBe(2.5)
    expect(heroFactor(50002, model)).toBe(1)
    // A factor that is not a positive number falls back to 1 instead of zeroing the hero out.
    expect(heroFactor(50001, { ...builtinModel, hero: { 50001: 0 } })).toBe(1)
    expect(lineUp([hero(1e6)], model)[0][1]).toBeCloseTo(2.5 * lineUp([hero(1e6)], builtinModel)[0][1], 6)
  })
})
