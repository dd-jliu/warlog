import { describe, it, expect } from 'vitest'
import { createHash } from 'node:crypto'
import { prefix } from '../src/prefix.js'
import { backup } from '../src/backup.js'

const verified = {
  '1447880376000610520': 'ba',
  '1447880376000610445': '47',
  '1447880387786606626': 'dc',
  '1447880387761440882': '46',
  '1447880381188964544': '2e',
  '1447880372473194069': '0c'
}

describe('prefix', () => {
  it('matches the first byte of a standard MD5 digest', () => {
    for (const id of Object.keys(backup)) {
      expect(prefix(id)).toBe(createHash('md5').update(id).digest('hex').slice(0, 2))
    }
  })

  it('matches the prefixes verified against the CDN', () => {
    for (const [id, expected] of Object.entries(verified)) {
      expect(prefix(id)).toBe(expected)
    }
  })

  it('keeps ids as strings', () => {
    const id = '1447880376000610520'
    const rounded = String(Number(id))
    expect(rounded).not.toBe(id)
    expect(prefix(rounded)).not.toBe(prefix(id))
  })
})
