import { describe, it, expect } from 'vitest'
import { DEALT_STATE_EXPONENT, TAKEN_STATE_EXPONENT, dealtModifier, stateScale, takenModifier, isBuffEffect } from '../src/buffmodel.js'

describe('buff effects', () => {
  it('raises the damage a caster deals by the value of the buff', () => {
    expect(dealtModifier(new Map([[75950, 0.2]]))).toBeCloseTo(1.2, 10)
    expect(dealtModifier(new Map([[75151, 0.1665]]))).toBeCloseTo(1.1665, 10)
  })

  it('lowers the damage a target takes by the value of the buff', () => {
    expect(takenModifier(new Map([[76050, 0.15]]))).toBeCloseTo(0.85, 10)
    expect(takenModifier(new Map([[75251, 0.28]]))).toBeCloseTo(0.72, 10)
  })

  it('multiplies several buffs and leaves out what it does not read', () => {
    expect(takenModifier(new Map([[76050, 0.15], [76051, 0.311]]))).toBeCloseTo(0.85 * 0.689, 10)
    expect(dealtModifier(new Map([[75950, 0.1], [75952, 0.03]]))).toBeCloseTo(1.1 * 1.03, 10)
    // The crit rate and the unnamed effects are not read, so they change nothing.
    expect(dealtModifier(new Map([[50011, 0.1]]))).toBe(1)
    expect(takenModifier(new Map([[76000, 0.1475]]))).toBe(1)
    expect(dealtModifier(new Map())).toBe(1)
    expect(takenModifier(new Map())).toBe(1)
  })

  it('reads a value that is not a number as nothing', () => {
    expect(dealtModifier(new Map([[75950, null]]))).toBe(1)
    expect(takenModifier(new Map([[76050, undefined]]))).toBe(1)
  })

  it('knows which effects it acts on', () => {
    expect(isBuffEffect(75950)).toBe(true)
    expect(isBuffEffect(76050)).toBe(true)
    expect(isBuffEffect(50011)).toBe(false)
    expect(isBuffEffect(76000)).toBe(false)
  })
})

describe('the state scale', () => {
  it('leaves a hit alone at the state its ratio was measured in', () => {
    expect(stateScale(1.2, 1.2, DEALT_STATE_EXPONENT)).toBe(1)
    expect(stateScale(0.4, 0.4, TAKEN_STATE_EXPONENT)).toBe(1)
  })

  it('moves a hit only as far as the log shows', () => {
    expect(stateScale(2, 1, DEALT_STATE_EXPONENT)).toBeCloseTo(Math.pow(2, 0.653), 10)
    expect(stateScale(0.5, 1, TAKEN_STATE_EXPONENT)).toBeCloseTo(Math.pow(0.5, 0.098), 10)
    // The two exponents are what the log supports, both well under the full share.
    expect(DEALT_STATE_EXPONENT).toBeGreaterThan(0.5)
    expect(DEALT_STATE_EXPONENT).toBeLessThan(0.8)
    expect(TAKEN_STATE_EXPONENT).toBeGreaterThan(0)
    expect(TAKEN_STATE_EXPONENT).toBeLessThan(0.2)
  })

  it('never takes the damage below nothing', () => {
    expect(stateScale(-0.2, 1, TAKEN_STATE_EXPONENT)).toBe(0)
    expect(stateScale(0, 1, DEALT_STATE_EXPONENT)).toBe(0)
    expect(stateScale(NaN, 1, DEALT_STATE_EXPONENT)).toBe(0)
  })

  it('leaves a hit alone when the state was never measured', () => {
    expect(stateScale(1.5, 0, DEALT_STATE_EXPONENT)).toBe(1)
    expect(stateScale(1.5, undefined, TAKEN_STATE_EXPONENT)).toBe(1)
  })
})
