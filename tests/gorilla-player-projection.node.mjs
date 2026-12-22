import test from 'node:test'
import assert from 'node:assert/strict'
import 'fake-indexeddb/auto'
import { toPlayer, parsePlayers, savePlayers, loadPlayers } from '../src/players.js'
import { addSquads } from '../src/player-squads.js'
import { builtinModel4 } from '../src/sim4.js'
import { simulate4WithEngine } from '../src/sim41.js'

// Hand-built report-shaped inputs; no report, account, or database is accessed.
function example() {
  const stat = { damage: 9001, injured: 781, critNum: 2, skillDamageMap: { 800004: 9001 },
    skillInjuredMap: { 501755: 781 } }
  const gorilla = { id: 1000000, name: 'Synthetic Gorilla', hp: 30000, maxHp: 40000,
    level: 20, rankLv: 2, power: 5000, train: [], effects: [{ effectId: 52012, value: 10000 }],
    skills: [{ skillId: 800004, skillLv: 25, slot: 2 }], damage: stat.damage, stat }
  const sides = ['A', 'B'].map((name, i) => ({ name, server: 1, power: 1000000, gorilla: i ? null : gorilla,
    heroes: [50017, 50006, 50007, 50008, 50009].map((id, slot) => ({ id, name: 'H' + id,
      hp: 100000, soldiers: 100, gear: [], effects: [{ effectId: 50015, value: 12000 }],
      skills: slot === 0 ? [{ skillId: 501755, skillLv: 15, slot: 1 }] : [] })) }))
  return { id: '1111111111111111111', sides, units: [{ index: 13, unitType: 4, soldiers: 80, stat }] }
}

test('projection drops Gorilla settlement without changing the report or opening inputs', () => {
  const report = example(), before = structuredClone(report)
  const { damage, stat, ...opening } = report.sides[0].gorilla
  const projected = toPlayer(report, 0).gorilla
  assert.deepEqual(projected, { ...opening, soldiers: 80 })
  assert.notStrictEqual(projected.skills, report.sides[0].gorilla.skills)
  assert.deepEqual(report, before)
  assert.equal(toPlayer(report, 1).gorilla, null)
})

test('new snapshots omit settlement in export, local storage and the outgoing sync request', async t => {
  const report = example()
  const fresh = toPlayer(report, 0)
  const [imported] = parsePlayers(JSON.stringify({ players: [fresh] }), { snapshots: true })
  assert.ok(!Object.hasOwn(imported.gorilla, 'stat'))
  assert.ok(!Object.hasOwn(imported.gorilla, 'damage'))
  assert.deepEqual(imported.gorilla, fresh.gorilla)
  assert.equal(await savePlayers([imported]), true)
  const [cached] = await loadPlayers()
  assert.deepEqual(cached.gorilla, imported.gorilla)
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 201 }))
  assert.equal(await addSquads({ SUPABASE_URL: 'https://example.invalid', SUPABASE_SERVICE_KEY: 'test' }, [cached]), 1)
  assert.equal(fetch.mock.callCount(), 1)
  const [, request] = fetch.mock.calls[0].arguments
  assert.equal(request.method, 'POST')
  const rows = JSON.parse(request.body)
  assert.equal(rows.length, 1)
  assert.deepEqual(rows[0].payload.gorilla, imported.gorilla)
})

for (const engineVersion of ['v4', 'v4.1']) {
  test(engineVersion + ': legacy and fresh Gorilla snapshots replay identically, including a nonempty trace', () => {
    const report = example()
    const fresh = toPlayer(report, 0), opponent = toPlayer(report, 1)
    // The old projection already omitted top-level damage, but kept the entire stat object.
    const old = structuredClone(fresh)
    old.gorilla.stat = structuredClone(report.sides[0].gorilla.stat)
    const [legacy] = parsePlayers(JSON.stringify([old]), { snapshots: true })
    assert.deepEqual(legacy.gorilla.stat, old.gorilla.stat)
    const run = side => simulate4WithEngine(side, opponent, { ...builtinModel4, cap: 8, seed: 345 }, 3,
      { engineVersion, trace: true, taken: true, support: true })
    const result = run(fresh)
    assert.equal(result.runs, 3)
    assert.equal(result.engineExperiment?.effective ?? 'v4', engineVersion)
    assert.ok(result.trace.some(event => event.skillId === 501755))
    assert.deepEqual(result, run(legacy))
  })
}
