// Synthetic regression for base (EW0) Unyielding Heart only. The real V4.1
// scheduler consumes prepared, authored lineups. The two-second window,
// 75150 damage "dye", and opposing normal's clock/selector are test controls,
// not game rules. A trace hit is the engine's synchronous selection proxy,
// not a game P1 declaration. This establishes no real taunt, target count,
// timing, same-clock priority, fallback, or hard lock.
import assert from 'node:assert/strict'
import test from 'node:test'
import { DEALT_STATE_EXPONENT } from '../src/buffmodel.js'
import { builtinModel4, lineUp4 } from '../src/sim4.js'
import { simulate4 } from '../src/sim41-core.js'
import { skillOf } from '../src/skillmodel.js'
import { targetRules } from '../src/targetrules.js'

const MCGREGOR = 50013, BASE_TACTIC = 501315, TAUNT = 501325
const DVA = 50017, BASIC = 501755, NEUTRAL = 990001
const GRANT = 9090, WINDOW = 2000, EXPIRY = GRANT + WINDOW
const PROBES = [GRANT - 1, GRANT + 1, EXPIRY - 1, EXPIRY, EXPIRY + 1]
const HERO_HP = 1e8
const DYE = -0.25
const hero = (id, skillId, hp = HERO_HP) => ({
  id, hp, weapon: 0, soldiers: 0, gear: [],
  effects: [{ effectId: 50015, value: 10000 }],
  skills: skillId ? [{ skillId, slot: id === MCGREGOR ? 2 : 1, skillLv: 30 }] : []
})
const teamA = { heroes: [hero(MCGREGOR, BASE_TACTIC), hero(50007, null, 0), hero(50014)] }
const teamB = { heroes: [hero(DVA, BASIC)] }

test('base Unyielding Heart compiles a timed numeric marker but no taunt writer', () => {
  const [base] = lineUp4(teamA)[0].skills
  assert.deepEqual([base.id, base.at, base.every, base.ratio], [BASE_TACTIC, GRANT, 10000, 0])
  assert.deepEqual(skillOf(BASE_TACTIC).buffs[TAUNT].effects, {})
  assert.deepEqual(base.buffs.map(({ id, every, count, onEnemy, effects }) =>
    [id, every, count, onEnemy, [...effects]]), [[BASE_TACTIC, 16082, 3, true, [[75200, 0.165]]]])
})

function trial(seed, { rule, slots }, arm) {
  const a = lineUp4(teamA), b = lineUp4(teamB)
  // The stock compiled tactic carries the fitted 75200 attack-reduction
  // marker, which it schedules on the enemy side. Now that the engine reader
  // for 75200 is live, the probe caster on side 1 is the unit the marker
  // lands on, so every probe it casts inside the marker's 16 082 ms duration
  // deals (1 - 0.165) of its baseline - a timing artifact that is not what
  // this test measures (targeting, not damage). Strip the 75200 effects from
  // the compiled McGregor buffs so the probe's damage stays at the unbuffed
  // baseline across all arms; the separate "compiles a timed numeric marker"
  // assertion still pins the stock compiled shape.
  const base = a[0].skills[0]
  a[0].skills = [{ ...base, buffs: base.buffs.map(bf => ({ ...bf, effects: new Map() })) }]
  if (arm !== 'stock') {
    // All arms use the same single eligible grant recipient, so replacing
    // the stock projection here preserves the grant draw's RNG footprint.
    a[0].skills = [{ ...base, buffs: [{
      id: arm === 'neutral' ? NEUTRAL : TAUNT, every: WINDOW, count: 1,
      onEnemy: true, slots: new Map([[1, 1]]), selfWeight: 0,
      effects: new Map(arm === 'bare' ? [] : [[75150, DYE]])
    }] }]
  }
  const [normal] = b[0].skills
  b[0].critRate = 0
  b[0].skills = PROBES.map(at => ({
    ...normal, at, every: Infinity, ratio: 1, enemyCount: 1, slots, gorilla: 0,
    rule: rule ? targetRules[rule] : null, buffs: [], shield: null,
    state: { dealt: 1, taken: 1, staticDealt: 1, countered: 0 }
  }))
  return simulate4(teamA, teamB, {
    ...builtinModel4, seed, cap: 12, spread: 0, counter: 0, scale: 0, shields: 0
  }, 1, { demoLineups: [a, b], trace: true, taken: true, bucketMs: 500 })
}

function normalHits(result) {
  const casts = result.trace.filter(e => e.side === 0)
  assert.deepEqual(casts.map(e => [e.heroId, e.skillId, e.t, e.hits]), [[MCGREGOR, BASE_TACTIC, GRANT, []]])
  for (const e of result.trace) assert.deepEqual(e.hp[0].map(hp => hp > 0), [true, false, true])
  const decisions = result.trace.filter(e => e.side === 1)
  assert.deepEqual(decisions.map(e => e.t), PROBES)
  return decisions.map(e => {
    assert.equal(e.skillId, BASIC)
    assert.equal(e.hits.length, 1)
    return e.hits[0]
  })
}

const cases = [
  { name: 'rear-priority rule still selects the living alternative', rule: 'back row', slots: { 1: 99, 3: 1 }, target: 3 },
  { name: 'weighted rear alternative is not redirected', slots: { 1: 1, 3: 99 }, target: 3 },
  { name: 'front-priority positive control still selects the issuer', rule: 'front row', slots: { 1: 1, 3: 99 }, target: 1 }
]

for (const fixture of cases) test(`base taunt probe: ${fixture.name} before, during and after the authored window`, () => {
  for (const seed of [1397, 7451]) {
    const stock = trial(seed, fixture, 'stock'), bare = trial(seed, fixture, 'bare')
    const marked = trial(seed, fixture, 'dyed'), neutral = trial(seed, fixture, 'neutral')
    const targets = PROBES.map(() => fixture.target)
    const hits = [stock, bare, marked, neutral].map(normalHits)
    for (const arm of hits) assert.deepEqual(arm.map(hit => hit.slot), targets)
    const before = hits[0].map(hit => hit.damage), amount = before[0]
    assert.ok(amount > 0 && before.every(damage => damage === amount))
    const liveAmount = amount * Math.pow(1 + DYE, DEALT_STATE_EXPONENT)
    assert.ok(liveAmount < amount)
    const actual = hits[2].map(hit => hit.damage)
    assert.deepEqual(actual, [amount, liveAmount, liveAmount, amount, amount],
      'the dye must witness an active grant and its exact model expiry')
    const end = marked.trace.at(-1).hp[0]
    assert.ok(Math.abs((HERO_HP - end[fixture.target - 1]) - actual.reduce((a, b) => a + b, 0)) < 1e-6)
    assert.equal(end[fixture.target === 1 ? 2 : 0], HERO_HP)
    assert.deepEqual(bare, stock)
    assert.deepEqual(marked, neutral)
  }
})
