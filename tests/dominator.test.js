import { describe, it, expect } from 'vitest'
import { gunzipSync } from 'node:zlib'
import { bondRating, dominatorTrain, dominatorAppearance } from '../src/dominator.js'
import { bondBadge, gor, overlordBadge, overlordTrainings, dominatorFace, roman } from '../src/art.js'
import { bondGrades } from '../src/dict/dominator.js'
import { portraits } from '../src/dict/portraits.js'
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
describe('the look of the Overlord', () => {
  it('wears another portrait for every band of ten rank levels', () => {
    expect(dominatorAppearance(1000000, 1)).toBe(1000001)
    expect(dominatorAppearance(1000000, 9)).toBe(1000001)
    expect(dominatorAppearance(1000000, 10)).toBe(1000002)
    expect(dominatorAppearance(1000000, 43)).toBe(1000005)
    expect(dominatorAppearance(1000000, 60)).toBe(1000007)
    expect(dominatorAppearance(1100000, 43)).toBe(1100005)
  })

  it('has no appearance without a rank', () => {
    expect(dominatorAppearance(1000000, null)).toBeNull()
    expect(dominatorAppearance(424242, 43)).toBeNull()
  })

  it('draws the portrait of the band the rank falls into', () => {
    expect(dominatorFace(1000000, 5)).toContain(portraits.zxl_zhuzai_touxiang_00)
    expect(dominatorFace(1000000, 43)).toContain(portraits.zxl_zhuzai_touxiang_03)
    expect(dominatorFace(1000000, 60)).toContain(portraits.zxl_zhuzai_touxiang_05)
    // Without a rank the Overlord keeps the portrait it was born with.
    expect(dominatorFace(1000000, null)).toContain(portraits.zxl_zhuzai_touxiang_00)
  })
})

describe('the Overlord block', () => {
  const gorilla = { id: 1000000, name: 'Mooncake', power: 2700000, rankLv: 43, hp: 12449978, skills: [{ skillId: 800014, skillLv: 25, slot: 3 }], train: { bond: { level: 40, grade: 10, tier: 4 }, jointAttack: 250, defenseSupport: 250, survivalTraining: 219 } }

  it('draws the original rank badges only for attested rank bands', () => {
    expect(dominatorFace(1000000, 50)).toContain('data-rank="5"')
    expect(dominatorFace(1000000, 59)).toContain('data-rank="5"')
    expect(dominatorFace(1000000, 60)).toContain('data-rank="6"')
    expect(dominatorFace(1000000, null)).not.toContain('overlord-rank')
    expect(dominatorFace(1000000, 5)).not.toContain('overlord-rank')
    expect(dominatorFace(999, 60)).not.toContain('overlord-rank')
  })

  it('tints the mask and title by tier, not Roman grade, and falls back when unverified', () => {
    const view = level => overlordBadge({gorilla:{train:{bond:bondRating(level)}}}, 'en')
    const cyan = view(32), violet = view(52), unknown = view(102)
    expect(cyan).toContain('--bond-tint:#73e5f2')
    expect(violet).toContain('--bond-tint:#ea88fc')
    expect(unknown).toContain('--bond-tint:#8995a8')
    expect(cyan).toContain('>II<')
    expect(violet).toContain('>II<')
    expect(violet).toContain('<mask id="')
    expect(violet).toContain('href="data:image/png;base64,')
  })

  it('writes the grade as the numeral the game draws', () => {
    expect(roman(1)).toBe('I')
    expect(roman(4)).toBe('IV')
    expect(roman(10)).toBe('X')
    expect(roman(0)).toBe('')
    expect(bondBadge(4)).toContain('>IV<')
    expect(bondBadge(0)).not.toContain('<text')
  })

  it('shows the badge, the title of its tier and the three trainings', () => {
    const html = gor({ gorilla }, null, 'en')
    expect(html).toContain('>X<')
    expect(html).toContain('Reliable Partner')
    expect(html).toContain('Joint Attack')
    expect(html).toContain('Defense Support')
    expect(html).toContain('Survival Training')
    expect(html).toContain('Lv.250')
    expect(html).toContain('Lv.219')
    expect(html).toContain('Mooncake')
  })

  it('shows the hit points and the skills of the Gorilla', () => {
    const html = gor({ gorilla }, null, 'en')
    expect(html).toContain('HP 12.45M')
    expect(html).toContain(portraits.ljq_zhuzai_jineng_xingxing_03)
    expect(html).toContain('Lv.25')
  })

  it('writes the titles in the language of the page', () => {
    const p = { gorilla: { ...gorilla, train: { bond: { level: 44, grade: 4, tier: 5 }, jointAttack: 1 } } }
    expect(overlordBadge(p, 'zh')).toContain('固定队友')
    expect(overlordTrainings(p, 'zh')).toContain('协同进攻')
    expect(overlordBadge(p, 'de')).toContain('Treuer Freund')
    expect(overlordTrainings(p, 'de')).toContain('Koordinierter Angriff')
    // A training the report does not carry is left out rather than shown as zero.
    expect(overlordTrainings(p, 'en')).not.toContain('Defense Support')
  })

  it('has nothing to show without trainings', () => {
    expect(overlordBadge({ gorilla: { id: 1000000 } }, 'en')).toBe('')
    expect(overlordTrainings({ gorilla: { id: 1000000 } }, 'en')).toBe('')
  })
})

