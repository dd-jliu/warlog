// Buff removal (dispel), increment two: the widened declaration gate (the replay's
// enableCandidates list) and the shipped path of the battles that carry a removal-capable skill.
// Both engine switches stay off by default, so every battle here returns the result object main
// returns, key for key; the opt-in paths are pinned only where the delta table relies on them.
// No corpus is read: the replay's own evidence records travel with the declarations.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { removesOf } from '../src/skillremoves.js'
import { REMOVAL_CLAUSES, REMOVAL_CLAUSE_SOURCE, declaredRemovalClauseOf } from '../src/sim41-removal-declarations.js'
import { BATTLES, runBattle } from '../scripts/dispel-default-on-delta.mjs'

const incrementOne = JSON.parse(readFileSync(new URL('./fixtures/v41-removal-default-baseline.json', import.meta.url), 'utf8'))
const incrementTwo = JSON.parse(readFileSync(new URL('./fixtures/v41-removal-default-baseline-2.json', import.meta.url), 'utf8'))
const baseline = { ...incrementOne, ...incrementTwo }
const without = (result, key) => { const { [key]: _drop, ...rest } = result; return rest }

// The five buff ids the enableCandidates zone names. Murphy's charges (500640 / 500641) are the
// ASSUMPTION zone and are not here.
const DECLARABLE = new Set([501740, 501741, 501820, 501821, 501921])
// Which battles count a removal under `dispelObservation`: a battle with no declared clause, and
// a battle whose declared buffs no modelled skill ever grants, count nothing and emit no key.
const COUNTS = { plain: false, dva: true, schuylerDebuffs: false, carlieDebuff: true, carlieDebuffWithDva: true }

test('the gate declares the 61 enableCandidates pairs on 51 skills, with the replay evidence records', () => {
  assert.deepStrictEqual(Object.keys(BATTLES).sort(), Object.keys(COUNTS).sort())
  assert.equal(REMOVAL_CLAUSES.length, 51)
  const pairs = REMOVAL_CLAUSES.flatMap(c => c.evidence.map(e => ({ ...e, skillId: c.skillId })))
  assert.equal(pairs.length, 61)
  assert.equal(new Set(pairs.map(p => p.skillId)).size, 51)
  assert.equal(pairs.filter(p => p.level === 'strong').length, 23)
  assert.equal(pairs.filter(p => p.level === 'moderate').length, 38)
  assert.equal(pairs.filter(p => p.singleSideEvidence).length, 25)
  // By buff: DVA's own pair, then the three own-side debuffs.
  assert.deepStrictEqual([501740, 501741, 501820, 501821, 501921].map(id => pairs.filter(p => p.id === id).length), [1, 1, 23, 15, 21])
  assert.deepStrictEqual(pairs.filter(p => p.id === 501740 || p.id === 501741).map(p => p.skillId), [501755, 501755])
  let relations = 0
  for (const clause of REMOVAL_CLAUSES) {
    assert.equal(clause.enabled, true, String(clause.skillId))
    assert.equal(clause.source, REMOVAL_CLAUSE_SOURCE, String(clause.skillId))
    assert.notEqual(clause.skillId, 724045, 'the blacklisted cross-side row is not declared')
    assert.deepStrictEqual(clause.enemy, [], `skill ${clause.skillId} declares the enemy side`)
    // A pair is declared for the relations the replay's cross-tab has rows for.
    const byId = [...clause.evidence].sort((a, b) => a.id - b.id)
    assert.deepStrictEqual([...clause.self].sort((a, b) => a - b), byId.filter(e => e.selfRows > 0).map(e => e.id), String(clause.skillId))
    assert.deepStrictEqual([...clause.own].sort((a, b) => a - b), byId.filter(e => e.allyRows > 0).map(e => e.id), String(clause.skillId))
    relations += clause.self.length + clause.own.length
    for (const e of clause.evidence) {
      assert.ok(DECLARABLE.has(e.id), `skill ${clause.skillId} declares ${e.id}`)
      assert.equal(e.rows, e.selfRows + e.allyRows, `${clause.skillId}/${e.id} rows`)
      assert.equal(e.casterSides[0] + e.casterSides[1], e.rows, `${clause.skillId}/${e.id} caster sides`)
      assert.equal(e.singleSideEvidence, (e.casterSides[0] === 0) !== (e.casterSides[1] === 0), `${clause.skillId}/${e.id} single side`)
      assert.equal(e.level, e.rows >= 10 && e.reports >= 3 ? 'strong' : 'moderate', `${clause.skillId}/${e.id} level`)
      assert.ok(e.rows >= 3 && e.reports >= 1, `${clause.skillId}/${e.id} is below the enableCandidates threshold`)
    }
  }
  assert.equal(relations, 93)
})

test('every declared id is in the generated evidence for its relation, and the gate hands the clause over', () => {
  for (const clause of REMOVAL_CLAUSES) {
    const evidence = removesOf(clause.skillId)
    assert.ok(evidence, `skill ${clause.skillId} has no generated row`)
    assert.ok(evidence.effectIds.includes(clause.effectId), `clause ${clause.effectId} is not an effect row of skill ${clause.skillId}`)
    for (const relation of ['self', 'own']) for (const id of clause[relation]) {
      assert.ok(evidence[relation].includes(id), `skill ${clause.skillId} ${relation} ${id} is not in the evidence`)
    }
    assert.deepStrictEqual({ ...declaredRemovalClauseOf(clause.skillId) }, {
      effectId: clause.effectId, skillId: clause.skillId, self: clause.self, own: clause.own, enemy: []
    })
  }
  // The two clauses whose rows sit on an exclusive-weapon effect row.
  assert.deepStrictEqual({ ...declaredRemovalClauseOf(500755) }, { effectId: 5007100, skillId: 500755, self: [501821], own: [501821], enemy: [] })
  assert.deepStrictEqual({ ...declaredRemovalClauseOf(502190) }, { effectId: 5021452, skillId: 502190, self: [501820], own: [], enemy: [] })
})

test('the shipped path of every battle is the main baseline, key for key', () => {
  for (const name of Object.keys(BATTLES)) {
    const result = runBattle(name)
    assert.deepStrictEqual(result, baseline[name], name)
    assert.equal(JSON.stringify(result), JSON.stringify(baseline[name]), name)
    assert.ok(!('removalObservation' in result), name)
    // A switch is read only when it is exactly true.
    assert.deepStrictEqual(runBattle(name, { dispelObservation: false, dispelInstances: false }), baseline[name], name)
  }
})

test('dispelObservation counts what a removal would take and moves nothing, in every battle', () => {
  for (const name of Object.keys(BATTLES)) {
    const base = runBattle(name)
    const observed = runBattle(name, { dispelObservation: true })
    assert.equal('removalObservation' in observed, COUNTS[name], name)
    if (!COUNTS[name]) {
      assert.deepStrictEqual(observed, base, name)
      continue
    }
    const counters = observed.removalObservation
    assert.ok(counters.castsWithRemoval > 0 && counters.instances > 0, name)
    for (const key of ['wins', 'damage', 'seconds', 'series']) assert.deepStrictEqual(observed[key], base[key], `${name} ${key}`)
    // The whole rest of the object, the trace included, is the shipped object.
    assert.deepStrictEqual(without(observed, 'removalObservation'), base, name)
    assert.deepStrictEqual(Object.keys(observed).filter(k => !(k in base)), ['removalObservation'], name)
  }
})

test('under dispelInstances the Carlie field loses 501921 from its own side, and no number moves', () => {
  const base = runBattle('carlieDebuff')
  const result = runBattle('carlieDebuff', { dispelInstances: true })
  const counters = result.removalObservation
  // Carlie's 501960 lands 501921 on five enemy heroes at 1,144 ms. The first purify cast after it
  // (500845 at 1,250 ms) takes it from the caster and from its four allies; the later casts find
  // nothing. Three runs.
  assert.equal(counters.castsWithRemoval, 3)
  assert.equal(counters.instances, 15)
  assert.deepStrictEqual(counters.instancesById, { 501921: 15 })
  const first = result.trace.find(e => e.modeledTrigger === 'removal-instances')
  assert.deepStrictEqual([first.t, first.side, first.slot, first.heroId, first.removalSkillId, first.removed],
    [1250, 0, 2, 50008, 500845, [501921, 501921, 501921, 501921, 501921]])
  // 75968, the effect 501921 carries, is not one of the effects the engine scales a hit by
  // (src/buffmodel.js), so the purification is real in the carried state and inert in the numbers.
  for (const key of ['wins', 'damage', 'seconds', 'series']) assert.deepStrictEqual(result[key], base[key], key)
})
