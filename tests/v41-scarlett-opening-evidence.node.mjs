import test from 'node:test'
import assert from 'node:assert/strict'
import { read } from '../src/read.js'
import { toPlayer } from '../src/players.js'
import { openedScarlettFlameBarrierEvidence as proof } from '../src/sim41-scarlett-opening-evidence.js'

const varint = value => {
  let n = BigInt(value)
  const out = []
  while (n > 127n) { out.push(Number(n & 127n) | 128); n >>= 7n }
  return [...out, Number(n)]
}
const scalar = (n, v) => [...varint(n * 8), ...varint(v)]
const message = (n, data) => [...varint(n * 8 + 2), ...varint(data.length), ...data]
const float = (n, v) => {
  const b = new Uint8Array(4)
  new DataView(b.buffer).setFloat32(0, v, true)
  return [...varint(n * 8 + 5), ...b]
}
const speed = (values, id = 75650) => message(6, [...scalar(1, id), ...values])
const identity = (weapon, awaken, summon) => [...scalar(18, weapon), ...scalar(25, awaken), ...scalar(20, summon)]

const carry = (id, level, slot = 2) => message(5, [
  ...scalar(1, id), ...scalar(2, level), ...scalar(3, slot),
])
const cd = speed(float(2, .1), 75750)
function make({ j = 0, mode = 8, version = 8, rank = 21,
  opening = identity(0, 0, 0), effect = cd, carries = carry(502614, 20), fields = [] } = {}) {
  return Uint8Array.from([
    ...scalar(1, 1234567890123456789n), ...scalar(2, mode), ...scalar(20, version),
    ...message(6, message(1, [])), ...message(6, message(1, [])),
    ...Array.from({ length: 10 }, (_, k) => message(8, [
      ...scalar(1, k === j ? 50026 : 50001 + k), ...scalar(3, k + 1), ...scalar(16, 1),
      ...scalar(7, 100000 + k), ...scalar(9, 90000 + k),
      ...(k === j ? [...opening, ...scalar(10, rank), ...carries, ...effect, ...fields] : []),
    ])).flat(),
  ])
}
const decode = b => read(b, { openingWire: true })
test('binds original base Flame Barrier ranks and legal skill levels on both sides', () => {
  for (const [star, level] of [1, 1, 5, 10, 20].entries()) {
    for (const j of [0, 9]) {
      const side = Math.floor(j / 5), slot = j % 5 + 1
      const rank = star * 5 + 1, skillId = 502610 + star
      const r = decode(make({ j, rank, carries: carry(skillId, level) }))
      assert.deepEqual(proof(r, toPlayer(r, side), slot), {
        reportId: r.id, side, slot, heroId: 50026, weaponLevel: 0,
        rank, skillId, skillLevel: level, cooldownSpeed: Math.fround(.1),
      })
      const illegal = decode(make({ j, rank, carries: carry(skillId, level + 1) }))
      assert.equal(proof(illegal, toPlayer(illegal, side), slot), null)
    }
  }
})
test('rejects original mode, scope, incorrect ranks and absent or ambiguous wire fields', () => {
  for (const state of [{ mode: 24 }, { rank: 26 }, { rank: 20 }, { effect: [] },
    { effect: speed(float(2, .1), 75650) }, { effect: [...cd, ...cd] },
    { effect: speed(scalar(2, 0), 75750) }, { opening: identity(1, 0, 0) },
    { opening: [...scalar(20, 0), ...scalar(25, 0)] }, { opening: identity(0, 1, 0) },
    { opening: identity(0, 0, 1) }, { carries: carry(502614, 20, 1) },
    { carries: [...carry(502614, 20), ...carry(502615, 20)] }, { fields: scalar(10, 21) }]) {
    const r = decode(make(state))
    assert.equal(proof(r, toPlayer(r, 0), 1), null, JSON.stringify(state))
  }
  const ordinary = read(make()), original = decode(make())
  assert.equal(proof(ordinary, toPlayer(ordinary, 0), 1), null)
  const copied = structuredClone(original)
  assert.equal(proof(copied, toPlayer(copied, 0), 1), null)
  const changedMode = decode(make({ mode: 24 }))
  changedMode.type = 8
  assert.equal(proof(changedMode, toPlayer(changedMode, 0), 1), null)
})
test('does not trust coherent edits to the decoded actor and its derived lineup', () => {
  for (const j of [0, 9]) {
    const side = Math.floor(j / 5), slot = j % 5 + 1
    for (const mutate of [
      (hero, unit) => { hero.hp = unit.hp = 77 },
      (hero, unit) => { hero.effects[0].value = unit.effects[0].value = 0 },
      (hero) => { hero.gear.push({ equipId: 1, equipLv: 1, promote: 0 }) },
      (hero, unit) => { hero.skills[0].skillLv = unit.skills[0].skillLv = 19 },
    ]) {
      const r = decode(make({ j }))
      const hero = r.sides[side].heroes[slot - 1], unit = r.units.find(u => u.index === j + 1)
      mutate(hero, unit)
      assert.equal(proof(r, toPlayer(r, side), slot), null)
    }
  }
})
