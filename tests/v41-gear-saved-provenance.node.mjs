import test from 'node:test'
import assert from 'node:assert/strict'
import { schema } from '../src/schema.js'
import { read } from '../src/read.js'
import { parsePlayers, restoreSimulationInputs, toPlayer } from '../src/players.js'
import { swapGear } from '../src/gear.js'
import { lineUp4 } from '../src/sim4.js'

// Synthetic wire only. The numeric reason tokens have no assigned semantics.
const vint = value => {
  let n = BigInt(value)
  const out = []
  do {
    const next = Number(n & 127n)
    n >>= 7n
    out.push(next | (n ? 128 : 0))
  } while (n)
  return out
}
const i = (field, value) => [...vint(field * 8), ...vint(value)]
const msg = (field, bytes) => [...vint(field * 8 + 2), ...vint(bytes.length), ...bytes]
const f = (field, value) => {
  const b = new Uint8Array(4)
  new DataView(b.buffer).setFloat32(0, value, true)
  return [...vint(field * 8 + 5), ...b]
}
const equip = (id, level, promote) => msg(11, [
  ...i(1, id), ...(level == null ? [] : i(2, level)), ...(promote == null ? [] : i(3, promote))
])
const effect = (id, value, reasons = []) => msg(6, [
  ...i(1, id), ...f(2, value), ...reasons.flatMap(([n, code]) => msg(3, [...f(1, n), ...i(2, code)]))
])
const fixture = () => read(Uint8Array.from([
  ...i(1, 1234567890123456789n), ...i(2, 8), ...i(20, 8), ...msg(6, []), ...msg(6, []),
  ...Array.from({ length: 10 }, (_, k) => msg(8, [
    ...i(1, 50006 + k), ...i(3, k + 1), ...i(16, 1),
    ...i(7, 100000 + k), ...(k === 1 ? [] : i(9, 90000 + k)),
    ...Array.from({ length: 4 }, (_, n) => k === 0
      ? equip(510000 + 100 * (n + 1), 40, 25)
      : k === 1
        ? equip(210000 + 100 * (n + 1), 15, 0)
        : k === 2 && n <= 1
          ? equip(110000 + 100 * (n + 1), n === 0 ? 0 : null, n === 0 ? 0 : null)
          : []).flat(),
    ...effect(50015, 2000 + k, [[1000, 9876], [500, 9876]]),
    ...effect(50017, 100 + k), ...effect(50011, .25 + k / 32), ...effect(50012, 1.5),
    ...effect(76058, k === 0 ? .5 : 0), ...effect(76059, .25), ...effect(76057, .125),
    ...effect(50153, .125), ...effect(50154, .25), ...effect(50151, .125)
  ])).flat()
]))

test('wire and saved lineup preserve the original gear tuple, effect reasons, and omitted fields', () => {
  assert.deepEqual(Object.values(schema['.protobuf.HeroEquipInfoProto']).map(x => x[0]), ['equipId', 'equipLv', 'promote'])
  assert.deepEqual(Object.values(schema['.protobuf.BattleEffectReason']).map(x => x[0]), ['value', 'reason'])
  const report = fixture()
  const original = toPlayer(report, 0)
  const [saved] = parsePlayers(JSON.stringify({ players: [original] }))
  assert.deepEqual(saved.heroes[2].gear, [{ equipId: 110100, equipLv: 0, promote: 0 }, { equipId: 110200 }])
  assert.deepEqual(saved.heroes[0].effects[0], {
    effectId: 50015, value: 2000, reasons: [{ value: 1000, reason: 9876 }, { value: 500, reason: 9876 }]
  })
  assert.equal(saved.heroes[0].hp, 90000)
  assert.equal(saved.heroes[1].hp, 100001)
  assert.equal(Object.hasOwn(saved.heroes[1], 'maxHp'), false)
})

test('repair and compilation do not reattribute opening stats when exact same-slot gear is exchanged', () => {
  const report = fixture()
  const original = toPlayer(report, 0)
  const lineup = structuredClone(original)
  const effective = p => lineUp4(p).map(({ gearLevel, gearPromote, gearTier, ...fields }) => fields)
  const fitted = p => lineUp4(p).slice(0, 2).map(u => [u.gearLevel, u.gearPromote, u.gearTier])
  assert.deepEqual(fitted(original), [[160, 100, 4], [60, 0, 0]])
  for (const m of [0, 1, 2, 3]) assert.equal(swapGear(lineup.heroes, { k: 0, m }, { k: 1, m }), 'swapped')
  const restored = restoreSimulationInputs(lineup, report)
  assert.deepEqual(restored.heroes[0].gear, original.heroes[1].gear)
  assert.deepEqual(restored.heroes[0].effects, original.heroes[0].effects)
  assert.deepEqual(effective(restored), effective(original))
  assert.deepEqual(fitted(restored), [[60, 0, 0], [160, 100, 4]])
  for (const m of [0, 1, 2, 3]) assert.equal(swapGear(lineup.heroes, { k: 0, m }, { k: 1, m }), 'swapped')
  assert.deepEqual(lineup, original)
})
