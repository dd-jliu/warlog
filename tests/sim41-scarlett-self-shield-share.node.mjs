import assert from 'node:assert/strict'
import test from 'node:test'
import { builtinModel4, lineUp4 } from '../src/sim4.js'
import { simulate4 as nativeAlpha } from '../src/sim41-core.js'
import { simulate4WithEngine, simulate4AsyncWithEngine } from '../src/sim41.js'
import { applyV41ScarlettShieldWindow, prepareV41ScarlettSelectedShield } from '../src/sim41-scarlett-shield-window.js'

const SCARLETT = 50026, TACTIC = 502615, ISSUE = 9090
const hero = (id, skillId, attack = 10000, extra = {}) => ({
  id, hp: 100000000, soldiers: 100, gear: [],
  skills: skillId ? [{ skillId, slot: 2, skillLv: 30 }] : [],
  effects: [{ effectId: 50015, value: attack }], ...extra
})
const lineup = slot => ({ heroes: [50006, 50007, 50008, 50009, 50022]
  .map((id, i) => i + 1 === slot ? hero(SCARLETT, TACTIC) : hero(id)) })
const foe = { heroes: [hero(50010, 501015, 200000)] }
const model = { ...builtinModel4, cap: 9.2, spread: 0, scale: 0, counter: 0, buffs: 1, shields: 1 }
const selected = { engineVersion: 'v4.1', trace: true }
const timing = e => [e.side, e.slot, e.heroId, e.skillId, e.t]
const count = r => r.engineRules?.scarlettExcludedSelfShieldShares ?? 0
const rawResult = ({ engineExperiment, ...result }) => result

// Identical native core with the already shipped lifetime guard and no new
// token. This makes the selected-engine comparison a one-field contrast.
function oldAlpha(pair, side, slot, m) {
  const lineups = pair.map(lineUp4), caster = pair[side].heroes[slot - 1]
  const { unit, applied, reason } = applyV41ScarlettShieldWindow(caster, lineups[side][slot - 1])
  if (m.shields !== 0) {
    // The fitted shield already carries the 9000 ms window, so this baseline is the unit itself.
    assert.equal(applied, null)
    assert.equal(reason, 'scarlett-shield-window-already-exact')
    assert.equal(unit, lineups[side][slot - 1])
  }
  return nativeAlpha(...pair, m, 1, { trace: true, demoLineups: lineups })
}

test('selected Alpha discards only Scarlett’s own existing share and never redistributes it', async () => {
  for (const [side, slot, seed] of [[0, 2, 1397], [0, 5, 3929], [1, 2, 7451], [1, 5, 1401]]) {
    const home = lineup(slot), m = { ...model, seed }
    const pair = side === 0 ? [home, foe] : [foe, home]
    const before = oldAlpha(pair, side, slot, m)
    const result = simulate4WithEngine(...pair, m, 1, selected)
    assert.equal(count(result), 1)
    assert.deepEqual(result.trace.map(timing), before.trace.map(timing))
    // Ordered synthetic same-clock cast, not a game priority rule.
    const [opening, after] = result.trace
    assert.deepEqual([opening.heroId, opening.skillId, opening.t, after.heroId, after.t],
      [SCARLETT, TACTIC, ISSUE, 50010, ISSUE])
    assert.equal(after.hits.length, 5)
    assert.deepEqual(after.hits.map(({ slot, damage, crit }) => [slot, damage, crit]),
      before.trace[1].hits.map(({ slot, damage, crit }) => [slot, damage, crit]))
    for (const [i, h] of after.hits.entries()) {
      const earlier = before.trace[1].hits[i]
      if (h.slot === slot) {
        assert.ok(earlier.absorbed > 0)
        assert.equal(h.absorbed, 0)
        assert.ok(Math.abs((earlier.hpAfter - h.hpAfter) - earlier.absorbed) < 1e-6)
      } else {
        assert.deepEqual(h, earlier)
        if (h.slot >= 2) assert.ok(h.absorbed > 0, 'nonself payout must really be present')
      }
    }
    assert.deepEqual(await simulate4AsyncWithEngine(...pair, m, 1, selected, { pause: async () => {} }), result)
    assert.deepEqual(simulate4WithEngine(...pair, m, 1, { trace: true, engineVersion: 'v4' }),
      simulate4WithEngine(...pair, m, 1, { trace: true }))
  }
})

test('shields off, ordinary slot 1 and unsupported stages do not activate the new rule', () => {
  const m = { ...model, seed: 1397 }
  for (const [slot, shields, weapon] of [[1, 1, undefined], [2, 0, undefined], [2, 1, 30]]) {
    const home = lineup(slot), trialModel = { ...m, shields }
    if (weapon !== undefined) home.heroes[slot - 1].weapon = weapon
    const pair = [home, foe]
    const result = simulate4WithEngine(...pair, trialModel, 1, selected)
    assert.equal(count(result), 0)
    assert.deepEqual(rawResult(result), oldAlpha(pair, 0, slot, trialModel))
  }
})

test('a sole caster among the old weighted slots gets no replacement or new ally share', () => {
  const home = lineup(5), m = { ...model, seed: 1397 }
  // Old slot 1 is live but has no incumbent share. The other weighted slots
  // are depleted, so there is no nonself amount to keep or change.
  for (const i of [1, 2, 3]) home.heroes[i].hp = 0
  const pair = [home, foe]
  const before = oldAlpha(pair, 0, 5, m), next = simulate4WithEngine(...pair, m, 1, selected)
  const hit = r => r.trace.find(e => e.side === 1).hits
  assert.ok(hit(before).find(h => h.slot === 5).absorbed > 0)
  assert.equal(count(next), 1)
  assert.deepEqual(hit(next).map(h => [h.slot, h.absorbed]).sort((a, b) => a[0] - b[0]), [[1, 0], [5, 0]])
})

test('an unrelated older shield remains, and the caster’s own numerical mitigation still applies', () => {
  const home = lineup(2), m = { ...model, seed: 1397, cap: 9.3 }
  home.heroes[3] = hero(50021, 502155, 10000, { weapon: 10 })
  const run = (withChange, buffs = 1) => {
    const pair = [home, foe], lines = pair.map(lineUp4)
    const [lane] = lines[0][3].skills
    // Deliberately saturate the independent older shield in the isolated
    // consuming hit. Only its test field is prepared, no app-level retarget.
    lines[0][3].skills = [{ ...lane, at: 8000, every: Infinity, buffs: [], shield: {
      ...lane.shield, perAttack: null, perCast: 731, every: 4000, slots: new Map([[2, 1]]), total: 1
    } }]
    const [normal] = lines[1][0].skills
    lines[1][0].skills = [{ ...normal, at: 9200, every: Infinity, ratio: 1, enemyCount: 1, slots: { 2: 1 }, gorilla: 0, rule: null }]
    const prepare = withChange ? prepareV41ScarlettSelectedShield : applyV41ScarlettShieldWindow
    lines[0][1] = prepare(home.heroes[1], lines[0][1]).unit
    return nativeAlpha(...pair, { ...m, buffs }, 1, { trace: true, demoLineups: lines })
  }
  const impact = r => r.trace.find(e => e.side === 1).hits[0]
  const before = impact(run(false)), after = impact(run(true)), unmitigated = impact(run(true, 0))
  assert.equal(after.damage, before.damage)
  assert.ok(after.damage < unmitigated.damage)
  assert.ok(before.absorbed > 731)
  assert.equal(after.absorbed, 731)
})
