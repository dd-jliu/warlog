import test from 'node:test'
import assert from 'node:assert/strict'
import { builtinModel4 } from '../src/sim4.js'
import { simulate4WithEngine } from '../src/sim41.js'
import { runTeslaIntactRearShadow } from '../scripts/probe-v41-tesla-intact-rears.mjs'

const GRID = 501655
const REAR = [3, 4, 5]
const model = {
  ...builtinModel4, buffs: 0, shields: 0, scale: 0, drone: 0, counter: 0,
  defScale: 1000, spread: .2, cap: 25
}
const seeds = [1397, 2137, 3929, 7907]
const sweepSeed = i => ((Math.imul(i, 0x9e3779b9) + 1397) >>> 0) || 1
const empty = (id, slot, start) => ({
  id, unitType: 1, originalSlot: slot, originalInstance: start + slot,
  hp: 3e7 + slot, effects: [], skills: []
})
const tesla = mate => ({
  ...mate, id: 50016, star: 5, weapon: 10, weaponIdentity: 5016,
  skills: [{ skillId: GRID, skillLv: 30, slot: 1, pvpEffectId: 5016550 }],
  effects: [{ effectId: 50015, value: 1000 },
    { effectId: 50011, value: .57 }, { effectId: 50012, value: 2.1 }]
})
function fixture({ gorilla = false, reverse = false, uniform = false } = {}) {
  const a = {
    heroes: [50021, 50022, 50023, 50016, 50025].map((id, i) => empty(id, i + 1, 100)),
    summons: []
  }
  a.heroes[3] = tesla(a.heroes[3])
  const defense = slot => [
    { effectId: 50017, value: uniform ? 175 : slot * 175 },
    { effectId: 50153, value: uniform ? .08 : (slot - 1) * .08 }
  ]
  const b = {
    heroes: [50006, 50007, 50008, 50013, 50014].map((id, i) => ({
      ...empty(id, i + 1, 200), effects: defense(i + 1)
    })),
    summons: [],
    ...(gorilla ? { gorilla: {
      ...empty(1000000, 6, 200), unitType: 4, effects: defense(6)
    } } : {})
  }
  return reverse ? [b, a] : [a, b]
}
const native = (pair, seed, engineVersion = 'v4.1') => simulate4WithEngine(
  ...pair, { ...model, seed }, 1, { engineVersion, trace: true, taken: true }
)
const probe = (pair, seed, policy, opts) => runTeslaIntactRearShadow(
  ...pair, { ...model, seed }, 1, { mode: 8, policy, ...opts }
)
const sortSlots = xs => [...xs].sort((a, b) => a - b)
const positions = event => event.hits.map(x => x.slot)
const isRearSet = order => sortSlots(order).join() === REAR.join()
const draws = row => [
  row.beforeSelection, row.afterSelection, row.afterHits, row.selectedSeed, row.paidSeed
]
const setProjection = ({ observations }) => observations.map(x => ({
  round: x.round, t: x.t, side: x.side, casterSlot: x.casterSlot, targetSet: sortSlots(x.selected)
}))
const hitFactors = ({ crit, damage, absorbed }) => ({ crit, damage, absorbed })

test('disabled Alpha, observation only, and V4 never apply the candidate', async () => {
  for (const reverse of [false, true]) for (const gorilla of [false, true]) for (const seed of seeds) {
    const pair = fixture({ reverse, gorilla })
    const a = native(pair, seed)
    const disabled = await probe(pair, seed, 'off')
    assert.deepEqual(disabled, { result: a, observations: [] })
    const observed = await probe(pair, seed, 'observe')
    assert.deepEqual(observed.result, a)
    assert.equal(observed.observations.length, 2)
    for (const row of observed.observations) {
      assert.deepEqual(row.selected, row.native)
      assert.equal(row.reason, 'observation-only')
    }
    const v4 = await probe(pair, seed, 'high-slot-fill', { engineVersion: 'v4' })
    assert.deepEqual(v4, { result: native(pair, seed, 'v4'), observations: [] })
  }
})

test('order-free coverage is identical while order-policy replays can differ', async t => {
  const results = []
  let example = null
  for (const reverse of [false, true]) for (const gorilla of [false, true]) {
    const pair = fixture({ reverse, gorilla })
    const counts = { reverse, gorilla, nativeRear: 0, candidateRear: 0, policyOrderDiff: 0, policyHitDiff: 0 }
    for (let i = 0; i < 256; i++) {
      const seed = sweepSeed(i)
      const [old, low, high] = await Promise.all(
        ['observe', 'low-slot-fill', 'high-slot-fill'].map(policy => probe(pair, seed, policy))
      )
      assert.deepEqual(low.result.engineExperiment.applied, [])
      assert.deepEqual(high.result.engineExperiment.applied, [])
      assert.deepEqual(setProjection(low), setProjection(high))
      assert.equal(low.observations.length, 2)
      for (const [ordinal, original] of old.observations.entries()) {
        const oldHit = old.result.trace[ordinal]
        assert.deepEqual(positions(oldHit), original.native)
        for (const shadow of [low, high]) {
          const row = shadow.observations[ordinal], hit = shadow.result.trace[ordinal]
          assert.deepEqual([row.t, row.side, row.casterSlot], [original.t, Number(reverse), 4])
          assert.deepEqual(draws(row), draws(original))
          assert.equal(row.afterSelection - row.beforeSelection, 3)
          assert.equal(row.afterHits - row.afterSelection, 6)
          assert.deepEqual(positions(hit), row.selected)
          assert.equal(isRearSet(row.selected), true)
          assert.equal(row.changed, !isRearSet(original.native))
          for (const [pos, slot] of original.native.entries()) if (REAR.includes(slot)) {
            assert.equal(row.selected[pos], slot)
            assert.deepEqual(hitFactors(hit.hits[pos]), hitFactors(oldHit.hits[pos]))
          }
          if (ordinal === 0 && isRearSet(original.native)) assert.deepEqual(hit, oldHit)
        }
      }
      const l = low.observations[0], h = high.observations[0], o = old.observations[0]
      counts.nativeRear += Number(isRearSet(o.native))
      counts.candidateRear += Number(isRearSet(l.selected))
      const lHit = low.result.trace[0], hHit = high.result.trace[0]
      const hitsBySlot = x => Object.fromEntries(x.hits.map(y => [y.slot, hitFactors(y)]))
      const orderChanged = l.selected.join() !== h.selected.join()
      const lBySlot = hitsBySlot(lHit), hBySlot = hitsBySlot(hHit)
      const hitChanged = REAR.some(slot => lBySlot[slot].damage !== hBySlot[slot].damage ||
        lBySlot[slot].crit !== hBySlot[slot].crit)
      counts.policyOrderDiff += Number(orderChanged)
      counts.policyHitDiff += Number(hitChanged)
      if (hitChanged && !example) example = {
        seed, reverse, gorilla, native: o.native, low: l.selected, high: h.selected,
        lowCrit: lHit.hits.map(x => [x.slot, x.crit]), highCrit: hHit.hits.map(x => [x.slot, x.crit])
      }
    }
    results.push(counts)
  }
  for (const x of results) {
    assert.equal(x.nativeRear, x.gorilla ? 98 : 114)
    assert.equal(x.candidateRear, 256)
    assert.equal(x.policyOrderDiff, x.gorilla ? 25 : 10)
    assert.equal(x.policyHitDiff, x.gorilla ? 25 : 10)
  }
  assert.deepEqual(example, {
    seed: 4055618365, reverse: false, gorilla: false, native: [1, 5, 2],
    low: [3, 5, 4], high: [4, 5, 3],
    lowCrit: [[3, true], [5, false], [4, true]], highCrit: [[4, true], [5, false], [3, true]]
  })
  t.diagnostic(JSON.stringify({ results, example }))
})

test('uniform recipient stats can preserve total damage despite different seeded attribution', async () => {
  const pair = fixture({ gorilla: true, uniform: true })
  let differingAttribution = 0
  for (let i = 0; i < 32; i++) {
    const seed = sweepSeed(i)
    const low = await probe(pair, seed, 'low-slot-fill')
    const high = await probe(pair, seed, 'high-slot-fill')
    assert.deepEqual(setProjection(low), setProjection(high))
    assert.deepEqual(low.result.damage, high.result.damage)
    if (JSON.stringify(low.result.taken) !== JSON.stringify(high.result.taken)) differingAttribution++
  }
  assert.ok(differingAttribution > 0)
})

test('ineligible or ambiguous typed inputs follow the entire native path', async () => {
  for (const reverse of [false, true]) {
    const cases = [
      ['ordinary-mode-unverified', () => {}, { mode: undefined }],
      ['ordinary-mode-unverified', () => {}, { mode: 24 }],
      ['exact-exclusive-carry-unverified', a => { a.heroes[3].weapon = 9 }],
      ['exact-exclusive-carry-unverified', a => { a.heroes[3].star = 4 }],
      ['exact-exclusive-carry-unverified', a => { delete a.heroes[3].weaponIdentity }],
      ['exact-exclusive-carry-unverified', a => { delete a.heroes[3].skills[0].pvpEffectId }],
      ['exact-exclusive-carry-unverified', a => { a.heroes[3].skills.push({ ...a.heroes[3].skills[0] }) }],
      ['original-identity-unverified', (_, b) => { delete b.heroes[3].unitType }],
      ['original-identity-unverified', (_, b) => { b.heroes[4].originalSlot = 4 }],
      ['duplicate-original', (_, b) => { b.heroes[4].originalInstance = b.heroes[3].originalInstance }],
      ['duplicate-original', (_, b) => { b.heroes[4].id = b.heroes[3].id }],
      ['summon-present', (_, b) => { b.heroes[4].unitType = 3 }],
      ['summon-present', (_, b) => { b.summons.push({ unitType: 3, id: 450019 }) }],
      ['summon-state-unverified', (_, b) => { delete b.summons }],
      ['support-identity-unverified', (_, b) => { delete b.gorilla.unitType }],
      ['original-lineup-incomplete', (_, b) => { b.heroes.pop() }],
      ['not-three-live-original-rears', (_, b) => { b.heroes[4].hp = 0 }]
    ]
    for (const [reason, mutate, opts] of cases) {
      const pair = fixture({ reverse, gorilla: true })
      const ordered = reverse ? [...pair].reverse() : pair
      mutate(...ordered)
      const seen = await probe(pair, 1397, 'low-slot-fill', opts)
      assert.equal(seen.observations.length, 2, reason)
      assert.deepEqual(seen.result, native(pair, 1397), reason)
      for (const row of seen.observations) {
        assert.equal(row.changed, false, reason)
        assert.equal(row.reason, reason)
        assert.deepEqual(row.native, row.selected)
      }
    }
    const pair = fixture({ reverse, gorilla: true })
    const owner = pair[Number(reverse)].heroes[3]
    Object.assign(owner.skills[0], { skillId: 501615, pvpEffectId: 5016150 })
    const other = await probe(pair, 1397, 'low-slot-fill')
    assert.deepEqual(other, { result: native(pair, 1397), observations: [] })
  }
})

test('the whole tied clock abstains, including a Tesla dispatched second', async () => {
  for (const reverse of [false, true]) for (const seed of seeds) {
    const pair = fixture({ gorilla: true, reverse })
    const b = pair[1 - Number(reverse)]
    b.heroes[2] = tesla(b.heroes[2])
    const shadow = await probe(pair, seed, 'low-slot-fill')
    assert.deepEqual(shadow.result, native(pair, seed))
    assert.equal(shadow.observations.length, 4)
    for (const at of [9090, 18180]) {
      const clock = shadow.observations.filter(x => x.t === at)
      assert.deepEqual(sortSlots(clock.map(x => x.side)), [0, 1])
      assert.ok(clock.every(x => !x.changed && x.reason === 'same-clock-tie'))
    }
  }
})

test('an originally live rear that dies before the next dispatch does not trigger a new fallback', async () => {
  for (const reverse of [false, true]) for (const gorilla of [false, true]) {
    const pair = fixture({ reverse, gorilla })
    pair[1 - Number(reverse)].heroes[2].hp = 1
    const seed = 2380166069 // Native already selects all three in both support fixtures.
    const shadow = await probe(pair, seed, 'high-slot-fill')
    assert.equal(shadow.observations[0].reason, 'native-rear-set-already-exact')
    assert.equal(shadow.observations[1].reason, 'not-three-live-original-rears')
    assert.equal(shadow.result.trace[0].hp[1 - Number(reverse)][2], 0)
    assert.deepEqual(shadow.result, native(pair, seed))
  }
})

test('the detached entry point refuses report-owned inputs and unsupported policies', async () => {
  const pair = fixture()
  await assert.rejects(() => probe(pair, 1397, 'published-priority'), /Unknown detached order policy/)
  pair[1].reportId = 'authored-rejection-control'
  await assert.rejects(() => probe(pair, 1397, 'low-slot-fill'), /does not accept report-owned/)
})
