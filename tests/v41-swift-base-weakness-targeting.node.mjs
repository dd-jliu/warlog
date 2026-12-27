import test from 'node:test'
import assert from 'node:assert/strict'
import { builtinModel4, lineUp4 } from '../src/sim4.js'
import { simulate4WithEngine } from '../src/sim41.js'
import { isSwiftBaseWeaknessLowStarReceipt, projectV41SwiftBaseWeaknessLowStar, swiftBaseWeaknessLowStarFactor } from '../src/sim41-swift-base-weakness-low-star.js'
import { v41SwiftBaseWeaknessLowStarNotes } from '../src/sim41-basic-star-output.js'
import { simulationRulePresentation } from '../src/simulator-rule-notes.js'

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

// WL-402 review follow-up: the trilingual disclosure must reach the rendered
// simulator rule lists, not only the standalone notes builder.
import { normalizeSimulatorBracketSpacing } from '../src/simulator-result.js'

const renderedLines = (rows, lang) => {
  const view = simulationRulePresentation({ engineApplied: rows, engineEffective: 'v4.1' }, lang)
  return { view, lines: [...view.sides[0], ...view.sides[1], ...view.rest] }
}
const expectedLine = (receipt, lang) =>
  normalizeSimulatorBracketSpacing(v41SwiftBaseWeaknessLowStarNotes([receipt], lang)[0], lang).slice(2)

test('the disclosure reaches the rendered simulator rule lists in en/zh/de', () => {
  for (const [i, id] of ids.entries()) {
    if (i === 5) continue
    const receipt = receiptOf(run('v4.1', i), i)
    assert.ok(receipt, String(id))
    for (const lang of ['en', 'zh', 'de']) {
      const { view, lines } = renderedLines([receipt], lang)
      assert.equal(lines.length, 1, lang + ' ' + id)
      assert.deepEqual(view.sides[0], [expectedLine(receipt, lang)], lang + ' ' + id)
      assert.deepEqual(view.sides[1], [], lang + ' ' + id)
      assert.deepEqual(view.rest, [], lang + ' ' + id)
      assert.equal(view.hasUnlisted, false, lang + ' ' + id)
      assert.equal(view.showMessage, false, lang + ' ' + id)
      assert.equal(view.showScope, true, lang + ' ' + id)
    }
    // Unknown locales fall back to the English disclosure.
    assert.deepEqual(renderedLines([receipt], 'fr').lines, [expectedLine(receipt, 'en')], String(id))
  }
})

test('each disclosure term is visible in the rendered list, not just in the builder', () => {
  const receipt = receiptOf(run('v4.1', 2), 2)
  const terms = {
    en: ['Weakness Targeting', 'Star 2 tactic', '59.09%', 'skill-table estimate', 'ATK buff'],
    zh: ['弱点追踪', '2星战术', '59.09%', '技能表估算', '未模拟'],
    de: ['Schwachpunkt-Angriffe', 'Taktik mit 2 Sternen', '59.09 %', 'Schätzung aus der Skilltabelle', 'nicht simuliert']
  }
  for (const lang of ['en', 'zh', 'de']) {
    const { lines } = renderedLines([receipt], lang)
    for (const term of terms[lang]) assert.ok(lines[0].includes(term), lang + ' missing ' + term)
  }
})

test('a tampered or invalid receipt renders no line and stays unlisted', () => {
  const receipt = receiptOf(run('v4.1', 2), 2)
  const tampered = [
    { damageRatioFactor: 0.99 }, { damageRatio: receipt.damageRatio * 2 }, { donorRatio: 1 },
    { weapon: 10 }, { weapon: 1.5 }, { clockMs: 9090 }, { skillLv: 6 }, { star: 3 },
    { skillId: 501515 }, { side: 2 }, { slot: 0 }, { evidence: 'report-verified' },
    { reportVerified: true }, { sourceVersion: 'wrong' }, { sourceNote: 'forged' },
    { parentScheduled: false }, { kind: 'swift-base-low-star-tactic' }
  ]
  for (const bad of tampered) {
    for (const lang of ['en', 'zh', 'de']) {
      const { view, lines } = renderedLines([{ ...receipt, ...bad }], lang)
      assert.equal(lines.length, 0, lang + ' ' + JSON.stringify(bad))
      assert.equal(view.hasUnlisted, true, lang + ' ' + JSON.stringify(bad))
    }
  }
  for (const value of [false, 'swift-base-weakness-low-star-tactic', 501512]) {
    const { view, lines } = renderedLines(value, 'en')
    assert.equal(lines.length, 0, String(value))
    assert.equal(view.hasUnlisted, true, String(value))
  }
  // No recorded receipts at all is "no adjustment", not an unlisted receipt.
  const none = renderedLines(null, 'en')
  assert.equal(none.lines.length, 0, 'null')
  assert.equal(none.view.hasUnlisted, false, 'null')
  assert.equal(none.view.showMessage, true, 'null')
})

test('a valid receipt is shown exactly once and other heroes keep their own notes', () => {
  const a = receiptOf(run('v4.1', 1), 1), b = receiptOf(run('v4.1', 3), 3)
  const storm = { kind: 'dva-storm-common-window', heroId: 50017, skillId: 501775, side: 1, shortened: 17, grants: 4 }
  const unknown = { kind: 'future-stack', side: 0, payload: '<img id="unlisted-injection">' }
  for (const lang of ['en', 'zh', 'de']) {
    const one = renderedLines([a], lang)
    assert.equal(one.lines.length, 1, lang)
    const two = renderedLines([a, b], lang)
    assert.equal(two.lines.length, 2, lang)
    assert.deepEqual(two.view.sides[0], [expectedLine(a, lang), expectedLine(b, lang)], lang)
    const mixed = renderedLines([a, storm, unknown], lang)
    assert.deepEqual(mixed.view.sides[0], [expectedLine(a, lang)], lang)
    assert.equal(mixed.view.sides[1].length, 1, lang + ' other hero note kept')
    assert.equal(mixed.view.hasUnlisted, true, lang)
    assert.ok(!JSON.stringify(mixed.view).includes('unlisted-injection'), lang)
  }
})
