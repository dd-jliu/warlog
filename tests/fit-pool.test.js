import { describe, it, expect } from 'vitest'
import { gunzipSync } from 'node:zlib'
import { read } from '../src/read.js'
import { backup } from '../src/backup.js'
import { evaluate } from '../src/evaluate.js'
import { split } from '../src/fit.js'
import { builtinModel, simulate } from '../src/sim.js'
import { builtinModel4, simulate4 } from '../src/sim4.js'
import { createPool } from '../scripts/fit-pool.mjs'

const reports = Object.keys(backup).map(id => read(new Uint8Array(gunzipSync(Buffer.from(backup[id], 'base64')))))

// The pool exists only to make a fit faster, so what matters is that it changes nothing: the same
// reports, the same model and the same runs have to give the very numbers the evaluator in this
// thread gives.
describe('the fit pool', () => {
  it('scores a model exactly as the evaluator in this thread does', () => {
    const pool = createPool(reports, { version: 4, workers: 3 })
    try {
      expect(pool.size).toBe(3)
      expect(pool.evaluate(reports, builtinModel4, 10)).toEqual(evaluate(reports, builtinModel4, 10, simulate4))
    } finally { pool.close() }
  }, 60000)

  it('scores a subset in the order it was given', () => {
    const pool = createPool(reports, { version: 4, workers: 4 })
    try {
      const { train } = split(reports)
      expect(pool.evaluate(train, builtinModel4, 10)).toEqual(evaluate(train, builtinModel4, 10, simulate4))
    } finally { pool.close() }
  }, 60000)

  it('scores one report, and the v3 engine as well', () => {
    const pool = createPool(reports, { version: 3, workers: 2 })
    try {
      expect(pool.evaluate([reports[2]], builtinModel, 20)).toEqual(evaluate([reports[2]], builtinModel, 20, simulate))
      expect(pool.evaluate(reports, builtinModel, 20)).toEqual(evaluate(reports, builtinModel, 20, simulate))
    } finally { pool.close() }
  }, 60000)

  it('stays in this thread when one worker is asked for', () => {
    expect(createPool(reports, { version: 4, workers: 1 })).toBeNull()
    expect(createPool([reports[0]], { version: 4, workers: 8 })).toBeNull()
  })

  it('refuses a report it does not hold', () => {
    const pool = createPool(reports, { version: 4, workers: 2 })
    try {
      const other = read(new Uint8Array(gunzipSync(Buffer.from(backup[Object.keys(backup)[0]], 'base64'))))
      expect(() => pool.evaluate([other], builtinModel4, 10)).toThrow()
    } finally { pool.close() }
  }, 60000)
})
