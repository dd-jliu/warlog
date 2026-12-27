import test from 'node:test'
import assert from 'node:assert/strict'
import { builtinModel4, lineUp4 } from '../src/sim4.js'
import { simulate4WithEngine } from '../src/sim41.js'
import { isSwiftBaseLowStarReceipt, projectV41SwiftBaseLowStar, swiftBaseLowStarFactor } from '../src/sim41-swift-base-low-star.js'
import { simulationScheduleStatus, v41SwiftBaseLowStarNotes } from '../src/sim41-basic-star-output.js'

const ids = [501500, 501501, 501502, 501503, 501504, 501505]
const caps = [1, 1, 5, 10, 20, 30]
const ranks = [1, 6, 11, 16, 21, 26]
const ratios = [1, 1.3, 1.7, 2.2, 2.85, 3.7]
const versions = ['v4', 'v4.1']
const FIVE_RATIO = 2.1522
const hero = (id, hp = 30_000_000, extra = {}) => ({
  id, hp, unitType: 1, weapon: 0, gear: [], effects: [{ effectId: 50015, value: 1000 }],
  skills: [], level: 150, star: 26, ...extra
})
const lineup = (i, extra = {}, rows = null) => ({
  heroes: [{ ...hero(50015, 30_000_000, { star: ranks[i], ...extra }),
    skills: rows ?? [{ skillId: ids[i], skillLv: caps[i], slot: 1 }] }]
})
const defender = depleted => ({
  heroes: [hero(50006, 100_000), hero(50007), hero(50008), hero(50013, depleted ? 0 : 30_000_000), hero(50014)],
  gorilla: { ...hero(1000000), unitType: 4 }
})
const run = (engineVersion, i, depleted = false, extra = {}, rows = null) =>
  simulate4WithEngine(lineup(i, extra, rows), defender(depleted), { ...builtinModel4, seed: 981, cap: 5 }, 1,
    { engineVersion, trace: true })
const timeline = (result, i) => result.trace
  .filter(e => e.side === 0 && e.heroId === 50015 && e.skillId === ids[i])
  .map(e => [e.t, e.hits.map(y => y.slot)])
const receiptOf = (result, i) => result.engineExperiment?.applied?.find(
  r => r.kind === 'swift-base-low-star-normal' && r.skillId === ids[i] && r.side === 0)

test('only the fitted five-star base carry compiles natively, and V4 never schedules a lower tier', () => {
  for (const [i, id] of ids.entries()) {
    const compiled = lineUp4(lineup(i))[0].skills.filter(s => s.id === id)
    assert.equal(compiled.length, i === 5 ? 1 : 0)
    for (const version of versions) {
      const result = run(version, i)
      if (i === 5) {
        assert.deepEqual(timeline(result, i), [[1350, [4]], [2700, [4]], [4050, [4]]], version)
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
    assert.deepEqual(timeline(result, i), [[1350, [4]], [2700, [4]], [4050, [4]]], String(id))
    const receipt = receiptOf(result, i)
    assert.ok(receipt, String(id))
    assert.equal(isSwiftBaseLowStarReceipt(receipt), true, String(id))
    assert.equal(receipt.skillId, id)
    assert.equal(receipt.star, i)
    assert.equal(receipt.skillLv, caps[i])
    assert.equal(receipt.slot, 1)
    assert.equal(receipt.weapon, 0)
    assert.equal(receipt.parentScheduled, true)
    assert.equal(receipt.donorRatio, FIVE_RATIO)
    assert.equal(receipt.clockMs, 1350)
    assert.equal(receipt.evidence, 'skill-table-estimate')
    assert.equal(receipt.reportVerified, false)
    assert.equal(receipt.sourceVersion, '1.0.328')
    assert.equal(receipt.damageRatioFactor, swiftBaseLowStarFactor(id))
    assert.equal(receipt.damageRatioFactor, ratios[i] / 3.7)
    assert.equal(receipt.damageRatio, FIVE_RATIO * (ratios[i] / 3.7))
  }
})

test('the projected strike inherits the fitted targeting and adds no sole-survivor fallback', () => {
  const raw = lineup(2).heroes[0], unit = lineUp4(lineup(2))[0]
  const projected = projectV41SwiftBaseLowStar(raw, unit, 0)
  assert.equal(projected.reason, null)
  const skill = projected.unit.skills.find(s => s.id === 501502)
  assert.deepEqual([skill.slots, skill.gorilla, skill.enemyCount, skill.rule ?? null], [{ 4: 7 }, 0, 1, null])
  assert.deepEqual([skill.at, skill.every, skill.buffs.length, skill.shield], [1350, 1350, 0, null])
  for (const i of [0, 2, 4]) {
    assert.deepEqual(timeline(run('v4.1', i, true), i), [[1350, []], [2700, []], [4050, []]], String(ids[i]))
  }
})

test('unverified weapons, ranks, levels, slots and competing parents abstain to the stock forecast', () => {
  const base = i => ({ raw: lineup(i).heroes[0], unit: lineUp4(lineup(i))[0] })
  const reasonOf = (i, patch = {}, rows = null) => {
    const { raw, unit } = base(i)
    const source = rows ? { ...lineup(i, {}, rows).heroes[0] } : raw
    return projectV41SwiftBaseLowStar({ ...source, ...patch }, unit, 0).reason
  }
  for (const bad of [1, 10, 30, -1, 1.5, '0', null, undefined]) {
    assert.equal(reasonOf(2, { weapon: bad }), 'unverified-swift-base-low-star-weapon', String(bad))
  }
  assert.equal(reasonOf(2, { star: 6 }), 'unverified-swift-base-low-star-rank')
  assert.equal(reasonOf(2, { star: 21 }), 'unverified-swift-base-low-star-rank')
  assert.equal(reasonOf(2, { star: undefined }), 'unverified-swift-base-low-star-rank')
  assert.equal(reasonOf(2, { level: 0 }), 'unverified-swift-base-low-star-actor')
  assert.equal(reasonOf(2, { level: undefined }), 'unverified-swift-base-low-star-actor')
  assert.equal(reasonOf(2, {}, [{ skillId: 501502, skillLv: 6, slot: 1 }]), 'unverified-swift-base-low-star-skill-level')
  assert.equal(reasonOf(2, {}, [{ skillId: 501502, skillLv: 5, slot: 2 }]), 'unverified-swift-base-low-star-carry')
  assert.equal(reasonOf(2, {}, [{ skillId: 501502, skillLv: 5, slot: 1 }, { skillId: 501503, skillLv: 10, slot: 2 }]),
    'missing-or-competing-swift-base-low-star-parent')
  assert.equal(reasonOf(2, {}, [{ skillId: 501502, skillLv: 5, slot: 1 }, { skillId: 501505, skillLv: 30, slot: 2 }]),
    'missing-or-competing-swift-base-low-star-parent')
  assert.equal(reasonOf(2, {}, [{ skillId: 501502, skillLv: 5, slot: 1 }, { skillId: 501542, skillLv: 5, slot: 2 }]),
    'missing-or-competing-swift-base-low-star-parent')
  assert.equal(reasonOf(2, {}, [{ skillId: 501515, skillLv: 30, slot: 1 }]),
    'missing-or-competing-swift-base-low-star-parent')
  assert.equal(reasonOf(2, {}, [{ skillId: 501502, skillLv: 5, slot: 1 }, { skillId: 501502, skillLv: 5, slot: 2 }]),
    'unverified-swift-base-low-star-carry')
  assert.equal(reasonOf(2, {}, [{ skillId: 501502, skillLv: 0, slot: 1 }]), 'unverified-swift-base-low-star-carry')
  const { raw, unit } = base(2)
  assert.equal(projectV41SwiftBaseLowStar(raw, { ...unit, skills: [{ id: 501505 }] }, 0).reason,
    'swift-base-low-star-parent-already-scheduled')
  assert.equal(projectV41SwiftBaseLowStar(raw, { ...unit, skills: [{ id: 501503 }] }, 0).reason,
    'swift-base-low-star-parent-already-scheduled')
  const projected = projectV41SwiftBaseLowStar(raw, unit, 0)
  assert.equal(projectV41SwiftBaseLowStar(raw, projected.unit, 0).reason, 'swift-base-low-star-parent-already-scheduled')
  for (const [name, patch, rows] of [['weapon', { weapon: 10 }, null], ['rank', { star: 26 }, null],
    ['level', { level: 0 }, null], ['slot', {}, [{ skillId: 501502, skillLv: 5, slot: 2 }]]]) {
    const result = run('v4.1', 2, false, patch, rows)
    assert.deepEqual(timeline(result, 2), [], name)
    assert.equal(receiptOf(result, 2), undefined, name)
  }
})

test('rule notes and schedule status surface the projected normal in every language', () => {
  const result = run('v4.1', 3)
  const receipt = receiptOf(result, 3)
  assert.ok(receipt)
  for (const lang of ['en', 'zh', 'de']) {
    const lines = v41SwiftBaseLowStarNotes([receipt], lang)
    assert.equal(lines.length, 1, lang)
    assert.ok(lines[0].startsWith('A '), lang + ': ' + lines[0])
    assert.ok(lines[0].includes('59.46'), lang + ': ' + lines[0])
    assert.ok(lines[0].includes('Targeted Strike') || lines[0].includes('定点打击') || lines[0].includes('Präzisionsschlag'),
      lang + ': ' + lines[0])
  }
  assert.equal(v41SwiftBaseLowStarNotes([{ ...receipt, kind: 'williams-low-star-normal' }], 'en').length, 0)
  const status = simulationScheduleStatus([lineup(3).heroes, defender().heroes],
    { effective: 'v4.1', applied: [receipt] })
  assert.equal(status[0][0].scheduled, true)
  assert.deepEqual(status[0][0].omitted, [])
})
