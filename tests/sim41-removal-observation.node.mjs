// Buff removal (dispel), increment one: the generated evidence table, the hand-written gate and
// the observation mode. `dispelInstances` is on by default since the owner's ruling of
// 2026-12-31, so a battle with a declared clause does move; the explicit-off path is still the
// object the engine returned before this increment, key for key, and with `dispelObservation`
// on top of it everything except the `removalObservation` key is identical.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { simulate4 } from '../src/sim41-core.js'
import { lineUp4 } from '../src/sim4.js'
import { skillRemoves, skillRemovesTotals, REMOVED_BUFF_IDS } from '../src/dict/skillremoves.js'
import { removesOf, removesOfEffectId, effectIdsOf, skillsOfEffectId, EXCLUSIVE_WEAPON_EFFECT_IDS } from '../src/skillremoves.js'
import { REMOVAL_CLAUSES, REMOVAL_CLAUSE_SOURCE, declaredRemovalClauseOf } from '../src/sim41-removal-declarations.js'
import { plainBattle, dvaBattle, REMOVAL_MODEL, RUN_OPTS, RUNS } from './helpers/v41-removal-battles.mjs'

const baseline = JSON.parse(readFileSync(new URL('./fixtures/v41-removal-default-baseline.json', import.meta.url), 'utf8'))
const census = JSON.parse(readFileSync(new URL('./fixtures/v41-removal-census.json', import.meta.url), 'utf8'))
const SEVEN = new Set([500640, 500641, 501740, 501741, 501820, 501821, 501921])
const run = (pair, opts = {}, model = REMOVAL_MODEL, runs = RUNS) => simulate4(pair[0], pair[1], model, runs, { ...RUN_OPTS, ...opts })
const without = (result, key) => { const { [key]: _drop, ...rest } = result; return rest }

test('a battle with no removal-capable skill returns the pre-increment result object, key for key', () => {
  const pair = plainBattle()
  for (const side of pair) for (const unit of lineUp4(side)) for (const sk of unit.skills) {
    assert.equal(removesOf(sk.id), null, `skill ${sk.id} must have no removal evidence`)
    assert.equal(declaredRemovalClauseOf(sk.id), null, `skill ${sk.id} must have no declared clause`)
  }
  const result = run(pair)
  assert.deepStrictEqual(result, baseline.plain)
  assert.equal(JSON.stringify(result), JSON.stringify(baseline.plain))
  assert.ok(!('removalObservation' in result))
  // Nothing runs with either option on either: no counter, no key, no mutation.
  assert.deepStrictEqual(run(pair, { dispelObservation: true }), result)
  assert.deepStrictEqual(run(pair, { dispelInstances: true }), result)
  assert.ok(!('removalObservation' in run(pair, { dispelObservation: true })))
})

test('a DVA EW30 intake performs the declared removals by default, and observation moves nothing', () => {
  const pair = dvaBattle()
  // The default performs the removals: one 501740 and one 501741 per cast with a live stack.
  const base = run(pair)
  const counters = base.removalObservation
  assert.ok(counters, 'the removal counter must be emitted')
  assert.ok(counters.castsWithRemoval > 0 && counters.instances > 0)
  assert.equal(counters.instances, 2 * counters.castsWithRemoval)
  assert.deepStrictEqual(counters.instancesById, { 501740: counters.castsWithRemoval, 501741: counters.castsWithRemoval })
  // Observation on top of the default adds nothing at all.
  assert.deepStrictEqual(run(pair, { dispelObservation: true }), base)
  // Explicit off: the result the engine returned before this increment, key for key.
  const off = run(pair, { dispelInstances: false })
  assert.deepStrictEqual(off, baseline.dva)
  assert.ok(!('removalObservation' in off))
  // Observation alone, over the explicit-off path, counts what a removal would take and moves
  // nothing: one 501740 per cast with a live entry. 501741 is not carried by the engine and the
  // enemy half (500640/500641) is never carried, so neither can be counted: both halves are inert.
  const observed = run(pair, { dispelInstances: false, dispelObservation: true })
  const observedCounters = observed.removalObservation
  assert.ok(observedCounters.castsWithRemoval > 0 && observedCounters.instances > 0)
  assert.equal(observedCounters.instances, observedCounters.castsWithRemoval)
  assert.deepStrictEqual(observedCounters.instancesById, { 501740: observedCounters.castsWithRemoval })
  for (const key of ['wins', 'damage', 'seconds', 'series']) assert.deepStrictEqual(observed[key], off[key], key)
  // The whole rest of the object, the trace included, is the explicit-off object.
  assert.deepStrictEqual(without(observed, 'removalObservation'), off)
  assert.deepStrictEqual(Object.keys(observed).filter(k => !(k in off)), ['removalObservation'])
})

test('the same seed gives one result for the default and for an explicit dispelInstances, and observation moves nothing', () => {
  // A model that actually consumes the shared random stream (spread and counter on), so an extra
  // draw anywhere in the removal path would diverge every later hit.
  for (const [name, pair] of [['plain', plainBattle()], ['dva', dvaBattle()]]) {
    for (const seed of [1, 7, 233, 1397, 90210]) {
      const model = { ...REMOVAL_MODEL, spread: 0.2, counter: 0.2, seed }
      // The default is the instances path: naming it changes nothing.
      assert.deepStrictEqual(run(pair, { dispelInstances: true }, model), run(pair, {}, model), `${name} seed ${seed}`)
      // Over the explicit-off path, observation counts and moves nothing.
      const off = run(pair, { dispelInstances: false }, model), on = run(pair, { dispelInstances: false, dispelObservation: true }, model)
      for (const key of ['wins', 'damage', 'seconds', 'series']) assert.deepStrictEqual(on[key], off[key], `${name} seed ${seed} ${key}`)
      assert.deepStrictEqual(without(on, 'removalObservation'), off, `${name} seed ${seed}`)
    }
  }
})

test('the generated table has the declared shape and only the seven removed buff ids', () => {
  assert.deepStrictEqual([...REMOVED_BUFF_IDS].sort((a, b) => a - b), [...SEVEN].sort((a, b) => a - b))
  assert.deepStrictEqual(census.removedBuffIds, REMOVED_BUFF_IDS)
  const entries = Object.entries(skillRemoves)
  assert.ok(entries.length > 0)
  for (const [effectId, entry] of entries) {
    assert.match(effectId, /^\d+$/)
    assert.deepStrictEqual(Object.keys(entry).sort(), ['enemy', 'own', 'reports', 'rows', 'self'], effectId)
    for (const relation of ['enemy', 'own', 'self']) {
      assert.ok(Array.isArray(entry[relation]), effectId + ' ' + relation)
      for (const id of entry[relation]) assert.ok(SEVEN.has(id), `${effectId} ${relation} names ${id}, which is not one of the seven`)
    }
    assert.ok(Number.isInteger(entry.rows) && entry.rows >= 1, effectId)
    assert.ok(Number.isInteger(entry.reports) && entry.reports >= 1 && entry.reports <= entry.rows, effectId)
  }
  // The pinned aggregate excerpt: the committed table still says what the corpus scan said.
  assert.deepStrictEqual(skillRemovesTotals, census.totals)
  for (const [effectId, entry] of Object.entries(census.effectIds)) assert.deepStrictEqual(skillRemoves[effectId], entry, effectId)
  for (const [effectId, skills] of Object.entries(census.effectIdSkills)) assert.deepStrictEqual(skillsOfEffectId(Number(effectId)), skills, effectId)
})

test('known rows: DVA 5017550, Lucius 5021550 and 5021450', () => {
  const dva = removesOfEffectId(5017550)
  // DVA's own pair, always removed together from the caster, and Murphy's two charges from the
  // hit target. The table also records the sporadic 501921 team cleanse (3 self and 12 ally rows
  // on this effect row); increment two's clause declares it for `own`, the side the replay's
  // enableCandidates entry names. The charges stay undeclared.
  for (const id of [501740, 501741]) assert.ok(dva.self.includes(id), `5017550 self must include ${id}`)
  assert.deepStrictEqual(dva.enemy, [500640, 500641])
  assert.deepStrictEqual(dva.self.filter(id => id !== 501921), [501740, 501741])
  assert.equal(dva.rows, 2034)
  assert.deepStrictEqual(removesOfEffectId(5021550).own, [501820, 501821])
  assert.deepStrictEqual(removesOfEffectId(5021450).enemy, [500640, 500641])
})

test('the accessor resolves skill id to wire effect row, including the five exclusive-weapon rows', () => {
  assert.deepStrictEqual([...EXCLUSIVE_WEAPON_EFFECT_IDS.keys()].sort((a, b) => a - b), [500745, 500755, 500775, 502190, 502265])
  assert.deepStrictEqual(effectIdsOf(501755), [5017550])
  assert.deepStrictEqual(effectIdsOf(500745), [5007450, 5007050])
  assert.deepStrictEqual(effectIdsOf(500755), [5007550, 5007150, 5007100])
  assert.deepStrictEqual(effectIdsOf(500775), [5007750, 5007500])
  assert.deepStrictEqual(effectIdsOf(502190), [5021900, 5021452])
  assert.deepStrictEqual(effectIdsOf(502265), [5022650, 5022600])
  assert.equal(removesOf(501755).effectIds[0], 5017550)
  assert.ok(removesOf(501755).self.includes(501740) && removesOf(501755).self.includes(501741))
  // 500745 x 10 has no row of its own; the removals belong to the weapon row 5007050, which the
  // generator also attributes to skill 500705.
  assert.deepStrictEqual(removesOf(500745).effectIds, [5007050])
  assert.deepStrictEqual(removesOf(500745).enemy, [500640, 500641])
  assert.deepStrictEqual(skillsOfEffectId(5007050), [500705, 500745])
  // 500755 has two weapon rows; the accessor merges them.
  assert.deepStrictEqual(removesOf(500755).effectIds, [5007150, 5007100])
  assert.deepStrictEqual(removesOf(500755).own, [501820, 501821])
  assert.deepStrictEqual(removesOf(500775).own, [501821])
  assert.deepStrictEqual(removesOf(502190).self, [501820])
  assert.deepStrictEqual(removesOf(502265).self, [501821])
  assert.equal(removesOf(501745), null)
  assert.equal(removesOf(1.5), null)
  assert.equal(removesOf(undefined), null)
  // The cache answers the same object every time.
  assert.equal(removesOf(501755), removesOf(501755))
})

test('the declaration gate enables the replay enableCandidates clauses and every enabled clause is evidenced', () => {
  const enabled = REMOVAL_CLAUSES.filter(c => c.enabled)
  assert.equal(enabled.length, 51)
  for (const clause of enabled) {
    const evidence = removesOf(clause.skillId)
    assert.ok(evidence, `skill ${clause.skillId} has no generated row`)
    assert.ok(evidence.effectIds.includes(clause.effectId), `clause ${clause.effectId} is not an effect row of skill ${clause.skillId}`)
    assert.equal(clause.source, REMOVAL_CLAUSE_SOURCE)
    for (const relation of ['self', 'own', 'enemy']) for (const id of clause[relation]) {
      assert.ok(evidence[relation].includes(id), `clause ${clause.effectId} ${relation} ${id} is not in the evidence`)
    }
    // The enemy side is the replay's ASSUMPTION zone (500640 / 500641) and is not declared at all.
    assert.deepStrictEqual(clause.enemy, [])
    // One declared id per replay entry, in the relation the entry names.
    assert.equal(clause.self.length + clause.own.length, clause.evidence.length, String(clause.skillId))
    for (const record of clause.evidence) {
      const declaredIn = clause.self.includes(record.id) ? 'self' : clause.own.includes(record.id) ? 'ally' : 'enemy'
      assert.equal(declaredIn, record.side, `skill ${clause.skillId} buff ${record.id}`)
    }
  }
  const dva = declaredRemovalClauseOf(501755)
  assert.deepStrictEqual({ ...dva }, { effectId: 5017550, skillId: 501755, self: [501740, 501741], own: [501921], enemy: [] })
  // Every skill whose evidence is outside the enableCandidates list stays switched off: the
  // enemy-only rows of the ASSUMPTION zone, the 1-2 row pairs, the blacklisted 724045, and
  // skills without any removal row.
  for (const id of [500705, 501345, 501605, 500661, 500775, 502115, 502265, 714124, 800025, 724045, 500745, 501745, 500615]) {
    assert.equal(declaredRemovalClauseOf(id), null, String(id))
  }
})
