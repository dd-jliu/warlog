import { describe, it, expect } from 'vitest'
import {
  simulate, lineUp, heroFactor, isV3, builtinModel,
  attackOf, counterOf, defenseOf, critRateOf, critMultOf, critFactorOf
} from '../src/sim.js'

const eff = (effectId, value) => ({ effectId, value })
// A hero as the report carries it: hit points and the final attributes as effects.
const hero = (hp, effects = [], id = 50001) => ({ id, hp, effects })
const armed = (hp = 1e6, { attack = 1e5, defense = 2e4, critRate = 0.4, critDamage = 2.1 } = {}) =>
  hero(hp, [eff(50015, attack), eff(50017, defense), eff(50011, critRate), eff(50012, critDamage)])
const team = (hp = 1e6, n = 5, opts) => Array.from({ length: n }, () => armed(hp, opts))

describe('simulator', () => {
  it('is a v3 model', () => {
    expect(isV3(builtinModel)).toBe(true)
    expect(isV3({ ...builtinModel, version: 2 })).toBe(false)
    expect(isV3(null)).toBe(false)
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
    const dead = armed(null)
    expect(lineUp([dead], builtinModel)[0].hp).toBe(0)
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
    expect(slow[0].out).toBeCloseTo(fast[0].out / 2, 6)
  })

  it('reads the final attributes from the effects of the unit', () => {
    const u = armed(1e6, { attack: 1.4e5, defense: 2.6e4, critRate: 0.4, critDamage: 2.12 })
    expect(attackOf(u)).toBe(1.4e5)
    expect(defenseOf(u)).toBe(2.6e4)
    expect(critRateOf(u)).toBe(0.4)
    expect(critMultOf(u)).toBe(2.12)
    // The average multiplier the hero's own crit numbers give it.
    expect(critFactorOf(u)).toBeCloseTo(1 + 0.4 * (2.12 - 1), 10)
    // A unit without the effects contributes nothing and never crits.
    const bare = hero(1e6)
    expect(lineUp([bare], builtinModel)[0]).toMatchObject({ out: 0, def: 0, critRate: 0, critMult: 1 })
    // A crit rate outside 0..1 is clamped, and a crit multiplier below 1 is raised to 1.
    expect(critRateOf(hero(1, [eff(50011, 1.4)]))).toBe(1)
    expect(critRateOf(hero(1, [eff(50011, -0.2)]))).toBe(0)
    expect(critMultOf(hero(1, [eff(50012, 0.5)]))).toBe(1)
  })

  it('scales the output with the attack the report carries', () => {
    const weak = lineUp([armed(1e6, { attack: 1e5 })], builtinModel)
    const strong = lineUp([armed(1e6, { attack: 2e5 })], builtinModel)
    expect(strong[0].out).toBeCloseTo(2 * weak[0].out, 6)
  })

  it('lets the defence of the target cut the damage it takes', () => {
    const soft = team(1e9, 5, { defense: 0 })
    const hard = team(1e9, 5, { defense: 1e6 })
    const model = { ...builtinModel, cap: 600 }
    const vsSoft = simulate(team(1e9), soft, model, 20)
    const vsHard = simulate(team(1e9), hard, model, 20)
    const total = sim => sim.damage[0].reduce((x, y) => x + y, 0)
    expect(total(vsHard)).toBeLessThan(total(vsSoft))
  })

  it('uses the fitted hero factor, and 1 for a hero the model does not list', () => {
    const model = { ...builtinModel, hero: { 50001: 2.5 } }
    expect(heroFactor(50001, model)).toBe(2.5)
    expect(heroFactor(50002, model)).toBe(1)
    // A factor that is not a positive number falls back to 1 instead of zeroing the hero out.
    expect(heroFactor(50001, { ...builtinModel, hero: { 50001: 0 } })).toBe(1)
    expect(lineUp([armed()], model)[0].out).toBeCloseTo(2.5 * lineUp([armed()], builtinModel)[0].out, 6)
  })

  it('gives every hero its troop type from the dictionary', () => {
    // 10001 is a tank, 10051 a missile and 10060 an aircraft.
    expect(lineUp([hero(1, [], 10001)], builtinModel)[0].army).toBe('tank')
    expect(lineUp([hero(1, [], 10051)], builtinModel)[0].army).toBe('missile')
    expect(lineUp([hero(1, [], 10060)], builtinModel)[0].army).toBe('air')
    // A hero the dictionary does not know has no troop type.
    expect(lineUp([hero(1, [], 999999)], builtinModel)[0].army).toBe(null)
  })

  it('cuts the damage a hero deals to the troop type it is countered by', () => {
    // A tank takes less from a missile, a missile takes less from an aircraft, an aircraft takes
    // less from a tank.
    expect(counterOf('missile', 'tank', builtinModel)).toBeCloseTo(0.8, 10)
    expect(counterOf('air', 'missile', builtinModel)).toBeCloseTo(0.8, 10)
    expect(counterOf('tank', 'air', builtinModel)).toBeCloseTo(0.8, 10)
    // Every other pair, and a hero without a troop type, is untouched.
    expect(counterOf('tank', 'missile', builtinModel)).toBe(1)
    expect(counterOf('missile', 'air', builtinModel)).toBe(1)
    expect(counterOf('air', 'tank', builtinModel)).toBe(1)
    expect(counterOf('missile', 'missile', builtinModel)).toBe(1)
    expect(counterOf(null, 'tank', builtinModel)).toBe(1)
    expect(counterOf('missile', null, builtinModel)).toBe(1)
    // A model without the parameter cuts nothing, and a broken one cannot cut more than all.
    expect(counterOf('missile', 'tank', { ...builtinModel, counter: undefined })).toBe(1)
    expect(counterOf('missile', 'tank', { ...builtinModel, counter: 3 })).toBe(0)
  })

  it('deals 20% less to the countered troop type in a fight', () => {
    // Nobody dies and nobody crits, so the two fights draw the same random numbers and differ
    // only in the counter.
    const model = { ...builtinModel, cap: 60 }
    const teamOf = (id, n = 5) => Array.from({ length: n }, () =>
      hero(1e12, [eff(50015, 1e5), eff(50017, 0), eff(50011, 0), eff(50012, 1)], id))
    const total = sim => sim.damage[0].reduce((x, y) => x + y, 0)
    const intoTanks = total(simulate(teamOf(10051), teamOf(10001), model, 20))
    const intoMissiles = total(simulate(teamOf(10051), teamOf(10051), model, 20))
    expect(intoTanks).toBeCloseTo(0.8 * intoMissiles, 6)
  })
})
