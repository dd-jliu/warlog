import test from 'node:test'
import assert from 'node:assert/strict'
import { read } from '../src/read.js'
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
const bytes = actor => Uint8Array.from([
  ...scalar(1, 1234567890123456789n), ...scalar(2, 8), ...scalar(20, 8),
  ...message(6, message(1, [])), ...message(6, message(1, [])),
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
