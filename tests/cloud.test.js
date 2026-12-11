import { describe, it, expect } from 'vitest'
import { seal, open, rowId } from '../src/cloud.js'

describe('cloud', () => {
  it('round-trips a library through the passphrase', async () => {
    const data = { v: 1, players: [{ key: 'a', name: 'A' }] }
    const blob = await seal('hunter2', data)
    expect(blob).not.toContain('hunter2')
    expect(await open('hunter2', blob)).toEqual(data)
  })

  it('rejects the wrong passphrase', async () => {
    const blob = await seal('right', { v: 1, players: [] })
    await expect(open('wrong', blob)).rejects.toThrow()
  })

  it('gives the same row for the same passphrase', async () => {
    expect(await rowId('same')).toBe(await rowId('same'))
    expect(await rowId('same')).not.toBe(await rowId('other'))
  })
})
