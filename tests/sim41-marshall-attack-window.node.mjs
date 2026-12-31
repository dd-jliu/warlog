import assert from 'node:assert/strict'
import test from 'node:test'
import { builtinModel4, lineUp4 } from '../src/sim4.js'
import { simulate4 as nativeAlpha } from '../src/sim41-core.js'
import { simulate4AsyncWithEngine, simulate4WithEngine } from '../src/sim41.js'
import { openedMarshallAttackWindows } from '../src/sim41-marshall-attack-window.js'
import { marshallRapidStartSides } from '../src/v41-marshall-rapid-start.js'

const MARSHALL = 50008, KIMBERLY = 50009, FIRST = 25350, EXPIRY = FIRST + 3000
const hp = 5e8
const sk = (skillId, skillLv, slot) => ({ skillId, skillLv, slot })
const hero = (id, attack = 100000, skills = [], weapon = 0) => ({
  id, hp, weapon, skills, soldiers: 500, gear: [],
  effects: [{ effectId: 50015, value: attack }]
})
const model = { ...builtinModel4, cap: 31, spread: 0, scale: 0, shields: 0, counter: 0 }
const alpha = { engineVersion: 'v4.1', trace: true, taken: true, troops: true, bucketMs: 2000 }

function fixture() {
  const sides = [
    { reportId: 'authored-marshall-attack', side: 0, heroes: [
      hero(50007), hero(KIMBERLY, 145000, [sk(500945, 40, 1)], 30),
      hero(MARSHALL, 100000, [sk(500855, 40, 2), sk(500861, 1, 7), sk(500862, 1, 6)], 30),
      hero(50006), hero(50021)
    ] },
    { reportId: 'authored-marshall-attack', side: 1, heroes: [50019, 50013, 50018, 50020, 50027].map(id => hero(id)) }
  ]
  return sides
}
function original(sides, override = {}) {
  const indexed = sides.map((side, j) => side.heroes.map((h, i) => ({ ...h, unitIndex: j * 5 + i + 1 })))
  const report = {
    id: 'authored-marshall-attack', version: 8, type: 8,
    sides: indexed.map(heroes => ({ npc: false, monster: 0, heroes })),
    units: indexed.flat().map(h => ({ ...h, index: h.unitIndex, heroId: h.id, unitType: 1, summonId: 0 })),
    ...override
  }
  for (const key of ['actions', 'fightResult', 'winner']) {
    Object.defineProperty(report, key, { get() { throw Error('Forbidden replay access: ' + key) } })
  }
  return report
}
const marshallReportOpts = (sides, report = original(sides)) => ({ ...alpha, marshallOpenedReports: [report, null] })
const kimHits = r => r.trace.filter(e => e.heroId === KIMBERLY)
const cast = r => r.trace.filter(e => e.heroId === MARSHALL).map(e => [e.t, e.skillId, e.hits])
const count = r => r.engineRules?.marshallAttackWindowsShortened ?? 0

const ready = (sides, report = original(sides), lineups = sides.map(lineUp4)) => {
  const sources = [report, null]
  return openedMarshallAttackWindows(sides, sources, lineups, marshallRapidStartSides(sides, sources, lineups))
}
const hitsAt = r => kimHits(r).map(e => [e.t, e.hits[0].slot, e.hits[0].crit, e.hits[0].damage])

test('the exact EW30 Lv1 original and unique nonself highest start ATK admit a scope', () => {
  const sides = fixture(), [scope] = ready(sides)
  assert.deepEqual(scope, { casterSlot: 3, recipientSlot: 2, recipientId: KIMBERLY })
  const lineups = sides.map(lineUp4)
  const child = lineups[0][2].skills.find(s => s.id === 500862)
  assert.deepEqual([child.at, child.every, child.ratio], [FIRST, 90000, 0])
  assert.deepEqual(child.buffs.map(b => [b.id, b.every, [...b.effects]]), [
    [500832, 3000, [[75151, 0.1]]], [5008320, 3000, [[50011, 0.1]]]
  ])
})

test('the public Alpha corrects the drawn attack expiry only; V4 and dispatch are unchanged', async () => {
  const sides = fixture(), m = { ...model, seed: 3929 }
  const opts = marshallReportOpts(sides)
  const stock = simulate4WithEngine(...sides, m, 1, alpha)
  const result = simulate4WithEngine(...sides, m, 1, opts)
  assert.equal(count(result), 1)
  assert.deepEqual(cast(result), cast(stock))
  assert.deepEqual(cast(result).filter(c => c[1] === 500862), [[FIRST, 500862, []]])
  const a = hitsAt(stock), b = hitsAt(result)
  assert.deepEqual(a.map(h => h.slice(0, 3)), b.map(h => h.slice(0, 3)))
  assert.deepEqual(a.filter(h => h[0] < EXPIRY), b.filter(h => h[0] < EXPIRY))
  assert.ok(a.filter(h => h[0] >= EXPIRY).length > 0)
  // The fitted marker is the 3000 ms window itself, so the rule counts its windows without
  // changing a single hit.
  assert.deepEqual(a, b)
  assert.deepEqual(await simulate4AsyncWithEngine(...sides, m, 1, opts, { pause: async () => {} }), result)
  const mirrored = simulate4WithEngine(sides[1], sides[0], m, 1,
    { ...alpha, marshallOpenedReports: [null, original(sides)] })
  assert.equal(count(mirrored), 1)
  assert.deepEqual(simulate4WithEngine(...sides, m, 1, { ...opts, engineVersion: 'v4' }),
    simulate4WithEngine(...sides, m, 1, { ...alpha, engineVersion: 'v4' }))
})

test('fixed draws outside the nonself highest original and disabled buffs retain stock', () => {
  const sides = fixture(), report = original(sides)
  const opts = marshallReportOpts(sides, report)
  for (const m of [{ ...model, seed: 1397 }, { ...model, seed: 3929, buffs: 0 }]) {
    const before = simulate4WithEngine(...sides, m, 1, alpha)
    const result = simulate4WithEngine(...sides, m, 1, opts)
    assert.equal(count(result), 0)
    assert.deepEqual(result, before)
  }
  const m = { ...model, seed: 3929 }
  assert.deepEqual(simulate4WithEngine(...sides, m, 1, { ...alpha, marshallAttackWindows: ready(sides) }),
    simulate4WithEngine(...sides, m, 1, alpha))
})

test('missing and wrong provenance, stage, carries, highest recipient or source shape fail closed', () => {
  const sides = fixture()
  assert.deepEqual(ready(sides, original(sides, { type: 24 })), [null, null])
  assert.deepEqual(ready(sides, original(sides, { version: 7 })), [null, null])
  const report = original(sides)
  report.units[1].summonId = 12
  assert.deepEqual(ready(sides, report), [null, null])
  const drift = sides.map(lineUp4)
  drift[0][2].skills.find(s => s.id === 500862).buffs[0].every++
  assert.deepEqual(ready(sides, original(sides), drift), [null, null])

  for (const update of [
    p => { p[0].heroes[2].weapon = 29 },
    p => { p[0].heroes[2].skills[2].skillLv = 2 },
    p => { p[0].heroes[2].skills.push(sk(500862, 1, 8)) },
    p => { p[0].heroes[2].skills = p[0].heroes[2].skills.filter(s => s.skillId !== 500855) },
    p => { p[0].heroes[4].effects[0].value = 145000 },
    p => { p[0].heroes[2].effects[0].value = 150000 }
  ]) {
    const p = fixture()
    update(p)
    const m = { ...model, seed: 3929 }
    assert.deepEqual(ready(p), [null, null])
    assert.deepEqual(simulate4WithEngine(...p, m, 1, marshallReportOpts(p)),
      simulate4WithEngine(...p, m, 1, alpha))
  }
})

test('focused core consumes the same 75151 up to end minus one, not at expiry', () => {
  const times = [FIRST - 1, FIRST + 1, EXPIRY - 1, EXPIRY, EXPIRY + 1]
  function run(seed, enabled, depleted = false) {
    const sides = fixture(), readyLineups = sides.map(lineUp4)
    const scopes = ready(sides, original(sides), readyLineups)
    const [normal] = readyLineups[0][1].skills
    let critReads = 0
    class CritWitness extends Map {
      [Symbol.iterator]() { critReads++; return super[Symbol.iterator]() }
    }
    const crit = readyLineups[0][2].skills.find(s => s.id === 500862).buffs.find(b => b.id === 5008320)
    crit.effects = new CritWitness(crit.effects)
    readyLineups[0][1].skills = times.map(at =>
      ({ ...normal, at, every: Infinity, rule: null, gorilla: 0, slots: { 1: 1 } }))
    // Fixture-only zeroing of the competing 75151, no change to dispatch.
    const team = readyLineups[0][2].skills.find(s => s.id === 500855)
    team.buffs = team.buffs.map(b => b.id === 500815 ? { ...b, effects: new Map([[75151, 0]]) } : b)
    if (depleted) {
      // The exact original was alive in the opening witness, but the
      // native delay leaves it deceased by the time the grant is drawn.
      readyLineups[1][0].skills = [{ ...normal, at: FIRST - 2, every: Infinity,
        ratio: 1e5, rule: null, gorilla: 0, slots: { 2: 1 },
        state: { dealt: 1, taken: 1, staticDealt: 1, countered: 0 } }]
    }
    const result = nativeAlpha(...sides, { ...model, seed }, 1,
      { ...alpha, demoLineups: readyLineups, marshallAttackWindows: enabled ? scopes : undefined })
    return { result, critReads }
  }
  for (const seed of [3929, 7451]) {
    const stock = run(seed, false), short = run(seed, true)
    assert.equal(count(short.result), 1)
    assert.deepEqual(cast(short.result), cast(stock.result))
    const a = hitsAt(stock.result), b = hitsAt(short.result)
    assert.deepEqual(a.map(h => h.slice(0, 3)), b.map(h => h.slice(0, 3)))
    assert.deepEqual(a.map(h => h[0]), times)
    const before = b[0][3], active = b[1][3]
    assert.ok(active > before)
    // The fitted attack marker is the 3000 ms window itself, so the stock and the scoped run
    // agree. At FIRST + 1 it is the only 75151 writer on the recipient. The fitted team marker
    // (8000 ms) granted at 16948 has expired by the 25422 regrant, so that regrant is a fresh
    // insertion after the attack marker and is the writer read last from then on: the hits
    // from EXPIRY - 1 on take the fixture's zeroed team value.
    assert.deepEqual(a.map(h => h[3]), [before, active, before, before, before])
    assert.deepEqual(b.map(h => h[3]), [before, active, before, before, before])
    assert.equal(short.critReads, 2)
    assert.equal(short.critReads, stock.critReads)
  }
  const dead = run(3929, true, true)
  assert.deepEqual(kimHits(dead.result), [])
  assert.deepEqual(dead, run(3929, false, true))
})
