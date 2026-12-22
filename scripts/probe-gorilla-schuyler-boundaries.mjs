// Optional offline diagnostic for the historical fit; not a release gate or an in-game rule.
import assert from 'node:assert/strict'
import {builtinModel4, supportOf} from '../src/sim4.js'
import {simulate4WithEngine} from '../src/sim41.js'
import {skillOf} from '../src/skillmodel.js'
import {effects} from '../src/dict/effects.js'

const eff = (effectId, value) => ({effectId, value})
const hero = (id, skills = [], attack = 0) => ({
  id, hp: 5e8, soldiers: 500, skills,
  effects: [eff(50015, attack), eff(50011, 0), eff(50012, 1)]
})
const gorilla = (field = null) => ({
  id: 1000000, hp: 5e8, soldiers: 200, skills: [{skillId: 800004, skillLv: 25, slot: 2}],
  effects: field === null ? [] : [eff(field, 20000)]
})
const engines = ['v4', 'v4.1']
const run = (a, b, engineVersion, options) => {
  const result = simulate4WithEngine(a, b, {...builtinModel4, ...options}, 1,
    {engineVersion, trace: true, taken: true, support: true})
  assert.equal(result.engineExperiment?.effective ?? 'v4', engineVersion)
  return result
}
assert.equal(builtinModel4.defScale, 0)
assert.deepEqual([50017, 52022, 52024].map(id => effects[id].type), [0, 0, 0])
for (const engine of engines) {
  for (const defScale of [0, 20000]) {
    const incoming = []
    for (const field of [null, 52022, 52024, 50017]) {
      const attackers = {power: 5e7, heroes: Array.from({length: 5}, () => hero(50006, [{skillId: 500645}], 20000))}
      const defenders = {power: 5e7, heroes: Array.from({length: 5}, () => hero(50006)), gorilla: gorilla(field)}
      const [g] = supportOf(defenders)
      assert.deepEqual([g.attack, g.skills, g.def], [0, [], field === 50017 ? 20000 : 0])
      const r = run(attackers, defenders, engine, {cap: 15, seed: 42, spread: 0, defScale})
      assert.equal(r.trace.filter(e => e.side === 1 && e.slot === 6).length, 0)
      const hits = r.trace.filter(e => e.side === 0)
        .flatMap(e => e.hits.filter(h => h.slot === 6).map(h => [e.t, e.skillId, h.damage]))
      assert.equal(hits.length, 16)
      assert.ok(hits.every(([, , d]) => d > 0))
      assert.ok(Math.abs(hits.reduce((sum, h) => sum + h[2], 0) - r.takenSupport[1]) < 1e-7)
      incoming.push(hits)
    }
    const [base, currentOverlord, overlord, heroDefense] = incoming
    assert.deepEqual(currentOverlord, base)
    assert.deepEqual(overlord, base)
    assert.deepEqual(heroDefense, base.map(([t, k, d]) => [t, k, d * (defScale === 0 ? 1 : .5)]))
    console.log(engine, 'defScale', defScale, 'gross taken [baseline,52022,52024,50017]',
      incoming.map(hits => Number(hits.reduce((s, h) => s + h[2], 0).toFixed(5))))
  }
  for (const withGorilla of [false, true]) {
    const a = {heroes: [hero(50018, [{skillId: 501803, skillLv: 10, slot: 1}], 1000)]}
    const b = {heroes: [hero(50006)], ...(withGorilla ? {gorilla: gorilla()} : {})}
    const r = run(a, b, engine, {cap: 5, seed: 981})
    const snapshots = r.trace.filter(e => e.side === 0 && e.heroId === 50018 && e.skillId === 501803)
      .slice(0, 3).map(e => [e.t, e.hits.map(h => h.slot)])
    assert.deepEqual(snapshots, [1000, 2000, 3000].map(t => [t, withGorilla ? [6] : []]))
    console.log(engine, 'Schuyler, one regular; Gorilla present:', withGorilla, JSON.stringify(snapshots))
  }
}
for (const [id, casts, hits] of [[800004, 1279, 1145], [800005, 470, 417]]) {
  const s = skillOf(id)
  assert.deepEqual([s.casts, s.hits, s.damageOverAttack.n, s.damageOverAttack.median, s.targetRule],
    [casts, hits, 0, null, null])
}
// enemySlots describes declarations; the ratio samples have no stored recipient.
const p = skillOf(501803)
assert.deepEqual([p.casts, p.casters, p.enemyTargets, p.enemySlots, p.hits, p.damageOverAttack.n, p.damageOverAttack.median],
  [15, 2, {1: 15}, {gorilla: 15}, 12, 12, .2239])
