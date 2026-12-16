import { describe, it, expect } from 'vitest'
import {
  CRIT_CHANCE_TAKEN,
  CRIT_DAMAGE_TAKEN,
  CRIT_CHANCE_COEFFICIENT,
  CRIT_DAMAGE_COEFFICIENT,
  critChanceShare,
  critDamageShare
} from '../src/critmodel.js'

describe('what a target does to a critical hit', () => {
  it('leaves a hit alone when the target carries neither effect', () => {
    expect(critChanceShare(new Map())).toBe(1)
    expect(critDamageShare(new Map())).toBe(1)
    expect(critChanceShare(null)).toBe(1)
    expect(critDamageShare(undefined)).toBe(1)
    // An effect it does not read changes nothing.
    expect(critChanceShare(new Map([[50152, 0.05]]))).toBe(1)
    expect(critDamageShare(new Map([[76050, 0.3]]))).toBe(1)
  })

  it('lowers the chance a hit crits by the measured share, not the nominal one', () => {
    expect(critChanceShare(new Map([[CRIT_CHANCE_TAKEN, 0.224]]))).toBeCloseTo(1 - CRIT_CHANCE_COEFFICIENT * 0.224, 10)
    // The share the pool measures for the value most targets carry.
    expect(critChanceShare(new Map([[CRIT_CHANCE_TAKEN, 0.224]]))).toBeCloseTo(0.3814, 3)
    // The nominal reading would keep 0.776, which the log does not show.
    expect(critChanceShare(new Map([[CRIT_CHANCE_TAKEN, 0.224]]))).toBeLessThan(1 - 0.224)
  })

  it('lowers the damage a crit does by the measured share', () => {
    expect(critDamageShare(new Map([[CRIT_DAMAGE_TAKEN, 0.4]]))).toBeCloseTo(1 - CRIT_DAMAGE_COEFFICIENT * 0.4, 10)
    expect(critDamageShare(new Map([[CRIT_DAMAGE_TAKEN, 0.4]]))).toBeCloseTo(0.89, 2)
  })

  it('reads a debuff, which the log writes as a negative value, as more', () => {
    expect(critDamageShare(new Map([[CRIT_DAMAGE_TAKEN, -0.06]]))).toBeCloseTo(1 + CRIT_DAMAGE_COEFFICIENT * 0.06, 10)
  })

  it('never leaves a share below nothing', () => {
    expect(critChanceShare(new Map([[CRIT_CHANCE_TAKEN, 1]]))).toBe(0)
    expect(critDamageShare(new Map([[CRIT_DAMAGE_TAKEN, 10]]))).toBe(0)
  })

  it('reads a value that is not a number as nothing', () => {
    expect(critChanceShare(new Map([[CRIT_CHANCE_TAKEN, null]]))).toBe(1)
    expect(critDamageShare(new Map([[CRIT_DAMAGE_TAKEN, undefined]]))).toBe(1)
  })
})
