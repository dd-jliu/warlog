import { describe, it, expect } from 'vitest'
import { pickId, cropBox } from '../src/ocr.js'

describe('report id extraction', () => {
  it('takes the last 19 digits of the last long run', () => {
    expect(pickId('Battle Report ID: 1447880423274610906')).toBe('1447880423274610906')
    // The colon in front of the ID is read as digits, so the run is one or two digits too long.
    expect(pickId('101447880423274610906')).toBe('1447880423274610906')
    expect(pickId('1664 20261212162123 101447880423249444897')).toBe('1447880423249444897')
  })

  it('returns nothing when the line has no 19 digit run', () => {
    expect(pickId('Battle Report ID: 12345')).toBe('')
    expect(pickId('')).toBe('')
  })
})

describe('crop box', () => {
  it('keeps the bottom fifth of a tall portrait screenshot', () => {
    expect(cropBox(1206, 2622)).toEqual({ top: 2098, height: 524 })
  })

  it('leaves a screenshot the player already cropped whole', () => {
    expect(cropBox(614, 180)).toBeNull()
    expect(cropBox(956, 180)).toBeNull()
  })
})
