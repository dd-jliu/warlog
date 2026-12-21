import test from 'node:test'
import assert from 'node:assert/strict'
import { applyV41BasicStar, v41BasicStarCandidates } from '../src/sim41-basic-star-rules.js'
import { builtinModel4, lineUp4 } from '../src/sim4.js'
import { simulate4WithEngine } from '../src/sim41.js'

const ids = [501000, 501001, 501002, 501003, 501004]
const projected = v41BasicStarCandidates().filter(c => c.heroId === 50010 && ids.includes(c.skillId))
const hero = (id, level, weapon = 0) => ({
  id: 50010, unitType: 1, weapon, hp: 100_000_000, gear: [],
  effects: [{effectId: 50015, value: 1000}],
  skills: [{skillId: id, skillLv: level, slot: 1}]
})

test('current projection admits the five exact base carries at their source level caps', () => {
  assert.deepEqual(projected.map(c => c.skillId), ids)
  assert.deepEqual(projected.map(c => c.maxSkillLv), [1, 1, 5, 10, 20])
  for (const c of projected) {
    const h = hero(c.skillId, c.maxSkillLv)
    const native = lineUp4([h])[0]
    assert.ok(!native.skills.some(s => s.id === c.skillId))
    const result = applyV41BasicStar(h, native)
    assert.deepEqual([result.applied.donorSkillId, result.applied.firstMs, result.applied.repeatMs],
      [501005, 1450, 1450])
    assert.equal(result.unit.skills.filter(s => s.id === c.skillId).length, 1)
  }
})

test('above-cap, explicit exclusive weapon, nonregular and competing normal controls abstain', () => {
  for (const c of projected) {
    const h = hero(c.skillId, c.maxSkillLv)
    const native = lineUp4([h])[0]
    for (const [invalid, reason] of [
      [hero(c.skillId, c.maxSkillLv + 1), 'unverified-basic-star-skill-level-or-slot'],
      [hero(c.skillId, c.maxSkillLv, 1), 'unverified-basic-star-weapon-group'],
      [{...h, unitType: 4}, 'unverified-basic-star-actor'],
      [{...h, skills: [...h.skills, {skillId: 501005, skillLv: 30, slot: 2}]},
        'missing-or-competing-basic-star-carry']
    ]) {
      const result = applyV41BasicStar(invalid, native)
      assert.equal(result.reason, reason)
      assert.equal(result.unit, native)
    }
  }
})

test('selected engines separate the exact lower-rank simulated timelines', () => {
  const model = {...builtinModel4, seed: 981, cap: 25}
  const opponent = {heroes: [{...hero(502005, 30), id: 50020}]}
  for (const c of projected) for (const engineVersion of ['v4', 'v4.1']) {
    const lineup = {heroes: [hero(c.skillId, c.maxSkillLv)]}
    const result = simulate4WithEngine(lineup, opponent, model, 1, {engineVersion, trace: true})
    const t = result.trace.filter(x => x.side === 0 && x.skillId === c.skillId).map(x => x.t)
    assert.deepEqual(t.slice(0, 3), engineVersion === 'v4' ? [] : [1450, 2900, 4350])
  }
})
