import test from 'node:test'
import assert from 'node:assert/strict'
import { builtinModel4, lineUp4 } from '../src/sim4.js'
import { simulate4 as nativeAlpha } from '../src/sim41-core.js'
import { kimberlyCandidateEnvelope } from '../scripts/audit-v41-kimberly-candidate-envelope.mjs'

const KIMBERLY = 50009, BARRAGE = 500955, EFFECT = 5009550
const SYNTHETIC_SHIELD = 90005001
const unit = (id, hp) => ({ id, hp, skills: [], effects: [{ effectId: 50015, value: 100 }] })
const address = (side, slot) => side + ':hero:' + slot
const model = {
  ...builtinModel4, cap: 1.3, buffs: 0, shields: 1, drone: 0, scale: 0, counter: 0, spread: 0, defScale: 0
}

function fixture({ reversed = false, breaking = false, ward = true } = {}) {
  const side = Number(reversed), enemy = 1 - side
  const caster = { ...unit(KIMBERLY, 250), weapon: 30,
    skills: [{ skillId: BARRAGE, skillLv: 40, slot: 2 }] }
  const a = { heroes: [unit(50006, 200), caster] }
  const b = { heroes: [unit(50007, 200), unit(50008, breaking ? 70 : 130), unit(50021, 250)] }
  const roster = b.heroes.map((h, i) => ({
    side: enemy, original: true, targetable: true, unitType: 1, slot: i + 1,
    instance: 'synthetic-instance-' + i, hp: h.hp, shield: 0
  }))
  const rockets = [
    { key: 'fx-packet-31', launchedAt: 153, arrivesAt: 421, target: address(enemy, 1), instance: roster[0].instance, gross: 30 },
    { key: 'fx-packet-22', launchedAt: 209, arrivesAt: 694, target: address(enemy, 2), instance: roster[1].instance, gross: 70 },
    { key: 'fx-packet-53', launchedAt: 373, arrivesAt: 1141, target: address(enemy, 2), instance: roster[1].instance, gross: 90 }
  ]
  return {
    basis: 'synthetic-fixture-only', pair: reversed ? [b, a] : [a, b], side,
    context: {
      mode: 8, caster: { side, unitType: 1, heroId: KIMBERLY, original: true, slot: 2, hp: caster.hp },
      release: { issueAt: 101, skillId: BARRAGE, effectId: EFFECT, weapon: 30, skillLevel: 40 },
      roster
    },
    declared: address(enemy, 1), rockets, ward: ward ? { at: 773, slot: 2, amount: 60 } : null
  }
}

/*
 * Test-only adapter into the existing native payout loop. Each explicitly
 * authored arrival gets a detached one-shot skill row. The real scheduler
 * still sees those rows as casts: this is not event/RNG parity, a launcher,
 * or a guessed selector. No production code is imported to call this adapter.
 */
function runFixture(f) {
  const hold = reason => ({ admitted: false, reason, trace: null })
  if (f.basis !== 'synthetic-fixture-only') return hold('not-an-authored-fixture')
  const envelope = kimberlyCandidateEnvelope(f.context)
  if (!envelope.admitted) return hold(envelope.reason)
  const { side, declared, context, rockets, ward } = f, enemy = 1 - side
  const { issueAt } = context.release
  const eligible = new Set(envelope.candidateAddresses.map(x => x.address))
  const originals = new Map(context.roster.map(u => [address(u.side, u.slot), u]))
  if (!eligible.has(declared) || new Set(rockets.map(r => r.key)).size !== rockets.length ||
      rockets.some(r => !eligible.has(r.target) || originals.get(r.target)?.instance !== r.instance))
    return hold('unresolved-or-reused-fixture-identity')
  if (!rockets.length || rockets.some(r => !Number.isSafeInteger(r.launchedAt) ||
      !Number.isSafeInteger(r.arrivesAt) || !Number.isFinite(r.gross) || r.gross <= 0))
    return hold('authored-clock-or-gross-missing')
  const times = rockets.map(r => r.arrivesAt)
  const firstArrival = Math.min(...times)
  if (rockets.some(r => !(issueAt < r.launchedAt && r.launchedAt < firstArrival && r.launchedAt < r.arrivesAt)) ||
      (ward && ward.at <= firstArrival)) return hold('independent-launch-prefix-unverified')
  const clock = [issueAt, ...times, ...(ward ? [ward.at] : [])]
  if (new Set(clock).size !== clock.length) return hold('unresolved-same-clock-order')

  const lines = f.pair.map(lineUp4), caster = lines[side][1]
  assert.equal(caster.skills.length, 1)
  const reference = caster.skills[0]
  assert.equal(reference.id, BARRAGE)
  const timed = (at, id = BARRAGE) => ({
    ...reference, id, at, every: Infinity, enemyCount: 0, ratio: 0, slots: {}, gorilla: 0, rule: null,
    state: { staticDealt: 1, countered: 0, taken: 1, dealt: 1 }, buffs: [], shield: null
  })
  // This trace sentinel is the single declaration only; no settlement at this clock.
  caster.skills = [timed(issueAt), ...rockets.map(r => ({
    ...timed(r.arrivesAt), ratio: r.gross / caster.attack,
    enemyCount: 1, slots: { [originals.get(r.target).slot]: 1 }
  }))]
  if (ward) lines[enemy][2].skills = [{
    ...timed(ward.at, SYNTHETIC_SHIELD),
    shield: { perAttack: null, perCast: ward.amount, every: 2000, slots: new Map([[ward.slot, 1]]) }
  }]
  const result = nativeAlpha(...f.pair, model, 1, { demoLineups: lines, trace: true })
  return { admitted: true, reason: null, trace: result.trace, declared, rockets }
}

const hits = (result, side) => result.trace.filter(x => x.skillId === BARRAGE && x.side === side)
const projected = rows => rows.map(e => [e.t, e.hits.map(h => [h.slot, h.damage, h.absorbed, h.hpAfter])])

test('authored declaration, independent packet identities and native payout are distinct, on either side', () => {
  for (const reversed of [false, true]) {
    const f = fixture({ reversed })
    const s = runFixture(f)
    assert.equal(s.admitted, true)
    assert.equal(s.declared, address(1 - f.side, 1))
    assert.deepEqual(s.rockets.map(x => x.key), ['fx-packet-31', 'fx-packet-22', 'fx-packet-53'])
    assert.deepEqual(projected(hits(s, f.side)), [
      [101, []], [421, [[1, 30, 0, 170]]], [694, [[2, 70, 0, 60]]], [1141, [[2, 90, 60, 30]]]
    ])
    const all = hits(s, f.side).flatMap(x => x.hits)
    assert.equal(all.reduce((sum, h) => sum + h.damage, 0), 190)
    assert.equal(all.reduce((sum, h) => sum + h.absorbed, 0), 60)
    assert.equal(s.trace.find(e => e.skillId === SYNTHETIC_SHIELD).t, 773)
  }
})

test('intervening shield changes payment rather than count, recipient, gross or arrival time', () => {
  const withWard = projected(hits(runFixture(fixture()), 0))
  const withoutWard = projected(hits(runFixture(fixture({ ward: false })), 0))
  assert.deepEqual(withWard.slice(0, -1), withoutWard.slice(0, -1))
  assert.deepEqual(withWard.at(-1), [1141, [[2, 90, 60, 30]]])
  assert.deepEqual(withoutWard.at(-1), [1141, [[2, 90, 0, 0]]])
  assert.equal(withoutWard.at(-1)[1][0][1] > withWard.at(-2)[1][0][3], true) // gross can exceed live HP
})

test('the dead original gets no second payout and is not replaced with the still-living declared target', () => {
  const f = fixture({ breaking: true })
  const s = runFixture(f)
  assert.deepEqual(projected(hits(s, 0)), [
    [101, []], [421, [[1, 30, 0, 170]]], [694, [[2, 70, 0, 0]]], [1141, []]
  ])
  assert.equal(hits(s, 0).at(-1).hp[1][0], 170)
})

test('duplicate packets, same-slot identity mismatch, stale launch, order tie and replay provenance cannot inject', () => {
  for (const [reason, mutate] of [
    ['unresolved-or-reused-fixture-identity', f => { f.rockets[2].key = f.rockets[1].key }],
    ['unresolved-or-reused-fixture-identity', f => { f.rockets[2].instance = 'same-slot-replacement' }],
    ['independent-launch-prefix-unverified', f => { f.rockets[2].launchedAt = 800 }],
    ['authored-clock-or-gross-missing', f => { delete f.rockets[2].gross }],
    ['unresolved-same-clock-order', f => { f.ward.at = f.rockets[2].arrivesAt }],
    ['unresolved-same-clock-order', f => { f.rockets[2].arrivesAt = f.rockets[1].arrivesAt }],
    ['not-an-authored-fixture', f => { f.basis = 'observed-p2' }],
    ['not-exact-ordinary-kimberly-barrage', f => { f.context.release.effectId = 5009540 }],
    ['unverified-carry-level-or-weapon-tier', f => { f.context.release.weapon = 9 }]
  ]) {
    const f = fixture(); mutate(f)
    assert.deepEqual(runFixture(f), { admitted: false, reason, trace: null })
  }
})
