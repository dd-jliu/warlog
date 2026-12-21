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
const speed = (values, id = 75650) => message(6, [...scalar(1, id), ...values])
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


test('original tactic speed and attack speed are independent, typed and never persisted', () => {
  const opening = [ ...identity(9, 0, 0), ...speed(float(2, 0)), ...speed(float(2, .1), 75750) ]
  const packet = bytes(opening), original = decode(packet), ordinary = read(packet)
  assert.deepEqual(original, ordinary)
  assert.equal(JSON.stringify(original), JSON.stringify(ordinary))
  const receipt = originalOpeningWire(original, lookup)
  assert.deepEqual(receipt.attackSpeed, { status: 'present', value: 0 })
  assert.deepEqual(receipt.tacticSpeed, { status: 'present', value: Math.fround(.1) })
  assert.equal(Object.isFrozen(receipt.tacticSpeed), true)
  assert.equal(receipt.completeEffects, false)
  const { saved, restored } = pipeline(packet)
  for (const detached of [ordinary, structuredClone(original), toPlayer(original, 0), saved[0], restored[0]]) {
    assert.equal(originalOpeningWire(detached, lookup), null)
  }
  assert.deepEqual(evidence(bytes(speed(float(2, .1)))).tacticSpeed, { status: 'unobserved' })
  assert.deepEqual(evidence(bytes(speed(float(2, .1), 75750))).attackSpeed, { status: 'unobserved' })
})

test('the original tactic speed preserves invalid and ambiguous field states without supplying a default', () => {
  const tactic = values => speed(values, 75750)
  for (const [parts, expect] of [
    [[], { status: 'unobserved' }],
    [tactic([]), { status: 'absent' }],
    [tactic(float(2, 0)), { status: 'present', value: 0 }],
    [tactic(scalar(2, 0)), { status: 'malformed' }],
    [tactic(float(2, Infinity)), { status: 'malformed' }],
    [tactic([...float(2, 0), ...float(2, .1)]), { status: 'duplicate' }],
    [[...tactic(float(2, 0)), ...tactic(float(2, .1))], { status: 'duplicate' }],
    [message(6, [...scalar(1, 75650), ...scalar(1, 75750), ...float(2, .1)]), { status: 'indeterminate' }]
  ]) assert.deepEqual(evidence(bytes(parts)).tacticSpeed, expect)
  const unresolvedTactic = evidence(bytes([...speed(float(2, .2)), ...tactic(scalar(2, 0))]))
  assert.deepEqual(unresolvedTactic.attackSpeed, { status: 'present', value: Math.fround(.2) })
  assert.deepEqual(unresolvedTactic.tacticSpeed, { status: 'malformed' })
})

test('typed Tesla tactic evidence binds original rank, carry, stage and unchanged selected owner', async () => {
  const { openedTeslaTacticEvidence } = await import('../src/sim41-tesla-opening-evidence.js')
  const tactic = (lv = 33, slot = 2, trailing = []) => message(5,
    [...scalar(1, 501615), ...scalar(2, lv), ...scalar(3, slot), ...trailing])
  const make = ({ level = 33, stage = 9, rank = 26, skills, fields = [], mode = 8, j = 0 } = {}) => Uint8Array.from([
    ...scalar(1, 1234567890123456789n), ...scalar(2, mode), ...scalar(20, 8),
    ...message(6, message(1, [])), ...message(6, message(1, [])),
    ...Array.from({ length: 10 }, (_, k) => message(8, [
      ...scalar(1, k === j ? 50016 : 50001 + k), ...scalar(3, k + 1), ...scalar(16, 1),
      ...scalar(7, 100000 + k), ...scalar(9, 90000 + k),
      ...(k === j ? [...identity(stage, 0, 0), ...scalar(10, rank),
        ...(skills ?? tactic(level)), ...speed(float(2, .1), 75750), ...fields] : []),
    ])).flat(),
  ])
  const positive = decode(make()), player = toPlayer(positive, 0)
  assert.deepEqual(openedTeslaTacticEvidence(positive, player, 1),
    { reportId: positive.id, side: 0, slot: 1, heroId: 50016, weaponLevel: 9, rank: 26,
      skillId: 501615, skillLevel: 33, cooldownSpeed: Math.fround(.1) })
  const rear = decode(make({ j: 9 }))
  assert.equal(openedTeslaTacticEvidence(rear, toPlayer(rear, 1), 5)?.skillId, 501615)
  for (const changes of [{ level: 34 }, { stage: 10 }, { stage: 0 }, { rank: 25 }, { mode: 24 },
    { skills: [] }, { skills: tactic(33, 1) }, { skills: tactic(33, 2, scalar(3, 2)) },
    { skills: [...tactic(), ...tactic()] }, { fields: scalar(10, 26) }]) {
    const report = decode(make(changes))
    assert.equal(openedTeslaTacticEvidence(report, toPlayer(report, 0), 1), null, JSON.stringify(changes))
  }
  // Construct the selected player from the coherently edited parsed objects.
  // Some parser paths alias the unit and side effect arrays.
  for (const j of [0, 9]) {
    const side = Math.floor(j / 5), slot = j % 5 + 1
    for (const change of [
      (hero, unit) => { hero.effects[0].value = 0; unit.effects[0].value = 0 },
      (hero, unit) => { hero.hp = 777; unit.hp = 777 },
      hero => { hero.gear.push({ equipId: 1, equipLv: 1, promote: 0 }) },
      (_hero, unit) => { unit.awakenLv = 1 },
      (_hero, unit) => { unit.summonId = 1 },
      () => {},
      () => {},
    ].entries()) {
      const [edit, mutate] = change
      const changed = decode(make({ j })), hero = changed.sides[side].heroes[slot - 1]
      const unit = changed.units.find(u => u.index === j + 1)
      const lookup = { reportId: changed.id, side, slot, heroId: 50016 }
      const original = originalOpeningWire(changed, lookup)
      assert.ok(Object.isFrozen(original.projection) && Object.isFrozen(original.projection.gear))
      assert.ok(Object.isFrozen(original.projection.effects) && Object.isFrozen(original.projection.effects[0]))
      mutate(hero, unit)
      const selected = toPlayer(changed, side)
      if (edit === 5) selected.heroes[slot - 1].awakenLv = 1
      if (edit === 6) selected.heroes[slot - 1].summonId = 1
      assert.equal(openedTeslaTacticEvidence(changed, selected, slot), null, `side ${side}, edit ${edit}`)
      assert.equal(original.projection.effects[0].value, Math.fround(.1))
    }
  }
  assert.equal(openedTeslaTacticEvidence(structuredClone(positive), player, 1), null)
  for (const edit of [
    p => p.reportId = '9999999999999999999',
    p => p.side = 1,
    p => p.heroes.reverse(),
    p => p.heroes[0].unitIndex = 5,
    p => p.heroes[0].star = 25,
    p => p.heroes[0].weapon = 8,
    p => p.heroes[0].hp++,
    p => p.heroes[0].effects[0].value = 0,
    p => p.heroes[0].gear.push({ equipId: 1, equipLv: 1 }),
    p => p.heroes[0].skills[0].skillLv = 32,
    p => { delete p.heroes[0].skills[0] },
    p => p.heroes[1] = structuredClone(p.heroes[0])
  ]) {
    const changed = structuredClone(player)
    edit(changed)
    assert.equal(openedTeslaTacticEvidence(positive, changed, 1), null)
  }
})
