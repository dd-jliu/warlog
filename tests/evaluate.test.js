import { describe, it, expect } from 'vitest'
import { gunzipSync } from 'node:zlib'
import { read } from '../src/read.js'
import { backup } from '../src/backup.js'
import { evaluate } from '../src/evaluate.js'
import { fit, split, score } from '../src/fit.js'
import { builtinModel } from '../src/sim.js'
import { deidentify } from '../src/pool.js'

const load = id => read(new Uint8Array(gunzipSync(Buffer.from(backup[id], 'base64'))))
const reports = Object.keys(backup).map(load)

describe('evaluation', () => {
  it('scores a model on the embedded reports', () => {
    const m = evaluate(reports, builtinModel, 50)
    expect(m.reports).toBe(reports.length)
    expect(m.rows).toHaveLength(reports.length)
    expect(m.brier).toBeGreaterThanOrEqual(0)
    expect(m.brier).toBeLessThanOrEqual(1)
    expect(m.damageMape).toBeGreaterThanOrEqual(0)
    expect(m.durationMae).toBeGreaterThanOrEqual(0)
  })

  it('holds out every third report', () => {
    const { train, test } = split(reports)
    expect(train.length + test.length).toBe(reports.length)
    expect(test.length).toBeGreaterThan(0)
    expect(train.some(r => test.includes(r))).toBe(false)
  })

  it('never fits worse than the model it started from', () => {
    const { train } = split(reports)
    const before = score(train, builtinModel, 40)
    const { model, trainLoss } = fit(train, { rounds: 1, runs: 40 })
    expect(trainLoss).toBeLessThanOrEqual(before)
    expect(model.id).toBe('builtin')
  })
})

describe('de-identification', () => {
  it('removes the identity fields and keeps the battle result', () => {
    const r = load(Object.keys(backup)[0])
    const clean = deidentify(r)
    for (const s of clean.sides) {
      expect(s.name).toBeUndefined()
      expect(s.server).toBeUndefined()
    }
    expect(JSON.stringify(clean)).not.toMatch(/allianceInfo|srcServerId|pointId|"uid"/)
    expect(clean.id).toBe(r.id)
    expect(clean.duration).toBe(r.duration)
    expect(clean.actions).toHaveLength(r.actions.length)
    expect(clean.sides[0].heroes).toHaveLength(5)
    // Hero names come from the game dictionary, not from the player, so they stay.
    expect(clean.sides[0].heroes[0].name).toBe(r.sides[0].heroes[0].name)
  })

  it('removes identity fields wherever they appear', () => {
    const clean = deidentify({ id: '1', pointId: 9, sides: [{ name: 'x', server: 3, user: { uid: 'u1', allianceInfo: { name: 'A' } } }] })
    const text = JSON.stringify(clean)
    expect(text).not.toMatch(/uid|allianceInfo|pointId|srcServerId/)
    expect(clean.id).toBe('1')
  })
})
