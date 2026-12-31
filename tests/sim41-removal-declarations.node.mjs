// Buff removal (dispel), increment two: the widened declaration gate (the replay's
// enableCandidates list) and the default path of the battles that carry a removal-capable skill.
// `dispelInstances` is on by default since the owner's ruling of 2026-12-31, so every battle here
// returns the result object the engine returns by default, key for key, and the explicit-off path
// returns the object it returned before the flip. No corpus is read: the replay's
// enableCandidates list travels as a fixture, and each clause carries the replay's own entry as
// its evidence record.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { removesOf } from '../src/skillremoves.js'
import { REMOVAL_CLAUSES, REMOVAL_CLAUSE_SOURCE, declaredRemovalClauseOf } from '../src/sim41-removal-declarations.js'
import { BATTLES, runBattle } from '../scripts/dispel-default-on-delta.mjs'

const incrementOne = JSON.parse(readFileSync(new URL('./fixtures/v41-removal-default-baseline.json', import.meta.url), 'utf8'))
const incrementTwo = JSON.parse(readFileSync(new URL('./fixtures/v41-removal-default-baseline-2.json', import.meta.url), 'utf8'))
const whitelist = JSON.parse(readFileSync(new URL('./fixtures/v41-removal-enable-candidates.json', import.meta.url), 'utf8'))
const defaultOn = JSON.parse(readFileSync(new URL('./fixtures/v41-removal-default-on-baseline.json', import.meta.url), 'utf8'))
// The explicit-off path: the object the engine returned before the default was flipped.
const baseline = { ...incrementOne, ...incrementTwo }
const without = (result, key) => { const { [key]: _drop, ...rest } = result; return rest }

// The five buff ids the enableCandidates zone names. Murphy's charges (500640 / 500641) are the
// ASSUMPTION zone and are not here.
const DECLARABLE = new Set([501740, 501741, 501820, 501821, 501921])
// Which battles count a removal under `dispelObservation`: a battle with no declared clause, and
// a battle whose declared buffs no modelled skill ever grants, count nothing and emit no key.
const COUNTS = { plain: false, dva: true, schuylerDebuffs: false, carlieDebuff: true, carlieDebuffWithDva: true }

// The (skillId, buffId, side) triples the clauses declare. The engine's relations are the
// replay's sides: `self` is `self`, `own` is `ally`, `enemy` is `enemy`.
const declaredTriples = () => REMOVAL_CLAUSES.flatMap(clause => [
  ...clause.self.map(buffId => `${clause.skillId}:${buffId}:self`),
  ...clause.own.map(buffId => `${clause.skillId}:${buffId}:ally`),
  ...clause.enemy.map(buffId => `${clause.skillId}:${buffId}:enemy`)
]).sort()

test('the declared (skill, buff, side) set is exactly the replay enableCandidates set', () => {
  assert.equal(whitelist.source, REMOVAL_CLAUSE_SOURCE)
  const entries = whitelist.enableCandidates
  assert.equal(entries.length, 61)
  const want = entries.map(e => `${e.skillId}:${e.buffId}:${e.side}`).sort()
  assert.equal(new Set(want).size, 61, 'the fixture lists no entry twice')
  // One declared id per entry: nothing the whitelist does not list, and nothing it lists missing.
  // A relation read off the generated table's id list instead of the whitelist fails here.
  assert.deepStrictEqual(declaredTriples(), want)
  for (const clause of REMOVAL_CLAUSES) {
    assert.equal(clause.self.length + clause.own.length + clause.enemy.length, clause.evidence.length, String(clause.skillId))
    for (const record of clause.evidence) {
      const entry = entries.find(e => e.skillId === clause.skillId && e.buffId === record.id)
      assert.ok(entry, `skill ${clause.skillId} buff ${record.id} is not an enableCandidates entry`)
      // The record is the replay's entry, field for field.
      assert.deepStrictEqual(record, {
        id: entry.buffId, side: entry.side, purpose: entry.purpose, level: entry.evidence, rows: entry.rows,
        reports: entry.reports, singleSideEvidence: entry.singleSideEvidence, casterSides: [entry.casterSides[0], entry.casterSides[1]]
      })
      // And the id is declared in the relation the entry names, and in no other.
      const declaredIn = clause.self.includes(record.id) ? 'self' : clause.own.includes(record.id) ? 'ally' : 'enemy'
      assert.equal(declaredIn, entry.side, `skill ${clause.skillId} buff ${record.id}`)
    }
  }
})

test('the gate declares the 61 entries on 51 skills, with the replay evidence records', () => {
  assert.deepStrictEqual(Object.keys(BATTLES).sort(), Object.keys(COUNTS).sort())
  assert.equal(REMOVAL_CLAUSES.length, 51)
  assert.equal(new Set(REMOVAL_CLAUSES.map(c => c.skillId)).size, 51)
  const records = REMOVAL_CLAUSES.flatMap(c => c.evidence.map(e => ({ ...e, skillId: c.skillId })))
  assert.equal(records.length, 61)
  assert.equal(records.filter(r => r.level === 'strong').length, 23)
  assert.equal(records.filter(r => r.level === 'moderate').length, 38)
  assert.equal(records.filter(r => r.singleSideEvidence).length, 25)
  // By buff: DVA's own pair, then the three own-side debuffs. By side: the replay's own split.
  assert.deepStrictEqual([501740, 501741, 501820, 501821, 501921].map(id => records.filter(r => r.id === id).length), [1, 1, 23, 15, 21])
  assert.deepStrictEqual(['self', 'ally'].map(side => records.filter(r => r.side === side).length), [13, 48])
  // By purpose: two DVA stack consumptions and 59 own-side purifications.
  assert.deepStrictEqual(records.filter(r => r.purpose === 'dva-consume').map(r => `${r.skillId}:${r.id}`), ['501755:501740', '501755:501741'])
  assert.equal(records.filter(r => r.purpose === 'own-purify').length, 59)
  for (const clause of REMOVAL_CLAUSES) {
    assert.equal(clause.enabled, true, String(clause.skillId))
    assert.equal(clause.source, REMOVAL_CLAUSE_SOURCE, String(clause.skillId))
    assert.notEqual(clause.skillId, 724045, 'the blacklisted cross-side row is not declared')
    assert.deepStrictEqual(clause.enemy, [], `skill ${clause.skillId} declares the enemy side`)
    for (const e of clause.evidence) {
      assert.ok(DECLARABLE.has(e.id), `skill ${clause.skillId} declares ${e.id}`)
      assert.equal(e.casterSides[0] + e.casterSides[1], e.rows, `${clause.skillId}/${e.id} caster sides`)
      assert.equal(e.singleSideEvidence, (e.casterSides[0] === 0) !== (e.casterSides[1] === 0), `${clause.skillId}/${e.id} single side`)
      assert.equal(e.level, e.rows >= 10 && e.reports >= 3 ? 'strong' : 'moderate', `${clause.skillId}/${e.id} level`)
      assert.ok(e.rows >= 3 && e.reports >= 1, `${clause.skillId}/${e.id} is below the enableCandidates threshold`)
    }
  }
})

test('every declared id is in the generated evidence for its relation, and the gate hands the clause over', () => {
  let ids = 0
  for (const clause of REMOVAL_CLAUSES) {
    const evidence = removesOf(clause.skillId)
    assert.ok(evidence, `skill ${clause.skillId} has no generated row`)
    assert.ok(evidence.effectIds.includes(clause.effectId), `clause ${clause.effectId} is not an effect row of skill ${clause.skillId}`)
    for (const relation of ['self', 'own']) for (const id of clause[relation]) {
      assert.ok(evidence[relation].includes(id), `skill ${clause.skillId} ${relation} ${id} is not in the evidence`)
      ids++
    }
    assert.deepStrictEqual({ ...declaredRemovalClauseOf(clause.skillId) }, {
      effectId: clause.effectId, skillId: clause.skillId, self: clause.self, own: clause.own, enemy: []
    })
  }
  assert.equal(ids, 61)
  // The two clauses whose rows sit on an exclusive-weapon effect row.
  assert.deepStrictEqual({ ...declaredRemovalClauseOf(500755) }, { effectId: 5007100, skillId: 500755, self: [], own: [501821], enemy: [] })
  assert.deepStrictEqual({ ...declaredRemovalClauseOf(502190) }, { effectId: 5021452, skillId: 502190, self: [501820], own: [], enemy: [] })
})

test('the default path of every battle is the pinned default baseline, and the explicit-off path the pre-flip one, key for key', () => {
  for (const name of Object.keys(BATTLES)) {
    const result = runBattle(name)
    assert.deepStrictEqual(result, defaultOn[name], name)
    assert.equal(JSON.stringify(result), JSON.stringify(defaultOn[name]), name)
    // Naming the switch changes nothing; an explicit false returns the pre-flip object.
    assert.deepStrictEqual(runBattle(name, { dispelInstances: true }), defaultOn[name], name)
    const off = runBattle(name, { dispelInstances: false })
    assert.deepStrictEqual(off, baseline[name], name)
    assert.equal(JSON.stringify(off), JSON.stringify(baseline[name]), name)
    assert.ok(!('removalObservation' in off), name)
    // `dispelObservation` is still off by default, and naming it false changes nothing.
    assert.deepStrictEqual(runBattle(name, { dispelObservation: false }), defaultOn[name], name)
    assert.deepStrictEqual(runBattle(name, { dispelInstances: false, dispelObservation: false }), baseline[name], name)
  }
})

test('dispelObservation counts what a removal would take and moves nothing, in every battle', () => {
  for (const name of Object.keys(BATTLES)) {
    // By default the removals happen, and observation on top of the default adds nothing.
    const base = runBattle(name)
    assert.equal('removalObservation' in base, COUNTS[name], name)
    assert.deepStrictEqual(runBattle(name, { dispelObservation: true }), base, name)
    // Over the explicit-off path, observation counts what a removal would take and moves nothing.
    const off = runBattle(name, { dispelInstances: false })
    const observed = runBattle(name, { dispelInstances: false, dispelObservation: true })
    assert.equal('removalObservation' in observed, COUNTS[name], name)
    if (!COUNTS[name]) {
      assert.deepStrictEqual(observed, off, name)
      continue
    }
    const counters = observed.removalObservation
    assert.ok(counters.castsWithRemoval > 0 && counters.instances > 0, name)
    for (const key of ['wins', 'damage', 'seconds', 'series']) assert.deepStrictEqual(observed[key], off[key], `${name} ${key}`)
    // The whole rest of the object, the trace included, is the explicit-off object.
    assert.deepStrictEqual(without(observed, 'removalObservation'), off, name)
    assert.deepStrictEqual(Object.keys(observed).filter(k => !(k in off)), ['removalObservation'], name)
  }
})

test('under dispelInstances the Carlie field loses 501921 from its own side, and no number moves', () => {
  const base = runBattle('carlieDebuff')
  const result = runBattle('carlieDebuff', { dispelInstances: true })
  const counters = result.removalObservation
  // Carlie's 501960 lands 501921 on five enemy heroes at 1,144 ms. Both skills that purify it in
  // this field declare the `own` side only: 500845 at 1,250 ms takes it from its four allies,
  // 501545 at 1,350 ms takes the last one, and the later casts find nothing. Three runs.
  assert.equal(counters.castsWithRemoval, 6)
  assert.equal(counters.instances, 15)
  assert.deepStrictEqual(counters.instancesById, { 501921: 15 })
  const events = result.trace.filter(e => e.modeledTrigger === 'removal-instances' && e.removed.length)
  assert.deepStrictEqual(events.map(e => [e.t, e.side, e.slot, e.heroId, e.removalSkillId, e.removed]), [
    [1250, 0, 2, 50008, 500845, [501921, 501921, 501921, 501921]],
    [1350, 0, 5, 50015, 501545, [501921]]
  ])
  // 75968, the effect 501921 carries, is not one of the effects the engine scales a hit by
  // (src/buffmodel.js), so the purification is real in the carried state and inert in the numbers.
  for (const key of ['wins', 'damage', 'seconds', 'series']) assert.deepStrictEqual(result[key], base[key], key)
})
