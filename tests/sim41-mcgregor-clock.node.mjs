import assert from 'node:assert/strict'
import test from 'node:test'
import { toPlayer } from '../src/players.js'
import { read } from '../src/read.js'
import { lineUp4 } from '../src/sim4.js'
import { mcgregorV41ClockChanges } from '../src/sim41-mcgregor-clock.js'

const cat = (...chunks) => Buffer.concat(chunks.flat().filter(Boolean))
const v = x => {
  let n = BigInt(x), bytes = []
  do { bytes.push(Number(n & 127n) + (n > 127n ? 128 : 0)); n >>= 7n } while (n)
  return Buffer.from(bytes)
}
const u = (field, n) => n === undefined ? null : cat(v(field * 8), v(n))
const len = (field, ...chunks) => {
  const b = cat(...chunks)
  return cat(v(field * 8 + 2), v(b.length), b)
}
const skill = (id, slot) => len(5, u(1, id), u(2, 34), u(3, slot))
const effect = (effectId, value) => {
  if (value === undefined) return len(6, u(1, effectId))
  const b = Buffer.alloc(4)
  b.writeFloatLE(value)
  return len(6, u(1, effectId), v(21), b)
}

function fixture({ level = 20, omitLevel = false, focus = 4, mode = 8, carry = 501345, speed = null } = {}) {
  const known = [50017, 50006, 50009, 50022, 50021, 50007, 50015, 50020, 50016, 50014]
  const players = [0, 1].map(side => len(6, len(1, len(1, Buffer.from('synthetic-side-' + side))), u(6, 1234567)))
  const units = known.map((id, k) => {
    const index = k + 1, focal = index === focus
    return len(8, u(1, focal ? 50013 : id), u(3, index), u(4, 100 + index), u(16, 1),
      u(7, 50000000), u(9, 50000000), focal ? skill(carry, 1) : null,
      focal && !omitLevel ? u(18, level) : null, focal ? u(19, 650000) : null,
      effect(50015, focal ? 90000 : 2000), focal && speed !== null ? effect(75650, speed === 'omitted-value' ? undefined : speed) : null)
  })
  const r = read(cat(u(1, 1234567890123456789n), u(2, mode), players, units, u(20, 8)))
  // No real files, actions, winner or settlement in this constructed wire.
  const sides = [toPlayer(r, 0), toPlayer(r, 1)]
  return { r, sides }
}
const prepare = (sides, opts) => mcgregorV41ClockChanges(sides, sides.map(lineUp4), opts)
const saved = { allowSavedOpeningAssumption: true }

test('saved lineup only admits explicitly labelled, positive typed EW1–29 for exact 501345', () => {
  const { sides } = fixture()
  assert.equal(sides[0].heroes[3].weapon, 20)
  assert.equal(sides[0].heroes[3].wp, 650000)
  assert.deepEqual(prepare(sides), [])
  assert.deepEqual(prepare(sides, saved), [{
    side: 0, slot: 4, heroId: 50013, skillId: 501345, stockFirstMs: 1000, firstMs: 1350,
    repeatMs: 1350, weaponLevel: 20, evidence: 'saved-opening-assumption'
  }])
  for (const weapon of [undefined, 0, 30, 31, 1.5, '20']) {
    const bad = structuredClone(sides)
    bad[0].heroes[3].weapon = weapon
    assert.deepEqual(prepare(bad, saved), [])
  }
  for (const level of [1, 29]) {
    const x = fixture({ level })
    assert.equal(prepare(x.sides, saved)[0].weaponLevel, level)
  }
  for (const x of [fixture({ level: 30, carry: 501375 }), fixture({ omitLevel: true }), fixture({ carry: 501304 })]) {
    assert.deepEqual(prepare(x.sides, saved), [])
  }
})

test('verified original parser stage binds across simulation sides without reading labels', () => {
  const { r, sides } = fixture({ focus: 8, level: 19 })
  Object.defineProperties(r, {
    actions: { get() { throw Error('replay read') } },
    fightResult: { get() { throw Error('winner read') } }
  })
  const swapped = [sides[1], sides[0]]
  const opened = { openedReports: [r, null], allowOpeningSpeedAssumption: true }
  assert.deepEqual(prepare(swapped, opened), [{
    side: 0, slot: 3, heroId: 50013, skillId: 501345, stockFirstMs: 1000, firstMs: 1350,
    repeatMs: 1350, weaponLevel: 19, evidence: 'opening-speed-assumption', mode: 8
  }])
  assert.deepEqual(prepare(swapped, { ...opened, allowOpeningSpeedAssumption: false }), [])
  const edited = structuredClone(swapped)
  edited[0].heroes[2].gear.push({ equipId: 1, equipLv: 1 })
  assert.deepEqual(prepare(edited, { ...opened, allowSavedOpeningAssumption: true }), [])
  const changedLevel = structuredClone(swapped)
  changedLevel[0].heroes[2].weapon = 20
  assert.deepEqual(prepare(changedLevel, { ...opened, allowSavedOpeningAssumption: true }), [])
  const incompatible = fixture({ mode: 24 })
  assert.deepEqual(prepare(incompatible.sides, {
    ...opened, openedReports: [incompatible.r, null], allowSavedOpeningAssumption: true
  }), [])
})

test('keeps competing carries, missing/explicit speed fields, nonregular and changed clocks unaltered', () => {
  const { sides } = fixture()
  for (const speed of [0, .1, 'omitted-value']) {
    const x = fixture({ speed })
    assert.deepEqual(prepare(x.sides, saved), [])
    assert.deepEqual(prepare(x.sides, { openedReports: [x.r, null], allowOpeningSpeedAssumption: true }), [])
  }
  for (const mutate of [
    u => { u.effects = [] },
    u => { u.skills.push({ skillId: 501375, skillLv: 40, slot: 4 }) },
    u => { u.skills.push({ skillId: 501355, skillLv: 34, slot: 1 }) },
    u => { u.unitType = 4 }
  ]) {
    const x = structuredClone(sides)
    mutate(x[0].heroes[3])
    assert.deepEqual(prepare(x, saved), [])
  }
  const baseline = sides.map(lineUp4)
  const exact = baseline[0][3].skills.find(s => s.id === 501345)
  assert.deepEqual([exact.at, exact.every], [1000, 1350])
  assert.equal(mcgregorV41ClockChanges(sides, baseline, saved).length, 1)
  assert.deepEqual([exact.at, exact.every], [1000, 1350])
  exact.at = 1300
  assert.deepEqual(mcgregorV41ClockChanges(sides, baseline, saved), [])
})
