// The delta table of the removal (dispel) switches: scripts/dispel-default-on-delta.mjs reports,
// per battle, how `wins`, `damage` and `seconds` move against the explicit-off path, and lists
// the existing tests that go red when both switches are forced on. `dispelInstances` is on by
// default since the owner's ruling of 2026-12-31, so the default row is the instances row. This
// file pins the table's shape and headline, and the TAP reader the forced-on run is reported
// through. It starts no child process and reads no corpus.
import test from 'node:test'
import assert from 'node:assert/strict'
import { BATTLES, MODES, deltaOf, deltaTable, parseTap } from '../scripts/dispel-default-on-delta.mjs'

test('the table covers every battle in every mode and reports direction and magnitude against the explicit-off path', () => {
  const table = deltaTable()
  assert.deepStrictEqual(MODES.map(([mode]) => mode), ['off', 'default', 'observation', 'instances'])
  assert.deepStrictEqual(table.map(row => row.name), Object.keys(BATTLES))
  for (const row of table) {
    assert.deepStrictEqual(Object.keys(row.results), MODES.map(([mode]) => mode), row.name)
    assert.deepStrictEqual(Object.keys(row.deltas), ['default', 'observation', 'instances'], row.name)
    // The explicit-off control counts nothing; the default performs the declared removals.
    assert.ok(!('removalObservation' in row.results.off), row.name)
    // The default row is the instances row, in the result and in the delta.
    assert.deepStrictEqual(row.results.default, row.results.instances, row.name)
    assert.deepStrictEqual(row.deltas.default, row.deltas.instances, row.name)
    // Observation on top of the default adds nothing.
    assert.deepStrictEqual(row.results.observation, row.results.default, row.name)
    assert.deepStrictEqual(row.deltas.observation.wins, [0, 0, 0], row.name)
    assert.equal(row.deltas.observation.seconds, 0, row.name)
    for (const mode of ['default', 'observation', 'instances']) {
      const d = row.deltas[mode]
      assert.equal(d.damage.length, 2, row.name)
      for (const side of d.damage) assert.equal(side.delta, side.now - side.was, row.name)
      assert.equal(d.cells.filter(c => c.side === 0 || c.side === 1).length, d.cells.length, row.name)
    }
  }
  // The only numbers that move against the explicit-off path are DVA's own damage, and only once
  // its stacks are consumed.
  const moved = table.filter(row => row.deltas.default.cells.length > 0)
  assert.deepStrictEqual(moved.map(row => row.name), ['dva', 'carlieDebuffWithDva'])
  for (const row of moved) {
    assert.deepStrictEqual(row.deltas.default.cells.map(c => [c.side, c.slot]), [[0, 1]], row.name)
    assert.ok(row.deltas.default.cells[0].percent > 0, row.name)
    assert.deepStrictEqual(row.deltas.default.wins, [0, 0, 0], row.name)
    assert.equal(row.deltas.default.seconds, 0, row.name)
  }
  // The two battles whose declared buffs are never carried count nothing in any mode.
  for (const name of ['plain', 'schuylerDebuffs']) {
    const row = table.find(r => r.name === name)
    assert.equal(row.tallies.off, null, name)
    assert.equal(row.tallies.default, null, name)
    assert.equal(row.tallies.instances, null, name)
  }
})

test('deltaOf reports a win, a duration and a per-hero damage change', () => {
  const base = { wins: [3, 0, 0], seconds: 20, damage: [[100, 50], [10, 0]] }
  const other = { wins: [2, 1, 0], seconds: 18.5, damage: [[80, 50], [25, 0]] }
  assert.deepStrictEqual(deltaOf(base, other), {
    wins: [-1, 1, 0],
    seconds: -1.5,
    damage: [{ was: 150, now: 130, delta: -20, percent: -20 / 1.5 }, { was: 10, now: 25, delta: 15, percent: 150 }],
    cells: [
      { side: 0, slot: 1, was: 100, now: 80, delta: -20, percent: -20 },
      { side: 1, slot: 1, was: 10, now: 25, delta: 15, percent: 150 }
    ]
  })
  assert.deepStrictEqual(deltaOf(base, base), { wins: [0, 0, 0], seconds: 0, damage: [{ was: 150, now: 150, delta: 0, percent: 0 }, { was: 10, now: 10, delta: 0, percent: 0 }], cells: [] })
})

test('the TAP reader keeps every failing test with its file, its error and what the error mentions', () => {
  const tap = [
    'TAP version 13',
    '# Subtest: alpha',
    'ok 1 - alpha',
    '# Subtest: beta',
    '    not ok 2 - beta',
    "      location: '/repo/tests/x.node.mjs:10:1'",
    "      failureType: 'testCodeFailure'",
    '      error: |-',
    '        Expected values to be strictly deep-equal:',
    '        + removalObservation: {',
    '        - damage: 1',
    '      ...',
    '      duration_ms: 1.5',
    '# Subtest: gamma',
    '    not ok 3 - gamma',
    "      location: '/repo/tests/y.node.mjs:3:1'",
    "      failureType: 'testCodeFailure'",
    '      error: "Cannot read properties of undefined (reading \'map\')"',
    '      stack: |-',
    '        file:///repo/tests/y.node.mjs:4:1',
    '# tests 3',
    '# pass 1',
    '# fail 2',
    '# skipped 0',
    ''
  ].join('\n')
  const parsed = parseTap(tap)
  assert.deepStrictEqual(parsed.counts, { tests: 3, pass: 1, fail: 2, skipped: 0 })
  assert.equal(parsed.failures.length, 2)
  assert.deepStrictEqual(parsed.failures[0], {
    name: 'beta',
    location: '/repo/tests/x.node.mjs:10:1',
    failureType: 'testCodeFailure',
    error: ['Expected values to be strictly deep-equal:', '+ removalObservation: {', '- damage: 1'],
    signals: ['shape', 'numeric']
  })
  assert.deepStrictEqual(parsed.failures[1], {
    name: 'gamma',
    location: '/repo/tests/y.node.mjs:3:1',
    failureType: 'testCodeFailure',
    error: ["Cannot read properties of undefined (reading 'map')"],
    signals: []
  })
})
