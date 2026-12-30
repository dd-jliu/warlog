// WL-TASK-001 tests: verify six-category event attribution against 147-report corpus.
// Categories: normal, counter, p3, p7, registration (P11-only), unknown.
// Run: node tests/warlog-events.node.mjs <decoded-dir>
//   or WARLOG_EVENTS_DECODED_DIR=<decoded-dir> node tests/warlog-events.node.mjs
//
// Portability: scripts/test-node.mjs collects every tests/*.node.mjs, so this file must stay
// green on a clean checkout. With no decoded-dir the corpus tests skip (skipped, never failed)
// and the process exits 0; only the corpus-independent grouping guard runs. No local path is
// read at import time. A failing assertion throws, which fails that test and the run.
import { test, after } from 'node:test'
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { processCorpus, exportNormalSamples, exportAmbiguityList, groupActions } from '../scripts/warlog-events.mjs'

// Resolve the corpus through argv or the environment only; never a baked-in path.
const decodedDir = (process.argv[2] || process.env.WARLOG_EVENTS_DECODED_DIR || '').trim()
const corpusAvailable = decodedDir.length > 0 && existsSync(decodedDir)
const needCorpus = corpusAvailable
  ? false
  : 'no decoded-dir: pass one as argv[2] or set WARLOG_EVENTS_DECODED_DIR to run the corpus assertions'

let passed = 0, failed = 0, total = 0

function assert(condition, message) {
  total++
  if (condition) {
    passed++
  } else {
    failed++
    throw new Error('FAIL: ' + message)
  }
}

function assertEq(actual, expected, message) {
  total++
  if (actual === expected) {
    passed++
  } else {
    failed++
    throw new Error(`FAIL: ${message} (expected ${expected}, got ${actual})`)
  }
}

// ── Load all reports ────────────────────────────────────────────────────────

let reports = []
let results = []
let corpusSummary = null
let normalSamples = []
let rawReusedIds = 0
let totalBuffApps = 0
let buffAppsNullApplyTime = 0

if (corpusAvailable) {
  const files = readdirSync(decodedDir).filter(f => f.endsWith('.json')).sort()
  reports = files.map(f => JSON.parse(readFileSync(join(decodedDir, f), 'utf8')))
  const processed = processCorpus(decodedDir)
  results = processed.results
  corpusSummary = processed.corpusSummary
}

// ── Test 1: 5,052 counter-attack targets ────────────────────────────────────

test('01 corpus decodes 147 reports and 5,052 counter targets', { skip: needCorpus }, () => {
  assertEq(reports.length, 147, 'should have 147 decoded reports')

  assertEq(corpusSummary.counterTargetTotal, 5052,
    'total counter-attack targets must be 5,052')

  let independentCounterTargets = 0
  for (const r of reports) {
    for (const a of r.actions || []) {
      if (a.phase !== 2) continue
      for (const t of a.targets || []) {
        if (t.attackBack) independentCounterTargets++
      }
    }
  }
  assertEq(independentCounterTargets, 5052,
    'independent counter-attack target count must agree at 5,052')
})

// ── Test 2: All counter events have attackBack on P2 targets ────────────────

test('02 every counter event has attackBack targets in phase 2', { skip: needCorpus }, () => {
  let counterEventCheck = 0
  for (const r of results) {
    for (const ev of r.events) {
      if (ev.category !== 'counter') continue
      counterEventCheck++
      const hasAB = ev.targets.counter.length > 0
      assert(hasAB, `counter event ${r.reportId}:${ev.id} must have attackBack targets`)
      for (const t of ev.targets.counter) {
        assertEq(t.phase, 2, `counter target in ${r.reportId}:${ev.id} must be phase 2`)
      }
    }
  }
  assertEq(counterEventCheck, corpusSummary.events.counter,
    'counter event count must match summary')
})

// ── Test 3: P11 absent for all counter events ───────────────────────────────

test('03 no counter event carries phase 11', { skip: needCorpus }, () => {
  for (const r of results) {
    for (const ev of r.events) {
      if (ev.category !== 'counter') continue
      const hasP11 = ev.phases.includes(11)
      assert(!hasP11, `counter event ${r.reportId}:${ev.id} must NOT have phase 11`)
    }
  }
})

// ── Test 4: Reused ids are split, with pinned count ────────────────────────

test('04 reused ids are split, pinned at 17,654', { skip: needCorpus }, () => {
  for (const r of reports) {
    const byId = new Map()
    for (const a of r.actions || []) {
      if (!byId.has(a.id)) byId.set(a.id, new Set())
      byId.get(a.id).add((a.casterIndex ?? '') + ':' + (a.skillId ?? ''))
    }
    for (const identities of byId.values()) {
      if (identities.size > 1) rawReusedIds++
    }
  }

  const totalEventsFromResults = results.reduce((n, r) => n + r.eventCount, 0)
  let totalUniqueIds = 0
  for (const r of reports) {
    totalUniqueIds += new Set((r.actions || []).map(a => a.id)).size
  }
  assert(totalEventsFromResults > totalUniqueIds,
    `event count (${totalEventsFromResults}) must exceed unique id count (${totalUniqueIds}) due to id splitting`)

  // Pin the reused-id count to the reviewer-verified value.
  assertEq(rawReusedIds, 17654,
    'reused id count (same id, different casterIndex:skillId) must be 17,654')
})

// ── Test 5: P11 never merges with P1-P3 ────────────────────────────────────

test('05 phase 11 never merges with phases 1-3', { skip: needCorpus }, () => {
  for (const r of results) {
    for (const ev of r.events) {
      if (!ev.phases.includes(11)) continue
      const hasP1 = ev.phases.includes(1)
      const hasP2 = ev.phases.includes(2)
      const hasP3 = ev.phases.includes(3)
      assert(!hasP1 && !hasP2 && !hasP3,
        `event ${r.reportId}:${ev.id} with P11 must not have P1/P2/P3 (has [${ev.phases}])`)
    }
  }
})

// ── Test 6: Registration events are P11-only ────────────────────────────────

test('06 registration events are P11-only with zero targets', { skip: needCorpus }, () => {
  let registrationCount = 0
  for (const r of results) {
    for (const ev of r.events) {
      if (ev.category !== 'registration') continue
      registrationCount++
      assertEq(ev.phases.length, 1, `registration event must have exactly 1 phase`)
      assertEq(ev.phases[0], 11, `registration event must be phase 11`)
      assertEq(ev.targetCounts.total, 0, `registration event must have 0 targets`)
    }
  }
  assertEq(registrationCount, corpusSummary.events.registration,
    'registration event count must match summary')
})

// ── Test 7: Skill 502165 does not add casts per recipient ──────────────────

test('07 skill 502165 does not add casts per recipient', { skip: needCorpus }, () => {
  let skill502165Casts = 0
  let skill502165TotalTargets = 0
  for (const r of results) {
    for (const ev of r.events) {
      if (ev.skillId !== 502165) continue
      skill502165Casts++
      skill502165TotalTargets += ev.targetCounts.normal + ev.targetCounts.p3
    }
  }

  assert(skill502165TotalTargets > skill502165Casts,
    `502165 targets (${skill502165TotalTargets}) should exceed casts (${skill502165Casts})`)

  let skill502165P1MultiTarget = 0
  for (const r of results) {
    for (const ev of r.events) {
      if (ev.skillId !== 502165) continue
      if (!ev.phases.includes(1)) continue
      const declareTargets = ev.targets.normal.filter(t => t.phase === 1)
      if (declareTargets.length > 1) skill502165P1MultiTarget++
    }
  }
  assert(skill502165P1MultiTarget > 0,
    '502165 must have P1 events with multiple targets (one cast, many recipients)')
})

// ── Test 8: P7 removal count ────────────────────────────────────────────────

test('08 P7 removal events are 4,811', { skip: needCorpus }, () => {
  assertEq(corpusSummary.events.p7, 4811,
    'P7 removal events must be 4,811')
})

// ── Test 9: Six categories are exhaustive and mutually exclusive ───────────

test('09 six categories are exhaustive and mutually exclusive', { skip: needCorpus }, () => {
  const categorySet = new Set(['normal', 'counter', 'p3', 'p7', 'registration', 'unknown'])
  for (const r of results) {
    for (const ev of r.events) {
      assert(categorySet.has(ev.category),
        `event ${r.reportId}:${ev.id} has unexpected category "${ev.category}"`)
    }
  }

  const totalEventsFromResults = results.reduce((n, r) => n + r.eventCount, 0)
  const totalByCategory = Object.values(corpusSummary.events).reduce((a, b) => a + b, 0)
  assertEq(totalByCategory, totalEventsFromResults,
    'sum of category event counts must equal total events')
})

// ── Test 10: Deterministic output ──────────────────────────────────────────

test('10 two corpus runs are byte-identical', { skip: needCorpus }, () => {
  const { results: results2 } = processCorpus(decodedDir)
  const json1 = JSON.stringify(results)
  const json2 = JSON.stringify(results2)
  assertEq(json1, json2, 'two runs must produce identical output (deterministic)')
})

// ── Test 11: Normal samples export (excludes registration) ──────────────────

test('11 normal samples export excludes registration', { skip: needCorpus }, () => {
  normalSamples = exportNormalSamples(results)
  assert(normalSamples.length > 0, 'normal samples must not be empty')
  for (const s of normalSamples) {
    assert(s.skillId != null, `normal sample from ${s.reportId} must have skillId`)
  }

  let regInNormalSamples = 0
  for (const s of normalSamples) {
    if (s.phases.length === 1 && s.phases[0] === 11) regInNormalSamples++
  }
  assertEq(regInNormalSamples, 0,
    'registration (P11-only) events must NOT appear in normal samples')
})

// ── Test 12: Normal samples carry buff applications with applyTime/expiryRaw

test('12 buff applications keep applyTime/expiryRaw and disclose nulls', { skip: needCorpus }, () => {
  let buffAppsWithApplyTime = 0
  let buffAppsWithExpiry = 0
  for (const s of normalSamples) {
    for (const ba of s.buffApplications || []) {
      totalBuffApps++
      if (ba.applyTime != null) buffAppsWithApplyTime++
      else buffAppsNullApplyTime++
      if (ba.expiryRaw != null) buffAppsWithExpiry++
      assert(ba.buffId != null, `buff application must have buffId`)
    }
  }
  assert(totalBuffApps > 0,
    `normal samples must carry buff applications (got ${totalBuffApps})`)
  assert(buffAppsWithExpiry > 0,
    `some buff applications must have expiryRaw (got ${buffAppsWithExpiry}/${totalBuffApps})`)

  // Pin the null-applyTime count to the reviewer-verified value.
  assertEq(buffAppsNullApplyTime, 3065,
    'buff applications with null applyTime must be 3,065 (disclosed, not silently dropped)')

  // Assert applyTime coverage is > 90% (50,809 - 3,065 = 47,744 with time).
  assert(buffAppsWithApplyTime > totalBuffApps * 0.9,
    `applyTime coverage must be > 90% (got ${(buffAppsWithApplyTime / totalBuffApps * 100).toFixed(1)}%)`)
})

// ── Test 13: P7 removals do not enter buff applications ─────────────────────

// Verify by structural count: buff apps must equal P3 non-remove buffChanges in normal events.
test('13 P7 removals do not enter buff applications', { skip: needCorpus }, () => {
  let p3NonRemoveBuffChanges = 0
  for (const r of results) {
    for (const ev of r.events) {
      if (ev.category !== 'normal') continue
      for (const t of ev.targets.p3) {
        if (!t.buffChanges) continue
        for (const b of t.buffChanges) {
          if (!b.remove) p3NonRemoveBuffChanges++
        }
      }
    }
  }
  assertEq(totalBuffApps, p3NonRemoveBuffChanges,
    `buff applications (${totalBuffApps}) must equal P3 non-remove buffChanges (${p3NonRemoveBuffChanges})`)
})

// ── Test 14: Ambiguity list export ─────────────────────────────────────────

test('14 ambiguity list export carries a reason and row count', { skip: needCorpus }, () => {
  const ambiguityList = exportAmbiguityList(results)
  assert(ambiguityList.length > 0, 'ambiguity list must not be empty')
  for (const item of ambiguityList) {
    assert(item.reason != null && item.reason.length > 0,
      `ambiguity item from ${item.reportId} must have a reason`)
    assert(item.rowCount > 0,
      `ambiguity item from ${item.reportId} must have rowCount > 0`)
  }
})

// ── Test 15: Counter events all have actionParamType === 5 ─────────────────

test('15 counter P2 rows have actionParamType 5', { skip: needCorpus }, () => {
  for (const r of results) {
    for (const ev of r.events) {
      if (ev.category !== 'counter') continue
      for (const row of ev.rows) {
        if (row.phase === 2) {
          assertEq(row.actionParamType, 5,
            `counter P2 row in ${r.reportId}:${ev.id} must have actionParamType=5`)
        }
      }
    }
  }
})

// ── Test 16: No counter target in non-P2 phase ─────────────────────────────

test('16 no counter target in a non-P2 phase', { skip: needCorpus }, () => {
  for (const r of results) {
    for (const ev of r.events) {
      for (const t of ev.targets.counter) {
        assertEq(t.phase, 2,
          `counter target must be phase 2, got phase ${t.phase} in ${r.reportId}:${ev.id}`)
      }
    }
  }
})

// ── Test 17: Target conservation ───────────────────────────────────────────

test('17 targets are conserved from raw actions into events', { skip: needCorpus }, () => {
  let totalTargetCount = 0
  for (const r of results) {
    for (const ev of r.events) {
      totalTargetCount += ev.targetCounts.total
    }
  }
  let rawTargetCount = 0
  for (const r of reports) {
    for (const a of r.actions || []) {
      rawTargetCount += (a.targets || []).length
    }
  }
  assertEq(totalTargetCount, rawTargetCount,
    'total targets in events must equal total targets in raw actions')

  const summaryTargetSum = corpusSummary.targets.normal +
    corpusSummary.targets.counter +
    corpusSummary.targets.p3 +
    corpusSummary.targets.p7
  assertEq(summaryTargetSum, rawTargetCount,
    `corpus summary targets (${summaryTargetSum}) must equal raw target count (${rawTargetCount})`)
})

// ── Test 18: Grouping key counterexample guard ─────────────────────────────

// Corpus-independent fixture: the one test that still runs on a clean checkout.
// Construct a synthetic case: same id, same skill, same caster, but two P1 rows
// at different orders (10 and 900). Without P1-anchor splitting, these would merge
// into one event. With splitting, they must produce two separate events.
const syntheticActions = [
  { id: 1, order: 10, phase: 1, skillId: 500105, casterIndex: 1, targets: [{ index: 6 }] },
  { id: 1, order: 11, phase: 2, skillId: 500105, casterIndex: 1, time: 1000, targets: [{ index: 6, damage: 100 }] },
  { id: 1, order: 900, phase: 1, skillId: 500105, casterIndex: 1, targets: [{ index: 7 }] },
  { id: 1, order: 901, phase: 2, skillId: 500105, casterIndex: 1, time: 30200, targets: [{ index: 7, damage: 200 }] }
]

test('18 dual-P1 same-key fixture splits into two events', () => {
  const syntheticEvents = groupActions(syntheticActions)
  assertEq(syntheticEvents.length, 2,
    `synthetic dual-P1 same-key case must produce 2 events, got ${syntheticEvents.length}`)
  // Each event should have targets from only one P1 anchor (index 6 or 7, not both).
  const synTargetIndices = syntheticEvents.map(e => {
    const indices = new Set()
    for (const t of e.targets.all) indices.add(t.index)
    return [...indices].sort((a, b) => a - b)
  })
  assert(synTargetIndices.every(arr => arr.length === 1),
    `each synthetic event must target exactly 1 index, got [${synTargetIndices.map(a => a.join(','))}]`)
  assert(synTargetIndices[0][0] !== synTargetIndices[1][0],
    `synthetic events must target different indices`)
})

// ── Test 19: counterTargetsBySkill is ordered array with consistent types ───

test('19 counterTargetsBySkill is an ordered array with consistent types', { skip: needCorpus }, () => {
  const skillRanking = corpusSummary.counterTargetsBySkill
  assert(Array.isArray(skillRanking),
    'counterTargetsBySkill must be an ordered array, not an object')
  assert(skillRanking.length > 0,
    'counterTargetsBySkill must not be empty')
  for (let i = 1; i < skillRanking.length; i++) {
    assert(skillRanking[i - 1].count >= skillRanking[i].count,
      `counterTargetsBySkill must be sorted descending: [${i - 1}]=${skillRanking[i - 1].count} >= [${i}]=${skillRanking[i].count}`)
  }

  assertEq(skillRanking[0].skillId, 502245,
    'top counter skill must be 502245 (number type)')
  assertEq(skillRanking[0].count, 915,
    'top counter skill 502245 must have 915 targets')

  // Type consistency: skillId in counterTargetsBySkill and normalSamples must be same type.
  for (const entry of skillRanking) {
    assert(typeof entry.skillId === 'number' || entry.skillId === null,
      `counterTargetsBySkill skillId must be number or null, got ${typeof entry.skillId}`)
  }
  for (const s of normalSamples) {
    assert(typeof s.skillId === 'number' || s.skillId === null,
      `normal sample skillId must be number or null, got ${typeof s.skillId}`)
  }
})

// ── Test 20: Corpus summary reports both ambiguous events and lines ────────

test('20 summary reports ambiguous events and lines', { skip: needCorpus }, () => {
  assert(corpusSummary.ambiguousEvents > 0,
    `ambiguousEvents must be > 0 (got ${corpusSummary.ambiguousEvents})`)
  assert(corpusSummary.ambiguousLines > 0,
    `ambiguousLines must be > 0 (got ${corpusSummary.ambiguousLines})`)
  assert(corpusSummary.ambiguousLines >= corpusSummary.ambiguousEvents,
    `ambiguousLines (${corpusSummary.ambiguousLines}) must be >= ambiguousEvents (${corpusSummary.ambiguousEvents})`)
})

// ── Test 21: No dual-P1 groups in corpus (guarding the grouping key) ───────

test('21 corpus has no dual-P1 grouping key', { skip: needCorpus }, () => {
  let dualP1Groups = 0
  for (const r of reports) {
    const byKey = new Map()
    for (const a of r.actions || []) {
      const key = a.id + ':' + (a.skillId ?? '') + ':' + (a.casterIndex ?? '')
      if (!byKey.has(key)) byKey.set(key, 0)
      if (a.phase === 1) byKey.set(key, byKey.get(key) + 1)
    }
    for (const count of byKey.values()) {
      if (count > 1) dualP1Groups++
    }
  }
  assertEq(dualP1Groups, 0,
    'corpus must have zero (id,skill,caster) groups with >1 P1 row (grouping safety guard)')
})

// ── Summary ─────────────────────────────────────────────────────────────────

after(() => {
  if (!corpusAvailable) {
    console.log(`warlog-events: corpus absent (${needCorpus}) — corpus tests skipped, ${passed}/${total} assertions passed, ${failed} failed`)
    return
  }
  console.log(`\n${passed}/${total} passed, ${failed} failed`)
  console.log('Corpus summary:')
  console.log('  Reports:', corpusSummary.reports)
  console.log('  Events:', JSON.stringify(corpusSummary.events))
  console.log('  Counter targets:', corpusSummary.counterTargetTotal)
  console.log('  Ambiguous:', corpusSummary.ambiguousEvents, 'events /', corpusSummary.ambiguousLines, 'lines')
  console.log('  Normal samples:', normalSamples.length, '(buff applications:', totalBuffApps, ', null applyTime:', buffAppsNullApplyTime + ')')
  console.log('  Top counter skill:', corpusSummary.counterTargetsBySkill[0]?.skillId, '=', corpusSummary.counterTargetsBySkill[0]?.count)
  console.log('  Reused ids:', rawReusedIds)
})
