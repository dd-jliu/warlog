import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import test from 'node:test'
import { compareV41OpenedAdmissions } from '../scripts/compare-v41-opened-admissions.mjs'
import { openedLuciusAirOnlyScopes } from '../src/sim41-lucius-aircraft-scope.js'
import { openedMurphyBarrierScopes } from '../src/sim41-opened-report.js'

// Authored parser-shaped roster: exercise only the two admission contracts.
const reportId = 'synthetic-opened-roster-edit'
const ids = [[50013, 50006, 50026, 50021, 50014], [50016, 50006, 50022, 50021, 50020]]
const murphy = [{ weapon: 15, level: 35 }, { weapon: 30, level: 40 }]

function fixture() {
  const opening = ids.map((heroes, side) => heroes.map((id, i) => ({
    id, unitIndex: side * 5 + i + 1, star: 26, hp: 100_000 + i,
    weapon: id === 50006 ? murphy[side].weapon : id === 50021 ? 30 : 0,
    skills: id === 50006 ? [{ skillId: 500655, skillLv: murphy[side].level, slot: 2 }]
      : id === 50021 ? [{ skillId: 502165, skillLv: 40, slot: 2 }] : [],
    effects: [{ effectId: 50015, value: 1000 + i }],
    gear: [{ equipId: 20101, equipLv: 17, promote: 0 }]
  })))
  const report = {
    id: reportId, type: 8, version: 8,
    sides: opening.map(heroes => ({ npc: false, monster: 0, heroes })),
    units: opening.flat().map(h => ({
      index: h.unitIndex, heroId: h.id, unitType: 1, summonId: 0,
      rankLv: h.star, hp: h.hp, weapon: h.weapon,
      skills: structuredClone(h.skills), effects: structuredClone(h.effects)
    }))
  }
  for (const field of ['actions', 'fightResult']) {
    Object.defineProperty(report, field, { get() { throw Error('Not opening-roster evidence') } })
  }
  const pair = opening.map((heroes, side) => ({ reportId, side, heroes: structuredClone(heroes) }))
  return { pair, report, opened: [report, report] }
}

const admitted = (pair, opened) => ({
  murphy: openedMurphyBarrierScopes(pair, opened),
  lucius: openedLuciusAirOnlyScopes(pair, opened)
})
const baseline = {
  murphy: murphy.map(({ weapon, level }, side) => ({
    side, slot: 2, heroId: 50006, mode: 8, version: 8, skillId: 500655,
    skillLevel: level, carrySlot: 2, weaponLevel: weapon
  })),
  lucius: ids.map((originals, side) => ({ side, slot: 4, skillId: 502165, weapon: 30, originals }))
}
const forSide = (rows, side) => rows.filter(row => row.side === side)
const MURPHY = 'murphy-barrier-window'
const LUCIUS = 'lucius-aircraft-recipient'
const MARSHALL = 'marshall-rapid-start'
const arm = (sides, openedReports, marshallOpenedReports) => ({ sides, openedReports, marshallOpenedReports })
const flags = (side, murphy, lucius, marshall, unevaluated = {}) =>
  ({ side, admitted: { [MURPHY]: murphy, [LUCIUS]: lucius, [MARSHALL]: marshall }, unevaluated })
const changed = (side, rule, beforeAdmitted = true, afterAdmitted = false) => ({
  side, rule, beforeAdmitted, afterAdmitted,
  kind: beforeAdmitted === null || afterAdmitted === null ? 'evaluation-availability'
    : beforeAdmitted === afterAdmitted ? 'admitted-scope' : 'admission-flag'
})
const both = [flags(0, true, true, true), flags(1, true, true, true)]
const denied = [flags(0, false, false, false), flags(1, false, false, false)]
const nullSide = 'missing-side-report'
const missingContext = 'missing-report-context'
const unknown = (side, openingReason, marshallReason = missingContext) => flags(side, null, null, null,
  { [MURPHY]: openingReason, [LUCIUS]: openingReason, [MARSHALL]: marshallReason })

test('unchanged opened original admits both independent sides for both skills', () => {
  const { pair, opened } = fixture()
  assert.deepEqual(admitted(pair, opened), baseline)
  const before = arm(pair, opened, opened)
  assert.deepEqual(compareV41OpenedAdmissions(before, arm(structuredClone(pair), opened, opened)), {
    status: 'same-checked-admissions', before: both, after: both, changes: []
  })
})

test('a teammate gear edit drops Murphy and Marshall on that side, not Lucius', () => {
  const { pair, report, opened } = fixture()
  const before = arm(structuredClone(pair), opened, opened)
  pair[0].heroes[2].gear[0].equipLv++
  assert.equal(report.sides[0].heroes[2].gear[0].equipLv, 17)
  assert.deepEqual(admitted(pair, opened), {
    murphy: forSide(baseline.murphy, 1),
    lucius: baseline.lucius
  })
  assert.deepEqual(compareV41OpenedAdmissions(before, arm(pair, opened, opened)), {
    status: 'refused-admission-change', before: both,
    after: [flags(0, false, true, false), both[1]],
    changes: [changed(0, MURPHY), changed(0, MARSHALL)]
  })
})

test('swapping non-owners changes all checked admissions only on the edited side', () => {
  const { pair, opened } = fixture()
  const before = arm(structuredClone(pair), opened, opened)
  const team = pair[1].heroes
  ;[team[0], team[2]] = [team[2], team[0]]
  assert.equal(team[1].id, 50006)
  assert.equal(team[3].id, 50021)
  assert.deepEqual(admitted(pair, opened), {
    murphy: forSide(baseline.murphy, 0),
    lucius: forSide(baseline.lucius, 0)
  })
  assert.deepEqual(compareV41OpenedAdmissions(before, arm(pair, opened, opened)), {
    status: 'refused-admission-change', before: both, after: [both[0], denied[1]],
    changes: [changed(1, MURPHY), changed(1, LUCIUS), changed(1, MARSHALL)]
  })
})

test('a saved report ID is not a substitute for an opened original on that side', () => {
  const { pair, report } = fixture()
  assert.deepEqual(admitted(pair), { murphy: [], lucius: [] })
  assert.deepEqual(admitted(pair, [null, null]), { murphy: [], lucius: [] })
  const before = arm(pair, [null, null])
  const absent = [unknown(0, nullSide), unknown(1, nullSide)]
  assert.deepEqual(compareV41OpenedAdmissions(before, arm(pair)), {
    status: 'incomplete-admission-context', before: absent,
    after: [unknown(0, missingContext), unknown(1, missingContext)], changes: []
  })
  // Even an opened Murphy/Lucius report may not bootstrap Marshall's gate.
  assert.deepEqual(compareV41OpenedAdmissions(before, arm(pair, [report, null])), {
    status: 'refused-admission-change', before: absent,
    after: [flags(0, true, true, null, { [MARSHALL]: missingContext }), absent[1]],
    changes: [changed(0, MURPHY, null, true), changed(0, LUCIUS, null, true)]
  })
  assert.deepEqual(admitted(pair, [report, null]), {
    murphy: forSide(baseline.murphy, 0),
    lucius: forSide(baseline.lucius, 0)
  })
})

test('mixed exact scope rows are refused even when all admission booleans stay true', () => {
  const { pair, opened } = fixture()
  assert.deepEqual(compareV41OpenedAdmissions(arm(pair, opened, opened), arm([...pair].reverse(), opened, opened)), {
    status: 'refused-admission-change', before: both, after: both,
    changes: [0, 1].flatMap(side => [MURPHY, LUCIUS].map(rule => changed(side, rule, true, true)))
  })
})

test('a malformed arm or one-sided report array is not silently compared as two empty masks', () => {
  const { pair, opened } = fixture()
  const valid = arm(pair, opened, opened)
  assert.throws(() => compareV41OpenedAdmissions(valid, arm([pair[0]])), /two five-hero working sides/)
  assert.throws(() => compareV41OpenedAdmissions(valid, arm(pair, [opened[0]])), /two-side opened-report array/)
  assert.throws(() => compareV41OpenedAdmissions(valid, arm(pair, opened, [opened[0]])), /two-side opened-report array/)
})

const entry = fileURLToPath(new URL('../scripts/compare-v41-opened-admissions.mjs', import.meta.url))
const jsonPair = (before, after) => JSON.stringify({
  schema: 'warlog.v41.authored-admission-pair/v1', before, after
})
function processResult(args, input = '') {
  const proc = spawnSync(process.execPath, [entry, ...args], { input, encoding: 'utf8', timeout: 5000 })
  assert.ifError(proc.error)
  assert.equal(proc.signal, null)
  assert.equal(proc.stderr, '')
  return proc
}
function runCLI(input, args = ['--stdin']) {
  const proc = processResult(args, input)
  return [proc.status, JSON.parse(proc.stdout)]
}

test('standalone help shows explicit stdin, and an implicit invocation cannot quietly pass', () => {
  const help = processResult(['--help'])
  assert.equal(help.status, 0)
  assert.match(help.stdout, /--stdin < authored-pair\.json/)
  assert.deepEqual(runCLI('', []), [2, {
    status: 'invalid-input', error: 'Use --stdin with an explicit authored JSON pair, or see --help.'
  }])
})

test('standalone stdin rejects empty, malformed and path-like input without printing the input', () => {
  const { pair } = fixture()
  assert.deepEqual(runCLI(' \n'), [2, {
    status: 'invalid-input', error: 'Expected nonempty authored JSON on stdin.'
  }])
  for (const [input, error] of [
    ['NOT_AUTHORED', /Invalid JSON/],
    [JSON.stringify({ before: {}, after: {} }), /Expected \{schema:/],
    [jsonPair(arm(pair), arm(pair, ['data.bin', null])), /opened-report array/],
    [jsonPair(arm(pair), { ...arm(pair), file: 'data.bin' }), /only optional openedReports/]
  ]) {
    const [exit, output] = runCLI(input)
    assert.equal(exit, 2)
    assert.equal(output.status, 'invalid-input')
    assert.match(output.error, error)
    assert.ok(!JSON.stringify(output).includes('data.bin'))
  }
})

test('standalone prints both fully evaluated unchanged arms as one JSON result', () => {
  const { pair, opened } = fixture()
  const a = arm(pair, opened, opened)
  assert.deepEqual(runCLI(jsonPair(a, a)), [0, {
    status: 'same-checked-admissions', before: both, after: both, changes: []
  }])
})

test('standalone refuses a known gear-dependent admission change with a different exit status', () => {
  const { pair, opened } = fixture()
  const edited = structuredClone(pair)
  edited[0].heroes[2].gear[0].equipLv++
  assert.deepEqual(runCLI(jsonPair(arm(pair, opened, opened), arm(edited, opened, opened))), [3, {
    status: 'refused-admission-change', before: both,
    after: [flags(0, false, true, false), both[1]],
    changes: [changed(0, MURPHY), changed(0, MARSHALL)]
  }])
})

test('standalone distinguishes provided-but-denied, null-side and omitted contexts', () => {
  const { pair, report } = fixture()
  const wrongMode = { ...report, type: 24 }
  const a = arm(pair, [wrongMode, null])
  const b = arm(pair, [wrongMode, null], null)
  const expected = [
    flags(0, false, false, null, { [MARSHALL]: missingContext }),
    unknown(1, nullSide)
  ]
  assert.deepEqual(runCLI(jsonPair(a, b)), [4, {
    status: 'incomplete-admission-context', before: expected, after: expected, changes: []
  }])
})
