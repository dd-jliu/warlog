import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { effects } from '../src/dict/effects.js'
import { schema } from '../src/schema.js'
import { gearSlot, swapGear } from '../src/gear.js'
import { toPlayer, parsePlayers, restoreSimulationInputs } from '../src/players.js'
import { builtinModel4, lineUp4 } from '../src/sim4.js'
import { simulate4WithEngine } from '../src/sim41.js'
import { inspectRadarSourceCell } from '../scripts/inspect-v41-radar-level-state.mjs'

const read = f => JSON.parse(readFileSync(new URL('../docs/v41-gear-audit/' + f, import.meta.url), 'utf8'))
const { rows, sourcePins } = read('radar.json')
const typed = read('radar-level-values.json')
const ids = [
  110400, 120400, 130400, 210400, 220400, 230400,
  310400, 311400, 320400, 321400, 330400, 331400,
  410400, 411400, 420400, 421400, 430400, 431400, 510400, 520400, 530400
]
const cell = (itemId, baseIndex, milestoneLevel, promoCode = 0) =>
  inspectRadarSourceCell({ itemId, baseIndex, milestoneLevel, promoCode })
const numKeys = obj => Object.keys(obj).map(Number)
const sum = (rows, id) => rows.reduce((s, x) => s + (x.effects[id] ?? 0), 0)
const close = (x, y, error = 1e-12) => assert.ok(Math.abs(x - y) < error, x + ' != ' + y)

test('all 606 numeric level references and 225 promotion references resolve on distinct source axes', () => {
  assert.equal(typed.gameRevision, '1.0.328')
  assert.deepEqual(typed.sourcePins, sourcePins)
  assert.deepEqual(rows.map(x => x.id), ids)
  const allIds = new Set(), baseRefs = new Set(), promotionRefs = new Set()
  let bases = 0, promotions = 0
  for (const row of rows) {
    assert.equal(gearSlot({ equipId: row.id }), 4)
    for (const { level, attributeId } of row.base) {
      const c = cell(row.id, level + 1, level)
      assert.equal(c.status, 'source-rows-only')
      assert.equal(c.base.attributeId, attributeId)
      assert.equal(c.base.literalIndex, level + 1)
      assert.deepEqual(c.levelMilestone, row.levelMilestones.find(m => m.level === level) ?? null)
      assert.equal(c.wearerAggregate, null)
      assert.ok(Object.values(c.base.effects).every(Number.isFinite))
      numKeys(c.base.effects).forEach(id => allIds.add(id))
      baseRefs.add(attributeId); bases++
    }
    for (const { code, attributeId } of row.promotionBase) {
      const c = cell(row.id, 1, 0, code)
      assert.equal(c.status, 'source-rows-only')
      assert.equal(c.promotionBase.attributeId, attributeId)
      assert.deepEqual(c.promotionMilestone, row.promotionMilestones.find(m => m.code === code) ?? null)
      assert.ok(Object.values(c.promotionBase.effects).every(Number.isFinite))
      numKeys(c.promotionBase.effects).forEach(id => allIds.add(id))
      promotionRefs.add(attributeId); promotions++
    }
    for (const m of [...row.levelMilestones, ...row.promotionMilestones])
      numKeys(m.effects).forEach(id => allIds.add(id))
    assert.equal(cell(row.id, row.base.length + 1, 0).reason, 'base-array-key-unattested')
  }
  assert.deepEqual(typed.coverage, {
    itemIds: 21, levelReferences: bases, distinctLevelAttributeIds: baseRefs.size,
    promotionReferences: promotions, distinctPromotionAttributeIds: promotionRefs.size,
    allSourceEffectIds: [...allIds].sort((a, b) => a - b)
  })
  assert.deepEqual([bases, baseRefs.size, promotions, promotionRefs.size], [606, 267, 225, 25])
  assert.deepEqual(typed.coverage.allSourceEffectIds, [50005, 50008, 50010, 50154, 75050, 75250, 76053, 76059])
  assert.match(effects[50008].name, /attack/i)
  assert.match(effects[76053].name, /monsters/i)
  assert.match(effects[50154].name, /damage/i)
  assert.match(effects[50153].name, /chances/i)
})

test('quality changes do not imply a base-value jump, a wire offset, or lost/gained thresholds', () => {
  assert.deepEqual(cell(120400, 1, 0).base.effects, { 50008: 19.29 })
  assert.deepEqual(cell(210400, 16, 15).base.effects, { 50008: 72.9 })
  assert.deepEqual(cell(321400, 31, 30).base.effects, { 50005: 10109.18, 50010: 64.19, 76053: .0625 })
  for (const [gold, red] of [[410400, 510400], [421400, 520400], [431400, 530400]]) {
    for (let i = 1; i <= 41; i++) {
      const g = cell(gold, i, 0, 25), r = cell(red, i, 0, 25)
      assert.deepEqual(g.base.effects, r.base.effects)
      assert.deepEqual(g.promotionBase, r.promotionBase)
      assert.deepEqual(g.promotionMilestone.effects, { 50154: .3 })
      assert.deepEqual(r.promotionMilestone.effects, { 50154: .3 })
    }
    // The test requests two independent table coordinates on purpose.
    const g = cell(gold, 41, 10), r = cell(red, 41, 10)
    assert.deepEqual(g.levelMilestone.effects, { 50010: 100 })
    assert.deepEqual(r.levelMilestone.effects, { 76059: .1 })
  }
  assert.deepEqual(cell(510400, 41, 40, 25).base.effects, {
    50005: 56439.34, 50010: 358.35, 75050: .075, 75250: .075
  })
  assert.deepEqual(cell(510400, 1, 0, 25).promotionBase.effects, {
    50005: 169307.94, 50010: 1074.98, 75050: .075, 75250: .075
  })
  assert.deepEqual(rows.filter(x => x.replacement.length).map(x => [x.id, x.replacement]),
    [410400, 420400, 430400].map(id => [id, [25, 510400]]))
})

test('every Radar threshold has a nearby control; absent rows are never stat zeros', () => {
  for (const row of rows) {
    for (let l = 0; l < row.base.length; l++) for (let p = 0; p <= 25; p++) {
      const c = cell(row.id, 1, l, p)
      const pm = row.promotionMilestones.find(x => x.code === p) ?? null
      const authored = p === 0 || pm !== null || row.promotionBase.some(x => x.code === p)
      if (!authored) {
        assert.equal(c.reason, 'promotion-code-unattested-for-item')
      } else {
        assert.deepEqual(c.promotionMilestone, pm)
        assert.deepEqual(c.levelMilestone, row.levelMilestones.find(x => x.level === l) ?? null)
        if (p === 0 || row.promotionBase.length === 0) assert.equal(c.promotionBase, null)
      }
      assert.equal(c.wearerAggregate, null)
    }
    for (const q of [24, 25, 26]) {
      const c = cell(row.id, 1, 0, q)
      if (row.quality >= 5 && q <= 25)
        assert.deepEqual(c.promotionMilestone?.effects ?? null, q === 24 ? null : { 50154: .3 })
      else assert.equal(c.reason, 'promotion-code-unattested-for-item')
    }
    if (row.quality === 6) {
      close(sum(row.levelMilestones, 76059), .4)
      close(sum(row.promotionMilestones, 76059), .4)
    }
  }
  assert.equal(inspectRadarSourceCell(null).reason, 'numeric-source-keys-required')
  assert.equal(cell(510200, 1, 0).reason, 'not-exact-slot4-id')
  assert.equal(cell('510400', 1, 0, 0).reason, 'numeric-source-keys-required')
  assert.equal(cell(510400, 1, 41, 0).reason, 'milestone-level-key-out-of-source-range')
  assert.deepEqual(cell(311400, 1, 0, 10).promotionMilestone.effects, { 76053: .02 })
  assert.equal(cell(311400, 1, 0, 10).promotionBase, null)
})

const gear = (equipId, equipLv, promote) => ({ equipId, equipLv, promote })
const radar = gear(510400, 40, 25)
const fx = attrs => Object.entries(attrs).map(([effectId, value]) => ({ effectId: Number(effectId), value }))
const hero = (id, opts = {}) => ({ id, hp: opts.hp ?? 3e7, soldiers: 100,
  gear: opts.gear ?? [], effects: fx({ 50015: 1000, 50017: 5000, ...opts.effects }),
  skills: opts.skill ? [{ skillId: opts.skill, skillLv: 30, slot: 1 }] : [] })
const side = heroes => ({ power: 20e6, name: 'Synthetic', heroes })
const compile = h => lineUp4([h])[0]
const aggregate = u => ({ hp: u.hp, atk: u.attack, def: u.def, res: u.res, rate: u.critRate, mult: u.critMult, taken: u.critTaken })
const load = { 76058: .4, 76059: .4, 50153: .15, 50154: .3 }
const a = hero(50007, { effects: load })
const types = { physical: [50020, 502005], energy: [50016, 501645] }
const model = { ...builtinModel4, buffs: 0, shields: 0, drone: 0, counter: 0, spread: 0, scale: 1, cap: 2 }

test('carrying any authored Radar progression never re-adds already-supplied wearer attributes', () => {
  const prior = aggregate(compile(a))
  for (const r of rows) {
    for (const { level } of r.base) /* Authored synthetic metadata, not a wire-index proof. */ {
      const unit = compile({ ...a, gear: [gear(r.id, level, r.promotionBase.at(-1)?.code ?? 0)] })
      assert.deepEqual(aggregate(unit), prior)
      assert.equal(unit.gearLevel, level)
      assert.equal(unit.gearTier, Number(String(r.id).startsWith('51')))
    }
    for (const { code } of r.promotionBase) {
      const unit = compile({ ...a, gear: [gear(r.id, 0, code)] })
      assert.deepEqual(aggregate(unit), prior)
      assert.equal(unit.gearPromote, code)
    }
  }
  const missing = compile(hero(50007, { gear: [radar] }))
  assert.equal(missing.res[76059], 0) // The model's absent-effect fallback, not proof of actual wearer zero.
  assert.equal(missing.critTaken.has(50154), false)
})

test('imported effects are separate and do not follow a Radar or a position swap to a different bearer', () => {
  assert.deepEqual(Object.values(schema['.protobuf.HeroEquipInfoProto']).map(field => field[0]),
    ['equipId', 'equipLv', 'promote'])
  const unit = schema['.protobuf.LwBattleUnit']
  for (const [tag, name] of [[6, 'effects'], [7, 'maxHp'], [9, 'hpBeforeStart'], [11, 'equipInfos']])
    assert.equal(unit[tag][0], name)
  const a = hero(50007, { gear: [radar], effects: load, hp: 3e7 })
  const b = hero(50008, { gear: [gear(210400, 15, 0)], effects: { 50017: 4100 }, hp: 2e7 })
  const report = { id: '1234567890123456776', sides: [side([a, b, ...[50013, 50014, 50019].map(id => hero(id))])] }
  const saved = parsePlayers(JSON.stringify({ players: [toPlayer(report, 0)] }))[0]
  const before = saved.heroes.map(x => aggregate(compile(x)))
  assert.deepEqual(saved.heroes[0].effects, a.effects)
  assert.equal(swapGear(saved.heroes, { k: 0, m: 0 }, { k: 1, m: 0 }), 'swapped')
  assert.deepEqual(saved.heroes[0].gear, b.gear)
  assert.deepEqual(saved.heroes[1].gear, a.gear)
  const restored = restoreSimulationInputs(saved, report)
  assert.deepEqual(restored.heroes.map(x => aggregate(compile(x))), before)
  const reversed = [restored.heroes[1], restored.heroes[0], ...restored.heroes.slice(2)]
  assert.deepEqual(lineUp4(reversed).map(aggregate), [before[1], before[0], ...before.slice(2)])
})

function attack(engineVersion, type, rate, targetEffects = {}, targetGear = radar) {
  const [id, skill] = types[type]
  const source = hero(id, { skill, effects: { 50011: rate, 50012: 2 } })
  const target = hero(50007, { gear: [targetGear], effects: targetEffects })
  const { trace } = simulate4WithEngine(side([source]), side([target]), model, 1, { engineVersion, trace: true })
  const hit = trace[0].hits[0]
  assert.equal(hit.slot, 1)
  assert.equal(hit.absorbed, 0)
  assert.ok(hit.damage > 0)
  return hit
}
const energyRatio = .6 ** .05903468205365779
const criticalShare = 1 - .2749 * .3
test('actual V4 and Alpha: Energy resistance is type-specific, incoming crit damage is not', () => {
  for (const engine of ['v4', 'v4.1']) for (const type of Object.keys(types)) {
    const baseline = attack(engine, type, 0)
    const resistant = attack(engine, type, 0, { 76059: .4 })
    const critical = attack(engine, type, 1)
    const reduced = attack(engine, type, 1, { 50154: .3, 76059: .4 })
    assert.equal(baseline.crit, false)
    assert.equal(reduced.crit, true)
    const er = type === 'energy' ? energyRatio : 1
    close(resistant.damage / baseline.damage, er)
    close(attack(engine, type, 0, { 50154: .3 }).damage / baseline.damage, 1)
    close(reduced.damage / critical.damage, er * criticalShare)
    close(attack(engine, type, 0, { 76058: .4 }).damage / baseline.damage, type === 'physical' ? energyRatio : 1)
    close(attack(engine, type, 1, { 76053: .0625 }).damage / critical.damage, 1)
  }
})

test('a same-type "physical negative" must hold generic gear features fixed', () => {
  for (const engine of ['v4', 'v4.1']) for (const type of Object.keys(types)) {
    const low = attack(engine, type, 0, {}, gear(510400, 9, 0))
    const high = attack(engine, type, 0, {}, gear(510400, 10, 0))
    close(high.damage / low.damage, Math.exp(-.005211330114896469))
  }
})

test('per-recipient 50154 cannot shift the actual fixed-roll critical-chance boundary', () => {
  let word = model.seed
  for (let i = 0; i < 3; i++) word = (Math.imul(1664525, word) + 1013904223) >>> 0
  const roll = word / 2 ** 32 // Sole dispatch, one weighted target draw, then the crit roll.
  for (const engine of ['v4', 'v4.1']) for (const type of Object.keys(types)) {
    for (const [rate, crit] of [[roll - 1e-8, false], [roll, false], [roll + 1e-8, true]]) {
      const base = attack(engine, type, rate)
      const modified = attack(engine, type, rate, { 50154: .3 })
      assert.equal(base.crit, crit)
      assert.equal(modified.crit, crit)
      close(modified.damage / base.damage, crit ? criticalShare : 1)
    }
    assert.equal(attack(engine, type, roll + 1e-8, { 50153: .3 }).crit, false)
  }
})
