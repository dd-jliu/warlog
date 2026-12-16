import { describe, it, expect } from 'vitest'
import { gunzipSync } from 'node:zlib'
import { read } from '../src/read.js'
import { backup } from '../src/backup.js'
import { evaluate, prepare } from '../src/evaluate.js'
import { fit, split, score, deriveRate, deriveRate4, fitHeroes, deriveCap, canStartFrom, CAP_LADDER } from '../src/fit.js'
import { builtinModel, simulate } from '../src/sim.js'
import { builtinModel4, simulate4 } from '../src/sim4.js'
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

  it('drops a report with an NPC or a monster on either side', () => {
    const npc = { ...reports[0], sides: [reports[0].sides[0], { ...reports[0].sides[1], npc: true }] }
    const monster = { ...reports[0], sides: [{ ...reports[0].sides[0], monster: 1031026 }, reports[0].sides[1]] }
    const m = evaluate([reports[0], npc, monster], builtinModel, 20)
    expect(m.reports).toBe(1)
    expect(m.rows.map(r => r.id)).toEqual([reports[0].id])
  })

  it('keeps the dirty reports out of the split and out of the fit', () => {
    const dirty = { ...reports[0], sides: [reports[0].sides[0], { ...reports[0].sides[1], npc: true }] }
    const { train, test } = split([...reports, dirty])
    expect([...train, ...test].some(r => r.sides.some(s => s.npc || s.monster))).toBe(false)
    // The hero factors are fitted on the training list itself, so a dirty report left in it would
    // move the model and with it the loss.
    const clean = fit(reports, { base: builtinModel4, rounds: 1, runs: 10 })
    const mixed = fit([...reports, dirty], { base: builtinModel4, rounds: 1, runs: 10 })
    expect(mixed.trainLoss).toBe(clean.trainLoss)
  })

  it('hands the simulator player records that carry no battle outcome', () => {
    const p = prepare(reports[0])
    expect(p.sides[0].heroes).toHaveLength(5)
    expect(p.sides[1].heroes).toHaveLength(5)
    expect(p.sides[0].lost).toBeUndefined()
    expect(p.sides[0].heroes[0].damage).toBeUndefined()
    expect(p.sides[0].heroes[0].hp).toBe(reports[0].sides[0].heroes[0].hp)
    // The same report object is prepared once, so a fit does not re-read the action log.
    expect(prepare(reports[0])).toBe(p)
  })

  it('holds out reports without leaking one into both sides', () => {
    const { train, test, by } = split(reports)
    expect(train.length + test.length).toBe(reports.length)
    expect(test.length).toBeGreaterThan(0)
    expect(train.some(r => test.includes(r))).toBe(false)
    expect(['build', 'report']).toContain(by)
  })

  it('keeps reports that share a build on one side of the split', () => {
    // Two copies of one report share every build, so they must not be split apart.
    const pool = [reports[0], reports[0], reports[1], reports[1], reports[2], reports[2]]
    const { train, test, by } = split(pool)
    expect(by).toBe('build')
    const side = r => (train.includes(r) ? 'train' : 'test')
    expect(side(pool[0])).toBe(side(pool[1]))
    expect(side(pool[2])).toBe(side(pool[3]))
  })

  it('derives a rate that matches the damage the reports show', () => {
    const rate = deriveRate(reports, builtinModel)
    expect(rate).toBeGreaterThan(0)
    // The derived rate is the one that makes the model deal the reported damage per second.
    expect(deriveRate(reports, { ...builtinModel, rate })).toBeCloseTo(rate, 6)
  })

  it('moves a hero factor toward the share the reports show', () => {
    const model = { ...builtinModel, hero: { [reports[0].sides[0].heroes[0].id]: 1 } }
    const moved = fitHeroes(reports, model, { runs: 40 })
    expect(Object.keys(moved.hero).length).toBeGreaterThan(0)
    for (const f of Object.values(moved.hero)) expect(f).toBeGreaterThan(0)
    // The geometric mean of the factors stays 1, so the scale stays in rate.
    const ids = Object.keys(moved.hero)
    const g = Math.exp(ids.reduce((s, id) => s + Math.log(moved.hero[id]), 0) / ids.length)
    expect(g).toBeCloseTo(1, 6)
  })

  it('derives a cap that cuts off at most one training fight in a hundred', () => {
    const { train } = split(reports)
    const cap = deriveCap(train, builtinModel, { runs: 40 })
    expect(CAP_LADDER).toContain(cap)
    const share = c => train.reduce((s, r) => {
      const p = prepare(r)
      return s + simulate(p.sides[0], p.sides[1], { ...builtinModel, cap: c }, 40).wins[2]
    }, 0) / (train.length * 40)
    expect(share(cap)).toBeLessThanOrEqual(0.01)
  })

  it('never fits worse than the model it started from', () => {
    const { train } = split(reports)
    const { model, trainLoss } = fit(train, { rounds: 1, runs: 40 })
    // The fit derives the cap, so the model it started from is compared at that same cap.
    const before = score(train, { ...builtinModel, cap: model.cap }, 40)
    expect(trainLoss).toBeLessThanOrEqual(before)
    expect(model.id).toBe('builtin')
    expect(model.version).toBe(3)
  })

  it('starts from the built-in model when the active one is not v3', () => {
    const { train } = split(reports)
    const { model } = fit(train, { base: { ...builtinModel, version: 2, hero: undefined }, rounds: 0, runs: 20 })
    expect(model.version).toBe(3)
    expect(model.rate).toBeGreaterThan(0)
  })
})

describe('starting point of a fit', () => {
  it('takes a stored model that carries every switch of the engine', () => {
    expect(canStartFrom(builtinModel4, builtinModel4)).toBe(true)
    // The id is the fit's own and the hero factors are per hero, so neither is asked for.
    expect(canStartFrom({ ...builtinModel4, id: 'fit-202612131849', hero: { 50021: 1.2 } }, builtinModel4)).toBe(true)
  })

  it('refuses a stored model that predates a switch of the engine', () => {
    const { buffs, ...before } = builtinModel4
    expect(canStartFrom(before, builtinModel4)).toBe(false)
    // A switch that is present and off is still a switch the fit knows.
    expect(canStartFrom({ ...before, buffs: 0 }, builtinModel4)).toBe(true)
  })

  it('has no starting point without a stored model', () => {
    expect(canStartFrom(null, builtinModel4)).toBe(false)
    expect(canStartFrom(undefined, builtinModel)).toBe(false)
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

describe('fitting v4', () => {
  it('derives the rate that makes v4 fights last as long as the reported ones', () => {
    const rate = deriveRate4(reports, builtinModel4, { runs: 40 })
    expect(rate).toBeGreaterThan(0)
    // The derived rate is a fixed point: deriving again from it barely moves it.
    const again = deriveRate4(reports, { ...builtinModel4, rate }, { runs: 40 })
    expect(Math.abs(again - rate) / rate).toBeLessThan(0.1)
    // And it is the rate at which the simulated fights last about as long as the reported ones.
    const lengths = list => list.reduce((s, r) => s + prepare(r).a.duration, 0) / list.length
    const simulated = reports.reduce((s, r) => {
      const { sides } = prepare(r)
      return s + simulate4(sides[0], sides[1], { ...builtinModel4, rate }, 40).seconds
    }, 0) / reports.length
    expect(Math.abs(simulated - lengths(reports)) / lengths(reports)).toBeLessThan(0.2)
  })

  it('moves a v4 hero factor toward the share the reports show', () => {
    const moved = fitHeroes(reports, builtinModel4, { runs: 20, simulateWith: simulate4 })
    const ids = Object.keys(moved.hero)
    expect(ids.length).toBeGreaterThan(0)
    for (const f of Object.values(moved.hero)) expect(f).toBeGreaterThan(0)
    // The geometric mean of the factors stays 1, so the scale stays in rate.
    const g = Math.exp(ids.reduce((s, id) => s + Math.log(moved.hero[id]), 0) / ids.length)
    expect(g).toBeCloseTo(1, 6)
  })

  it('fits a v4 model that is never worse than the built-in one', () => {
    const { train } = split(reports)
    const { model, trainLoss } = fit(train, { base: builtinModel4, rounds: 1, runs: 20 })
    expect(model.version).toBe(4)
    expect(model.id).toBe('builtin-v4')
    expect(model.defScale).toBe(0)
    expect(model.rate).toBeGreaterThan(0)
    expect(CAP_LADDER).toContain(model.cap)
    const before = score(train, { ...builtinModel4, cap: model.cap }, 20, simulate4)
    expect(trainLoss).toBeLessThanOrEqual(before)
  })

  it('keeps the time limit of the game for v4 and derives no cap', () => {
    expect(builtinModel4.cap).toBe(180)
    const { train } = split(reports)
    const { model } = fit(train, { base: builtinModel4, rounds: 0, runs: 20 })
    expect(model.cap).toBe(180)
    // A stored model that carries an older, shorter cap moves to the limit of the game.
    const stored = fit(train, { base: { ...builtinModel4, cap: 120 }, rounds: 0, runs: 20 })
    expect(stored.model.cap).toBe(180)
  })
})
