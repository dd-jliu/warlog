import assert from 'node:assert/strict'
import test from 'node:test'
import { builtinModel4, supportOf } from '../src/sim4.js'
import { simulate4WithEngine, simulate4AsyncWithEngine } from '../src/sim41.js'

const STETMANN = 50010, LIGHTNING_RUSH = 501015, HP = 1e8
const model = { ...builtinModel4, cap: 18.18, seed: 1397, spread: 0, buffs: 0, shields: 0, scale: 0 }
const hero = (id, hp = HP) => ({ id, hp, soldiers: 500, weapon: 0, gear: [], skills: [], effects: [] })
const attacker = attack => ({ heroes: [{ ...hero(STETMANN),
  skills: [{ skillId: LIGHTNING_RUSH, skillLv: 30, slot: 2 }], effects: [{ effectId: 50015, value: attack }]
}] })
const defenders = (deadFirst = false) => ({
  heroes: [50007, 50006, 50009, 50016, 50019].map((id, i) => hero(id, deadFirst && i === 0 ? 0 : HP)),
  gorilla: { id: 150001, hp: HP, soldiers: 500, skills: [], effects: [] },
  droneUnit: { id: 1000, skills: [], attack: 0 }
})
const casts = result => result.trace.filter(e => e.side === 0 && e.heroId === STETMANN && e.skillId === LIGHTNING_RUSH)
const slots = cast => cast.hits.map(hit => hit.slot)

// Authored inputs only. The native trace combines issue and payout at one clock;
// it does not observe an independent declaration or projectile arrival.
for (const engineVersion of ['v4', 'v4.1']) {
  const opts = { engineVersion, trace: true, taken: true }
  const run = (attack, deadFirst = false, cap = model.cap) =>
    simulate4WithEngine(attacker(attack), defenders(deadFirst), { ...model, cap }, 1, opts)

  test(`${engineVersion} base Lightning Rush uses separate first and repeat boundaries`, async () => {
    for (const [cap, expected] of [[9.089, []], [9.09, [9090]], [18.179, [9090]], [18.18, [9090, 18180]]]) {
      assert.deepEqual(casts(run(50000, false, cap)).map(e => e.t), expected)
    }
    const asyncRun = await simulate4AsyncWithEngine(attacker(50000), defenders(), model, 1, opts, { pause: async () => {} })
    assert.deepEqual(casts(asyncRun), casts(run(50000)))
  })

  test(`${engineVersion} base Lightning Rush trace slots do not certify positive damage`, () => {
    const paid = run(50000), zero = run(0)
    const positiveCasts = casts(paid), zeroCasts = casts(zero)
    assert.deepEqual(positiveCasts.map(e => e.t), [9090, 18180])
    assert.deepEqual(zeroCasts.map(e => e.t), [9090, 18180])
    for (const [i, cast] of positiveCasts.entries()) {
      const zeroCast = zeroCasts[i], selected = slots(cast)
      assert.equal(selected.length, 5)
      assert.equal(new Set(selected).size, 5)
      assert.deepEqual(slots(zeroCast), selected)
      assert(cast.hits.every(hit => hit.damage > 0 && hit.hpAfter > 0 && hit.hpAfter < HP))
      assert(zeroCast.hits.every(hit => hit.damage === 0 && hit.hpAfter === HP))
    }
    assert(paid.damage[0][0] > 0)
    assert.equal(zero.damage[0][0], 0)
    assert(zero.taken[1].every(damage => damage === 0))
  })

  test(`${engineVersion} base Lightning Rush excludes a dead regular and a fielded drone`, () => {
    assert.deepEqual(supportOf(defenders(true)).map(u => [u.slot, u.target]), [[6, true], [7, false]])
    const events = casts(run(50000, true))
    assert.deepEqual(events.map(e => e.t), [9090, 18180])
    for (const cast of events) assert.deepEqual(slots(cast).sort((a, b) => a - b), [2, 3, 4, 5, 6])
  })
}
