import { describe, it, expect } from 'vitest'
import {
  CRIT_CHANCE_TAKEN,
  CRIT_DAMAGE_TAKEN,
  CRIT_CHANCE_CUT,
  CRIT_DAMAGE_COEFFICIENT,
  critChanceCut,
  critDamageShare
} from '../src/critmodel.js'

describe('what a target does to a critical hit', () => {
  it('leaves a hit alone when the target carries neither effect', () => {
    expect(critChanceCut(new Map())).toBe(0)
    expect(critDamageShare(new Map())).toBe(1)
    expect(critChanceCut(null)).toBe(0)
    expect(critDamageShare(undefined)).toBe(1)
    // An effect it does not read changes nothing.
    expect(critChanceCut(new Map([[50152, 0.05]]))).toBe(0)
    expect(critDamageShare(new Map([[76050, 0.3]]))).toBe(1)
  })

  it('takes points off the chance a hit crits, not a share of the rate of the caster', () => {
    expect(critChanceCut(new Map([[CRIT_CHANCE_TAKEN, 0.224]]))).toBeCloseTo(CRIT_CHANCE_CUT * 0.224, 10)
    // The same points come off whatever the caster carries: 0.815 and 0.478 both lose 0.254, where
    // a share of 0.3814 would take 0.504 from one and 0.296 from the other.
    const cut = critChanceCut(new Map([[CRIT_CHANCE_TAKEN, 0.224]]))
    expect(0.815 - cut).toBeCloseTo(0.561, 3)
    expect(0.478 - cut).toBeCloseTo(0.224, 3)
    expect(0.815 - cut).toBeGreaterThan(0.815 * 0.3814)
  })

  it('lowers the damage a crit does by the measured share', () => {
    expect(critDamageShare(new Map([[CRIT_DAMAGE_TAKEN, 0.4]]))).toBeCloseTo(1 - CRIT_DAMAGE_COEFFICIENT * 0.4, 10)
    expect(critDamageShare(new Map([[CRIT_DAMAGE_TAKEN, 0.4]]))).toBeCloseTo(0.89, 2)
  })

  it('reads a debuff, which the log writes as a negative value, as more', () => {
    expect(critChanceCut(new Map([[CRIT_CHANCE_TAKEN, -0.06]]))).toBeCloseTo(-CRIT_CHANCE_CUT * 0.06, 10)
    expect(critDamageShare(new Map([[CRIT_DAMAGE_TAKEN, -0.06]]))).toBeCloseTo(1 + CRIT_DAMAGE_COEFFICIENT * 0.06, 10)
  })

  it('reads a value that is not a number as nothing', () => {
    expect(critChanceCut(new Map([[CRIT_CHANCE_TAKEN, null]]))).toBe(0)
    expect(critChanceCut(new Map([[CRIT_CHANCE_TAKEN, undefined]]))).toBe(0)
    expect(critDamageShare(new Map([[CRIT_DAMAGE_TAKEN, null]]))).toBe(1)
    expect(critDamageShare(new Map([[CRIT_DAMAGE_TAKEN, undefined]]))).toBe(1)
  })
})
