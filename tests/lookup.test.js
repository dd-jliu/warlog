import { describe, it, expect } from 'vitest'
import { chipName, scienceName } from '../src/lookup.js'

describe('lookup', () => {
  it('names chips and falls back to the id', () => {
    expect(chipName(1503)).toBeTruthy()
    expect(chipName(1503)).not.toBe('#1503')
    expect(chipName(999999)).toBe('#999999')
  })

  it('names research branches and falls back to the id', () => {
    expect(scienceName(3)).toBeTruthy()
    expect(scienceName(3)).not.toBe('#3')
    expect(scienceName(999)).toBe('#999')
  })
})
