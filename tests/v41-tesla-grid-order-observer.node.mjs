import test from 'node:test'
import assert from 'node:assert/strict'
import { heroSkills } from '../src/dict/heroskills.js'
import { builtinModel4, lineUp4 } from '../src/sim4.js'
import { simulate4WithEngine } from '../src/sim41.js'

const TESLA = 50016
const GRID = 501655
const rearSlots = [3, 4, 5]
const allRegular = [1, 2, 3, 4, 5]
const weaponLevel = 10
const attack = 1000
const critRate = .57
const critMult = 2.1
const model = {
  ...builtinModel4, buffs: 0, shields: 0, scale: 0, drone: 0, counter: 0,
  defScale: 1000, spread: .2, cap: 25
}
const owner = {
  id: TESLA, hp: 3e7, weapon: weaponLevel,
  skills: [{ skillId: GRID, skillLv: 30, slot: 1 }],
  effects: [ { effectId: 50015, value: attack },
    { effectId: 50011, value: critRate }, { effectId: 50012, value: critMult } ]
}
const empty = id => ({ id, hp: 3e7, effects: [], skills: [] })
const attacker = {
  heroes: [empty(50021), empty(50022), empty(50023), owner, empty(50025)]
}
const startingHp = slot => 3e7 + slot
const defense = slot => slot * 175
const critResistance = slot => (slot - 1) * .08
const defenderOf = (id, slot) => ({
  ...empty(id), hp: startingHp(slot), effects: [
    { effectId: 50017, value: defense(slot) },
    { effectId: 50153, value: critResistance(slot) }
  ]
})
const defender = gorilla => ({
  heroes: [50006, 50007, 50008, 50013, 50014].map((id, i) => defenderOf(id, i + 1)),
  ...(gorilla ? { gorilla: defenderOf(1000000, 6) } : {})
})
const run = (engineVersion, seed, gorilla, trace = true) => simulate4WithEngine(
  attacker, defender(gorilla), { ...model, seed }, 1, { engineVersion, trace }
)
const stripEngine = ({ engineExperiment, ...rest }) => rest
const stripTrace = ({ trace, ...rest }) => rest
const native = lineUp4(attacker)[3].skills[0]
const sorted = a => [...a].sort((x, y) => x - y)
const key = a => a.join(',')
const setEqual = (a, b) => key(sorted(a)) === key(sorted(b))
const seedOf = i => ((Math.imul(i, 0x9e3779b9) + 1397) >>> 0) || 1
const words = seed => {
  const values = [null] // One-based draw ordinals.
  for (let n = 1; n <= 20; n++) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    values.push(seed)
  }
  return values
}
const U32 = 2 ** 32

// This is an independent integer-CDF observer for the native weighted pool,
// not a replacement selector. The engine is neither instrumented nor edited.
function observeSelection(random, offset, live) {
  const pool = live.map(slot => [slot, slot === 6 ? native.gorilla : native.slots[slot]])
  const ordered = []
  for (let n = 2; n <= 4; n++) {
    const total = pool.reduce((sum, p) => sum + p[1], 0)
    let cumulative = 0
    const pick = pool.findIndex(([, w]) => {
      cumulative += w
      return random[offset + n] * total <= cumulative * U32
    })
    assert.ok(pick >= 0)
    ordered.push(pool.splice(pick, 1)[0][0])
  }
  return ordered
}

function observe(seed, gorilla, result) {
  const random = words(seed)
  const live = gorilla ? [...allRegular, 6] : allRegular
  const hp = new Map(live.map(slot => [slot, startingHp(slot)]))
  assert.equal(result.trace.length, 2)
  return result.trace.map((row, i) => {
    assert.deepEqual([row.t, row.side, row.slot, row.heroId, row.skillId],
      [9090 * (i + 1), 0, 4, TESLA, GRID])
    for (const slot of live) assert.ok(hp.get(slot) > 0) // Pre-dispatch, not post-impact.
    const offset = i * 10
    const order = row.hits.map(hit => hit.slot)
    assert.equal(new Set(order).size, 3)
    assert.deepEqual(order, observeSelection(random, offset, live))
    const drawsBySlot = new Map()
    row.hits.forEach((hit, position) => {
      const { slot, damage, crit, absorbed, hpAfter } = hit
      const critOrdinal = offset + 5 + position * 2
      const spreadOrdinal = critOrdinal + 1
      const chance = Math.max(0, critRate - 1.133 * critResistance(slot))
      assert.equal(crit, random[critOrdinal] / U32 < chance)
      const defenseCut = model.defScale / (model.defScale + defense(slot))
      const noSpread = attack * native.ratio * (crit ? critMult : 1) *
        defenseCut / native.state.staticDealt
      // Recover the engine's exact individual 32-bit spread draw from its
      // native hit, not just the number of draws made for the cast.
      const spreadWord = Math.round(((damage / noSpread) - (1 - model.spread)) /
        (2 * model.spread) * U32)
      assert.equal(spreadWord, random[spreadOrdinal])
      assert.ok(damage > 0)
      assert.equal(absorbed, 0)
      assert.equal(hpAfter, hp.get(slot) - damage)
      assert.equal(row.hp[1][slot - 1], hpAfter)
      hp.set(slot, hpAfter)
      drawsBySlot.set(slot, { critOrdinal, spreadOrdinal, critWord: random[critOrdinal], spreadWord, crit })
    })
    return { order, drawsBySlot }
  })
}

test('the fixture isolates Tesla Electric Grid Lockdown II from adjacent releases and marker branches', () => {
  const declared = heroSkills[TESLA].skills.find(x => x.id === GRID)
  assert.deepEqual([declared.g, declared.s, declared.ml, declared.dt, declared.bf],
    [501650, 5, 30, 2, '501640'])
  assert.deepEqual([native.id, native.at, native.every, native.enemyCount, native.rule],
    [GRID, 9090, 9090, 3, null])
  assert.deepEqual(native.slots, { 1: 6, 2: 7, 3: 25, 4: 22, 5: 23 })
  assert.equal(native.gorilla, 3)
  assert.deepEqual(native.buffs, [])
})

test('rear-set coverage admits every order without suggesting replacement draw ownership', () => {
  const replays = [
    [3, 4, 5], [3, 5, 4], [4, 3, 5],
    [4, 5, 3], [5, 3, 4], [5, 4, 3]
  ]
  for (const order of replays) {
    Object.freeze(order)
    assert.equal(setEqual(order, rearSlots), true)
  }
  for (const order of [[1, 4, 5], [3, 6, 5], [3, 3, 5], [3, 4], [1, 3, 4, 5]]) {
    assert.equal(setEqual(order, rearSlots), false)
  }
})

test('measure rear set, original order and per-target RNG in both engines with all three rears intact', t => {
  const report = [false, true].map(() => ({ exactRear: 0, exactRearNotNumeric: 0, front: 0, gorilla: 0 }))
  const sameSetDifferentDrawOwners = []
  const sharedRecipientDifferentDrawOwners = []
  for (let i = 0; i < 256; i++) {
    const seed = seedOf(i)
    const first = [false, true].map((gorilla, j) => {
      const stock = run('v4', seed, gorilla)
      const alpha = run('v4.1', seed, gorilla)
      assert.deepEqual(alpha.engineExperiment.applied, [])
      assert.deepEqual(stripEngine(alpha), stock)
      const [opening] = observe(seed, gorilla, alpha)
      const match = setEqual(opening.order, rearSlots)
      if (match) report[j].exactRear++
      if (match && key(opening.order) !== key(rearSlots)) report[j].exactRearNotNumeric++
      if (opening.order.some(slot => slot <= 2)) report[j].front++
      if (opening.order.includes(6)) report[j].gorilla++
      return opening
    })
    const [regular, withGorilla] = first
    const moved = regular.order.filter(slot =>
      withGorilla.drawsBySlot.has(slot) &&
      regular.drawsBySlot.get(slot).spreadWord !== withGorilla.drawsBySlot.get(slot).spreadWord
    )
    if (moved.length) sharedRecipientDifferentDrawOwners.push(seed)
    if (moved.length && setEqual(regular.order, withGorilla.order)) {
      sameSetDifferentDrawOwners.push({
        seed, without: regular.order, with: withGorilla.order, moved,
        flip: moved.filter(slot => regular.drawsBySlot.get(slot).crit !== withGorilla.drawsBySlot.get(slot).crit)
      })
    }
  }
  const example = sameSetDifferentDrawOwners.find(x => x.seed === 2380166069)
  assert.deepEqual(report, [
    { exactRear: 114, exactRearNotNumeric: 94, front: 142, gorilla: 0 },
    { exactRear: 98, exactRearNotNumeric: 78, front: 130, gorilla: 45 }
  ])
  assert.equal(sharedRecipientDifferentDrawOwners.length, 22)
  assert.equal(sameSetDifferentDrawOwners.length, 8)
  assert.deepEqual(example, {
    seed: 2380166069, without: [3, 5, 4], with: [4, 5, 3], moved: [3, 4], flip: [3, 4]
  })
  t.diagnostic(JSON.stringify({ report, movedCount: sharedRecipientDifferentDrawOwners.length,
    sameSetCount: sameSetDifferentDrawOwners.length, example }))
})

test('trace observation does not add or shift RNG across the next native dispatch', () => {
  for (const seed of [1397, 2137, 3929, 7907]) for (const gorilla of [false, true]) {
    for (const engine of ['v4', 'v4.1']) {
      const seen = run(engine, seed, gorilla)
      assert.deepEqual(stripTrace(seen), run(engine, seed, gorilla, false))
      const [first, next] = observe(seed, gorilla, seen)
      assert.deepEqual([...first.drawsBySlot.values()].map(x => [x.critOrdinal, x.spreadOrdinal]),
        [[5, 6], [7, 8], [9, 10]])
      assert.deepEqual([...next.drawsBySlot.values()].map(x => [x.critOrdinal, x.spreadOrdinal]),
        [[15, 16], [17, 18], [19, 20]])
    }
  }
})
