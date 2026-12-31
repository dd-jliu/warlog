// Murphy base Cannon Fire 500600-500604: the 2026-12-29 fixed-formula ruling
// supersedes the old "base ranks stay unscheduled" assertions. The base ranks
// are now a V4.1-only table projection (weapon 0 only, since EW1 replaces the
// base family with 500640); V4 and the fitted EW five-star 500645 are unchanged.
import test from 'node:test'
import assert from 'node:assert/strict'
import { heroSkills } from '../src/dict/heroskills.js'
import { builtinModel4, lineUp4 } from '../src/sim4.js'
import { simulate4WithEngine } from '../src/sim41.js'
import { projectV41MurphyBaseNormalLowStar, isMurphyBaseNormalLowStarReceipt } from '../src/sim41-murphy-base-normal-low-star.js'

const hero = (id, fields = {}) => ({ id, unitType: 1, hp: 30_000_000, weapon: 0, gear: [], level: 150,
  effects: [{ effectId: 50015, value: 1000 }], skills: [], ...fields })
const defend = { heroes: [50007, 50008, 50013, 50014, 50017].map(id => hero(id)) }
const lineup = (skillId, skillLv, weapon = 0, star = 1) => ({
  heroes: [{ ...hero(50006), weapon, star, skills: [{ skillId, skillLv, slot: 1 }] }]
})
const rows = (a, engineVersion) => simulate4WithEngine(
  a, defend, { ...builtinModel4, buffs: 1, cap: 6, seed: 981 }, 1, { engineVersion, trace: true }
).trace.filter(x => x.side === 0 && x.heroId === 50006)
const receipts = (a, engineVersion) => simulate4WithEngine(
  a, defend, { ...builtinModel4, buffs: 1, cap: 6, seed: 981 }, 1, { engineVersion, trace: true }
).engineExperiment?.applied?.filter(isMurphyBaseNormalLowStarReceipt) ?? []
const model = { ...builtinModel4, buffs: 1, cap: 6, seed: 981 }

test('each exact base Cannon Fire rank is unscheduled in V4 and projected table-only in V4.1', () => {
  for (const [star, cap] of [1, 1, 5, 10, 20, 30].entries()) {
    const id = 500600 + star
    const row = heroSkills[50006].skills.find(s => s.id === id)
    assert.equal(row?.ml, cap)
    assert.equal(row?.nr, star * 5 + 1)
    if (star === 5) continue
    const a = lineup(id, cap, 0, row.nr)
    assert.equal(lineUp4(a)[0].skills.some(s => s.id === id), false)
    assert.deepEqual(rows(a, 'v4'), [])
    const events = rows(a, 'v4.1')
    assert.deepEqual(events.map(x => [x.skillId, x.t]), [1600, 3200, 4800].map(t => [id, t]), String(id))
    assert.ok(events.every(x => x.hits.length === 1 && x.hits[0].damage > 0), String(id))
    const [receipt] = receipts(a, 'v4.1')
    assert.ok(receipt, String(id))
    assert.deepEqual([receipt.skillId, receipt.star, receipt.skillLv, receipt.weapon, receipt.clockMs,
      receipt.evidence, receipt.reportVerified, receipt.sourceVersion],
      [id, star, cap, 0, 1600, 'skill-table-estimate', false, '1.0.328'])
    assert.equal(receipt.damageRatio, 0.9628 * (row.dr / 3.7))
    // Buffs-off keeps the stock forecast.
    assert.deepEqual(simulate4WithEngine(a, defend, { ...model, buffs: 0 }, 1, { engineVersion: 'v4.1', trace: true })
      .engineExperiment.applied.filter(isMurphyBaseNormalLowStarReceipt), [])
  }
})

test('the base projection requires weapon 0 and abstains on EW1 or an unknown weapon', () => {
  const a = lineup(500604, 20, 0, 21)
  for (const weapon of [1, 9, 30, undefined, null, '0', 1.5]) {
    // No default parameter here: an explicitly missing weapon must stay missing.
    const b = { heroes: [{ ...hero(50006), weapon, star: 21, skills: [{ skillId: 500604, skillLv: 20, slot: 1 }] }] }
    const raw = b.heroes[0]
    assert.equal(projectV41MurphyBaseNormalLowStar(raw, lineUp4(b)[0], 0).reason,
      'unverified-murphy-base-normal-low-star-weapon', String(weapon))
    assert.deepEqual(rows(b, 'v4.1'), [], String(weapon))
  }
  assert.equal(projectV41MurphyBaseNormalLowStar(a.heroes[0], lineUp4(a)[0], 0).reason, null)
})

test('exclusive Cannon Fire uses its measured 1600ms clock and hits in both engines', () => {
  const a = lineup(500645, 30, 30, 26)
  const compiled = lineUp4(a)[0].skills.find(s => s.id === 500645)
  assert.deepEqual([compiled.at, compiled.every], [1600, 1600])
  for (const v of ['v4', 'v4.1']) {
    const events = rows(a, v)
    assert.deepEqual(events.map(x => [x.skillId, x.t]), [1600, 3200, 4800].map(t => [500645, t]))
    assert.ok(events.some(x => x.hits.length > 0))
    assert.deepEqual(receipts(a, v), [])
  }
})
