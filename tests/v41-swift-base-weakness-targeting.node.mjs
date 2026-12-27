import test from 'node:test'
import assert from 'node:assert/strict'
import { builtinModel4, lineUp4 } from '../src/sim4.js'
import { simulate4WithEngine } from '../src/sim41.js'
import { isSwiftBaseWeaknessLowStarReceipt, projectV41SwiftBaseWeaknessLowStar, swiftBaseWeaknessLowStarFactor } from '../src/sim41-swift-base-weakness-low-star.js'
import { v41SwiftBaseWeaknessLowStarNotes } from '../src/sim41-basic-star-output.js'

const ids = [501510, 501511, 501512, 501513, 501514, 501515]
const caps = [1, 1, 5, 10, 20, 30]
const ranks = [1, 6, 11, 16, 21, 26]
const ratios = [1, 1.3, 1.3, 1.7, 1.7, 2.2]
const versions = ['v4', 'v4.1']
const FIVE_RATIO = 1.1631
const CLOCK = 10000
const hero = (id, hp = 30_000_000, extra = {}) => ({
  id, hp, unitType: 1, weapon: 0, gear: [], effects: [{ effectId: 50015, value: 1000 }],
  skills: [], level: 150, star: 26, ...extra
})
const lineup = (i, extra = {}, rows = null) => ({
  heroes: [{ ...hero(50015, 30_000_000, { star: ranks[i], ...extra }),
    skills: rows ?? [{ skillId: ids[i], skillLv: caps[i], slot: 2 }] }]
})
const defender = depleted => ({
  heroes: [hero(50006, 100_000), hero(50007), hero(50008), hero(50013, depleted ? 0 : 30_000_000), hero(50014)],
  gorilla: { ...hero(1000000), unitType: 4 }
})
const run = (engineVersion, i, depleted = false, extra = {}, rows = null) =>
  simulate4WithEngine(lineup(i, extra, rows), defender(depleted), { ...builtinModel4, seed: 981, cap: 15 }, 1,
    { engineVersion, trace: true })
const timeline = (result, i) => result.trace
  .filter(e => e.side === 0 && e.heroId === 50015 && e.skillId === ids[i])
  .map(e => [e.t, e.hits.map(y => y.slot)])
const receiptOf = (result, i) => result.engineExperiment?.applied?.find(
  r => r.kind === 'swift-base-weakness-low-star-tactic' && r.skillId === ids[i] && r.side === 0)

test('only the fitted five-star carry compiles natively, and V4 never schedules a lower tier', () => {
  for (const [i, id] of ids.entries()) {
    const compiled = lineUp4(lineup(i))[0].skills.filter(s => s.id === id)
    assert.equal(compiled.length, i === 5 ? 1 : 0)
    for (const version of versions) {
      const result = run(version, i)
      if (i === 5) {
        assert.deepEqual(timeline(result, i), [[9090, [4]]], version)
        assert.equal(receiptOf(result, i), undefined, version + ' ' + id)
      } else if (version === 'v4') {
        assert.deepEqual(timeline(result, i), [], String(id))
        assert.equal(receiptOf(result, i), undefined, version + ' ' + id)
      }
    }
  }
})

test('V4.1 projects every lower star tier from the fitted five-star donor', () => {
  for (const [i, id] of ids.entries()) {
    if (i === 5) continue
    const result = run('v4.1', i)
    assert.deepEqual(timeline(result, i), [[CLOCK, [4]]], String(id))
    const receipt = receiptOf(result, i)
    assert.ok(receipt, String(id))
    assert.equal(isSwiftBaseWeaknessLowStarReceipt(receipt), true, String(id))
    assert.equal(receipt.skillId, id)
    assert.equal(receipt.star, i)
    assert.equal(receipt.skillLv, caps[i])
    assert.equal(receipt.slot, 1)
    assert.equal(receipt.weapon, 0)
    assert.equal(receipt.parentScheduled, true)
    assert.equal(receipt.donorRatio, FIVE_RATIO)
    assert.equal(receipt.clockMs, CLOCK)
    assert.equal(receipt.evidence, 'skill-table-estimate')
    assert.equal(receipt.reportVerified, false)
    assert.equal(receipt.sourceVersion, '1.0.328')
    assert.equal(receipt.damageRatioFactor, swiftBaseWeaknessLowStarFactor(id))
    assert.equal(receipt.damageRatioFactor, ratios[i] / 2.2)
    assert.equal(receipt.damageRatio, FIVE_RATIO * (ratios[i] / 2.2))
  }
})

test('the projected tactic inherits the fitted targeting and adds no sole-survivor fallback', () => {
  const raw = lineup(2).heroes[0], unit = lineUp4(lineup(2))[0]
  const projected = projectV41SwiftBaseWeaknessLowStar(raw, unit, 0)
  assert.equal(projected.reason, null)
  const skill = projected.unit.skills.find(s => s.id === 501512)
  assert.ok(skill)
  assert.equal(skill.at, CLOCK)
  assert.equal(skill.every, CLOCK)
  assert.equal(skill.ratio, FIVE_RATIO * (1.3 / 2.2))
  assert.deepEqual(skill.buffs, [])
  assert.equal(skill.shield, null)
  assert.ok(Object.values(skill.slots).some(v => v > 0))
})

test('weapon 0-9 is valid; EW10+ abstains', () => {
  const raw = lineup(2).heroes[0], unit = lineUp4(lineup(2))[0]
  for (const w of [0, 1, 5, 9]) {
    const r = projectV41SwiftBaseWeaknessLowStar({ ...raw, weapon: w }, unit, 0)
    assert.equal(r.reason, null, 'weapon ' + w)
  }
  for (const w of [10, 20, 30]) {
    const r = projectV41SwiftBaseWeaknessLowStar({ ...raw, weapon: w }, unit, 0)
    assert.equal(r.reason, 'unverified-swift-base-weakness-low-star-weapon', 'weapon ' + w)
  }
})

test('carrying the EW10 replacement family alongside the base abstains', () => {
  const raw = lineup(2).heroes[0], unit = lineUp4(lineup(2))[0]
  const r = projectV41SwiftBaseWeaknessLowStar(raw, { ...unit, skills: [{ id: 501555 }] }, 0)
  assert.equal(r.reason, 'swift-base-weakness-low-star-parent-already-scheduled')
})

test('a second call on the same unit abstains (idempotency)', () => {
  const raw = lineup(2).heroes[0], unit = lineUp4(lineup(2))[0]
  const projected = projectV41SwiftBaseWeaknessLowStar(raw, unit, 0)
  assert.equal(projectV41SwiftBaseWeaknessLowStar(raw, projected.unit, 0).reason,
    'swift-base-weakness-low-star-parent-already-scheduled')
})

test('star rank must match the declared tier', () => {
  const unit = lineUp4(lineup(2))[0]
  // Tier 2 (501512): valid range [11,16). Stars 0,5,10,16,25 are outside.
  for (const star of [0, 5, 10, 16, 25]) {
    const raw = { ...lineup(2).heroes[0], star }
    const r = projectV41SwiftBaseWeaknessLowStar(raw, unit, 0)
    assert.equal(r.reason, 'unverified-swift-base-weakness-low-star-rank', 'star ' + star)
  }
})

test('skill level must not exceed the tier max', () => {
  const raw = lineup(2).heroes[0], unit = lineUp4(lineup(2))[0]
  const r = projectV41SwiftBaseWeaknessLowStar(raw, unit, 0)
  assert.equal(r.reason, null)
  const overLv = [{ skillId: 501512, skillLv: 6, slot: 2 }]
  const r2 = projectV41SwiftBaseWeaknessLowStar(
    { ...raw, skills: overLv }, unit, 0)
  assert.equal(r2.reason, 'unverified-swift-base-weakness-low-star-skill-level')
})

test('notes produce trilingual output with ATK buff disclosure', () => {
  const raw = lineup(2).heroes[0], unit = lineUp4(lineup(2))[0]
  const projected = projectV41SwiftBaseWeaknessLowStar(raw, unit, 0)
  const receipt = { side: 0, slot: 1, ...projected.receipt }
  for (const lang of ['en', 'de', 'zh']) {
    const lines = v41SwiftBaseWeaknessLowStarNotes([receipt], lang)
    assert.equal(lines.length, 1, lang)
    assert.ok(lines[0].includes('skill-table estimate') || lines[0].includes('技能表估算') || lines[0].includes('Schätzung'), lang)
    assert.ok(lines[0].includes('ATK') || lines[0].includes('未模拟') || lines[0].includes('nicht simuliert'), lang)
  }
})

test('receipt validates correctly with isSwiftBaseWeaknessLowStarReceipt', () => {
  const raw = lineup(2).heroes[0], unit = lineUp4(lineup(2))[0]
  const projected = projectV41SwiftBaseWeaknessLowStar(raw, unit, 0)
  const receipt = { side: 0, slot: 1, ...projected.receipt }
  assert.equal(isSwiftBaseWeaknessLowStarReceipt(receipt), true)
})
