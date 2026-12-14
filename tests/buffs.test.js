import { describe, it, expect } from 'vitest'
import { buffRows, buffPanel } from '../src/buffs.js'

const side = (name, buffs) => ({ name, buffs })

describe('the buff panel', () => {
  it('leaves out an effect the game sends without a value', () => {
    const rows = buffRows([
      side('A', [{ id: 75967, val: 0.002, src: 'science' }]),
      side('B', [{ id: 75967, src: 'science' }])
    ])
    expect(rows).toHaveLength(1)
    // The side that sent no value claims nothing, so it shows the dash rather than a zero.
    expect(rows[0].has).toEqual([true, false])
    expect(rows[0].sum).toEqual([0.002, 0])
  })

  it('shows no row at all when no side sends a value', () => {
    const sides = [side('A', [{ id: 75967, src: 'science' }])]
    expect(buffRows(sides)).toEqual([])
    expect(buffPanel({ sides })).toBe('')
  })

  it('still adds up two entries of one effect in one source', () => {
    const rows = buffRows([side('A', [{ id: 1, val: 2, src: 'deco' }, { id: 1, val: 3, src: 'deco' }])])
    expect(rows).toHaveLength(1)
    expect(rows[0].sum[0]).toBe(5)
  })
})
