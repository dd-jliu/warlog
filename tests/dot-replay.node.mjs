// WL-TASK-005 node gate for scripts/dot-replay.mjs.
// Run with: node tests/dot-replay.node.mjs <decoded-dir>
//   or DOT_REPLAY_DECODED_DIR=<decoded-dir> node tests/dot-replay.node.mjs
//
// Portability: the corpus is only read when DOT_REPLAY_DECODED_DIR (or argv[2])
// points at a directory of decoded JSON files. Two distinct cases:
//   - no dir provided (clean checkout) -> corpus tests SKIP (green), fixture tests run;
//   - a dir IS provided but cannot be loaded -> corpus tests FAIL (non-zero exit),
//     so a mistyped path is never silently treated as "no corpus".
// A failing assertion throws, which fails that test and the run.
// No local path is read at import time.
//
// NOTE: the full project gate (`scripts/test-node.mjs`) requires `npm run build`
// first (produces dist/server/index.js). This test file does not have that
// dependency and runs standalone.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import {
  resolveDecodedDir,
  loadReports,
  analyseReport,
  processCorpus,
} from '../scripts/dot-replay.mjs'

// Resolve the corpus through argv or the environment only; never a baked-in path.
const decodedDir = (process.argv[2] || process.env.DOT_REPLAY_DECODED_DIR || '').trim()
const corpusProvided = decodedDir.length > 0
const corpusExists = corpusProvided && existsSync(decodedDir)

const needCorpus = !corpusProvided
  ? 'no decoded-dir: pass one as argv[2] or set DOT_REPLAY_DECODED_DIR to run corpus assertions'
  : false
let loadError = null
if (corpusProvided && !corpusExists) {
  loadError = new Error(`DOT_REPLAY_DECODED_DIR is set to "${decodedDir}" but the directory does not exist`)
}

let _cachedResult = null
function getCorpusResult() {
  if (!_cachedResult) _cachedResult = processCorpus(decodedDir)
  return _cachedResult
}

function corpusTest(name, fn) {
  test(name, { skip: needCorpus }, () => {
    if (loadError) {
      assert.fail(`Corpus path provided but not readable: ${loadError.message}`)
    }
    return fn()
  })
}

// ── Fixture-only tests: always run (even with no corpus) ─────────────────────

test('resolveDecodedDir returns null for empty/missing input', () => {
  const saved = process.env.DOT_REPLAY_DECODED_DIR
  try {
    delete process.env.DOT_REPLAY_DECODED_DIR
    assert.equal(resolveDecodedDir(undefined), null)
    assert.equal(resolveDecodedDir(''), null)
    assert.equal(resolveDecodedDir('   '), null)
  } finally {
    if (saved !== undefined) process.env.DOT_REPLAY_DECODED_DIR = saved
  }
})

test('resolveDecodedDir returns the value when provided', () => {
  assert.equal(resolveDecodedDir('/some/path'), '/some/path')
})

test('loadReports throws when no dir is given and env is clear', () => {
  const saved = process.env.DOT_REPLAY_DECODED_DIR
  try {
    delete process.env.DOT_REPLAY_DECODED_DIR
    assert.throws(() => loadReports(), /no decoded-dir/)
  } finally {
    if (saved !== undefined) process.env.DOT_REPLAY_DECODED_DIR = saved
  }
})

// ── Fixture-only tests: rewritten decoded reports (never read the corpus) ────
//
// These pin behaviour the real corpus cannot exercise: every corpus detail has
// dotTimes === 1 and no corpus unit has hpAfter <= 0, so corpus-only assertions
// cannot tell a real field read from a hardcoded literal. Each test writes one
// decoded-report-shaped fixture into a fresh temp dir, runs the script on it,
// rewrites the copied file, and runs the script again.

function fixtureReport() {
  return {
    id: 'fixture-dot-report',
    units: [
      { index: 1, unitType: 1, hp: 10000, hpAfter: 9000, maxHp: 10000 },
      { index: 3, unitType: 1, hp: 10000, hpAfter: null, maxHp: 10000 },
      { index: 7, unitType: 1, hp: 10000, hpAfter: 8000, maxHp: 10000 },
      { index: 11, unitType: 2, hp: 5000, hpAfter: 5000, maxHp: 5000 },
      { index: 13, unitType: 4, hp: 5000, hpAfter: 5000, maxHp: 5000 }
    ],
    actions: [
      { id: 10, order: 1, time: 900, casterIndex: 7, phase: 3, skillId: 501640,
        targets: [{ index: 7, buffChanges: [{ buffId: 501640 }] }] },
      { id: 11, order: 2, time: 1000, casterIndex: 2, phase: 4, skillId: null,
        targets: [{ index: 7, damage: 1111, dotDamageDetail: [
          { buffId: 501640, damage: 505, startTime: 950, dotTimes: 1 },
          { buffId: 501640, damage: 606, startTime: 1000, dotTimes: 1 }
        ] }] },
      { id: 12, order: 3, time: 2000, casterIndex: 2, phase: 4, skillId: null,
        targets: [
          { index: 1, damage: 300, dotDamageDetail: [
            { buffId: 501520, damage: 300, startTime: 2000, dotTimes: 1 }
          ] },
          { index: 7, shieldChange: 200, shieldTotal: 500, dotDamageDetail: [
            { buffId: 501640, damage: 200, startTime: 2000, dotTimes: 1 }
          ] },
          { index: 3, damage: 100, dotDamageDetail: [
            { buffId: 501520, damage: 100, startTime: 2000, dotTimes: 1 }
          ] }
        ] }
    ]
  }
}

function withRewrittenFixture(rewrite) {
  const dir = mkdtempSync(join(tmpdir(), 'dot-replay-fixture-'))
  try {
    const file = join(dir, 'fixture.json')
    writeFileSync(file, JSON.stringify(fixtureReport()))
    const before = processCorpus(dir)
    const report = JSON.parse(readFileSync(file, 'utf8'))
    rewrite(report)
    writeFileSync(file, JSON.stringify(report))
    const after = processCorpus(dir)
    return { before, after }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

test('fixture: a detail with dotTimes !== 1 counts in dotTimesOther, not dotTimesOne', () => {
  const { before, after } = withRewrittenFixture(report => {
    const details = report.actions[1].targets[0].dotDamageDetail
    details[0].dotTimes = 2
    details[1].dotTimes = null
  })
  assert.equal(before.corpusSummary.totalDetails, 5)
  assert.equal(before.corpusSummary.dotTimesOne, 5)
  assert.equal(before.corpusSummary.dotTimesOther, 0)

  assert.equal(after.corpusSummary.totalDetails, 5, 'rewriting dotTimes must not change the detail count')
  assert.equal(after.corpusSummary.dotTimesOther, 2, 'dotTimes 2 and null must both land in dotTimesOther')
  assert.equal(after.corpusSummary.dotTimesOne, 3)

  // The classifier follows the data: R5a leaves confirmed and becomes a residual.
  assert.ok(!after.conclusions.confirmed.some(c => c.id === 'R5a'), 'R5a must not stay confirmed')
  assert.ok(after.conclusions.residuals.some(c => c.id === 'R5a'), 'R5a must become a residual')
})

test('fixture: a unit with hpAfter <= 0 makes deathTruncationCount > 0', () => {
  const { before, after } = withRewrittenFixture(report => {
    report.units.find(u => u.index === 7).hpAfter = 0
  })
  assert.equal(before.corpusSummary.deathTruncationCount, 0)
  assert.ok(before.corpusSummary.missingHpHitCount > 0,
    'hpAfter=null is a coverage gap, not a death')

  assert.ok(after.corpusSummary.deathTruncationCount > 0,
    'ticks on a unit with hpAfter <= 0 must be counted as death truncation')
  assert.equal(after.corpusSummary.deathTruncationCount, 2)
  assert.deepEqual(after.perReport[0].deadUnits, [7])
  for (const hit of after.edgeCases.deathTruncation) {
    assert.equal(hit.targetIndex, 7)
  }
})

test('fixture: R3 text prints the real strict-violation count, never "undefined"', () => {
  const { before, after } = withRewrittenFixture(report => {
    // One mixed entry with a sub-unit diff: 100 + 50.5 = 150.5 vs detailSum 151.
    report.actions.push({
      id: 13, order: 4, time: 3000, casterIndex: 2, phase: 4, skillId: null,
      targets: [{ index: 7, damage: 100, shieldChange: 50.5, shieldTotal: 500, dotDamageDetail: [
        { buffId: 501640, damage: 151, startTime: 3000, dotTimes: 1 }
      ] }]
    })
  })
  const r3Before = before.conclusions.confirmed.find(c => c.id === 'R3')
  const r3After = after.conclusions.confirmed.find(c => c.id === 'R3')
  assert.ok(r3Before && r3After, 'R3 should be confirmed in both runs')

  assert.equal(before.corpusSummary.strictViolationCount, 0)
  assert.ok(r3Before.text.includes('0 sub-unit violations'), r3Before.text)
  assert.ok(!r3Before.text.includes('undefined'), r3Before.text)
  assert.ok(!r3Before.evidence.includes('undefined'), r3Before.evidence)

  assert.equal(after.corpusSummary.strictViolationCount, 1)
  assert.equal(after.corpusSummary.mixedReports, 1)
  assert.equal(after.corpusSummary.strictViolationReports, 1)
  assert.ok(r3After.text.includes('1 sub-unit violations'), r3After.text)
  assert.ok(!r3After.text.includes('undefined'), r3After.text)
  assert.ok(!r3After.evidence.includes('undefined'), r3After.evidence)
  assert.ok(r3After.evidence.includes('mixedReports=1'), r3After.evidence)
  assert.ok(r3After.evidence.includes('strictViolationReports=1'), r3After.evidence)
})

test('fixture: a shield hit with shieldTotal < shieldChange is counted, not asserted away', () => {
  const { before, after } = withRewrittenFixture(report => {
    report.actions.push({
      id: 14, order: 5, time: 4000, casterIndex: 2, phase: 4, skillId: null,
      targets: [
        // shieldTotal 100 < shieldChange 200: must count as a violation.
        { index: 1, shieldChange: 200, shieldTotal: 100, dotDamageDetail: [
          { buffId: 501520, damage: 200, startTime: 4000, dotTimes: 1 }
        ] },
        // No shieldTotal at all: must be reported as missing, never as a pass.
        { index: 3, shieldChange: 50, dotDamageDetail: [
          { buffId: 501520, damage: 50, startTime: 4000, dotTimes: 1 }
        ] }
      ]
    })
  })
  const r4Before = before.conclusions.confirmed.find(c => c.id === 'R4')
  const r4After = after.conclusions.confirmed.find(c => c.id === 'R4')
  assert.ok(r4Before && r4After, 'R4 should be confirmed in both runs')

  assert.equal(before.corpusSummary.shieldHitCount, 1)
  assert.equal(before.corpusSummary.shieldHitsMissingShieldTotal, 0)
  assert.equal(before.corpusSummary.shieldTotalBelowChangeCount, 0)
  assert.ok(r4Before.text.includes('holds for all 1 shield hits (0 with shieldTotal < shieldChange)'), r4Before.text)

  assert.equal(after.corpusSummary.shieldHitCount, 3)
  assert.equal(after.corpusSummary.shieldHitsMissingShieldTotal, 1)
  assert.equal(after.corpusSummary.shieldTotalBelowChangeCount, 1)
  assert.ok(r4After.text.includes('holds for 1 of 3 shield hits'), r4After.text)
  assert.ok(r4After.text.includes('1 hits carry no numeric shieldTotal'), r4After.text)
  assert.ok(r4After.text.includes('1 have shieldTotal < shieldChange'), r4After.text)
})

test('fixture: a detail missing a field is counted, not assumed away', () => {
  const { before, after } = withRewrittenFixture(report => {
    delete report.actions[1].targets[0].dotDamageDetail[0].startTime
  })
  const r1Before = before.conclusions.confirmed.find(c => c.id === 'R1')
  const r1After = after.conclusions.confirmed.find(c => c.id === 'R1')
  assert.ok(r1Before && r1After, 'R1 should be confirmed in both runs')

  assert.equal(before.corpusSummary.detailFieldMissingCount, 0)
  assert.deepEqual(before.corpusSummary.detailFieldMissingByField,
    { buffId: 0, damage: 0, startTime: 0, dotTimes: 0 })
  assert.ok(r1Before.text.includes('(measured: 0 of 5 detail items are missing any of the four fields)'), r1Before.text)

  assert.equal(after.corpusSummary.detailFieldMissingCount, 1)
  assert.deepEqual(after.corpusSummary.detailFieldMissingByField,
    { buffId: 0, damage: 0, startTime: 1, dotTimes: 0 })
  assert.ok(r1After.text.includes('1 of 5 detail items are missing at least one field'), r1After.text)
  assert.ok(r1After.text.includes('startTime 1'), r1After.text)
})

test('fixture: a stream with two casters makes streamsWithMixedCaster > 0 and drops R11', () => {
  const { before, after } = withRewrittenFixture(report => {
    // Same (target 7, buff 501640) stream, different caster on the second P4 action.
    report.actions[2].casterIndex = 5
  })
  assert.equal(before.corpusSummary.streamsWithMixedCaster, 0)
  assert.ok(before.conclusions.confirmed.some(c => c.id === 'R11'), 'R11 confirmed when no stream mixes casters')

  assert.ok(after.corpusSummary.streamsWithMixedCaster > 0,
    'a stream carrying two casterIndex values must be counted')
  assert.equal(after.corpusSummary.streamsWithMixedCaster, 1)
  assert.ok(!after.conclusions.confirmed.some(c => c.id === 'R11'), 'R11 must leave confirmed')
  assert.ok(after.conclusions.residuals.some(c => c.id === 'R11'), 'R11 must become a residual')
})

test('CLI: a missing decoded dir is reported before the output directory is touched', () => {
  const base = mkdtempSync(join(tmpdir(), 'dot-replay-cli-'))
  try {
    const outDir = join(base, 'out')
    const run = spawnSync(process.execPath, [
      fileURLToPath(new URL('../scripts/dot-replay.mjs', import.meta.url)),
      join(base, 'no-such-decoded-dir'),
      join(outDir, 'dot-replay.json')
    ], { encoding: 'utf8' })
    assert.equal(run.status, 1)
    assert.match(run.stderr, /cannot read decoded directory/)
    assert.doesNotMatch(run.stderr, /cannot create output directory/)
    assert.equal(existsSync(outDir), false, 'the output directory must not be created')
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
})

// ── Corpus tests: counting ───────────────────────────────────────────────────

corpusTest('corpus loads without error', () => {
  const result = getCorpusResult()
  assert.ok(result.corpusSummary.totalReports > 0)
})

corpusTest('reports: 147 total, 69 with P4', () => {
  const s = getCorpusResult().corpusSummary
  assert.equal(s.totalReports, 147)
  assert.equal(s.reportsWithP4, 69)
})

corpusTest('P4 actions: 28794, target entries: 46767, details: 65583', () => {
  const s = getCorpusResult().corpusSummary
  assert.equal(s.totalP4Actions, 28794)
  assert.equal(s.totalTargetEntries, 46767)
  assert.equal(s.totalDetails, 65583)
})

corpusTest('only two buff ids: 501520 and 501640', () => {
  const s = getCorpusResult().corpusSummary
  assert.equal(s.buffCounts.length, 2)
  const ids = s.buffCounts.map(b => b.buffId).sort()
  assert.deepEqual(ids, [501520, 501640])
})

corpusTest('buff counts: 501640=50214, 501520=15369', () => {
  const s = getCorpusResult().corpusSummary
  const map = Object.fromEntries(s.buffCounts.map(b => [b.buffId, b.count]))
  assert.equal(map[501640], 50214)
  assert.equal(map[501520], 15369)
})

corpusTest('Qwen single game 1450417111028891886: 565 actions, 1300 details', () => {
  const qwen = getCorpusResult().perReport.find(r => r.reportId === '1450417111028891886')
  assert.ok(qwen, 'should find the Qwen sample report')
  assert.equal(qwen.p4ActionCount, 565)
  assert.equal(qwen.detailCount, 1300)
})

corpusTest('Qwen single game buff breakdown: 501520=330, 501640=970', () => {
  const qwen = getCorpusResult().perReport.find(r => r.reportId === '1450417111028891886')
  assert.equal(qwen.perBuff[501520]?.count, 330)
  assert.equal(qwen.perBuff[501640]?.count, 970)
})

// ── Corpus tests: three-way reconciliation ─────────────────────────────────────

corpusTest('combos: pureDamage=37999, pureShield=8716, mixed=52, empty=0', () => {
  const c = getCorpusResult().corpusSummary.combos
  assert.equal(c.pureDamage, 37999)
  assert.equal(c.pureShield, 8716)
  assert.equal(c.mixed, 52)
  assert.equal(c.empty, 0)
})

corpusTest('strict equality: 46722 equal, 45 violations (all in mixed)', () => {
  const s = getCorpusResult().corpusSummary
  assert.equal(s.strictEqualCount, 46722)
  assert.equal(s.strictViolationCount, 45)
  assert.equal(s.nanDiffCount, 0)
})

corpusTest('mixed reports: 20 carry the 52 mixed entries; the 45 strict violations span 19', () => {
  const s = getCorpusResult().corpusSummary
  assert.equal(s.combos.mixed, 52)
  assert.equal(s.mixedReports, 20)
  assert.equal(s.strictViolationCount, 45)
  assert.equal(s.strictViolationReports, 19)
})

corpusTest('conclusions: R3 text reports 45 strict violations and no "undefined"', () => {
  const r3 = getCorpusResult().conclusions.confirmed.find(r => r.id === 'R3')
  assert.ok(r3, 'R3 should be in confirmed')
  assert.ok(r3.text.includes('45 sub-unit violations'), r3.text)
  assert.ok(!r3.text.includes('undefined'), r3.text)
  assert.ok(!r3.evidence.includes('undefined'), r3.evidence)
  assert.ok(r3.evidence.includes('mixedReports=20'), r3.evidence)
  assert.ok(r3.evidence.includes('strictViolationReports=19'), r3.evidence)
})

corpusTest('shieldTotal >= shieldChange: 0 of 8768 shield hits have shieldTotal < shieldChange', () => {
  const result = getCorpusResult()
  const s = result.corpusSummary
  assert.equal(s.shieldHitCount, 8768)
  assert.equal(s.shieldHitsMissingShieldTotal, 0)
  assert.equal(s.shieldTotalBelowChangeCount, 0)
  const r4 = result.conclusions.confirmed.find(r => r.id === 'R4')
  assert.ok(r4.text.includes('holds for all 8768 shield hits (0 with shieldTotal < shieldChange)'), r4.text)
})

corpusTest('strict violations: all 45 have diff < 0, all 45 in mixed combo', () => {
  const result = getCorpusResult()
  const violations = result.edgeCases.strictViolations
  assert.equal(violations.length, 45)
  for (const v of violations) {
    assert.ok(v.diff < 0, `diff should be negative: ${v.diff}`)
    assert.equal(v.combo, 'mixed')
  }
  const r3 = result.conclusions.confirmed.find(r => r.id === 'R3')
  assert.ok(r3.evidence.includes('diff<0 in 45, diff>0 in 0'), r3.evidence)
  assert.ok(r3.evidence.includes('combo=mixed in 45, other combos 0'), r3.evidence)
  assert.ok(!r3.evidence.includes('all negative'), r3.evidence)
  // Per-combo strict equality is counted, not asserted.
  assert.ok(r3.evidence.includes('pureDamage: 37999 entries, 0 strict-equality violations'), r3.evidence)
  assert.ok(r3.evidence.includes('pureShield: 8716 entries, 0 strict-equality violations'), r3.evidence)
  assert.ok(!r3.evidence.includes('all strict equality'), r3.evidence)
})

corpusTest('conclusions: R10 states only what this script measured', () => {
  const result = getCorpusResult()
  const r10 = result.conclusions.confirmed.find(r => r.id === 'R10')
  assert.ok(r10, 'R10 should be in confirmed')
  assert.equal(result.corpusSummary.removalInteractionCount, 0)
  assert.ok(r10.text.includes('found 0 P7 removals'), r10.text)
  assert.ok(r10.text.includes('does not call scripts/removal-replay.mjs'), r10.text)
  assert.ok(!/independently confirms|Removal-replay tool/.test(r10.text), r10.text)
})

corpusTest('detail field presence: 0 of 65583 details missing any of the four fields', () => {
  const result = getCorpusResult()
  const s = result.corpusSummary
  assert.equal(s.totalDetails, 65583)
  assert.equal(s.detailFieldMissingCount, 0)
  assert.deepEqual(s.detailFieldMissingByField, { buffId: 0, damage: 0, startTime: 0, dotTimes: 0 })
  const r1 = result.conclusions.confirmed.find(r => r.id === 'R1')
  assert.ok(r1.text.includes('(measured: 0 of 65583 detail items are missing any of the four fields)'), r1.text)
})

corpusTest('conclusions: interpretive clauses are labelled, not asserted', () => {
  const c = getCorpusResult().conclusions
  const r3b = c.confirmed.find(r => r.id === 'R3b')
  const r5a = c.confirmed.find(r => r.id === 'R5a')
  const r7 = c.confirmed.find(r => r.id === 'R7')
  const r8 = c.confirmed.find(r => r.id === 'R8')
  assert.ok(r3b.text.includes('damage === floor(detailSum − shieldChange) (measured)'), r3b.text)
  assert.ok(r3b.text.includes('Interpretation, not verified by this script:'), r3b.text)
  assert.ok(r5a.text.includes('dotTimes === 1 (measured)'), r5a.text)
  assert.ok(r5a.text.includes('"Each detail is one tick" is an interpretation of the field, not verified here.'), r5a.text)
  assert.ok(!r5a.text.includes('(each detail is one tick)'), r5a.text)
  for (const r of [r7, r8]) {
    assert.ok(r.text.includes('not checked by this script'), r.text)
    assert.ok(!r.text.includes('not constrained to a clean grid'), r.text)
  }
})

corpusTest('conclusions: R6 text counts target entries, not units', () => {
  const r6 = getCorpusResult().conclusions.insufficient.find(r => r.id === 'R6')
  assert.ok(r6, 'R6 should be in insufficient')
  assert.ok(r6.text.includes('31794 target entries hit units with hpAfter=null'), r6.text)
  assert.ok(r6.text.includes('0 target entries hit units with hpAfter<=0'), r6.text)
  assert.ok(!r6.text.includes('at full HP'), r6.text)
  assert.ok(!/\d+ units have hpAfter=null/.test(r6.text), r6.text)
})

corpusTest('strict violations: all have |diff| in (0, 1)', () => {
  const violations = getCorpusResult().edgeCases.strictViolations
  assert.ok(violations.length > 0, 'should have some violations')
  for (const v of violations) {
    assert.ok(Math.abs(v.diff) > 0, `diff should be non-zero: ${v.diff}`)
    assert.ok(Math.abs(v.diff) < 1, `|diff| should be < 1: ${v.diff}`)
    assert.equal(v.combo, 'mixed', 'all violations should be in mixed combo')
  }
})

corpusTest('floor rule: damage === floor(detailSum − shieldChange) in 52/52 mixed entries', () => {
  const s = getCorpusResult().corpusSummary
  assert.equal(s.floorMatchCount, 52)
  assert.equal(s.floorMismatchCount, 0)
})

// ── Corpus tests: multi-detail and dotTimes ───────────────────────────────────

corpusTest('multi-detail entries: 12607 across 66 reports, max 12 details per entry', () => {
  const result = getCorpusResult()
  const s = result.corpusSummary
  assert.equal(s.multiDetailEntries, 12607)
  assert.equal(s.maxDetailsPerEntry, 12)
  assert.equal(s.multiDetailReports, 66)
  const r5b = result.conclusions.confirmed.find(r => r.id === 'R5b')
  assert.ok(r5b.text.includes('across 66 reports'), r5b.text)
  assert.ok(r5b.evidence.includes('across 66 reports'), r5b.evidence)
})

corpusTest('dotTimes: 65583 entries with dotTimes=1, 0 with other values', () => {
  const s = getCorpusResult().corpusSummary
  assert.equal(s.dotTimesOne, 65583)
  assert.equal(s.dotTimesOther, 0)
})

// ── Corpus tests: shield, death, refresh, removal ─────────────────────────────

corpusTest('shield hits: 8768 across corpus', () => {
  assert.equal(getCorpusResult().corpusSummary.shieldHitCount, 8768)
})

corpusTest('death truncation: 0 (no units with hpAfter<=0)', () => {
  assert.equal(getCorpusResult().corpusSummary.deathTruncationCount, 0)
})

corpusTest('missing HP units: 31794 (hpAfter=null, coverage gap)', () => {
  assert.equal(getCorpusResult().corpusSummary.missingHpHitCount, 31794)
})

corpusTest('refresh: 716 instances', () => {
  assert.equal(getCorpusResult().corpusSummary.refreshCount, 716)
})

corpusTest('removal interaction: 0', () => {
  assert.equal(getCorpusResult().corpusSummary.removalInteractionCount, 0)
})

corpusTest('streams with mixed caster: 0', () => {
  assert.equal(getCorpusResult().corpusSummary.streamsWithMixedCaster, 0)
})

// ── Corpus tests: interval statistics ─────────────────────────────────────────

// Interval counts are exact: the corpus-level frequency table is the sum of the
// untruncated per-stream distributions (summing per-stream top-15 lists gives
// 13,238 for 50 ms and 1,215 for 1000 ms on 501640).
corpusTest('501640: 50214 detail lines, dedup to 44572 true ticks, mode 50ms x13243', () => {
  const bg = getCorpusResult().buffGroupSummaries[501640]
  assert.ok(bg, 'should have 501640 group')
  assert.equal(bg.totalDetailLines, 50214)
  assert.equal(bg.totalTrueTicks, 44572)
  assert.equal(bg.totalIntervals, 44191)
  assert.equal(bg.modeInterval, 50)
  assert.equal(bg.modeCount, 13243)
  assert.equal(bg.zeroIntervalCount, 0)
  const at1000 = bg.topIntervalsByFreq.find(e => e.interval === 1000)
  assert.ok(at1000, '1000ms should be among the top 15 intervals for 501640')
  assert.equal(at1000.count, 1297)
})

corpusTest('501520: 15369 detail lines, dedup to 14875 true ticks, mode 1000ms x3158', () => {
  const bg = getCorpusResult().buffGroupSummaries[501520]
  assert.ok(bg, 'should have 501520 group')
  assert.equal(bg.totalDetailLines, 15369)
  assert.equal(bg.totalTrueTicks, 14875)
  assert.equal(bg.totalIntervals, 14490)
  assert.equal(bg.modeInterval, 1000)
  assert.equal(bg.modeCount, 3158)
  assert.equal(bg.zeroIntervalCount, 0)
})

corpusTest('top intervals sorted by frequency (not by value)', () => {
  for (const [bid, bg] of Object.entries(getCorpusResult().buffGroupSummaries)) {
    const top = bg.topIntervalsByFreq
    assert.ok(top.length > 0, `buff ${bid} should have top intervals`)
    for (let i = 1; i < top.length; i++) {
      assert.ok(top[i - 1].count >= top[i].count,
        `top intervals for ${bid} should be sorted by frequency desc: ${top[i-1].count} >= ${top[i].count}`)
    }
  }
})

corpusTest('zero interval count after dedup is exactly 0 for both buffs', () => {
  const groups = getCorpusResult().buffGroupSummaries
  assert.deepEqual(Object.keys(groups).sort(), ['501520', '501640'])
  for (const [bid, bg] of Object.entries(groups)) {
    assert.equal(bg.zeroIntervalCount, 0, `buff ${bid} zero intervals after dedup`)
  }
})

// ── Corpus tests: conclusion classification ─────────────────────────────────────

corpusTest('conclusions: confirmed id set matches expected', () => {
  const c = getCorpusResult().conclusions
  const confirmedIds = c.confirmed.map(r => r.id).sort()
  const expectedIds = ['R1', 'R10', 'R11', 'R2', 'R3', 'R3b', 'R4', 'R5a', 'R5b', 'R7', 'R8']
  assert.deepEqual(confirmedIds, expectedIds,
    `confirmed ids should be ${expectedIds.join(',')}, got ${confirmedIds.join(',')}`)
})

corpusTest('conclusions: 0 residuals', () => {
  const c = getCorpusResult().conclusions
  assert.equal(c.residualCount, 0)
  assert.equal(c.residuals.length, 0)
})

corpusTest('conclusions: insufficient contains R6 and R9', () => {
  const c = getCorpusResult().conclusions
  const insufficientIds = c.insufficient.map(r => r.id).sort()
  assert.deepEqual(insufficientIds, ['R6', 'R9'])
})

corpusTest('conclusions: R6 is in insufficient (death analysis NOT STARTED)', () => {
  const r6 = getCorpusResult().conclusions.insufficient.find(r => r.id === 'R6')
  assert.ok(r6, 'R6 should be in insufficient')
  assert.ok(r6.text.includes('NOT STARTED'), 'R6 text should mention NOT STARTED')
})

corpusTest('conclusions: R4 mentions three combos and mixed count', () => {
  const r4 = getCorpusResult().conclusions.confirmed.find(r => r.id === 'R4')
  assert.ok(r4, 'R4 should be in confirmed')
  assert.ok(r4.text.includes('52'), 'R4 should mention the 52 mixed entries')
  assert.ok(!r4.text.includes('never co-occur'), 'R4 must NOT say shield and damage never co-occur')
})

corpusTest('conclusions: R5b mentions multi-detail entries', () => {
  const r5b = getCorpusResult().conclusions.confirmed.find(r => r.id === 'R5b')
  assert.ok(r5b, 'R5b should be in confirmed')
  assert.ok(r5b.text.includes('12607'), 'R5b should mention 12607 multi-detail entries')
})

// ── Corpus tests: determinism ─────────────────────────────────────────────────

corpusTest('determinism: two runs produce identical output', () => {
  const r1 = processCorpus(decodedDir)
  const r2 = processCorpus(decodedDir)
  assert.equal(JSON.stringify(r1), JSON.stringify(r2))
})
