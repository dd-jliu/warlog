import { describe, it, expect } from 'vitest'
import { gunzipSync } from 'node:zlib'
import { bondRating, dominatorTrain } from '../src/dominator.js'
import { bondGrades } from '../src/dict/dominator.js'
import { read } from '../src/read.js'
import { toPlayer, restoreSimulationInputs } from '../src/players.js'
import { backup } from '../src/backup.js'

describe('bond rating', () => {
  it('grades every level the table carries', () => {
    expect(bondGrades).toHaveLength(121)
    expect(bondRating(0)).toEqual({ level: 0, grade: 0, tier: 0, color: 1, key: 'dominator_train_rating_desc_6' })
    expect(bondRating(1)).toMatchObject({ grade: 1, tier: 1, key: 'dominator_train_rating_title_1' })
    expect(bondRating(10)).toMatchObject({ grade: 10, tier: 1 })
    expect(bondRating(11)).toMatchObject({ grade: 1, tier: 2 })
    expect(bondRating(40)).toMatchObject({ grade: 10, tier: 4, key: 'dominator_train_rating_title_4' })
    expect(bondRating(44)).toMatchObject({ grade: 4, tier: 5 })
    expect(bondRating(120)).toMatchObject({ grade: 10, tier: 12, key: 'dominator_train_rating_title_12' })
  })

  it('leaves a level the table does not carry ungraded', () => {
    expect(bondRating(121)).toEqual({ level: 121, grade: null, tier: null, color: null, key: null })
  })

  it('names the tier a level falls under', () => {
    expect(bondGrades[0].name).toBe('No Rating')
    expect(bondGrades[40].name).toBe('Reliable Partner')
    expect(bondGrades[44].name).toBe('Loyal Friend')
    expect(bondGrades[120].name).toBe('Ultimate Overlord')
  })
})

describe('dominator training', () => {
  it('reads the four trainings off the list a report sends', () => {
    const list = [{ trainId: 100000, level: 40 }, { trainId: 110000, level: 250 }, { trainId: 120000, level: 249 }, { trainId: 130000, level: 214 }]
    expect(dominatorTrain(list)).toEqual({
      bond: { level: 40, grade: 10, tier: 4, color: 4, key: 'dominator_train_rating_title_4' },
      jointAttack: 250,
      defenseSupport: 249,
      survivalTraining: 214
    })
  })

  it('keeps the trainings it knows and drops the rest', () => {
    expect(dominatorTrain([{ trainId: 110000, level: 7 }])).toEqual({ jointAttack: 7 })
    expect(dominatorTrain([{ trainId: 999999, level: 1 }])).toBeNull()
  })

  it('has nothing to say about a report without trainings', () => {
    expect(dominatorTrain([])).toBeNull()
    expect(dominatorTrain(undefined)).toBeNull()
  })
})

describe('a parsed report', () => {
  const report = read(new Uint8Array(gunzipSync(Buffer.from(backup['1447880387786606626'], 'base64'))))
  const train = {
    bond: { level: 40, grade: 10, tier: 4, color: 4, key: 'dominator_train_rating_title_4' },
    jointAttack: 250,
    defenseSupport: 249,
    survivalTraining: 214
  }

  it('carries the trainings on the Overlord', () => {
    expect(report.sides[0].gorilla.train).toEqual(train)
  })

  it('travels into the player record', () => {
    expect(toPlayer(report, 0).gorilla.train).toEqual(train)
  })

  it('is filled in again for a record stored without it', () => {
    const player = toPlayer(report, 0)
    const stored = { ...player, gorilla: { ...player.gorilla, train: undefined } }
    expect(restoreSimulationInputs(stored, report).gorilla.train).toEqual(train)
  })
})
