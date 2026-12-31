// The own-side target audit of the removal (dispel) declarations:
// scripts/dispel-own-target-audit.mjs groups the corpus's own-side purify rows into casts and
// compares the units a cast cleansed with the units of the caster's side that held the buff just
// before it; its second half replays the instances and pins what the own-side semantics study
// (WL-DISPEL-OWN-SEMANTICS, 2026-12-31) concluded.
//
// The corpus is only read when a decoded directory is named, by REMOVAL_REPLAY_DECODED_DIR or,
// when this file is run directly, by argv[2]. Three cases:
//   - nothing provided        -> the corpus tests skip with a reason, the fixture tests run;
//   - provided but unreadable -> the corpus tests FAIL, so a mistyped path is never a silent skip;
//   - provided and readable   -> the corpus tests pin the study's numbers exactly.
// The fixture tests build their reports in memory with the wire's shape.
import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { loadReports } from '../scripts/removal-replay.mjs'
import {
  auditReport, auditCorpus, declaredPairs, unitSidesOf, measureEncodings, liveInstances, replayReport,
  mergeByKey, ruleTable, identityOf, residueOf, bySkillOf, targetSetOf, declaredConsistencyOf,
  semanticsOf, conclusionsOf, risksOf
} from '../scripts/dispel-own-target-audit.mjs'

const units = [
  ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(index => ({ index, unitType: 1 })),
  { index: 11, unitType: 2 },
  { index: 13, unitType: 4 }
]
const add = (order, time, casterIndex, skillId, target, buffId, buffDuration = '99999999') => ({
  order, time, phase: 3, casterIndex, skillId,
  targets: [{ index: target, buffChanges: [{ buffId, remove: false, buffDuration }] }]
})
const remove = (order, time, casterIndex, skillId, target, buffId, buffDuration = '99999999') => ({
  order, time, phase: 7, casterIndex, skillId,
  targets: [{ index: target, buffChanges: [{ buffId, remove: true, buffDuration }] }]
})

// Three heroes of side 0 hold 501921. At 2,000 ms the caster (hero 1) cleanses itself and hero 2
// in two rows of one cast and leaves hero 3; at 3,000 ms it cleanses the last one.
const reportA = {
  id: 'a', units,
  actions: [
    add(1, 1000, 6, 501960, 1, 501921), add(2, 1000, 6, 501960, 2, 501921), add(3, 1000, 6, 501960, 3, 501921),
    remove(4, 2000, 1, 500645, 1, 501921), remove(5, 2000, 1, 500645, 2, 501921),
    remove(6, 3000, 1, 500645, 3, 501921)
  ]
}
// Two heroes and the Gorilla of side 0 hold 501921, hero 6 of side 1 holds it too, and hero 1
// holds a Murphy charge. At 2,000 ms hero 1 cleanses only itself; the charge row (not a declared
// pair) and the row against hero 6 (the other side) are not own-side casts of a declared pair.
// At 2,500 ms hero 2 casts the same skill and cleanses hero 1, which no longer holds the buff.
const reportB = {
  id: 'b', units,
  actions: [
    add(1, 1000, 6, 501960, 1, 501921), add(2, 1000, 6, 501960, 2, 501921), add(3, 1000, 6, 501960, 13, 501921),
    add(4, 1000, 1, 501960, 6, 501921), add(5, 1000, 6, 501960, 1, 500640),
    remove(6, 2000, 1, 500645, 1, 501921),
    remove(7, 2000, 1, 500705, 1, 500640),
    remove(8, 2000, 1, 500645, 6, 501921),
    remove(9, 2500, 2, 500645, 1, 501921)
  ]
}

// ── Instance replay fixtures (500655:501821 is a declared pair) ───────────────

const PAIR = new Set(['500655:501821'])
const SIDES = new Map([['500655:501821', 'ally']])
const absolute = () => 'absolute'
const uninformative = () => 'uninformative'
const castsOf = (report, kindOf = absolute) => replayReport(report, PAIR, kindOf).map(cast => ({ ...cast, report: report.id }))
const residueOfReport = (report, kindOf = absolute) => residueOf(mergeByKey(castsOf(report, kindOf)), SIDES, kindOf)

// Hero 1 holds two layers of 501821 (expiring at 3,500 and 4,500), hero 2 one. The cast at
// 2,500 ms names the 4,500 layer of hero 1 and the layer of hero 2; a later cast names the
// 3,500 layer hero 1 still holds.
const reportC = {
  id: 'c', units,
  actions: [
    add(1, 1000, 6, 501960, 1, 501821, '3500'), add(2, 2000, 6, 501960, 1, 501821, '4500'),
    add(3, 2000, 6, 501960, 2, 501821, '4500'),
    remove(4, 2500, 1, 500655, 1, 501821, '4500'), remove(5, 2500, 1, 500655, 2, 501821, '4500'),
    remove(6, 3000, 1, 500655, 1, 501821, '3500')
  ]
}
// Hero 1 holds two layers with the same expiry value. Two casts each name that value once.
const reportD = {
  id: 'd', units,
  actions: [
    add(1, 1000, 6, 501960, 1, 501821, '4000'), add(2, 1500, 6, 501960, 1, 501821, '4000'),
    remove(3, 2000, 1, 500655, 1, 501821, '4000'),
    remove(4, 3000, 1, 500655, 1, 501821, '4000')
  ]
}
// Hero 3 holds three live layers; one cast names two of them. Hero 4 holds two live layers and
// one cast names both.
const reportE = {
  id: 'e', units,
  actions: [
    add(1, 1000, 6, 501960, 3, 501821, '5000'), add(2, 1000, 6, 501960, 3, 501821, '6000'), add(3, 1000, 6, 501960, 3, 501821, '7000'),
    add(4, 1000, 6, 501960, 4, 501821, '5000'), add(5, 1000, 6, 501960, 4, 501821, '6000'),
    remove(6, 2000, 1, 500655, 3, 501821, '6000'), remove(7, 2000, 1, 500655, 3, 501821, '7000'),
    remove(8, 2000, 1, 500655, 4, 501821, '5000'), remove(9, 2000, 1, 500655, 4, 501821, '6000')
  ]
}
// The caster (hero 1) and hero 2 hold 501821; the cast cleanses the caster only.
const reportF = {
  id: 'f', units,
  actions: [
    add(1, 1000, 6, 501960, 1, 501821, '9000'), add(2, 1000, 6, 501960, 2, 501821, '9000'),
    remove(3, 2000, 1, 500655, 1, 501821, '9000')
  ]
}
// The same, but hero 2's only layer expired at 1,500 ms, before the cast.
const reportG = {
  id: 'g', units,
  actions: [
    add(1, 1000, 6, 501960, 1, 501821, '9000'), add(2, 1000, 6, 501960, 2, 501821, '1500'),
    remove(3, 2000, 1, 500655, 1, 501821, '9000')
  ]
}
// The caster (hero 3) holds nothing; heroes 1 and 2 hold 501821 and only hero 1 is cleansed.
const reportH = {
  id: 'h', units,
  actions: [
    add(1, 1000, 6, 501960, 1, 501821, '9000'), add(2, 1000, 6, 501960, 2, 501821, '9000'),
    remove(3, 2000, 3, 500655, 1, 501821, '9000')
  ]
}
// Only hero 2 holds 501821 and the cast does not cleanse it.
const reportI = {
  id: 'i', units,
  actions: [
    add(1, 1000, 6, 501960, 2, 501821, '9000'),
    remove(2, 2000, 1, 500655, 1, 501821, '9000')
  ]
}
// The caster (hero 1) and heroes 2 and 3 hold 501821. One cast of 500655 at 2,000 ms cleanses
// hero 1, then a hit action of another phase interrupts the run, then the same cast cleanses
// hero 2 and leaves hero 3.
const reportT = {
  id: 't', units,
  actions: [
    add(1, 1000, 6, 501960, 1, 501821, '9000'), add(2, 1000, 6, 501960, 2, 501821, '9000'), add(3, 1000, 6, 501960, 3, 501821, '9000'),
    remove(4, 2000, 1, 500655, 1, 501821, '9000'),
    { order: 5, time: 2000, phase: 2, casterIndex: 1, skillId: 500655, targets: [{ index: 6 }] },
    remove(6, 2000, 1, 500655, 2, 501821, '9000')
  ]
}

test('the audit reads the declared pairs, and neither the ASSUMPTION zone nor the blacklist', () => {
  const pairs = declaredPairs()
  assert.equal(pairs.size, 61)
  for (const key of ['501755:501740', '501755:501741', '501755:501921', '500645:501921', '502190:501820']) assert.ok(pairs.has(key), key)
  for (const key of ['501755:500640', '501755:500641', '724045:501820', '500661:501820']) assert.ok(!pairs.has(key), key)
})

test('a unit\'s side comes from its index range, never from its hero', () => {
  const { sides, types } = unitSidesOf({ units })
  assert.deepStrictEqual([1, 5, 6, 10, 11, 13].map(index => sides.get(index)), [0, 0, 1, 1, 0, 0])
  assert.deepStrictEqual([1, 11, 13].map(index => types.get(index)), [1, 2, 4])
  // A side that brings only the Gorilla of index 14 is side 1's.
  assert.equal(unitSidesOf({ units: [{ index: 14, unitType: 4 }] }).sides.get(14), 1)
  assert.equal(unitSidesOf({ units: [{ index: 12, unitType: 2 }] }).sides.get(12), 1)
})

test('rows of one millisecond, caster, skill and buff are one cast, compared with the carriers before it', () => {
  assert.deepStrictEqual(auditReport(reportA), [
    {
      time: 2000, caster: 1, skill: 500645, buff: 501921, targets: [1, 2],
      heroCarriers: [1, 2, 3], gorillaCarriers: [], heroLeft: [3], gorillaLeft: [], selfOnly: false
    },
    {
      // The caster no longer holds the buff, so cleansing the last carrier is not a self-only cast.
      time: 3000, caster: 1, skill: 500645, buff: 501921, targets: [3],
      heroCarriers: [3], gorillaCarriers: [], heroLeft: [], gorillaLeft: [], selfOnly: false
    }
  ])
  assert.deepStrictEqual(auditReport(reportB), [
    {
      time: 2000, caster: 1, skill: 500645, buff: 501921, targets: [1],
      heroCarriers: [1, 2], gorillaCarriers: [13], heroLeft: [2], gorillaLeft: [13], selfOnly: true
    },
    {
      time: 2500, caster: 2, skill: 500645, buff: 501921, targets: [1],
      heroCarriers: [2], gorillaCarriers: [13], heroLeft: [2], gorillaLeft: [13], selfOnly: false
    }
  ])
  // The rows are read in `order`, not in array order.
  const shuffled = { ...reportA, actions: [...reportA.actions].reverse() }
  assert.deepStrictEqual(auditReport(shuffled), auditReport(reportA))
  // Only the pairs it is given are casts.
  assert.deepStrictEqual(auditReport(reportA, new Set()), [])
  assert.deepStrictEqual(auditReport(reportA, new Set(['500645:501921'])), auditReport(reportA))
})

test('the totals count the casts with several hero carriers, and the Gorilla apart', () => {
  const { total, bySkill, casts } = auditCorpus([reportA, reportB])
  assert.equal(casts.length, 4)
  assert.deepStrictEqual(total, { casts: 4, multi: 2, multiAll: 0, multiLeft: 2, multiSelfOnly: 1, gorilla: 2, gorillaLeft: 2 })
  assert.deepStrictEqual(Object.keys(bySkill), ['500645'])
  assert.deepStrictEqual(bySkill[500645], total)
  assert.deepStrictEqual(auditCorpus([]).total, { casts: 0, multi: 0, multiAll: 0, multiLeft: 0, multiSelfOnly: 0, gorilla: 0, gorillaLeft: 0 })
  // A cast with exactly one hero carrier that it leaves is counted apart from `multiLeft`: the
  // second cast of report B leaves hero 2, and report I leaves its only carrier.
  assert.equal(auditCorpus([reportA, reportB]).singleHeroLeft, 1)
  assert.equal(auditCorpus([reportI]).singleHeroLeft, 1)
})

test('the instance replay takes the first instance in apply order whose expiry value the row names', () => {
  assert.deepStrictEqual(castsOf(reportC), [
    {
      key: '2500|1|500655|501821', time: 2500, caster: 1, skill: 500655, buff: 501821, family: 'purify', report: 'c',
      rows: [{ target: 1, expiry: '4500', layersBefore: 2, sameExpiryBefore: 1 }, { target: 2, expiry: '4500', layersBefore: 1, sameExpiryBefore: 1 }],
      carriers: [
        { index: 1, type: 1, instances: [{ expiry: '3500', order: 1, time: 1000 }, { expiry: '4500', order: 2, time: 2000 }], live: 2 },
        { index: 2, type: 1, instances: [{ expiry: '4500', order: 3, time: 2000 }], live: 1 }
      ]
    },
    {
      // Hero 2's layer went with the first cast; hero 1's older layer is still live at 3,000 ms.
      key: '3000|1|500655|501821', time: 3000, caster: 1, skill: 500655, buff: 501821, family: 'purify', report: 'c',
      rows: [{ target: 1, expiry: '3500', layersBefore: 1, sameExpiryBefore: 1 }],
      carriers: [{ index: 1, type: 1, instances: [{ expiry: '3500', order: 1, time: 1000 }], live: 1 }]
    }
  ])
  // Two layers under one expiry value: the first cast takes one of them, so the second cast
  // still finds a layer to name. Taking every layer would leave the second row unmatched.
  assert.deepStrictEqual(castsOf(reportD).map(cast => cast.rows), [
    [{ target: 1, expiry: '4000', layersBefore: 2, sameExpiryBefore: 2 }],
    [{ target: 1, expiry: '4000', layersBefore: 1, sameExpiryBefore: 1 }]
  ])
  assert.deepStrictEqual(identityOf([reportD], absolute), {
    rows: 2, newest: 2, superseded: 0, unmatched: 0, expiredNamed: 0,
    perBuff: { 501821: { rows: 2, newest: 2, superseded: 0, unmatched: 0, expiredNamed: 0, ownSide: 2, crossSide: 0 } }
  })
  // A row that names an older layer while a newer one is alive is counted as superseded.
  const older = {
    id: 'o', units,
    actions: [
      add(1, 1000, 6, 501960, 1, 501821, '3000'), add(2, 2000, 6, 501960, 1, 501821, '9000'),
      remove(3, 2500, 1, 500655, 1, 501821, '3000')
    ]
  }
  assert.deepStrictEqual(identityOf([older], absolute), {
    rows: 1, newest: 0, superseded: 1, unmatched: 0, expiredNamed: 0,
    perBuff: { 501821: { rows: 1, newest: 0, superseded: 1, unmatched: 0, expiredNamed: 0, ownSide: 1, crossSide: 0 } }
  })
})

test('the candidate rules are judged cast by cast', () => {
  const blank = { casts: 0, rows: 0, haAgree: 0, haDisagree: 0, hbAgree: 0, hbDisagree: 0, hcMixed: 0, hdAgree: 0, hdDisagree: 0, multiLiveCarrierHits: 0, sameKeyMulti: 0, maxRowsPerCarrier: 0 }
  // One row from a carrier with two live layers: H-a holds, H-b is refuted, nothing is mixed.
  assert.deepStrictEqual(ruleTable(castsOf(reportC)).purify, {
    ...blank, casts: 2, rows: 3, haAgree: 2, hbAgree: 1, hbDisagree: 1, hdAgree: 2, multiLiveCarrierHits: 1, maxRowsPerCarrier: 1
  })
  // Two rows from a carrier with three live layers and two rows from one with two: H-a is
  // refuted on both casts, H-b on the first only, and the first cast is a mix.
  assert.deepStrictEqual(ruleTable(castsOf(reportE)).purify, {
    ...blank, casts: 1, rows: 4, haAgree: 0, haDisagree: 1, hbAgree: 0, hbDisagree: 1, hcMixed: 1, hdAgree: 1, multiLiveCarrierHits: 2, maxRowsPerCarrier: 2
  })
  // Two layers under one expiry value are a same-key stack.
  assert.equal(ruleTable(castsOf(reportD)).purify.sameKeyMulti, 1)
  assert.deepStrictEqual(ruleTable([]).dva, blank)
})

test('a left carrier is false residue, a self-only cast or a partial purification', () => {
  const blank = { multiCasts: 0, multiLeft: 0, falseResidue: 0, selfOnly: { total: 0, self: 0, ally: 0 }, partial: { total: 0, casterHit: 0, casterNotHit: 0 }, overClearCasts: 0, undecidableCasts: 0, liveCarriers: 0, liveCarrierLayers: {}, singleHeroLeft: 0 }
  // The caster was the only unit cleansed and a live carrier was left.
  assert.deepStrictEqual(residueOfReport(reportF), {
    ...blank, multiCasts: 1, multiLeft: 1, selfOnly: { total: 1, self: 0, ally: 1 }, overClearCasts: 1, liveCarriers: 1, liveCarrierLayers: { 1: 1 }
  })
  // The left carrier's only layer had expired before the cast.
  assert.deepStrictEqual(residueOfReport(reportG), { ...blank, multiCasts: 1, multiLeft: 1, falseResidue: 1 })
  // Someone other than the caster was cleansed and a live carrier was left.
  assert.deepStrictEqual(residueOfReport(reportH), {
    ...blank, multiCasts: 1, multiLeft: 1, partial: { total: 1, casterHit: 0, casterNotHit: 1 }, overClearCasts: 1, liveCarriers: 1, liveCarrierLayers: { 1: 1 }
  })
  // An uninformative expiry cannot decide liveness, so the same cast is counted as undecided.
  assert.equal(residueOfReport(reportF, uninformative).undecidableCasts, 1)
  // A cast with one hero carrier that it leaves is outside the multi-carrier split.
  assert.deepStrictEqual(residueOfReport(reportI), { ...blank, singleHeroLeft: 1 })
  // Two runs of one key, split by an action of another phase, are one cast of the first half
  // with the rows of both: the caster and hero 2 were cleansed, hero 3 was left.
  assert.equal(castsOf(reportT).length, 2)
  assert.deepStrictEqual(residueOfReport(reportT), {
    ...blank, multiCasts: 1, multiLeft: 1, partial: { total: 1, casterHit: 1, casterNotHit: 0 }, overClearCasts: 1, liveCarriers: 1, liveCarrierLayers: { 1: 1 }
  })
})

test('the expiry encoding of buffDuration is measured from the add rows', () => {
  const encodings = measureEncodings([{
    id: 'x', units,
    actions: [
      // No timestamp at all, one value: a permanent sentinel.
      add(1, null, 6, 501745, 1, 501740, '99999999'), add(2, null, 6, 501745, 1, 501740, '99999999'),
      // The sentinel moved by the add time: one constant offset equal to the sentinel.
      add(3, 1000, 6, 501960, 2, 501921, '100000999'), add(4, 2000, 6, 501960, 2, 501921, '100001999'),
      // A varying offset, and a fixed lifetime that is not the sentinel: both are real expiries.
      add(5, 1000, 6, 501960, 3, 501820, '3000'), add(6, 2000, 6, 501960, 3, 501820, '9000'),
      add(7, 1000, 6, 501960, 4, 501821, '10000'), add(8, 2000, 6, 501960, 4, 501821, '11000')
    ]
  }])
  assert.deepStrictEqual(Object.fromEntries(encodings), {
    501740: { kind: 'sentinel', grants: 2, timed: 0, reports: 1, distinctExpiry: 1, deltaMin: null, deltaMax: null },
    501921: { kind: 'uninformative', grants: 2, timed: 2, reports: 1, distinctExpiry: 2, deltaMin: 99999999, deltaMax: 99999999 },
    501820: { kind: 'absolute', grants: 2, timed: 2, reports: 1, distinctExpiry: 2, deltaMin: 2000, deltaMax: 7000 },
    501821: { kind: 'absolute', grants: 2, timed: 2, reports: 1, distinctExpiry: 2, deltaMin: 9000, deltaMax: 9000 }
  })
  const instances = [{ expiry: '3000' }, { expiry: '4000' }, { expiry: '9000' }]
  assert.equal(liveInstances(instances, 'absolute', 3500), 2)
  assert.equal(liveInstances(instances, 'absolute', 9000), 0)
  // A sentinel never expires; an uninformative or unknown value cannot decide, so all count.
  for (const kind of ['sentinel', 'uninformative', 'unknown']) assert.equal(liveInstances(instances, kind, 9000), 3, kind)
})

test('the sweep rate, the target set and the declared side are read per cast', () => {
  // Three casts of the pair: the caster-only cast of report F leaves a live hero carrier, and
  // both casts of report C clear every live hero carrier they have (two, then one).
  const casts = mergeByKey([...castsOf(reportF), ...castsOf(reportC)])
  assert.deepStrictEqual(bySkillOf(casts, SIDES).pairs, {
    '500655:501821': { declaredSide: 'ally', casts: 3, reports: 2, liveHeroCasts: 3, fullSweep: 2, subset: 1, noLiveHeroCarrier: 0, maxRowsPerCarrier: 1, maxLiveHeroes: 2 }
  })
  assert.deepStrictEqual(declaredConsistencyOf(casts, SIDES), { 'decl=ally selfOnly=true casterHit=true': 2, 'decl=ally selfOnly=false casterHit=true': 1 })
  // The caster's own non-removal actions of the same millisecond target nobody here.
  assert.deepStrictEqual(targetSetOf([reportF, reportC], casts), { casts: 3, allCleansedCoTargeted: 0, noneCoTargeted: 3, partial: 0 })
})

test('every conclusion carries its backing: measured with counts, a reading, or unchecked', () => {
  const semantics = semanticsOf([reportA, reportB])
  const conclusions = conclusionsOf(semantics)
  assert.deepStrictEqual([...new Set(conclusions.map(c => c.status))].sort(), ['measured', 'reading', 'unchecked'])
  for (const c of conclusions) {
    assert.ok(c.text.length > 0)
    if (c.status === 'measured') assert.match(c.text, /\d/, c.text)
  }
  const risks = risksOf(semantics)
  assert.equal(risks.length, 3)
  assert.match(risks[0], /full sweep over-clears on \d+ casts/)
  assert.match(risks[1], /buffDuration must be read per buff id/)
  assert.match(risks[2], /target set of a cast is still undetermined/)
})

// ── Corpus pins ──────────────────────────────────────────────────────────────

const decodedDir = (process.argv[2] || process.env.REMOVAL_REPLAY_DECODED_DIR || '').trim()
const corpusProvided = decodedDir.length > 0
const corpusExists = corpusProvided && existsSync(decodedDir)
const needCorpus = corpusProvided
  ? false
  : 'no decoded-dir: set REMOVAL_REPLAY_DECODED_DIR, or pass one as argv[2] when running this file directly, to pin the corpus numbers'

let cached = null
const semantics = () => cached ?? (cached = semanticsOf(loadReports(decodedDir)))

function corpusTest (name, fn) {
  test(name, { skip: needCorpus }, () => {
    if (!corpusExists) assert.fail(`decoded-dir "${decodedDir}" was provided but cannot be read`)
    return fn()
  })
}

corpusTest('the corpus reproduces the audit totals', () => {
  const s = semantics()
  assert.deepStrictEqual(s.audit, {
    total: { casts: 2567, multi: 387, multiAll: 242, multiLeft: 145, multiSelfOnly: 97, gorilla: 141, gorillaLeft: 51 },
    singleHeroLeft: 3
  })
  assert.equal(s.mapCasts, 2567)
  assert.equal(s.runCasts, 2571)
})

corpusTest('one layer per carrier holds on every cast; every live layer and a mix are refuted', () => {
  const { run, map } = semantics().rules
  assert.deepStrictEqual(run.purify, {
    casts: 641, rows: 1114, haAgree: 641, haDisagree: 0, hbAgree: 629, hbDisagree: 12, hcMixed: 0,
    hdAgree: 641, hdDisagree: 0, multiLiveCarrierHits: 12, sameKeyMulti: 0, maxRowsPerCarrier: 1
  })
  assert.deepStrictEqual(map.purify, {
    casts: 637, rows: 1114, haAgree: 637, haDisagree: 0, hbAgree: 625, hbDisagree: 12, hcMixed: 0,
    hdAgree: 637, hdDisagree: 0, multiLiveCarrierHits: 12, sameKeyMulti: 0, maxRowsPerCarrier: 1
  })
  assert.deepStrictEqual(run.dva, {
    casts: 1930, rows: 1930, haAgree: 1930, haDisagree: 0, hbAgree: 184, hbDisagree: 1746, hcMixed: 0,
    hdAgree: 1930, hdDisagree: 0, multiLiveCarrierHits: 1746, sameKeyMulti: 1746, maxRowsPerCarrier: 1
  })
})

corpusTest('every removal row of the five ids names the newest live layer of its target', () => {
  const i = semantics().identity
  assert.deepStrictEqual({ rows: i.rows, newest: i.newest, superseded: i.superseded, unmatched: i.unmatched, expiredNamed: i.expiredNamed },
    { rows: 3090, newest: 3090, superseded: 0, unmatched: 0, expiredNamed: 0 })
  assert.deepStrictEqual(Object.fromEntries(Object.entries(i.perBuff).map(([id, p]) => [id, [p.rows, p.newest, p.superseded, p.unmatched, p.ownSide, p.crossSide]])), {
    501740: [965, 965, 0, 0, 965, 0],
    501741: [965, 965, 0, 0, 965, 0],
    501820: [240, 240, 0, 0, 239, 1],
    501821: [693, 693, 0, 0, 693, 0],
    501921: [227, 227, 0, 0, 227, 0]
  })
})

corpusTest('the 145 casts that left a hero carrier are false residue, self-only casts and partial purifications', () => {
  assert.deepStrictEqual(semantics().residue, {
    multiCasts: 387, multiLeft: 145, falseResidue: 28,
    selfOnly: { total: 93, self: 36, ally: 57 }, partial: { total: 24, casterHit: 7, casterNotHit: 17 },
    overClearCasts: 117, undecidableCasts: 5, liveCarriers: 182, liveCarrierLayers: { 1: 182 }, singleHeroLeft: 3
  })
})

corpusTest('a full sweep matches the wire on 2,422 of the 2,567 casts and over-clears on 117', () => {
  const s = semantics()
  assert.equal(s.audit.total.casts - s.audit.total.multiLeft, 2422)
  assert.equal(s.residue.overClearCasts, 117)
  assert.equal(s.residue.multiLeft - s.residue.falseResidue, s.residue.overClearCasts)
})

corpusTest('by buff id: 501820 is decidable, 501821 and 501921 never show two layers', () => {
  const b = semantics().byBuff
  assert.deepStrictEqual(b[501820], {
    rows: 215, layers2plus: 134, sameKeyMulti: 0, maxLayersBefore: 10, multiRows: 134, maxExpiry: 134, lastGranted: 134, neither: 0,
    decidable: 12, removedLaterBeforeExpiry: 0, survivedToExpiry: 12
  })
  assert.deepStrictEqual(b[501821], {
    rows: 672, layers2plus: 0, sameKeyMulti: 0, maxLayersBefore: 1, multiRows: 0, maxExpiry: 0, lastGranted: 0, neither: 0,
    decidable: 0, removedLaterBeforeExpiry: 0, survivedToExpiry: 0
  })
  assert.deepStrictEqual(b[501921], {
    rows: 227, layers2plus: 0, sameKeyMulti: 0, maxLayersBefore: 1, multiRows: 0, maxExpiry: 0, lastGranted: 0, neither: 0,
    decidable: 0, removedLaterBeforeExpiry: 0, survivedToExpiry: 0
  })
  for (const id of [501740, 501741]) {
    assert.deepStrictEqual([b[id].rows, b[id].layers2plus, b[id].sameKeyMulti, b[id].maxLayersBefore], [965, 873, 873, 10], String(id))
  }
})

corpusTest('by skill: 500655 sweeps every live hero carrier, 501765 and 501562 clear the caster', () => {
  const k = semantics().bySkill
  assert.deepStrictEqual(k.pairs['500655:501821'], { declaredSide: 'ally', casts: 43, reports: 26, liveHeroCasts: 43, fullSweep: 43, subset: 0, noLiveHeroCarrier: 0, maxRowsPerCarrier: 1, maxLiveHeroes: 3 })
  assert.deepStrictEqual(k.pairs['501765:501821'], { declaredSide: 'self', casts: 30, reports: 12, liveHeroCasts: 30, fullSweep: 2, subset: 28, noLiveHeroCarrier: 0, maxRowsPerCarrier: 1, maxLiveHeroes: 3 })
  assert.deepStrictEqual(k.pairs['501562:501821'], { declaredSide: 'self', casts: 9, reports: 7, liveHeroCasts: 9, fullSweep: 1, subset: 8, noLiveHeroCarrier: 0, maxRowsPerCarrier: 1, maxLiveHeroes: 3 })
  assert.deepStrictEqual(k.byBuff, {
    501820: { pairs: 23, casts: 215, liveHeroCasts: 146, fullSweep: 146, subset: 0, noLiveHeroCarrier: 69, maxLiveHeroes: 1 },
    501821: { pairs: 15, casts: 379, liveHeroCasts: 379, fullSweep: 266, subset: 113, noLiveHeroCarrier: 0, maxLiveHeroes: 3 },
    501921: { pairs: 21, casts: 43, liveHeroCasts: 43, fullSweep: 38, subset: 5, noLiveHeroCarrier: 0, maxLiveHeroes: 5 }
  })
  assert.deepStrictEqual(k.all, { casts: 637, liveHeroCasts: 568, fullSweep: 450, subset: 118, noLiveHeroCarrier: 69, maxRowsPerCarrier: 1 })
})

corpusTest('buffDuration has three encodings and they are read per buff id', () => {
  const e = semantics().encodings
  assert.deepStrictEqual(Object.fromEntries(Object.entries(e).map(([id, x]) => [id, [x.kind, x.grants, x.timed, x.reports, x.distinctExpiry, x.deltaMin, x.deltaMax]])), {
    500640: ['uninformative', 1190, 1190, 75, 243, 99999999, 99999999],
    500641: ['uninformative', 800, 800, 36, 247, 99999999, 99999999],
    501740: ['sentinel', 1036, 0, 87, 1, null, null],
    501741: ['sentinel', 1036, 0, 87, 1, null, null],
    501820: ['absolute', 569, 569, 80, 261, 2000, 2000],
    501821: ['absolute', 711, 711, 76, 9, 9000, 9000],
    501921: ['uninformative', 530, 530, 73, 14, 99999999, 99999999]
  })
})

corpusTest('the target set of a cast is not the same-millisecond target set of the caster', () => {
  const s = semantics()
  assert.deepStrictEqual(s.targetSet, { casts: 641, allCleansedCoTargeted: 286, noneCoTargeted: 354, partial: 1 })
  assert.deepStrictEqual(s.declared, {
    'decl=ally selfOnly=false casterHit=false': 315,
    'decl=ally selfOnly=false casterHit=true': 124,
    'decl=self selfOnly=true casterHit=true': 106,
    'decl=ally selfOnly=true casterHit=true': 82,
    'decl=self selfOnly=false casterHit=true': 10
  })
})
