import test from 'node:test'
import assert from 'node:assert/strict'
import { applyV41DvaFirstNormal, createV41DvaFirstNormalRule } from '../src/sim41-dva-rules.js'
import { builtinModel4, lineUp4, simulate4 } from '../src/sim4.js'
import { simulate4 as runV41 } from '../src/sim41-core.js'

const atk = { effectId: 50015, value: 10000 }
const skill = (skillId, slot = 1) => ({ skillId, skillLv: 30, slot })
const hero = (overrides = {}) => ({ id: 50017, hp: 100000000, soldiers: 100,
  skills: [skill(501755), skill(501765, 2)], effects: [atk], ...overrides })
const stock = h => lineUp4([h])[0]
const owned = { heroId: 50017, skillId: 501755, stockFirstMs: 675, firstMs: 1650, repeatMs: 1350 }

test('a selected DVA with populated start effects but no 75650 changes only the first normal', () => {
  const h = hero({ effects: [atk, { effectId: 75750, value: 0.1 }] })
  const before = stock(h), original = structuredClone(before)
  const out = applyV41DvaFirstNormal(h, before)
  assert.equal(out.reason, null)
  assert.deepEqual(out.applied, { ...owned, basis: 'assumed-no-opening-75650' })
  assert.deepEqual(before, original)
  assert.deepEqual(out.unit, { ...before, skills: before.skills.map(s => s.id === 501755 ? { ...s, at: 1650 } : s) })
})

test('in-memory opening verification is separate; imported flags cannot make a verified opening', () => {
  const h = hero({ openingEffectsComplete: true, source: 'original', basis: 'verified-no-opening-75650', verified: true })
  assert.equal(applyV41DvaFirstNormal(h, stock(h), { verified: true }).applied.basis, 'assumed-no-opening-75650')
  const trusted = new WeakSet([h])
  const installed = createV41DvaFirstNormalRule(read => trusted.has(read))
  assert.equal(installed(h, stock(h)).applied.basis, 'verified-no-opening-75650')
  const clone = structuredClone(h)
  assert.equal(installed(clone, stock(clone)).applied.basis, 'assumed-no-opening-75650')
  const partial = hero({ effects: [atk, { effectId: 76050 }] })
  assert.equal(createV41DvaFirstNormalRule(() => true)(partial, stock(partial)).applied.basis, 'assumed-no-opening-75650')
  // An inherited list is not a recorded starting collection.
  const inherited = Object.assign(Object.create({ effects: [atk] }), hero())
  delete inherited.effects
  assert.equal(applyV41DvaFirstNormal(inherited, stock(inherited)).reason, 'opening-effects-missing')
})

test('positive, explicit-zero, and value-omitted 75650 each disqualify even a claimed witness', () => {
  const installed = createV41DvaFirstNormalRule(() => { throw Error('Must not consult a witness for an explicit speed control') })
  for (const mark of [{ effectId: 75650, value: 0.2 }, { effectId: 75650, value: 0 }, { effectId: 75650 }]) {
    const h = hero({ effects: [atk, mark] }), before = stock(h)
    assert.deepEqual(installed(h, before), { unit: before, applied: null, reason: 'opening-attack-speed-present' })
  }
})

test('empty/malformed lists, unknown or competing carries, false actor role and clock drift hold stock', () => {
  const cases = [
    [hero({effects: undefined}), 'opening-effects-missing'],
    [hero({effects: []}), 'opening-effects-missing'],
    [hero({effects: [atk, {effectId: 50015, value: 20000}]}), 'opening-effects-unverified'],
    [hero({effects: [atk, {effectId: '75650', value: 0}]}), 'opening-effects-unverified'],
    [hero({effects: [atk, {effectId: 76050, value: NaN}]}), 'opening-effects-unverified'],
    [hero({skills: [skill(501755), skill(501755, 2)]}), 'competing-dva-normal'],
    [hero({skills: [skill(501755), skill(501705, 2)]}), 'competing-dva-normal'],
    [hero({skills: [skill(501755), skill(501754, 2)]}), 'competing-dva-normal'],
    [hero({skills: [skill(501705)]}), 'outside-dva-variant'],
    [hero({skills: [skill(501755), skill(502605, 2)]}), 'unverified-dva-carry'],
    [hero({skills: [skill(501755), skill(501765)]}), 'unverified-dva-carry'],
    [hero({skills: [{skillId: 501755, slot: 1}]}), 'unverified-dva-carry'],
    [hero({unitType: 2}), 'unverified-dva-start'],
    [hero({hp: 0}), 'unverified-dva-start']
  ]
  for (const [h, reason] of cases) {
    const before = stock(h)
    const result = applyV41DvaFirstNormal(h, before)
    assert.equal(result.unit, before)
    assert.equal(result.applied, null)
    assert.equal(result.reason, reason)
  }
  const h = hero(), wrong = stock(h)
  wrong.skills.find(s => s.id === 501755).every = 675
  assert.deepEqual(applyV41DvaFirstNormal(h, wrong), { unit: wrong, applied: null, reason: 'dva-stock-clock-drift' })
})

test('the trial scheduler applies the offset on the selected side, with 1350 ms recurrence and stock unchanged', () => {
  const allowed = hero(), control = hero({ effects: [atk, { effectId: 75650, value: 0.2 }] })
  const [a,b] = [{heroes:[allowed]}, {heroes:[control]}]
  const la = lineUp4(a), lb = lineUp4(b)
  const options = { trace: true }
  const model = { ...builtinModel4, seed: 1397, cap: 4.7 }
  const original = simulate4(a,b,model,1,options)
  const trial = runV41(a,b,model,1,{
    ...options, demoLineups: [[applyV41DvaFirstNormal(allowed,la[0]).unit], [applyV41DvaFirstNormal(control,lb[0]).unit]]
  })
  const clocks = (run,j) => run.trace.filter(e => e.side===j && e.skillId===501755).map(e => e.t)
  assert.deepEqual(clocks(original,0), [675,2025,3375])
  assert.deepEqual(clocks(trial,0), [1650,3000,4350])
  assert.deepEqual(clocks(trial,1), clocks(original,1))
  assert.deepEqual(simulate4(a,b,model,1,options),original)
})
