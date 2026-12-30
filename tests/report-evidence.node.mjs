// WL-TASK-002 node gate for scripts/report-evidence.mjs.
// Run with: node tests/report-evidence.node.mjs
//
// Covers: the 65/35/47 root-type census, the "missing type is analysable but not
// receiptable" boundary, the "removing post-battle stat leaves the simulation input
// untouched" projection guard, signed settlement degrade (real negative samples),
// the defense field family, the ULP reconciliation band, and byte-identical output.
//
// Portability: the corpus is only read when WARLOG_EVIDENCE_LIST (or an argument)
// points at a list file. Two distinct cases:
//   - no list provided (clean checkout) -> corpus tests SKIP (green), fixture tests run;
//   - a list IS provided but cannot be loaded -> corpus tests FAIL (non-zero exit),
//     so a mistyped path is never silently treated as "no corpus".
// The three acceptance-critical properties (no receipt without type 8, missing hp is
// missing not zero, PvE is not "analysable") are asserted by pure-fixture tests that
// run with or without a corpus, so they hold on a clean checkout. No local path is
// read at import.

import test from 'node:test'
import assert from 'node:assert/strict'
import { read } from '../src/read.js'
import { toPlayer } from '../src/players.js'
import { isOrdinaryReportAnalysis } from '../src/report-analysis-mode.js'
import { decodeCorpus, analyze, format, parseSkillMap, resolveListPath } from '../scripts/report-evidence.mjs'

// Resolve the corpus through the environment/argument only; never a baked-in path.
const LIST = resolveListPath(undefined)
const corpusProvided = !!LIST
let corpus = null
let loadError = null
if (corpusProvided) {
  try {
    corpus = decodeCorpus(LIST)
  } catch (e) {
    loadError = e
  }
}
const res = corpus ? analyze(corpus.reports) : null
// Skip only when NO list was provided. A provided-but-bad list keeps skip=false so the
// corpusTest wrapper throws and the run exits non-zero.
const skipNoCorpus = corpusProvided ? false : 'set WARLOG_EVIDENCE_LIST to a scan-list.txt to run corpus assertions'

// Corpus test wrapper: skip when no list is given; a given-but-unreadable list throws
// inside every corpus test (so the suite fails rather than silently skipping).
function corpusTest(name, fn) {
  test(name, { skip: skipNoCorpus }, t => {
    if (loadError) throw new Error(`WARLOG_EVIDENCE_LIST is set to "${LIST}" but the corpus could not be loaded: ${loadError.message}`)
    return fn(t)
  })
}

// ---------- fixture-only tests: always run (even with no corpus) ----------

test('no corpus list resolves when neither argument nor env is set', () => {
  const saved = process.env.WARLOG_EVIDENCE_LIST
  try {
    delete process.env.WARLOG_EVIDENCE_LIST
    assert.equal(resolveListPath(undefined), null)
    assert.equal(resolveListPath('   '), null)
  } finally {
    if (saved !== undefined) process.env.WARLOG_EVIDENCE_LIST = saved
  }
})

test('parseSkillMap normalises shapes, counts dropped entries, flags absence', () => {
  assert.deepEqual(parseSkillMap([{ key: 7, value: 3 }, { key: 8, value: 'x' }]),
    { exists: true, rows: [{ key: '7', value: 3 }], dropped: 1 })
  assert.deepEqual(parseSkillMap({ 9: 4 }), { exists: true, rows: [{ key: '9', value: 4 }], dropped: 0 })
  assert.deepEqual(parseSkillMap(undefined), { exists: false, rows: [], dropped: 0 })
  assert.deepEqual(parseSkillMap([]), { exists: true, rows: [], dropped: 0 })
})

test('skill map that fully covers stat is floating error; a real gap is unmapped', () => {
  const covered = analyze([report([unit({ damage: 1000, skillDamageMap: [{ key: 1, value: 500 }, { key: 2, value: 500 }] })])])
  assert.equal(covered.recon.damage.drone.floatOnly, 1)
  assert.equal(covered.recon.damage.drone.residual, 0)

  const gap = analyze([report([unit({ damage: 1000, skillDamageMap: [{ key: 1, value: 400 }] })])])
  assert.equal(gap.recon.damage.drone.residual, 1, 'unexplained stat.damage is flagged unmapped, never silently zero')
  assert.equal(gap.recon.damage.drone.maxResidualAbs, 600)
})

test('a map without a stat value is reported as an absent-stat gap, not zero (M6)', () => {
  const a = analyze([report([unit({ skillDamageMap: [{ key: 1, value: 500 }] })])])
  const d = a.recon.damage.drone
  assert.equal(d.unitsWithMap, 1)
  assert.equal(d.floatOnly, 0)
  assert.equal(d.statAbsent, 1, 'map present but stat.damage missing is a data gap')
  assert.equal(d.residual, 1)
})

test('empty maps agree between coverage and reconciliation, and dropped entries count (M8)', () => {
  const empty = analyze([report([unit({ damage: 500, skillDamageMap: [] })])])
  assert.equal(empty.coverage.skillDamageMapUnits, 0, 'an empty array is not counted as coverage')
  assert.equal(empty.recon.damage.drone.unitsWithMap, 0)
  assert.equal(empty.recon.damage.drone.missingDetail, 1, 'and it is the same missing in reconciliation')

  const dropped = analyze([report([unit({ damage: 5, skillDamageMap: [{ key: 1, value: 'x' }, { key: 2, value: 5 }] })])])
  assert.equal(dropped.coverage.droppedMapEntries, 1, 'non-finite entries are counted, not silently hidden')
  assert.equal(dropped.recon.damage.drone.floatOnly, 1)

  const allBad = analyze([report([unit({ damage: 5, skillDamageMap: [{ key: 1, value: null }] })])])
  assert.equal(allBad.recon.damage.drone.unitsWithMap, 0)
  assert.equal(allBad.recon.damage.drone.missingDetail, 1, 'all-non-finite map is missing detail, not a zero-sum gap')
})

test('missing type is analysable but never receiptable, at the predicate', () => {
  const side = () => ({ npc: false, monster: 0, heroes: Array.from({ length: 5 }, (_, i) => ({ id: 50000 + i })) })
  assert.equal(isOrdinaryReportAnalysis({ version: 8, type: 8, sides: [side(), side()] }), true)
  assert.equal(isOrdinaryReportAnalysis({ version: 8, sides: [side(), side()] }), false, 'missing type must not be receiptable')
})

// ---------- MEDIUM-2: acceptance-critical properties, corpus-free ----------

test('analyze issues a source receipt only for type 8 (N3 receipt backdoor)', () => {
  const a = analyze([mkReport('r8', 8), mkReport('rmissing', undefined), mkReport('r9', 9), mkReport('r24', 24)])
  assert.equal(a.receipt.issuable, 1, 'only the type===8 report may raise a source receipt')
  assert.equal(a.receipt.missingTypeIssuable, 0, 'a report with no type must never be counted issuable')
  assert.equal(a.receipt.analysableNoReceipt, 3, 'missing / 9 / 24 are analysable but unreceiptable')
  assert.equal(a.receipt.excludedNonStandard, 0, 'all four are ordinary two-player shapes')
})

test('a unit with no hpAfter counts as missing hp, never filled with zero (N5)', () => {
  const a = analyze([report([{ index: 1, unitType: 1 }, { index: 2, unitType: 1, hpAfter: 500 }])])
  assert.equal(a.coverage.missingHpUnits, 1, 'the hp-less unit is reported missing, not coerced to 0')
  assert.equal(a.coverage.missingHpReports, 1, 'the report is flagged as having a missing-hp unit')
  assert.equal(a.coverage.unitsTotal, 2, 'both units are still counted in the total')
})

test('a PvE (npc or monster) side is excluded, never counted as analysable (N6)', () => {
  const npcSide = { npc: true, monster: 0, heroes: [] }
  const monsterSide = { npc: false, monster: 3, heroes: [] }
  const cleanSide = () => ({ npc: false, monster: 0, heroes: [] })
  const a = analyze([
    { id: 'pve-npc', version: 8, type: 8, units: [], actions: [], sides: [npcSide, cleanSide()] },
    { id: 'pve-monster', version: 8, type: 8, units: [], actions: [], sides: [monsterSide, cleanSide()] },
  ])
  assert.equal(a.receipt.issuable, 0, 'PvE shape never passes the receipt gate')
  assert.equal(a.receipt.analysableNoReceipt, 0, 'PvE is not lumped into "analysable"')
  assert.equal(a.receipt.excludedNonStandard, 2, 'the npc side and the monster side are both excluded')
})

test('unknown unitType units are counted, not silently dropped (LOW)', () => {
  const a = analyze([report([{ index: 1, unitType: 1 }, { index: 9, unitType: 9, hpAfter: 1 }])])
  assert.equal(a.coverage.otherUnits, 1, 'a unitType outside hero/drone/gorilla contributes one count')
  assert.equal(a.coverage.unitsTotal, 2)
})

test('settlement degrade keeps negatives, separates zero and missing, never clamps', () => {
  const a = analyze([report([], {
    sides: [{ npc: false, monster: 0, heroes: [], lostDetail: [{ degrade: -7 }, { degrade: 0 }, { degrade: 5 }, { degrade: null }, {}, { degrade: 2.5 }],
      woundedToRemainDetail: [{ soldierId: 1, count: 36 }, { soldierId: 2 }] }],
  })])
  assert.equal(a.settlement.negativeRows, 1)
  assert.equal(a.settlement.minNegative, -7, 'a degrade of -7 is preserved, not zeroed')
  assert.equal(a.settlement.adjustRows, 2, '-7 and 5 are the two signed non-zero adjustments')
  assert.equal(a.settlement.reportsWithNegative, 1)
  assert.equal(a.settlement.degradeRows, 6, 'every lostDetail row is counted, including the illegal one')
  assert.equal(a.settlement.illegalDegrade, 1, 'a non-integer degrade is reported, not summed')
  assert.equal(a.remain.rows, 2, 'woundedToRemainDetail rows are {soldierId,count}, not degrade')
  assert.equal(a.remain.countMissing, 1, 'a row with no count is reported missing, not filled with zero')
})

test('defense field family is tracked per unit and per target', () => {
  const a = analyze([report([unit({ defenseNum: 3, defenseDamage: 120 })], {
    actions: [{ targets: [{ index: 1, defense: true }] }],
  })])
  assert.equal(a.coverage.defenseNumUnits, 1)
  assert.equal(a.coverage.defenseDamageUnits, 1)
  assert.equal(a.coverage.defenseTargets, 1)
  assert.equal(a.coverage.defenseTargetReports, 1)
})

test('type ordering is absent-first then numeric, non-numeric keys never yield NaN', () => {
  const a = analyze([mkReport('a', 1), mkReport('b', undefined), mkReport('c', 20), mkReport('d', 8)])
  assert.deepEqual(a.type.values.map(v => v[0]), ['(absent)', '1', '8', '20'])
  // A non-numeric type value must sort deterministically (string fallback), never NaN.
  const withOdd = analyze([mkReport('a', 10), mkReport('b', 'beta')])
  const keys = withOdd.type.values.map(v => v[0])
  assert.deepEqual(keys, ['10', 'beta'], 'numeric before non-numeric, both present, order stable')
})

test('format output is stable and ordered across identical fixture runs', () => {
  const reports = [report([unit({ damage: 10, skillDamageMap: [{ key: 1, value: 10 }] })])]
  const a = format(analyze(reports))
  const b = format(analyze(reports.slice()))
  assert.equal(a, b)
  assert.match(a, /other unitType units : 0/)
  assert.match(a, /lostDetail rows scanned \(den\) : 0 illegal non-integer degrade 0/)
  // The absent-first, numeric-ascending type order is a fixed contract (guards reordering).
  const ordered = format(analyze([report([], { type: 1 }), report([]), report([], { type: 20 }), report([], { type: 8 })]))
  assert.match(ordered, /distinct type values: \(absent\)=1, 1=1, 8=1, 20=1/)
})

// ---------- corpus-dependent tests: skip only when no list is provided ----------

corpusTest('corpus decodes 147 reports, one unsupported file skipped', () => {
  assert.equal(corpus.reports.length, 147)
  assert.equal(corpus.skipped.length, 1)
  assert.equal(res.total, 147)
})

corpusTest('root type census reproduces 65 missing / 35 type=8 / 47 other', () => {
  assert.equal(res.type.missing, 65)
  assert.equal(res.type.eq8, 35)
  assert.equal(res.type.other, 47)
  assert.equal(res.type.missing + res.type.eq8 + res.type.other, 147)
})

corpusTest('receipts stay at 35; PvE/odd shapes are excluded, not counted as analysable', () => {
  assert.equal(res.receipt.issuable, 35)
  assert.equal(res.receipt.missingTypeIssuable, 0)
  assert.equal(res.receipt.analysableNoReceipt, 110, 'ordinary two-player structure but not type 8')
  assert.equal(res.receipt.excludedNonStandard, 2, 'the 2 PvE (npc/monster) reports are not "analysable"')
  assert.equal(res.receipt.analysableNoReceipt + res.receipt.issuable + res.receipt.excludedNonStandard, 147)
})

corpusTest('corpus coverage matches the audited numbers, including the defense family', () => {
  const c = res.coverage
  assert.equal(c.gorillaReports, 140)
  assert.equal(c.gorillaUnits, 251)
  assert.equal(c.droneReports, 147)
  assert.equal(c.droneDoubleMapReports, 142)
  assert.equal(c.skillDamageMapUnits, 282)
  assert.equal(c.skillInjuredMapUnits, 290)
  assert.equal(c.defenseNumReports, 102)
  assert.equal(c.defenseNumUnits, 123)
  assert.equal(c.defenseDamageUnits, 123)
  assert.equal(c.defenseTargetReports, 102)
  assert.equal(c.defenseTargets, 1728)
  assert.equal(c.immuneReports, 79)
  assert.equal(c.casterStateReports, 67)
  assert.equal(c.shieldReports, 147)
  assert.equal(c.otherUnits, 0, 'corpus has hero/drone/gorilla only')
  assert.equal(c.droppedMapEntries, 0)
  assert.equal(res.recon.damage.hero.unitsWithMap, 0)
  assert.equal(res.recon.damage.gorilla.unitsWithMap, 0)
})

corpusTest('skill detail reconciles within the ULP band; residual 0 above the floor', () => {
  const d = res.reconTotals.damage
  const i = res.reconTotals.injured
  assert.equal(d.unitsWithMap, 282)
  assert.equal(d.floatOnly, 282)
  assert.equal(d.residual, 0, 'no stat.damage exceeds the map beyond the ULP band')
  assert.equal(d.statAbsent, 0)
  assert.ok(d.maxFloatUlp <= 4, `floating error stays within band (max ${d.maxFloatUlp} ULP)`)
  assert.ok(d.maxFloatAbs <= 12)
  assert.ok(d.maxFloatFloor > 0 && d.maxFloatFloor <= 64, `detection floor disclosed (max ${d.maxFloatFloor})`)
  assert.equal(i.unitsWithMap, 290)
  assert.equal(i.residual, 0)
  assert.ok(i.maxFloatUlp <= 4)
  assert.ok(i.maxFloatFloor > 0 && i.maxFloatFloor <= 32, `injury detection floor (max ${i.maxFloatFloor})`)
})

corpusTest('real settlement negatives are detected: 28 reports, 29 rows, min -6 over 296 rows', () => {
  assert.equal(res.settlement.reportsWithNegative, 28)
  assert.equal(res.settlement.negativeRows, 29)
  assert.equal(res.settlement.minNegative, -6)
  assert.equal(res.settlement.adjustRows, 29, 'every non-zero degrade on this corpus is negative')
  assert.equal(res.settlement.degradeRows, 296, 'denominator: all lostDetail rows scanned')
  assert.equal(res.settlement.illegalDegrade, 0, 'no non-integer degrade in the corpus')
  // The {soldierId,count} remain rows are real counts, not the false "missing" the old field read produced.
  assert.equal(res.remain.rows, 5)
  assert.equal(res.remain.countMissing, 0)
})

corpusTest('missing hp across the corpus is reported, never filled with zero', () => {
  assert.equal(res.coverage.missingHpUnits, 964)
  assert.equal(res.coverage.missingHpReports, 147)
})

corpusTest('removing post-battle stat leaves toPlayer input unchanged for every report', () => {
  const strip = r => {
    const c = structuredClone(r)
    for (const u of c.units) delete u.stat
    for (const s of c.sides) { if (s.gorilla) delete s.gorilla.stat; for (const h of (s.heroes || [])) delete h.stat }
    return c
  }
  let gorillaSeen = 0, droneSeen = 0
  for (const r of corpus.reports) {
    const before = structuredClone(r)
    const withStat = [0, 1].map(side => toPlayer(r, side))
    const withoutStat = [0, 1].map(side => toPlayer(strip(r), side))
    assert.deepEqual(withoutStat, withStat, `stat removal must not change toPlayer input (${r.id})`)
    assert.deepEqual(r, before, 'reconciliation must not mutate the source report')
    if (r.sides.some(s => s.gorilla)) gorillaSeen++
    if (r.units.some(u => u.unitType === 2)) droneSeen++
  }
  assert.ok(gorillaSeen > 0 && droneSeen > 0)
})

corpusTest('two corpus runs are byte-identical', () => {
  const again = analyze(decodeCorpus(LIST).reports)
  assert.equal(format(res), format(again))
  assert.ok(format(res).includes('missing type : 65'))
})

// ---------- fixture helpers ----------

function unit(stat = {}, extra = {}) {
  return { index: 11, unitType: 2, stat, ...extra }
}
function report(units, extra = {}) {
  const blankSide = () => ({ npc: false, monster: 0, heroes: [], gorilla: null })
  const sides = extra.sides || [blankSide(), blankSide()]
  return { id: extra.id || 'fixture-1', version: 8, type: extra.type, units, actions: extra.actions || [], sides }
}
// An ordinary two-player report with a given root type (for receipt-gate assertions).
function mkReport(id, type) {
  const side = () => ({ npc: false, monster: 0, heroes: [], gorilla: null })
  return { id, version: 8, type, units: [], actions: [], sides: [side(), side()] }
}
