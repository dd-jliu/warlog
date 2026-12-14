import { describe, it, expect } from 'vitest'
import { baseLogScale, buffLogScale, damageTypeOf, gearOf, resistOf, scaleOf, SCALE_MIN, SCALE_MAX } from '../src/scalemodel.js'

const eff = (effectId, value) => ({ effectId, value })
const unit = (extra = {}) => ({ def: 3e4, gorilla: false, effects: [], gear: [], ...extra })
const POWER = 5e7

describe('the damage-taken scale', () => {
  it('reads the resistance package off a unit and leaves out what it does not know', () => {
    const res = resistOf({ effects: [eff(76057, 0.158), eff(76050, 0.44), eff(50015, 1e5)] })
    expect(res[76057]).toBeCloseTo(0.158, 6)
    expect(res[76050]).toBeCloseTo(0.44, 6)
    // An effect the scale does not read, and one the unit does not carry, both count nothing.
    expect(res[50015]).toBeUndefined()
    expect(res[76059]).toBe(0)
    expect(resistOf({})).toEqual({ 76050: 0, 76057: 0, 76058: 0, 76059: 0, 76150: 0, 76052: 0 })
  })

  it('sums the gear of a unit and counts the pieces of the top tier', () => {
    const gear = [{ equipId: 410100, equipLv: 40, promote: 4 }, { equipId: 510400, equipLv: 40, promote: 25 }]
    expect(gearOf({ gear })).toEqual({ level: 80, promote: 29, tier: 1 })
    expect(gearOf({})).toEqual({ level: 0, promote: 0, tier: 0 })
  })

  it('knows the damage type of a hero the pool has seen and nothing of an unknown one', () => {
    expect(damageTypeOf(50009)).toBe(1)
    expect(damageTypeOf(50021)).toBe(0)
    expect(damageTypeOf(99999)).toBeNull()
    expect(damageTypeOf(null)).toBeNull()
  })

  it('lowers the scale of a target that resists more', () => {
    const plain = baseLogScale(unit(), 0, POWER, POWER)
    for (const [id, value] of [[76050, 0.4], [76057, 0.3], [76150, 0.2]]) {
      expect(baseLogScale(unit({ res: resistOf({ effects: [eff(id, value)] }) }), 0, POWER, POWER)).toBeLessThan(plain)
    }
  })

  it('matches the resistance to the damage type of the caster', () => {
    const withPhysical = u => baseLogScale(unit({ res: resistOf({ effects: [eff(76058, 0.5)] }) }), u, POWER, POWER)
    const withEnergy = u => baseLogScale(unit({ res: resistOf({ effects: [eff(76059, 0.5)] }) }), u, POWER, POWER)
    const withEnergyTaken = u => baseLogScale(unit({ res: resistOf({ effects: [eff(76052, 0.5)] }) }), u, POWER, POWER)
    // A physical caster meets the physical resistance and nothing else.
    expect(withPhysical(0)).toBeLessThan(withPhysical(1))
    expect(withEnergy(1)).toBeLessThan(withEnergy(0))
    // The energy damage-taken effect only counts against an energy hit.
    expect(withEnergyTaken(1)).toBeLessThan(withEnergyTaken(0))
    // A caster of unknown type meets the mean of the two type resistances.
    const mean = baseLogScale(unit({ res: resistOf({ effects: [eff(76058, 0.5), eff(76059, 0.5)] }) }), null, POWER, POWER)
    expect(mean).toBeLessThan(baseLogScale(unit(), null, POWER, POWER))
  })

  it('follows the power ratio of the two sides', () => {
    const even = baseLogScale(unit(), 0, POWER, POWER)
    // The stronger the side that casts, the more a hit lands; the stronger the side that is hit,
    // the less it does.
    expect(baseLogScale(unit(), 0, POWER, POWER * 2)).toBeGreaterThan(even)
    expect(baseLogScale(unit(), 0, POWER * 2, POWER)).toBeLessThan(even)
    // A side without a power is not scaled at all.
    expect(scaleOf(baseLogScale(unit(), 0, 0, 0), 0)).toBeGreaterThan(0)
  })

  it('reads the Gorilla apart from the heroes', () => {
    const gorilla = def => baseLogScale(unit({ gorilla: true, def }), 0, POWER, POWER)
    // The Gorilla brings no defence to the scale, only its own coefficient.
    expect(gorilla(1)).toBe(gorilla(1e6))
    expect(baseLogScale(unit({ def: 1 }), 0, POWER, POWER)).toBeLessThan(baseLogScale(unit({ def: 1e6 }), 0, POWER, POWER))
  })

  it('adds what a live team buff does and nothing when there is none', () => {
    expect(buffLogScale(0.06)).toBeLessThan(0)
    expect(buffLogScale(0)).toBe(0)
    expect(buffLogScale(null)).toBe(0)
    // A buff that takes everything leaves nothing to scale.
    expect(buffLogScale(1)).toBe(0)
  })

  it('keeps the scale inside the range the reports reach', () => {
    expect(scaleOf(Math.log(100), 0)).toBe(SCALE_MAX)
    expect(scaleOf(Math.log(0.001), 0)).toBe(SCALE_MIN)
    expect(scaleOf(0, 0)).toBeCloseTo(1, 12)
  })
})
