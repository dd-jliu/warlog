// DVA base Vortex Missile 501700-501704: the 2026-12-29 fixed-formula ruling
// supersedes the old "base ranks stay unscheduled" assertions. The base ranks
// are now a V4.1-only table projection (weapon 0 only, since EW1 replaces the
// base family with 501750); V4 and the fitted EW five-star 501755 are unchanged.
import test from 'node:test'
import assert from 'node:assert/strict'
import { heroSkills } from '../src/dict/heroskills.js'
import { builtinModel4, lineUp4 } from '../src/sim4.js'
import { simulate4WithEngine } from '../src/sim41.js'
import {
  projectV41DvaBaseNormalLowStar,
  dvaBaseNormalLowStarFactor,
  isDvaBaseNormalLowStarReceipt,
  dvaBaseNormalLowStarNotes,
  hasDvaBaseNormalFittedDamageModel
} from '../src/sim41-dva-base-normal-low-star.js'
import { skillOf } from '../src/skillmodel.js'
import { skillLevels } from '../src/dict/skilllevels.js'

const STAR_GROUP = 501700
const FIVE = 501705
const FIVE_DR = 3.7
const FIVE_RATIO = 0.7524
const DONOR = 501755
const CLOCK_MS = 1350
const HERO = 50017

const hero = (id, fields = {}) => ({ id, unitType: 1, hp: 30_000_000, weapon: 0, gear: [], level: 150,
  effects: [{ effectId: 50015, value: 1000 }], skills: [], ...fields })
const defend = { heroes: [50006, 50007, 50008, 50013, 50014].map(id => hero(id)) }
const lineup = (skillId, skillLv, weapon = 0, star = 1) => ({
  heroes: [{ ...hero(50017), weapon, star, skills: [{ skillId, skillLv, slot: 1 }] }]
})
const rows = (a, engineVersion) => simulate4WithEngine(
  a, defend, { ...builtinModel4, buffs: 1, cap: 6, seed: 981 }, 1, { engineVersion, trace: true }
).trace.filter(x => x.side === 0 && x.heroId === 50017)
const receipts = (a, engineVersion) => simulate4WithEngine(
  a, defend, { ...builtinModel4, buffs: 1, cap: 6, seed: 981 }, 1, { engineVersion, trace: true }
).engineExperiment?.applied?.filter(isDvaBaseNormalLowStarReceipt) ?? []
const model = { ...builtinModel4, buffs: 1, cap: 6, seed: 981 }

test('each exact base Vortex Missile rank is unscheduled in V4 and projected table-only in V4.1', () => {
  for (const [star, cap] of [1, 1, 5, 10, 20, 30].entries()) {
    const id = 501700 + star
    const row = heroSkills[50017].skills.find(s => s.id === id)
    assert.equal(row?.ml, cap)
    assert.equal(row?.nr, star * 5 + 1)
    if (star === 5) continue
    const a = lineup(id, cap, 0, row.nr)
    assert.equal(lineUp4(a)[0].skills.some(s => s.id === id), false)
    assert.deepEqual(rows(a, 'v4'), [])
    const events = rows(a, 'v4.1')
    assert.deepEqual(events.map(x => [x.skillId, x.t]), [1350, 2700, 4050, 5400].map(t => [id, t]), String(id))
    assert.ok(events.every(x => x.hits.length === 1 && x.hits[0].damage > 0), String(id))
    const [receipt] = receipts(a, 'v4.1')
    assert.ok(receipt, String(id))
    assert.deepEqual([receipt.skillId, receipt.star, receipt.skillLv, receipt.weapon, receipt.clockMs,
      receipt.evidence, receipt.reportVerified, receipt.sourceVersion],
      [id, star, cap, 0, 1350, 'skill-table-estimate', false, '1.0.328'])
    assert.equal(receipt.damageRatio, 0.7524 * (row.dr / 3.7))
    // donorRatio is the measured donor median the ratio is scaled from, not the
    // level-scaled ratio loadoutOf compiles for the donor at Lv30 (0.6716).
    assert.equal(receipt.donorRatio, FIVE_RATIO)
    assert.equal(receipt.damageRatio, receipt.donorRatio * receipt.damageRatioFactor)
    // Buffs-off keeps the stock forecast.
    assert.deepEqual(simulate4WithEngine(a, defend, { ...model, buffs: 0 }, 1, { engineVersion: 'v4.1', trace: true })
      .engineExperiment.applied.filter(isDvaBaseNormalLowStarReceipt), [])
  }
})

test('the base projection requires weapon 0 and abstains on EW1 or an unknown weapon', () => {
  const a = lineup(501704, 20, 0, 21)
  for (const weapon of [1, 9, 30, undefined, null, '0', 1.5]) {
    const b = { heroes: [{ ...hero(50017), weapon, star: 21, skills: [{ skillId: 501704, skillLv: 20, slot: 1 }] }] }
    const raw = b.heroes[0]
    assert.equal(projectV41DvaBaseNormalLowStar(raw, lineUp4(b)[0], 0).reason,
      'unverified-dva-base-normal-low-star-weapon', String(weapon))
    assert.deepEqual(rows(b, 'v4.1'), [], String(weapon))
  }
  assert.equal(projectV41DvaBaseNormalLowStar(a.heroes[0], lineUp4(a)[0], 0).reason, null)
})

test('exclusive Vortex Missile keeps the stock clock in V4 and the measured first cast in V4.1', () => {
  const a = lineup(501755, 30, 30, 26)
  const compiled = lineUp4(a)[0].skills.find(s => s.id === 501755)
  assert.deepEqual([compiled.at, compiled.every], [675, 1350])
  // V4 stock: loadoutOf casts the fitted cadence first (src/sim4.js: at = s.intervalMs = 675)
  // and repeats on the cast-interval table (1350).
  const v4 = rows(a, 'v4')
  assert.deepEqual(v4.map(x => [x.skillId, x.t]), [675, 2025, 3375, 4725].map(t => [501755, t]))
  assert.ok(v4.some(x => x.hits.length > 0))
  assert.deepEqual(receipts(a, 'v4'), [])
  // V4.1: the pre-existing DVA first-normal rule (src/sim41-dva-rules.js:10 STOCK 675,
  // FIRST 1650, EVERY 1350; src/sim41.js settings.dva) moves the first cast to the source
  // row cd 1650 and keeps the 1350 repeat. That rule is untouched by this branch.
  const v41 = rows(a, 'v4.1')
  assert.deepEqual(v41.map(x => [x.skillId, x.t]), [1650, 3000, 4350, 5700].map(t => [501755, t]))
  assert.ok(v41.some(x => x.hits.length > 0))
  assert.deepEqual(receipts(a, 'v4.1'), [])
  const applied = simulate4WithEngine(a, defend, model, 1, { engineVersion: 'v4.1', trace: true })
    .engineExperiment.applied
  assert.deepEqual(applied.map(x => [x.skillId, x.stockFirstMs, x.firstMs, x.repeatMs]), [[501755, 675, 1650, 1350]])
})

test('source rows match declared parameters', () => {
  const skills = heroSkills[HERO].skills
  const drs = [1, 1.3, 1.7, 2.2, 2.85]
  for (let i = 0; i < 5; i++) {
    const row = skills.find(s => s.id === 501700 + i)
    assert.ok(row, `row 501700+${i} exists`)
    assert.equal(row.g, STAR_GROUP)
    assert.equal(row.dr, drs[i])
    assert.equal(row.at, 1)
    assert.equal(row.iv, CLOCK_MS)
    assert.equal(row.cd, CLOCK_MS)
    assert.equal(row.na, 1)
    assert.equal(row.rg, 40)
    assert.equal(row.pr, 1)
    assert.equal(row.dt, 2)
    assert.equal(row.oc, '4')
    assert.equal(row.dp, undefined)
    assert.equal(row.bf, undefined)
  }
  const five = skills.find(s => s.id === FIVE)
  assert.equal(five.dr, FIVE_DR)
})

test('donor 501755 fitted model is narrow and unchanged', () => {
  const m = skillOf(DONOR)
  assert.ok(m)
  assert.deepEqual(m.heroes, [HERO])
  assert.equal(m.intervalMs, 675)
  assert.equal(m.firstCastMs, 1650)
  assert.equal(m.burst, 1)
  assert.equal(m.damageOverAttack.median, FIVE_RATIO)
  assert.equal(m.damageOverAttack.n, 611)
  assert.equal(m.targetRule.accuracy, 0.597)
  assert.equal(m.enemySlots['1'], 825)
  assert.equal(m.enemySlots['2'], 713)
  assert.equal(m.enemySlots['3'], 14)
  assert.equal(m.enemySlots['4'], 52)
  assert.equal(m.enemySlots['5'], 40)
  assert.equal(Object.keys(m.enemySlots).length, 5)
  assert.ok(!('gorilla' in m.enemySlots))
})

test('dvaBaseNormalLowStarFactor returns correct dr/FIVE_DR ratios', () => {
  const drs = [1, 1.3, 1.7, 2.2, 2.85]
  for (let i = 0; i < 5; i++) {
    const factor = dvaBaseNormalLowStarFactor(501700 + i)
    assert.equal(factor, drs[i] / FIVE_DR)
  }
  assert.equal(dvaBaseNormalLowStarFactor(999999), null)
  assert.equal(dvaBaseNormalLowStarFactor(FIVE), null)
})

test('no low-star row has a fitted damage model', () => {
  for (let i = 0; i < 5; i++) {
    assert.equal(hasDvaBaseNormalFittedDamageModel(501700 + i), false)
  }
  assert.equal(hasDvaBaseNormalFittedDamageModel(FIVE), false)
  assert.equal(hasDvaBaseNormalFittedDamageModel(DONOR), true)
})

test('isDvaBaseNormalLowStarReceipt rejects tampered factor', () => {
  const a = lineup(501700, 1, 0, 1)
  const [r] = receipts(a, 'v4.1')
  assert.ok(r)
  const tampered = { ...r, damageRatioFactor: 99 }
  assert.equal(isDvaBaseNormalLowStarReceipt(tampered), false)
})

test('isDvaBaseNormalLowStarReceipt rejects tampered ratio', () => {
  const a = lineup(501700, 1, 0, 1)
  const [r] = receipts(a, 'v4.1')
  assert.ok(r)
  const tampered = { ...r, damageRatio: 999 }
  assert.equal(isDvaBaseNormalLowStarReceipt(tampered), false)
})

test('notes are produced in zh, en, de and disclose EW donor clock mismatch', () => {
  const a = lineup(501702, 5, 0, 11)
  const applied = receipts(a, 'v4.1').map(r => ({ side: 0, ...r }))
  for (const lang of ['en', 'de', 'zh']) {
    const notes = dvaBaseNormalLowStarNotes(applied, lang)
    assert.equal(notes.length, 1, `${lang} note produced`)
    assert.ok(notes[0].length > 50, `${lang} note has content`)
  }
  const enNote = dvaBaseNormalLowStarNotes(applied, 'en')[0]
  assert.ok(enNote.includes('1650'), 'discloses EW firstCastMs')
  assert.ok(enNote.includes('675'), 'discloses EW repeat interval')
  assert.ok(enNote.includes('0.597'), 'discloses target-rule accuracy')
  assert.ok(enNote.includes('1350'), 'discloses base source clock')
  assert.ok(enNote.includes('501750'), 'discloses EW replacement family')
})

test('idempotency: second call on same unit does not double-schedule', () => {
  const a = lineup(501700, 1, 0, 1)
  const compiled = lineUp4(a)[0]
  const first = projectV41DvaBaseNormalLowStar(a.heroes[0], compiled, 0)
  assert.ok(first.receipt, 'first call succeeds')
  const second = projectV41DvaBaseNormalLowStar(a.heroes[0], first.unit, 0)
  assert.equal(second.receipt, null, 'second call abstains (already scheduled)')
  assert.ok(second.reason.includes('already-scheduled'))
})

test('mutation check 1: source dr tampered fails closed', () => {
  const skills = heroSkills[HERO].skills
  const row = skills.find(s => s.id === 501700)
  const originalDr = row.dr
  try {
    row.dr = 99
    const a = lineup(501700, 1, 0, 1)
    const result = projectV41DvaBaseNormalLowStar(a.heroes[0], lineUp4(a)[0], 0)
    assert.equal(result.receipt, null, 'tampered source dr fails closed')
    assert.ok(result.reason.includes('unverified'))
  } finally {
    row.dr = originalDr
  }
})

test('mutation check 2: donor fit tampered fails closed', () => {
  const m = skillOf(DONOR)
  const originalMedian = m.damageOverAttack.median
  try {
    m.damageOverAttack.median = 99
    const a = lineup(501700, 1, 0, 1)
    const result = projectV41DvaBaseNormalLowStar(a.heroes[0], lineUp4(a)[0], 0)
    assert.equal(result.receipt, null, 'tampered donor fit fails closed')
    assert.ok(result.reason.includes('unverified'))
  } finally {
    m.damageOverAttack.median = originalMedian
  }
})

test('mutation check 3: donor level-table entry tampered fails closed', () => {
  const original = skillLevels[DONOR]
  try {
    skillLevels[DONOR] = [30, 0.3951, 1, 40]
    const a = lineup(501700, 1, 0, 1)
    const result = projectV41DvaBaseNormalLowStar(a.heroes[0], lineUp4(a)[0], 0)
    assert.equal(result.receipt, null, 'tampered donor level entry fails closed')
    assert.ok(result.reason.includes('unverified'))
  } finally {
    skillLevels[DONOR] = original
  }
})

test('mutation check 4: a base row given a level-table entry fails closed', () => {
  const original = skillLevels[501702]
  try {
    skillLevels[501702] = [5, 0.1, 1, 5]
    const a = lineup(501702, 5, 0, 11)
    const result = projectV41DvaBaseNormalLowStar(a.heroes[0], lineUp4(a)[0], 0)
    assert.equal(result.receipt, null, 'a level-scaled base row fails closed')
    assert.ok(result.reason.includes('unverified'))
  } finally {
    if (original === undefined) delete skillLevels[501702]
    else skillLevels[501702] = original
  }
})

test('isDvaBaseNormalLowStarReceipt rejects a tampered donor ratio', () => {
  const a = lineup(501700, 1, 0, 1)
  const [r] = receipts(a, 'v4.1')
  assert.ok(r)
  assert.equal(isDvaBaseNormalLowStarReceipt({ ...r, donorRatio: 0.6716 }), false)
  assert.equal(isDvaBaseNormalLowStarReceipt({ ...r, damageRatio: 0.7524 * (1 / 3.7) * 1.0001 }), false)
})

test('a carried five-star base row or an EW replacement row abstains', () => {
  for (const [skillId, reason] of [[501705, 'missing-or-competing-dva-base-normal-low-star-parent'],
    [501750, 'missing-or-competing-dva-base-normal-low-star-parent']]) {
    const b = { heroes: [{ ...hero(50017), weapon: 0, star: 1,
      skills: [{ skillId, skillLv: 1, slot: 1 }] }] }
    assert.equal(projectV41DvaBaseNormalLowStar(b.heroes[0], lineUp4(b)[0], 0).reason, reason, String(skillId))
    assert.deepEqual(rows(b, 'v4.1'), [], String(skillId))
  }
  // A rank outside the row's own window abstains even at the right skill level.
  const c = { heroes: [{ ...hero(50017), weapon: 0, star: 26, skills: [{ skillId: 501700, skillLv: 1, slot: 1 }] }] }
  assert.equal(projectV41DvaBaseNormalLowStar(c.heroes[0], lineUp4(c)[0], 0).reason,
    'unverified-dva-base-normal-low-star-rank')
})
