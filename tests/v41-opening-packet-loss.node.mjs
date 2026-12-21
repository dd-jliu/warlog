import test from 'node:test'
import assert from 'node:assert/strict'
import { read } from '../src/read.js'
import { originalOpeningWire } from '../src/opening-wire.js'
import { toPlayer, parsePlayers, restoreSimulationInputs } from '../src/players.js'
import { openedClockCandidates } from '../src/sim41-opened-report.js'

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
const speed = values => message(6, [...scalar(1, 75650), ...values])
const identity = (weapon, awaken, summon) => [...scalar(18, weapon), ...scalar(25, awaken), ...scalar(20, summon)]
const bytes = (actor, { version = 8, type = 8, player = message(1, []), outer = [] } = {}) => Uint8Array.from([
  ...scalar(1, 1234567890123456789n), ...scalar(2, type), ...scalar(20, version),
  ...message(6, player), ...message(6, message(1, [])), ...outer,
  ...Array.from({ length: 10 }, (_, k) => message(8, [
    ...scalar(1, k === 0 ? 50013 : 50015 + k), ...scalar(3, k + 1),
    ...scalar(16, 1), ...scalar(7, 100000 + k), ...scalar(9, 90000 + k),
    ...message(5, [...scalar(1, k === 0 ? 501305 : 501500), ...scalar(2, 30)]),
    ...(k === 0 ? actor : []),
  ])).flat(),
])
function pipeline(packet) {
  const report = read(packet)
  assert.ok(report.sides.every(s => s.npc === false))
  const players = report.sides.map((_, side) => toPlayer(report, side))
  const saved = players.map(p => parsePlayers(JSON.stringify([p]), { snapshots: true })[0])
  const restored = saved.map(p => restoreSimulationInputs(p, report))
  return { report, players, saved, restored }
}

test('absent #18/#20/#25 and explicit zero collapse in normalized units and the saved/restored player', () => {
  const missing = bytes([])
  const explicit = bytes(identity(0, 0, 0))
  assert.notDeepEqual(missing, explicit)
  assert.deepEqual(pipeline(missing), pipeline(explicit))
})

test('conflicting duplicate actor fields become indistinguishable from their final occurrence', () => {
  const typed = bytes(identity(15, 0, 0))
  const duplicates = bytes([...identity(29, 1, 9), ...identity(15, 0, 0)])
  assert.notDeepEqual(duplicates, typed)
  assert.deepEqual(pipeline(duplicates), pipeline(typed))
})

test('nested effect #2 loses wire type and overwrite history, but omitted value stays missing', () => {
  const base = identity(15, 0, 0)
  const absent = pipeline(bytes([...base, ...speed([])]))
  const typed = pipeline(bytes([...base, ...speed(float(2, 0))]))
  const wrongWire = pipeline(bytes([...base, ...speed(scalar(2, 0))]))
  const conflict = pipeline(bytes([...base, ...speed([...float(2, .5), ...float(2, 0)])]))
  assert.equal(absent.saved[0].heroes[0].effects[0].value, undefined)
  assert.equal(typed.saved[0].heroes[0].effects[0].value, 0)
  assert.deepEqual(typed, wrongWire)
  assert.deepEqual(typed, conflict)
})

test('restoring the parsed original does not make the opening clock candidate verified', () => {
  const { report, restored } = pipeline(bytes([...identity(15, 0, 0), ...speed(float(2, 0))]))
  const scope = openedClockCandidates(restored, [report, report])
  const row = scope.find(r => r.side === 0 && r.hero === 'mcgregor')
  assert.equal(row?.evidence, 'opening-speed-assumption')
  assert.equal(openedClockCandidates(restored, [null, report]).some(r => r.side === 0), false)
  const swapped = structuredClone(restored)
  ;[swapped[0].heroes[0], swapped[0].heroes[1]] = [swapped[0].heroes[1], swapped[0].heroes[0]]
  assert.equal(openedClockCandidates(swapped, [report, report]).some(r => r.side === 0), false)
})

const lookup = { reportId: '1234567890123456789', side: 0, slot: 1, heroId: 50013 }
const decode = packet => read(packet, { openingWire: true })
const evidence = packet => originalOpeningWire(decode(packet), lookup)

test('opt-in evidence preserves explicit zero and missing fields without changing the report shape', () => {
  const absent = evidence(bytes([]))
  assert.deepEqual(absent.weapon, { status: 'absent' })
  assert.deepEqual(absent.summon, { status: 'absent' })
  assert.deepEqual(absent.awakening, { status: 'absent' })
  assert.deepEqual(absent.attackSpeed, { status: 'unobserved' })
  assert.equal(absent.completeEffects, false)
  const packet = bytes([...identity(15, 0, 0), ...speed(float(2, 0))])
  const parsed = decode(packet), ordinary = read(packet)
  assert.deepEqual(parsed, ordinary)
  const row = originalOpeningWire(parsed, lookup)
  assert.deepEqual(row.weapon, { status: 'present', value: 15 })
  for (const key of ['summon', 'awakening', 'attackSpeed']) {
    assert.deepEqual(row[key], { status: 'present', value: 0 })
    assert.equal(Object.isFrozen(row[key]), true)
  }
  assert.equal(Object.isFrozen(row), true)
  assert.equal(originalOpeningWire(ordinary, lookup), null)
})

test('duplicate, malformed, missing, and out-of-range fields never become original typed zero', () => {
  const packet = bytes([
    ...scalar(18, 30), ...scalar(18, 15), ...float(20, 0), ...scalar(25, 1n << 32n),
    ...speed(scalar(2, 0)),
  ])
  const row = evidence(packet)
  assert.deepEqual(row.weapon, { status: 'duplicate' })
  assert.deepEqual(row.summon, { status: 'malformed' })
  assert.deepEqual(row.awakening, { status: 'malformed' })
  assert.deepEqual(row.attackSpeed, { status: 'malformed' })
  assert.deepEqual(evidence(bytes(speed([]))).attackSpeed, { status: 'absent' })
  assert.deepEqual(evidence(bytes(speed(float(2, Infinity)))).attackSpeed, { status: 'malformed' })
  assert.deepEqual(evidence(bytes(speed([...float(2, .5), ...float(2, 0)]))).attackSpeed, { status: 'duplicate' })
  assert.deepEqual(evidence(bytes([...speed(float(2, .5)), ...speed(float(2, 0))])).attackSpeed, { status: 'duplicate' })
  assert.deepEqual(evidence(bytes(message(6, [...scalar(1, 123), ...scalar(1, 75650), ...float(2, 0)]))).attackSpeed,
    { status: 'indeterminate' })
})

test('only the exact live report, report ID, original side, slot, and hero can retrieve evidence', () => {
  const report = decode(bytes(identity(15, 0, 0)))
  assert.ok(originalOpeningWire(report, lookup))
  for (const changed of [{ reportId: '9999999999999999999' }, { side: 1 }, { slot: 2 }, { heroId: 50014 }]) {
    assert.equal(originalOpeningWire(report, { ...lookup, ...changed }), null)
  }
  const player = toPlayer(report, 0)
  const [saved] = parsePlayers(JSON.stringify([player]), { snapshots: true })
  for (const object of [structuredClone(report), player, saved, restoreSimulationInputs(saved, report), null]) {
    assert.equal(originalOpeningWire(object, lookup), null)
  }
  assert.equal(evidence(bytes([...scalar(1, 50013), ...identity(15, 0, 0)])), null)
  assert.equal(evidence(bytes(identity(15, 0, 0), { version: 7 })), null)
  assert.equal(evidence(bytes(identity(15, 0, 0), { type: 24 })), null)
  assert.equal(evidence(bytes(identity(15, 0, 0), { player: scalar(1, 1) })), null)
  assert.equal(evidence(bytes(identity(15, 0, 0), { outer: scalar(2, 8) })), null)
})
