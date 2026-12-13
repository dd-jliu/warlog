import { describe, it, expect } from 'vitest'
import { dealtModifier, takenModifier, isBuffEffect } from '../src/buffmodel.js'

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
