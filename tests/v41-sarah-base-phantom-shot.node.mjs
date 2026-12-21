import test from 'node:test'
import assert from 'node:assert/strict'
import { applyV41BasicStar, v41BasicStarCandidates } from '../src/sim41-basic-star-rules.js'
import { builtinModel4, lineUp4 } from '../src/sim4.js'
import { simulate4WithEngine } from '../src/sim41.js'
import { skillOf } from '../src/skillmodel.js'
import { castIntervalOf } from '../src/castinterval.js'

const HERO = 50027
const ids = [502700, 502701, 502702, 502703, 502704]
const projected = v41BasicStarCandidates().filter(c => c.heroId === HERO && ids.includes(c.skillId))
const hero = (id, level, weapon = 0) => ({
  id: HERO, unitType: 1, weapon, hp: 100_000_000, gear: [],
  effects: [{effectId: 50015, value: 1000}],
  skills: [{skillId: id, skillLv: level, slot: 1}]
})

test('the projection holds exactly the five base carries at their source level caps', () => {
  assert.equal(projected.length, 5)
  assert.deepEqual(projected.map(c => c.skillId), ids)
  assert.deepEqual(projected.map(c => c.maxSkillLv), [1, 1, 5, 10, 20])
  for (const c of projected) {
    assert.equal(c.donorSkillId, 502705)
    assert.equal(c.firstMs, 1000)
    assert.equal(c.repeatMs, 1000)
    assert.equal(c.native, true)
    assert.deepEqual(c.weaponLevels, [])
    assert.equal(c.basis, 'table-projected-basic-star')
  }
})

test('each legal carry is admitted once and abstains on over-cap, explicit weapon, nonregular actor and competing carry', () => {
  for (const c of projected) {
    const h = hero(c.skillId, c.maxSkillLv)
    const native = lineUp4([h])[0]
    assert.ok(!native.skills.some(s => s.id === c.skillId))
    const admitted = applyV41BasicStar(h, native)
    assert.deepEqual([admitted.applied.donorSkillId, admitted.applied.firstMs, admitted.applied.repeatMs],
      [502705, 1000, 1000])
    assert.equal(admitted.unit.skills.filter(s => s.id === c.skillId).length, 1)
    for (const [invalid, reason] of [
      [hero(c.skillId, c.maxSkillLv + 1), 'unverified-basic-star-skill-level-or-slot'],
      [hero(c.skillId, c.maxSkillLv, 1), 'unverified-basic-star-weapon-group'],
      [{...h, unitType: 4}, 'unverified-basic-star-actor'],
      [{...h, skills: [...h.skills, {skillId: 502705, skillLv: 30, slot: 2}]},
        'missing-or-competing-basic-star-carry']
    ]) {
      const result = applyV41BasicStar(invalid, native)
      assert.equal(result.reason, reason)
      assert.equal(result.unit, native)
    }
  }
})

test('the lower-rank carries have no fitted model while the five-star donor does', () => {
  for (const id of ids) {
    assert.equal(skillOf(id), null)
    assert.equal(castIntervalOf(id), null)
  }
  assert.ok(skillOf(502705))
  assert.equal(castIntervalOf(502705).ms, 1000)
})

test('selected engines separate the exact lower-rank simulated timelines', () => {
  const model = {...builtinModel4, seed: 981, cap: 25}
  const opponent = {heroes: [{...hero(502005, 30), id: 50020}]}
  for (const c of projected) for (const engineVersion of ['v4', 'v4.1']) {
    const lineup = {heroes: [hero(c.skillId, c.maxSkillLv)]}
    const result = simulate4WithEngine(lineup, opponent, model, 1, {engineVersion, trace: true})
    const t = result.trace.filter(x => x.side === 0 && x.skillId === c.skillId).map(x => x.t)
    assert.deepEqual(t.slice(0, 3), engineVersion === 'v4' ? [] : [1000, 2000, 3000])
  }
})
