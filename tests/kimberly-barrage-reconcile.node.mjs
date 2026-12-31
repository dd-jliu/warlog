// WL-TASK-004 node gate for scripts/kimberly-barrage-reconcile.mjs (phase 1, read-only).
// Run with: node tests/kimberly-barrage-reconcile.node.mjs
//
// Covers: branch isolation of 500955 against every other skill, the cast shape (launch rows,
// main hits, bullet rows, splash rows), the splash gate, the stack-driven launch count, the
// release clock, the Codex single-report signature, evidence classification, byte-identical
// output and the hygiene of the tool's own source and output.
//
// Portability: the corpus is only read when WARLOG_BARRAGE_LIST (or an argument) points at a
// list file. Two distinct cases:
//   - no list provided (clean checkout) -> corpus tests SKIP with a reason, exit 0;
//   - a list IS provided but cannot be loaded -> corpus tests FAIL (non-zero exit), so a
//     mistyped path is never silently treated as "no corpus".
// The fixture tests below run with or without a corpus. They read no path of this machine;
// the CLI test writes its own empty list under the OS temp directory and removes it again.

import test from 'node:test'
import assert from 'node:assert/strict'
import os from 'node:os'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  analyze, format, resolveListPath, classifyEvidence, decode, run, parseArgs
} from '../scripts/kimberly-barrage-reconcile.mjs'

// ── corpus loading ───────────────────────────────────────────────────────────

const LIST = resolveListPath(process.argv[2])
const corpusProvided = !!LIST
let corpus = null
let loadError = null
if (corpusProvided) {
  try {
    corpus = decode(LIST)
  } catch (e) {
    loadError = e
  }
}
const res = corpus ? analyze(corpus.reports) : null
if (res) {
  res.listed = corpus.listed
  res.skipped = corpus.skipped
}
const skipNoCorpus = corpusProvided ? false : 'set WARLOG_BARRAGE_LIST to a scan-list.txt to run corpus assertions'

function corpusTest (name, fn) {
  test(name, { skip: skipNoCorpus }, () => {
    if (loadError) throw new Error(`WARLOG_BARRAGE_LIST is set but the corpus could not be loaded (${loadError.code || 'error'})`)
    return fn()
  })
}

// ── fixtures ─────────────────────────────────────────────────────────────────

const ATTACK = 1000
const MAIN_DAMAGE = 1000   // 1.0 x attack
const SPLASH_DAMAGE = 50   // 5% of the main hit

function unit (index, unitType = 1, attack = ATTACK) {
  return {
    index, unitType, heroId: unitType === 1 ? 50009 : 1000000, maxHp: 1000000, hpAfter: null,
    effects: attack == null ? [] : [{ effectId: 50015, value: attack }], skills: []
  }
}

function roster () {
  // Side 0: heroes 1-5, gorilla 13. Side 1: heroes 6-10, gorilla 14.
  return [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => unit(i)).concat([unit(13, 4), unit(14, 4)])
}

let orderCounter = 0
function row (time, casterIndex, phase, extra = {}) {
  const a = {
    id: extra.id ?? 1,
    order: ++orderCounter,
    time,
    casterIndex,
    phase,
    skillId: extra.skillId ?? 500955,
    targets: extra.targets ?? []
  }
  if (extra.effectId !== null) a.effectId = extra.effectId ?? 5009550
  if (extra.actionParamType != null) a.actionParamType = extra.actionParamType
  if (extra.bulletIndex != null) a.bulletIndex = extra.bulletIndex
  return a
}

// One barrage cast: a phase-11 registration under its own id, one phase-1 row, `launches`
// phase-5 rows on the 100 ms grid from +200 ms, then one main hit per row (plus one) from
// +900 ms. With `splashFrom` set, every main hit at or after that time also gets a phase-6
// row (bulletIndex = the main target) and a param-3 splash row 20 ms later.
// `arrival` picks the hit targets: 'shifted' walks the roster one step on from the launch
// row (hit i names targets[(i + 1) % n]); 'launched' makes the first hit the declared target
// and hit i the target of launch row i - 1, so the launch multiset is contained in the hits.
function barrageCast ({
  id, caster, time, launches = 15, mainHits = launches + 1, splashFrom = null,
  targets = [6, 7, 8, 9, 10, 14], registration = true, arrival = 'shifted'
}) {
  const rows = []
  if (registration) rows.push(row(time, caster, 11, { id: id + 9000, effectId: null }))
  rows.push(row(time, caster, 1, { id, targets: [{ index: targets[0] }] }))
  for (let i = 0; i < launches; i++) {
    rows.push(row(time + 200 + 100 * i, caster, 5, { id, targets: [{ index: targets[i % targets.length] }] }))
  }
  for (let i = 0; i < mainHits; i++) {
    const t = arrival === 'launched'
      ? targets[i === 0 ? 0 : (i - 1) % targets.length]
      : targets[(i + 1) % targets.length]
    const at = time + 900 + 100 * i
    rows.push(row(at, caster, 2, { id, targets: [{ index: t, damage: MAIN_DAMAGE }] }))
    if (splashFrom != null && at >= splashFrom) {
      const others = targets.filter(x => x !== t).slice(0, 3)
      rows.push(row(at, caster, 6, { id, bulletIndex: t, targets: others.map(index => ({ index })) }))
      rows.push(row(at + 20, caster, 2, {
        id, actionParamType: 3, targets: others.map(index => ({ index, damage: SPLASH_DAMAGE }))
      }))
    }
  }
  return rows
}

function stackRow (time, caster, id) {
  return [row(time, caster, 3, { id, skillId: 500945, effectId: 5009450, targets: [{ index: caster, buffChanges: [{ buffId: 500942 }] }] })]
}
function stateCast (time, caster, id) {
  return [row(time, caster, 1, { id, skillId: 500960, effectId: 5009600, targets: [{ index: caster }] })]
}
function otherCast (time, caster, id, skillId = 500945) {
  return [row(time, caster, 1, { id, skillId, effectId: skillId * 10, targets: [{ index: caster }] })]
}

function report (id, actions, units = roster()) {
  orderCounter = 0
  return { id, version: 8, type: 8, duration: 60, units, actions }
}

// Report A: one unbuffed cast (15 launches, 16 main hits) and one buffed splash cast
// (2 stacks -> 19 launches, 20 main hits, each with a bullet row and a splash row).
function reportA ({ splashFrom = 18180, stateTime = 17000 } = {}) {
  return report('A', [
    ...barrageCast({ id: 1, caster: 2, time: 9090, arrival: 'launched' }),
    ...stackRow(12000, 2, 501), ...stackRow(13000, 2, 502),
    ...stateCast(stateTime, 2, 503),
    ...barrageCast({ id: 2, caster: 2, time: 18180, launches: 19, splashFrom, arrival: 'launched' }),
    ...otherCast(30000, 2, 504)
  ])
}
// Report B: another report, another caster, 1 stack -> 17 launches, 18 main hits, no splash.
function reportB () {
  return report('B', [
    ...stackRow(1000, 7, 601),
    ...barrageCast({ id: 3, caster: 7, time: 9090, launches: 17, targets: [1, 2, 3, 4, 5, 13] }),
    ...otherCast(30000, 7, 602)
  ])
}
// Report C: a cast cut short by the end of the report.
function reportC () {
  return report('C', [
    ...barrageCast({ id: 4, caster: 2, time: 9090, launches: 15, mainHits: 5 }),
    ...otherCast(11000, 2, 701)
  ])
}

// Report E: 15 launch rows but more main hits than the stream explains (launches + 2 or
// launches + 3), with or without splash rows. The caster acts again at 30000 ms and the
// report runs on, so neither censor flag applies: only the settled definition excludes it.
function reportE ({ mainHits = 18, splash = false } = {}) {
  return report('E', [
    ...barrageCast({ id: 5, caster: 2, time: 9090, launches: 15, mainHits, splashFrom: splash ? 9090 : null }),
    ...otherCast(30000, 2, 901)
  ])
}

const finding = (r, id) => r.findings.find(f => f.id === id)

// ── Step A fixtures ──────────────────────────────────────────────────────────
// A 500945 critical hit (phase-2 row carrying crit) and a phase-3 row applying a buff on the
// caster. The buff rows carry their own action id, exactly as the corpus does.
function critRow (time, caster, id, target = 6) {
  return [row(time, caster, 2, { id, skillId: 500945, effectId: 5009450, targets: [{ index: target, damage: 100, crit: true }] })]
}
function ampRow (time, caster, id) {
  return [row(time, caster, 3, { id, skillId: 500945, effectId: 5009450, targets: [{ index: caster, buffChanges: [{ buffId: 500940 }] }] })]
}
function rosterWithState (caster) {
  return roster().map(u => (u.index === caster ? { ...u, skills: [{ skillId: 500960, skillLv: 1, slot: 6 }] } : u))
}
// Report F: caster 2 carries 500960, lands 5 critical hits each granting 500940, and casts
// 500960 at the 4th and at the 5th application.
function reportF () {
  return report('F', [
    ...critRow(1000, 2, 11), ...ampRow(1000, 2, 21),
    ...critRow(2000, 2, 12), ...ampRow(2000, 2, 22),
    ...critRow(3000, 2, 13), ...ampRow(3000, 2, 23),
    ...critRow(4000, 2, 14), ...ampRow(4000, 2, 24),
    ...stateCast(4000, 2, 25),
    ...critRow(5000, 2, 15), ...ampRow(5000, 2, 26),
    ...stateCast(5000, 2, 27)
  ], rosterWithState(2))
}
// Report G: the same rows for a caster that does not carry 500960.
function reportG () {
  return report('G', [
    ...critRow(1000, 2, 31), ...ampRow(1000, 2, 41),
    ...critRow(2000, 2, 32), ...ampRow(2000, 2, 42),
    ...critRow(3000, 2, 33), ...ampRow(3000, 2, 43),
    ...critRow(4000, 2, 34), ...ampRow(4000, 2, 44),
    ...stateCast(4000, 2, 45)
  ])
}
// Report H: one cast whose splash row lands on two targets with different defence, next to two
// non-critical main hits whose higher-defence target takes the lower damage.
function reportH ({ defence = { 6: 1000, 7: 2000, 8: 1500 }, splashDamage = 45 } = {}) {
  const units = roster().map(u => (u.index in defence
    ? { ...u, effects: [...u.effects, { effectId: 50017, value: defence[u.index] }] }
    : u))
  const splash = Array.isArray(splashDamage) ? splashDamage : [splashDamage, splashDamage]
  return report('H', [
    row(1000, 2, 1, { id: 1, targets: [{ index: 6 }] }),
    row(1100, 2, 2, { id: 1, targets: [{ index: 6, damage: 900 }] }),
    row(1200, 2, 2, { id: 1, targets: [{ index: 7, damage: 400 }] }),
    row(1200, 2, 6, { id: 1, bulletIndex: 6, targets: [{ index: 7 }, { index: 8 }] }),
    row(1220, 2, 2, { id: 1, actionParamType: 3, targets: [{ index: 7, damage: splash[0] }, { index: 8, damage: splash[1] }] })
  ], units)
}


// ── fixture tests: always run ────────────────────────────────────────────────

test('no corpus list resolves when neither argument nor env is set', () => {
  const saved = process.env.WARLOG_BARRAGE_LIST
  try {
    delete process.env.WARLOG_BARRAGE_LIST
    assert.equal(resolveListPath(undefined), null)
    assert.equal(resolveListPath('   '), null)
    assert.equal(resolveListPath(' explicit.txt '), 'explicit.txt')
    process.env.WARLOG_BARRAGE_LIST = ' from-env.txt '
    assert.equal(resolveListPath(undefined), 'from-env.txt')
    assert.equal(resolveListPath('explicit.txt'), 'explicit.txt', 'the argument wins over the environment')
  } finally {
    if (saved !== undefined) process.env.WARLOG_BARRAGE_LIST = saved
    else delete process.env.WARLOG_BARRAGE_LIST
  }
})

test('cross-report evidence needs two reports and two caster instances', () => {
  assert.equal(classifyEvidence(0, 0), 'insufficient')
  assert.equal(classifyEvidence(1, 9), 'insufficient')
  assert.equal(classifyEvidence(9, 1), 'insufficient')
  assert.equal(classifyEvidence(2, 2), 'confirmed')
})

test('an empty corpus analyses to zeros without reading anything', () => {
  const r = analyze([])
  assert.equal(r.casts.casts, 0)
  assert.equal(r.branches.barrage.rows, 0)
  assert.equal(r.findings.length > 0, true)
  assert.match(format(r), /Phase 1 is read-only/)
})

test('branch isolation keeps 500955 rows apart from every other skill', () => {
  const r = analyze([reportA(), reportB()])
  const b = r.branches.barrage.classes
  assert.equal(r.branches.barrage.rows, 2 + 15 + 16 + 19 + 20 + 20 + 20 + 2 + 1 + 1 + 17 + 18)
  assert.deepEqual([b.P1.rows, b.P2.rows, b.P2param3.rows, b.P5.rows, b.P6.rows, b.P11.rows, b.P7.rows],
    [3, 54, 20, 51, 20, 3, 0])
  assert.equal(b.P6.bulletRows, 20, 'every 500955 phase-6 row carries bulletIndex')
  assert.equal(r.branches.barrage.casts, 3)
  assert.equal(r.branches.barrage.castReports, 2)
  assert.equal(r.branches.barrage.castInstances, 2)
  assert.equal(r.branches.barrage.effectRows, r.branches.barrage.rows - 3, 'only the phase-11 rows lack the effect id')
  // Other skills: 500945 phase-3 rows (3), 500960 phase-1 (1), other phase-1 casts (2).
  const o = r.branches.other
  assert.equal(o.rows, 6)
  assert.equal(o.classes.P1.rows, 3)
  assert.equal(o.classes.P2param3.rows, 0, 'actionParamType 3 is a 500955 branch')
  assert.equal(o.casts, 3, 'one cast per action id that carries a phase-1 row')
  assert.equal(r.branches.noSkill.rows, 0)
  assert.deepEqual(r.otherP5P6, [], 'no other skill in the fixtures carries P5, P6, param 3 or bulletIndex')
})

test('a phase-11 row is a registration of the phase-1 row, not a second cast', () => {
  const r = analyze([reportA()])
  assert.equal(r.p11.rows, 2)
  assert.equal(r.p11.paired, 2)
  assert.equal(r.p11.unpaired, 0)
  assert.equal(r.groupsWithoutP1.p11, 2)
  assert.equal(r.casts.casts, 2)
  assert.equal(finding(r, 'p11-registration').cls, 'consistent')
})

test('an unbuffed cast is 15 launch rows and 16 main hits; the count follows the stack buff', () => {
  const r = analyze([reportA()])
  assert.equal(r.casts.casts, 2)
  assert.equal(r.casts.settled, 2)
  assert.deepEqual([...r.casts.launchHist], [[15, 1], [19, 1]])
  assert.deepEqual([...r.casts.mainHist], [[16, 1], [20, 1]])
  assert.deepEqual([...r.casts.mainMinusLaunch], [[1, 2]])
  assert.equal(r.casts.at16.casts, 1)
  assert.equal(r.casts.base16.casts, 1, 'the 16-hit cast is the one with 0 stacks and no splash row')
  assert.equal(r.casts.over16.casts, 1)
  const byStacks = Object.fromEntries(r.casts.stackRows.map(s => [s.stacks, [...s.launches]]))
  assert.deepEqual(byStacks, { 0: [[15, 1]], 2: [[19, 1]] })
  assert.equal(r.casts.stackExact.casts, 2)
  assert.equal(r.casts.stackLow.casts, 2)
  assert.equal(r.casts.stackResidual.length, 0)
  assert.equal(finding(r, 'count-base-16').cls, 'consistent')

  // Where the stacks come from: a 500942 application coincides with a 500945 critical hit of
  // the same unit; below the cap every critical hit carries one; at or above the cap none may.
  const hit = (time, caster, id, { crit = true, apply = true } = {}) => [
    row(time, caster, 2, { id, skillId: 500945, effectId: 5009450, targets: [{ index: caster === 2 ? 6 : 1, damage: 100, crit: crit ? 1 : 0 }] }),
    ...(apply ? [row(time, caster, 3, { id: id + 1, skillId: 500945, effectId: 5009450, targets: [{ index: caster, buffChanges: [{ buffId: 500942 }] }] })] : [])
  ]
  const seven = [1000, 2000, 3000, 4000, 5000, 6000, 7000]
  const six = [1000, 2000, 3000, 4000, 5000, 6000]
  const mech = analyze([report('M', [
    // Caster 2: two grants, a non-critical hit, a critical hit without a grant, a grant without a hit.
    ...hit(1000, 2, 11), ...hit(2000, 2, 13), ...hit(3000, 2, 15, { crit: false, apply: false }),
    ...hit(4000, 2, 17, { apply: false }),
    row(5000, 2, 3, { id: 19, skillId: 500945, effectId: 5009450, targets: [{ index: 2, buffChanges: [{ buffId: 500942 }] }] }),
    // Caster 7: seven critical hits, five grants: the cap.
    ...seven.flatMap((time, i) => hit(time, 7, 31 + 2 * i, { apply: i < 5 })),
    // Caster 8: six critical hits, six grants: one grant above the cap.
    ...six.flatMap((time, i) => hit(time, 8, 51 + 2 * i))
  ])])
  const ms = mech.mechanism.stack
  assert.equal(ms.units, 3)
  assert.equal(ms.applications, 14)
  assert.equal(ms.withCritHit, 13)
  assert.equal(ms.withoutCritHit, 1, 'the grant at 5000 ms has no critical hit')
  assert.deepEqual([...ms.sources], [['500945 P3', 14]])
  assert.equal(ms.critHits, 16, 'the non-critical hit is not counted')
  assert.equal(ms.critsWithoutAppBelowCap, 1, 'the critical hit at 4000 ms carries no grant')
  assert.equal(ms.appsAboveCap, 1, 'the sixth grant of caster 8 is above the cap')
  assert.equal(ms.unitsCountEqualsMin5Crits, 2, 'casters 2 and 7 hold exactly min(5, critical hits)')
  assert.equal(ms.unitsAtCap, 2)
  assert.equal(ms.maxPerUnit, 6)
})

test('a settled splash cast pairs every bullet row with one splash row 20 ms later', () => {
  const r = analyze([reportA()])
  const s = r.casts.splash
  assert.equal(s.casts, 1)
  assert.equal(s.settledCasts, 1)
  assert.equal(s.splashRows, 20)
  assert.equal(s.splashHits, 60, 'three targets per splash row')
  assert.equal(s.splashHitsPerSettledSplashCast.median, 60)
  assert.equal(s.totalHitRowsPerSettledSplashCast.median, 80)
  const p = r.pairing
  assert.equal(p.p6, 20)
  assert.equal(p.p6Matched, 20)
  assert.equal(p.p6MatchedExact, 20)
  assert.equal(p.p6MatchedSubset, 0)
  assert.equal(p.p3, 20)
  assert.deepEqual([...p.delays], [[20, 20]])
  assert.equal(p.equalDamageRows, 20)
  assert.equal(p.ratioChecked, 20)
  assert.equal(p.ratioWithin1, 20, 'splash damage is 5% of the main hit')
  const b = r.bullet
  assert.equal(b.rows, 20)
  assert.equal(b.uniqueMain, 20)
  assert.equal(b.indexEqualsMainTarget, 20, 'bulletIndex is the main-hit target index')
  assert.equal(b.mainTargetAbsent, 20, 'the main target is not among the splash targets')
  assert.deepEqual([...b.targetCounts], [[3, 20]])
})

test('a splash row settles on a subset when a target is gone, and stays unmatched otherwise', () => {
  const a = reportA()
  // Drop one splash target from one splash row: its bullet row now lists three, the row two.
  const splash = a.actions.filter(x => x.phase === 2 && x.actionParamType === 3)
  splash[0].targets = splash[0].targets.slice(0, 2)
  const r = analyze([a])
  assert.equal(r.pairing.p6Matched, 20)
  assert.equal(r.pairing.p6MatchedExact, 19)
  assert.equal(r.pairing.p6MatchedSubset, 1)
  assert.equal(r.pairing.p3Matched, 20)
  // Move one splash row out of the window: it must be counted, never guessed.
  const b = reportA()
  const rows = b.actions.filter(x => x.phase === 2 && x.actionParamType === 3)
  rows[0].time += 500
  const r2 = analyze([b])
  assert.equal(r2.pairing.p6Matched, 19)
  assert.equal(r2.pairing.p3, 20)
  assert.equal(r2.pairing.p3Matched, 19)
})

test('a bullet row appears only after the same caster cast 500960', () => {
  const r = analyze([reportA()])
  assert.deepEqual(r.gate.withState, { p6: 20, noP6: 0 })
  assert.deepEqual(r.gate.withoutState, { p6: 0, noP6: 16 })
  assert.equal(r.gate.skippedNoTime, 0)
  // Bullet rows only from 20000 ms on, the 500960 cast at 17000 ms: hits before 20000 ms
  // carry a bullet row without a prior 500960 cast and are counted, not hidden.
  const r2 = analyze([reportA({ splashFrom: 20000, stateTime: 17000 })])
  assert.deepEqual(r2.gate.withState, { p6: 10, noP6: 10 }, 'the 10 earlier hits have the state but no bullet row')
  assert.deepEqual(r2.gate.withoutState, { p6: 0, noP6: 16 })
  assert.equal(r2.casts.splash.casts, 1)
  // The 500960 cast after the whole cast: no hit is explained by it.
  const r3 = analyze([reportA({ stateTime: 30000 })])
  assert.deepEqual(r3.gate.withState, { p6: 0, noP6: 0 })
  assert.deepEqual(r3.gate.withoutState, { p6: 20, noP6: 16 })

  // Where the 500960 casts come from: each one coincides with a 500945 critical hit of the same
  // caster, and its 500941 lands on that caster.
  const critHit = (time, caster, id) => [
    row(time, caster, 2, { id, skillId: 500945, effectId: 5009450, targets: [{ index: caster === 2 ? 6 : 1, damage: 100, crit: 1 }] })
  ]
  const state = (time, caster, id) => [
    ...stateCast(time, caster, id),
    row(time, caster, 3, { id: id + 1, skillId: 500960, effectId: 5009600, targets: [{ index: caster, buffChanges: [{ buffId: 500941 }] }] })
  ]
  const mech = analyze([report('S', [
    ...critHit(1000, 2, 21), ...state(1000, 2, 23),
    ...state(2000, 2, 25),
    ...critHit(3000, 7, 27), ...state(3000, 7, 29),
    ...barrageCast({ id: 7, caster: 2, time: 9090 })
  ])])
  const mt = mech.mechanism.state
  assert.equal(mt.casts, 3)
  assert.equal(mt.withCritHit, 2)
  assert.equal(mt.withoutCritHit, 1, 'the cast at 2000 ms has no critical hit')
  assert.equal(mt.instances, 2)
  assert.deepEqual([...mt.castsPerInstance], [[1, 1], [2, 1]])
  assert.equal(mt.firstCastMin, 1000)
  assert.equal(mt.firstCastMax, 3000)
  assert.equal(mt.castsWithoutTime, 0)
  assert.equal(mt.buffApplications, 3)
  assert.equal(mt.buffOnSelf, 3)
  assert.deepEqual([...mt.buffSources], [['500960 P3', 3]])
})

test('damage is measured against the caster attack and split by branch', () => {
  const r = analyze([reportA()])
  const d = r.damage
  assert.equal(d.mainNonCrit.n, 36)
  assert.equal(d.mainNonCrit.median, 1)
  assert.equal(d.mainCrit.n, 0)
  assert.equal(d.splash.n, 60)
  assert.equal(d.splash.median, 0.05)
  assert.equal(d.mixture.n, 96)
  assert.equal(d.mixture.median, 0.05, 'the mixed median sits in the splash band')
  assert.equal(d.castTotal.n, 2)
  assert.equal(d.engineBasePerRelease, 16 * d.fittedRatio)
  assert.equal(r.casts.noAttackCasts, 0)
  // A caster without the attack effect yields null ratios, never zeros.
  const units = roster().map(u => (u.index === 2 ? unit(2, 1, null) : u))
  const r3 = analyze([report('A2', reportA().actions, units)])
  assert.equal(r3.casts.noAttackCasts, 2)
  assert.equal(r3.damage.mainNonCrit.n, 0)
  assert.equal(r3.damage.castTotal.n, 0)
})

test('targets: launch targets, hit targets and the declared target are kept apart', () => {
  const r = analyze([reportA()])
  // Report A arrives on the launched targets: the first hit is the declared target and hit i
  // names the target of launch row i - 1, so containment is 1 and the order matches.
  assert.equal(r.casts.overlap.compared, 2)
  assert.equal(r.casts.overlap.contained.casts, 2)
  assert.equal(r.casts.overlap.leaked.casts, 0)
  assert.equal(r.casts.overlap.values.median, 1)
  assert.equal(r.casts.positional.compared, 2)
  assert.equal(r.casts.positional.values.median, 1)
  assert.equal(r.casts.declaredShare.median, 0.25)
  assert.equal(finding(r, 'target-launch-hit-multiset').cls, 'consistent')
  assert.equal(finding(r, 'target-order').cls, 'insufficient')
  assert.equal(r.casts.declaredHit.casts, 2)
  assert.equal(r.casts.declaredHit.compared, 2)
  assert.deepEqual([...r.unitTypes.main], [['1', 31], ['4', 5]], 'main hits reach the Gorilla')
  assert.deepEqual([...r.unitTypes.splash], [['1', 60]])
  assert.deepEqual([...r.casts.launchHist], [[15, 1], [19, 1]], 'histograms come out in key order')
  assert.equal(r.casts.distinctMainRecipients.median, 6)
  const declared = r.slots.declared
  assert.deepEqual([...declared], [['1', 2]], 'the declared target sits in enemy slot 1')
  assert.deepEqual([...r.slots.main], [['1', 9], ['2', 6], ['3', 6], ['4', 5], ['5', 5], ['gorilla', 5]])
})

test('a cast cut short by the end of the report is not settled and never enters a count histogram', () => {
  const r = analyze([reportC()])
  assert.equal(r.casts.casts, 1)
  assert.equal(r.casts.settled, 0)
  assert.equal(r.casts.unsettled, 1)
  assert.equal(r.casts.unsettledNearEnd, 1)
  assert.equal(r.casts.unsettledCasterSilent, 0, 'the caster still acts afterwards; the report simply ends')
  assert.equal(r.casts.launchHist.size, 0)
  assert.equal(r.casts.over16.casts + r.casts.at16.casts + r.casts.under16.casts, 0)
  assert.equal(finding(r, 'count-main-hits').cls, 'insufficient')
})

test('more main hits than the launch stream explains is not settled, with or without splash rows', () => {
  // 15 launches: 16 hits is the last settled count, 17 and 18 are not. With splash rows the
  // second clause holds (bullet rows = splash rows = main hits), so only the first clause
  // can exclude these casts.
  for (const mainHits of [16, 17, 18]) {
    for (const splash of [false, true]) {
      const r = analyze([reportE({ mainHits, splash })])
      const label = `mainHits ${mainHits} splash ${splash}`
      const lastSettled = mainHits === 16
      assert.equal(r.casts.casts, 1, label)
      assert.equal(r.casts.unsettledNearEnd, 0, label)
      assert.equal(r.casts.unsettledCasterSilent, 0, label)
      assert.equal(r.casts.splash.casts, splash ? 1 : 0, label)
      assert.equal(r.casts.settled, lastSettled ? 1 : 0, label)
      assert.equal(r.casts.unsettled, lastSettled ? 0 : 1, label)
      assert.equal(r.casts.unsettledNeitherFlag, lastSettled ? 0 : 1, label)
      assert.equal(r.casts.launchHist.size, mainHits === 16 ? 1 : 0, label)
      assert.equal(r.casts.mainHist.size, mainHits === 16 ? 1 : 0, label)
      assert.equal(r.casts.overlap.compared, mainHits === 16 ? 1 : 0, label)
      if (mainHits !== 16) {
        assert.equal(r.casts.over16.casts + r.casts.at16.casts + r.casts.under16.casts, 0, label)
        assert.equal(r.casts.overlap.contained.casts + r.casts.overlap.leaked.casts, 0, label)
      }
    }
  }
})

test('the CLI keeps a positional list path with and without --out', () => {
  assert.deepEqual(parseArgs(['list.txt']), { positional: ['list.txt'], outPath: null })
  assert.deepEqual(parseArgs(['list.txt', '--out', 'report.txt']), { positional: ['list.txt'], outPath: 'report.txt' })
  assert.deepEqual(parseArgs(['--out', 'report.txt', 'list.txt']), { positional: ['list.txt'], outPath: 'report.txt' })
  assert.deepEqual(parseArgs([]), { positional: [], outPath: null })
  assert.deepEqual(parseArgs(['--out']), { positional: [], outPath: null })
  assert.deepEqual(parseArgs(['--verbose', 'list.txt']), { positional: ['list.txt'], outPath: null },
    'an unknown option is dropped, never taken for the list path')
  assert.equal(resolveListPath(parseArgs(['list.txt']).positional[0]), 'list.txt')
})

test('the CLI run as a child process uses the positional list path without --out', () => {
  const dir = mkdtempSync(join(os.tmpdir(), 'wl004-cli-'))
  try {
    const listPath = join(dir, 'empty-list.txt')
    const outPath = join(dir, 'report.txt')
    writeFileSync(listPath, '')
    const script = fileURLToPath(new URL('../scripts/kimberly-barrage-reconcile.mjs', import.meta.url))
    // Clear the corpus variable so the child can only use what it is given on the command line.
    const env = { ...process.env, WARLOG_BARRAGE_LIST: '' }

    const bare = spawnSync(process.execPath, [script, listPath], { env, encoding: 'utf8' })
    assert.equal(bare.status, 0, bare.stderr)
    assert.match(bare.stdout, /corpus: listed 0 decoded 0 skipped 0/)
    assert.equal(bare.stdout.includes('skip: no corpus list'), false, 'the positional path was swallowed')

    const withOut = spawnSync(process.execPath, [script, listPath, '--out', outPath], { env, encoding: 'utf8' })
    assert.equal(withOut.status, 0, withOut.stderr)
    assert.equal(withOut.stdout, '')
    assert.equal(readFileSync(outPath, 'utf8'), bare.stdout, '--out writes the same bytes the bare run prints')

    const none = spawnSync(process.execPath, [script], { env, encoding: 'utf8' })
    assert.equal(none.status, 0)
    assert.equal(none.stdout, 'skip: no corpus list; pass a scan-list path or set WARLOG_BARRAGE_LIST\n')

    const missing = spawnSync(process.execPath, [script, join(dir, 'no-such-list.txt')], { env, encoding: 'utf8' })
    assert.equal(missing.status, 1)
    assert.equal(missing.stdout, '')
    assert.match(missing.stderr, /cannot read the corpus list \(ENOENT\)/)
    assert.equal(missing.stderr.includes(dir), false, 'the failure does not echo the caller path')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('the release clock reports first release, regular gaps and extra releases', () => {
  const extra = report('D', [
    ...barrageCast({ id: 10, caster: 2, time: 9090 }),
    ...barrageCast({ id: 11, caster: 2, time: 18180 }),
    ...barrageCast({ id: 12, caster: 2, time: 27270 }),
    ...barrageCast({ id: 13, caster: 2, time: 27351 }),
    ...barrageCast({ id: 14, caster: 2, time: 36441 }),
    ...otherCast(60000, 2, 801)
  ])
  const r = analyze([extra])
  assert.equal(r.clock.firstRelease.at9090, 1)
  assert.equal(r.clock.firstRelease.other, 0)
  const gaps = Object.fromEntries(r.clock.gaps.map(g => [g.gap, g.count]))
  assert.deepEqual(gaps, { 81: 1, 9090: 3 })
  assert.equal(r.clock.extraReleases.casts, 1)
  assert.deepEqual([...r.clock.extraReleases.times], [[27351, 1]])
  assert.deepEqual(r.clock.afterExtra.map(x => [x.gap, x.count]), [[9090, 1]])
  assert.equal(finding(r, 'clock-gap-81').cls, 'insufficient', 'one report and one instance')
  assert.equal(finding(r, 'clock-extra-resets-grid').cls, 'insufficient')
  assert.equal(finding(r, 'clock-first-release').cls, 'consistent')
  assert.equal(finding(r, 'clock-repeat').cls, 'consistent')
  assert.equal(finding(r, 'declared-targets').cls, 'consistent')
})

test('a deviation seen in two reports and two caster instances is confirmed', () => {
  const one = analyze([reportA()])
  assert.equal(finding(one, 'count-main-hits').cls, 'insufficient')
  assert.equal(finding(one, 'count-splash-branch').cls, 'insufficient')
  const two = analyze([reportA(), reportB()])
  assert.equal(finding(two, 'count-main-hits').cls, 'confirmed')
  assert.equal(finding(two, 'count-launch-stacks').cls, 'confirmed')
  assert.equal(finding(two, 'target-launch-hit-multiset').cls, 'consistent')
  assert.equal(finding(two, 'target-order').cls, 'insufficient')
  assert.equal(finding(two, 'count-splash-branch').cls, 'insufficient', 'only report A has splash rows')
  assert.deepEqual([...two.casts.launchHist], [[15, 1], [17, 1], [19, 1]])
})

test('the Codex single-report signature is found by its row counts, not by a report id', () => {
  const build = (caster, id, main, splashRows, splashHits) => {
    const rows = barrageCast({ id, caster, time: 9090, launches: 1, mainHits: main, splashFrom: 9090, registration: false })
    // Replace the generated splash rows with `splashRows` rows carrying `splashHits` targets.
    const kept = rows.filter(x => !(x.phase === 2 && x.actionParamType === 3) && x.phase !== 6)
    const three = splashHits - 2 * splashRows
    for (let i = 0; i < splashRows; i++) {
      const others = Array.from({ length: i < three ? 3 : 2 }, (_, k) => 6 + ((i + k) % 5))
      kept.push(row(10000 + 20 * i, caster, 6, { id, bulletIndex: 6, targets: others.map(index => ({ index })) }))
      kept.push(row(10020 + 20 * i, caster, 2, { id, actionParamType: 3, targets: others.map(index => ({ index, damage: 1 })) }))
    }
    return kept
  }
  const codex = report('codex', [
    ...build(2, 21, 63, 45, 135),
    ...build(7, 22, 99, 77, 206)
  ])
  const r = analyze([codex, reportB()])
  assert.deepEqual(r.codex.matches, ['codex'])
  const totals = r.codex.rows.reduce((s, x) => ({ main: s.main + x.P2, hits: s.hits + x.P2param3Hits, bullet: s.bullet + x.P6 }), { main: 0, hits: 0, bullet: 0 })
  assert.deepEqual(totals, { main: 162, hits: 341, bullet: 122 })
  assert.equal(r.codex.corpus.P2, 63 + 99 + 18)
  assert.match(format(r), /reports matching the signature: 1 \(codex\)/)
  // A report that misses the signature by one row is not a match.
  const off = report('off', [...build(2, 31, 63, 45, 135), ...build(7, 32, 98, 77, 206)])
  assert.deepEqual(analyze([off]).codex.matches, [])
})

test('rows without a time stay unknown and are counted, never placed at zero', () => {
  const a = reportA()
  const untimed = a.actions.find(x => x.phase === 2 && x.actionParamType == null)
  untimed.time = null
  const r = analyze([a])
  assert.equal(r.anomalies.rowsWithoutTime, 1)
  assert.equal(r.gate.skippedNoTime, 1)
  assert.equal(r.gate.withState.p6 + r.gate.withoutState.noP6, 35)
  assert.equal(r.gate.withState.p6 + r.gate.withoutState.noP6, 35, 'the untimed hit enters no gate cell')
  assert.equal(r.damage.mainNonCrit.n, 36, 'a ratio does not depend on the time, so the hit still counts')
  assert.equal(r.casts.timedCasts, 2, 'both casts still have timed hits')
  const stackless = reportA()
  stackless.actions.find(x => x.skillId === 500945 && x.phase === 3).time = null
  const r2 = analyze([stackless])
  assert.equal(r2.anomalies.stackRowsWithoutTime, 1)
  assert.equal(r2.casts.stackRows.find(s => s.stacks === 1).casts, 1, 'an untimed stack row counts for nothing')
})

test('format output is stable and ordered across identical fixture runs', () => {
  const a = format(analyze([reportA(), reportB()]))
  const b = format(analyze([reportA(), reportB()]))
  assert.equal(a, b)
  const c = format(analyze([reportB(), reportA()]))
  assert.equal(a, c, 'report order in the input does not change the output')
  assert.match(a, /\[1\] branch isolation/)
  assert.match(a, /\[2\] Codex single report/)
  assert.match(a, /\[3\] per-trigger comparison/)
  assert.match(a, /\[4\] findings: confirmed \d+, insufficient \d+, consistent \d+/)
  assert.match(a, /the 16-entry count is not widened on this evidence/)
  assert.equal(a.includes('undefined'), false)
  assert.equal(a.includes('NaN'), false)
})

test('the tool and this test carry no machine path, account name or session id', () => {
  const home = os.homedir()
  const sources = [
    readFileSync(new URL('../scripts/kimberly-barrage-reconcile.mjs', import.meta.url), 'utf8'),
    readFileSync(new URL(import.meta.url), 'utf8')
  ]
  for (const src of sources) {
    assert.equal(/\/Users\//.test(src), false)
    assert.equal(/\/home\//.test(src), false)
    assert.equal(src.includes(home), false)
    assert.equal(src.includes(['orca', 'session', 'id'].join('_')), false)
    assert.equal(/file:\/\/\//.test(src), false, 'no absolute file URL')
  }
  const text = format(analyze([reportA(), reportB()]))
  assert.equal(text.includes(home), false)
  assert.equal(/\/Users\/|\/home\/|file:\/\//.test(text), false)
})

// ── Step A fixture tests: always run ─────────────────────────────────────────

test('a 500960 cast lands on a 500940 application of a caster that carries the skill', () => {
  const r = analyze([reportF()])
  const t = r.stepA.timer
  assert.equal(t.unitsWithSkill, 1)
  assert.equal(t.unitsWithSkillAtTrigger, 1)
  assert.equal(t.unitsCastingAtTrigger, 1)
  assert.equal(t.unitsWithoutSkillAtTrigger, 0)
  assert.equal(t.castsByUnitsWithoutSkill, 0)
  assert.equal(t.castsOnAmpApplication, 2)
  assert.equal(t.castsOnCastRow, 0)
  assert.equal(t.castsWithoutCrit, 0)
  assert.equal(t.castsOnFirstCrit, 0)
  assert.deepEqual([...t.stacksAtCast], [[4, 1], [5, 1]])
  assert.deepEqual([...t.rowsByPhase], [[1, 2]])
  assert.deepEqual([...t.markerSkillRows], [])
  assert.deepEqual([...t.removals], [])
  assert.equal(t.critRowsWithoutCast, 3, 'a critical hit alone casts nothing')
  assert.equal(t.ampApplicationsWithoutCast, 3)
  assert.deepEqual([t.sincePrevCrit.n, t.sincePrevCrit.min, t.sincePrevCrit.max], [2, 1000, 1000])
  assert.deepEqual([t.gaps.n, t.gaps.min, t.gaps.max], [1, 1000, 1000])
  assert.deepEqual([...r.stepA.amp.hist], [[5, 1]])
  const text = format(r)
  assert.equal(text.includes('undefined'), false)
  assert.equal(text.includes('NaN'), false)
})

test('a caster without the skill never counts as casting at the trigger', () => {
  const r = analyze([reportG()])
  const t = r.stepA.timer
  assert.equal(t.unitsWithSkill, 0)
  assert.equal(t.unitsWithSkillAtTrigger, 0)
  assert.equal(t.unitsCastingAtTrigger, 0)
  assert.equal(t.unitsWithoutSkillAtTrigger, 1)
  assert.equal(t.castsByUnitsWithoutSkill, 1)
  assert.equal(t.castsOnAmpApplication, 1)
})

test('the recorded splash amount is equal on targets whose defence differs', () => {
  const r = analyze([reportH()])
  const sd = r.stepA.splashDefense
  assert.equal(sd.rows, 1)
  assert.equal(sd.rowsReadableDefense, 1)
  assert.equal(sd.rowsUnreadableDefense, 0)
  assert.equal(sd.rowsEqualDamage, 1)
  assert.equal(sd.rowsDistinctDefense, 1)
  assert.equal(sd.rowsSpread, 1)
  assert.equal(sd.rowsSpreadEqualDamage, 1)
  assert.equal(sd.hits, 2)
  assert.equal(sd.hitsUnreadableDefense, 0)
  const md = r.stepA.mainDefense
  assert.equal(md.pairsSkippedUnreadable, 0)
  assert.equal(md.buckets.ge10.pairs, 1)
  assert.equal(md.buckets.ge10.lower, 1, 'the higher-defence target took the lower damage')
  assert.equal(md.buckets.lt1.pairs, 0)
  assert.deepEqual([...r.stepA.defenseProxy].map(([k, v]) => [k, v.units, v.missing]),
    [['1', 10, 7], ['4', 2, 2]])
  // The same rows with unequal splash damage are counted as unequal, never smoothed.
  const unequal = analyze([reportH({ splashDamage: [45, 40] })]).stepA.splashDefense
  assert.equal(unequal.rowsSpread, 1)
  assert.equal(unequal.rowsSpreadEqualDamage, 0)
  assert.equal(unequal.rowsEqualDamage, 0)
})

test('a splash target whose defence cannot be read is counted apart, never placed at zero', () => {
  const r = analyze([reportH({ defence: { 6: 1000, 7: 2000 } })])
  const sd = r.stepA.splashDefense
  assert.equal(sd.rows, 1)
  assert.equal(sd.rowsUnreadableDefense, 1)
  assert.equal(sd.rowsReadableDefense, 0)
  assert.equal(sd.hitsUnreadableDefense, 1)
  assert.equal(r.stepA.mainDefense.buckets.ge10.pairs, 1)
})

test('500942 and 500940 applications pair with critical hits by caster and time, not by action id', () => {
  const r = analyze([report('I', [
    ...critRow(1000, 2, 51),
    ...stackRow(1000, 2, 61),
    ...critRow(2000, 2, 52),
    ...ampRow(2000, 2, 62)
  ])])
  const s = r.stepA
  assert.deepEqual({ ...s.stackByTime }, {
    critMoments: 2, critMomentsWithApp: 1, critMomentsWithAmp: 1,
    appsWithoutCritMoment: 0, ampWithoutCritMoment: 0
  })
  assert.deepEqual({ ...s.stackByCast }, {
    ids: 4, idsWithCrit: 2, idsWithApp: 1, idsWithAmp: 1, idsWithCritAndApp: 0, idsWithMoreThanOneApp: 0
  })
  assert.equal(s.amp.applications, 1)
  assert.equal(s.amp.units, 1)
  assert.equal(s.amp.unitsPrefixOfCrits, 0, 'the application is the second critical hit, not the first')
})

// ── corpus tests: skip only when no list is provided ──────────────────────────
corpusTest('corpus decodes 147 reports, one listed file skipped', () => {
  assert.equal(corpus.listed, 148)
  assert.equal(corpus.reports.length, 147)
  assert.equal(corpus.skipped, 1)
  assert.equal(res.decoded, 147)
})

corpusTest('500955 branch isolation reproduces the audited row counts', () => {
  const b = res.branches.barrage
  assert.equal(b.rows, 18267)
  assert.equal(b.reports, 83)
  assert.equal(b.casts, 307)
  assert.equal(b.castReports, 83)
  assert.equal(b.castInstances, 100)
  assert.equal(b.bulletRows, 3069)
  assert.equal(b.bulletReports, 48)
  const c = b.classes
  assert.deepEqual([c.P1.rows, c.P2.rows, c.P2param3.rows, c.P2otherParam.rows, c.P5.rows, c.P6.rows, c.P7.rows, c.P11.rows, c.otherPhase.rows],
    [307, 5506, 3066, 0, 5996, 3069, 16, 307, 0])
  assert.equal(c.P6.bulletRows, 3069)
  assert.equal(res.groupsWithoutP1.p11, 307)
  assert.equal(res.groupsWithoutP1.p7, 16)
  assert.equal(res.groupsWithoutP1.other, 0)
  assert.equal(res.anomalies.multiP1Groups, 0)
  assert.equal(res.anomalies.effectOnlyRows, 0)
  assert.equal(res.p11.rows, 307)
  assert.equal(res.p11.paired, 307)
  assert.equal(res.p11.unpaired, 0)
})

corpusTest('actionParamType 3 belongs to 500955 only; bulletIndex does not', () => {
  assert.equal(res.branches.other.classes.P2param3.rows, 0)
  assert.equal(res.branches.noSkill.classes.P2param3.rows, 0)
  assert.equal(res.branches.other.bulletRows, 1419)
  assert.equal(res.branches.other.bulletReports, 54)
  assert.deepEqual(res.otherBulletRows, [{ skillId: 501645, rows: 1419, reports: 69 }])
  assert.equal(res.branches.other.classes.P6.rows, 1419, 'every other-skill phase-6 row is a 501645 row')
  assert.equal(res.branches.other.classes.P5.rows, 2640)
})

corpusTest('the Codex single report reproduces 162 / 341 / 122 and is one report', () => {
  assert.equal(res.codex.matches.length, 1)
  const rows = res.codex.rows
  assert.deepEqual(rows.map(x => [x.casterIndex, x.P1, x.P2, x.P2param3Hits, x.P6]),
    [[2, 3, 63, 135, 45], [7, 5, 99, 206, 77]])
  const totals = rows.reduce((s, x) => ({ main: s.main + x.P2, hits: s.hits + x.P2param3Hits, bullet: s.bullet + x.P6 }), { main: 0, hits: 0, bullet: 0 })
  assert.deepEqual(totals, { main: 162, hits: 341, bullet: 122 })
  assert.equal(res.codex.corpus.P2, 5506)
  assert.equal(res.codex.corpus.P2param3, 3066)
  assert.equal(res.codex.corpus.P2param3Hits, 8532)
  assert.equal(res.codex.corpus.P6, 3069)
})

corpusTest('per-trigger counts: settled casts, the 16 rule and the stack-driven launch rows', () => {
  const c = res.casts
  assert.equal(c.casts, 307)
  assert.equal(c.reports, 83)
  assert.equal(c.instances, 100)
  assert.equal(c.settled, 185)
  assert.equal(c.settledReports, 71)
  assert.equal(c.settledInstances, 84)
  assert.equal(c.unsettled, 122)
  assert.deepEqual([...c.declaredTargets], [[0, 2], [1, 305]])
  assert.deepEqual([...c.launchHist], [[15, 20], [16, 1], [17, 37], [19, 35], [21, 10], [23, 13], [24, 63], [25, 6]])
  assert.deepEqual([...c.mainHist], [[15, 1], [16, 19], [17, 4], [18, 34], [19, 2], [20, 33], [22, 10], [23, 3], [24, 18], [25, 56], [26, 5]])
  assert.deepEqual([...c.mainMinusLaunch], [[0, 18], [1, 167]])
  assert.equal(c.over16.casts, 165)
  assert.equal(c.at16.casts, 19)
  assert.equal(c.under16.casts, 1)
  assert.equal(c.base16.casts, 19)
  assert.equal(c.mainHits.min, 15)
  assert.equal(c.mainHits.max, 26)
  assert.equal(c.stackExact.casts, 114)
  assert.equal(c.stackLow.casts, 116)
  assert.equal(c.stackResidual.length, 2)
  assert.equal(c.stackPlateau.casts, 69)
  assert.deepEqual([...c.stackPlateau.launches], [[24, 63], [25, 6]])
  // Every 500942 application coincides with a 500945 critical hit, and the cap holds.
  const ms = res.mechanism.stack
  assert.equal(ms.applications, 435)
  assert.equal(ms.withCritHit, 435)
  assert.equal(ms.withoutCritHit, 0)
  assert.deepEqual([...ms.sources], [['500945 P3', 435]])
  assert.equal(ms.critsWithoutAppBelowCap, 0)
  assert.equal(ms.appsAboveCap, 0)
  assert.equal(ms.units, 98)
  assert.equal(ms.unitsCountEqualsMin5Crits, 98)
  assert.equal(ms.unitsAtCap, 72)
  assert.equal(ms.maxPerUnit, 5)
})

corpusTest('splash branch, pairing and the 500960 gate', () => {
  const s = res.casts.splash
  assert.equal(s.casts, 151)
  assert.equal(s.reports, 48)
  assert.equal(s.instances, 56)
  assert.equal(s.settledCasts, 84)
  assert.equal(s.splashRows, 3066)
  assert.equal(s.splashHits, 8532)
  assert.equal(s.splashHitsPerSettledSplashCast.median, 75)
  assert.equal(s.totalHitRowsPerSettledSplashCast.median, 100)
  const p = res.pairing
  assert.equal(p.p6, 3069)
  assert.equal(p.p6Matched, 3065)
  assert.equal(p.p6MatchedExact, 3062)
  assert.equal(p.p6MatchedSubset, 3)
  assert.equal(p.p3, 3066)
  assert.equal(p.p3Matched, 3065)
  assert.deepEqual([...p.delays], [[20, 3065]])
  assert.equal(p.equalDamageRows, 3065)
  assert.equal(p.ratioChecked, 3065)
  assert.equal(p.ratioWithin1, 3065)
  const b = res.bullet
  assert.equal(b.rows, 3069)
  assert.equal(b.uniqueMain, 3069)
  assert.equal(b.indexEqualsMainTarget, 3069)
  assert.equal(b.mainTargetAbsent, 3069)
  assert.deepEqual([...b.targetCounts], [[1, 130], [2, 405], [3, 2534]])
  assert.deepEqual(res.gate.withState, { p6: 3069, noP6: 100 })
  assert.deepEqual(res.gate.withoutState, { p6: 0, noP6: 2337 })
  assert.equal(res.gate.exceptions.total, 100)
  // Every 500960 cast coincides with a 500945 critical hit of the same caster.
  const mt = res.mechanism.state
  assert.equal(mt.casts, 76)
  assert.equal(mt.withCritHit, 76)
  assert.equal(mt.withoutCritHit, 0)
  assert.equal(mt.instances, 67)
  assert.deepEqual([...mt.castsPerInstance], [[1, 58], [2, 9]])
  assert.equal(mt.firstCastMin, 8646)
  assert.equal(mt.firstCastMax, 41683)
  assert.equal(mt.castsWithoutTime, 0)
  assert.equal(mt.buffApplications, 76)
  assert.equal(mt.buffOnSelf, 76)
  assert.deepEqual([...mt.buffSources], [['500960 P3', 76]])
})

corpusTest('timing, targets and damage against the rule', () => {
  const c = res.casts
  assert.equal(c.firstOffsets.min, 896)
  assert.equal(c.firstOffsets.median, 1096)
  assert.equal(c.lastOffsets.median, 3197)
  assert.equal(c.lastOffsets.max, 3897)
  assert.deepEqual([...c.launchGaps], [[100, 5690]])
  assert.equal(c.launchFirstOffsets.min, 200)
  assert.equal(c.launchFirstOffsets.max, 200)
  assert.equal(c.overlap.compared, 185)
  assert.equal(c.overlap.contained.casts, 174)
  assert.equal(c.overlap.leaked.casts, 11)
  assert.ok(Math.abs(c.overlap.values.min - 16 / 17) < 1e-9, 'the smallest overlap is 16 of 17 launch rows')
  assert.equal(c.positional.compared, 167)
  assert.equal(c.declaredHit.casts, 282)
  assert.equal(c.declaredHit.compared, 288)
  assert.deepEqual([...res.unitTypes.main], [['1', 4969], ['4', 537]])
  assert.deepEqual([...res.unitTypes.splash], [['1', 7852], ['4', 680]])
  const d = res.damage
  assert.equal(d.mainNonCrit.n, 3239)
  assert.equal(d.mainCrit.n, 2267)
  assert.equal(d.splash.n, 8532)
  assert.equal(d.mixture.n, 11771)
  assert.equal(d.fittedRatio, 0.0887)
  assert.equal(d.engineBasePerRelease, 16 * 0.0887)
  assert.ok(d.mainNonCrit.median > d.fittedRatio)
  assert.ok(d.mixture.median < d.mainNonCrit.median)
})

corpusTest('release clock: 9090 first release, regular and irregular gaps', () => {
  assert.equal(res.clock.firstRelease.at9090, 100)
  assert.equal(res.clock.firstRelease.other, 0)
  const gaps = Object.fromEntries(res.clock.gaps.map(g => [g.gap, g.count]))
  assert.deepEqual(gaps, { 81: 14, 189: 1, 7170: 8, 9090: 184 })
  assert.equal(res.clock.extraReleases.casts, 15)
  assert.deepEqual(res.clock.afterExtra.map(x => [x.gap, x.count]), [[9090, 12], ['end of report', 3]])
})

corpusTest('findings: confirmed deviations, insufficient evidence and consistent items are all present', () => {
  assert.equal(res.findingCounts.confirmed, 15)
  assert.equal(res.findingCounts.insufficient, 3)
  assert.equal(res.findingCounts.consistent, 7)
  const byId = Object.fromEntries(res.findings.map(f => [f.id, f.cls]))
  assert.equal(byId['count-main-hits'], 'confirmed')
  assert.equal(byId['count-splash-branch'], 'confirmed')
  assert.equal(byId['count-launch-stacks'], 'confirmed')
  assert.equal(byId['timing-arrival'], 'confirmed')
  assert.equal(byId['damage-per-hit'], 'confirmed')
  assert.equal(byId['gate-500960'], 'confirmed')
  assert.equal(byId['field-bulletIndex'], 'confirmed')
  assert.equal(byId['field-bulletIndex-other-skill'], 'confirmed')
  assert.equal(byId['clock-gap-81'], 'confirmed')
  assert.equal(byId['clock-extra-resets-grid'], 'confirmed')
  assert.equal(byId['clock-gap-189'], 'insufficient')
  assert.equal(byId['slot-distribution'], 'insufficient')
  assert.equal(byId['target-order'], 'insufficient')
  assert.equal(byId['target-launch-hit-multiset'], 'consistent')
  assert.equal(byId['count-base-16'], 'consistent')
  assert.equal(byId['clock-first-release'], 'consistent')
  for (const f of res.findings) {
    assert.ok(f.reason.length > 0, `${f.id} carries a reason`)
    if (f.cls === 'confirmed') assert.ok(f.reports >= 2 && f.instances >= 2, `${f.id} claims cross-report evidence`)
    if (f.cls === 'insufficient' && f.reason.startsWith('fewer than')) {
      assert.ok(f.reports < 2 || f.instances < 2, `${f.id} should not claim cross-report evidence`)
    }
  }
})

corpusTest('two corpus runs are byte-identical and carry no machine path', () => {
  const again = run(LIST)
  assert.equal(format(res), again.text)
  assert.equal(again.res.listed, 148)
  assert.equal(again.res.skipped, 1)
  const home = os.homedir()
  assert.equal(again.text.includes(home), false)
  assert.equal(/\/Users\/|\/home\/|file:\/\//.test(again.text), false)
  assert.match(again.text, /corpus: listed 148 decoded 147 skipped 1/)
})

corpusTest('Step A: the 500960 cast follows the 500940 applications, not every critical hit', () => {
  const t = res.stepA.timer
  assert.equal(t.unitsWithSkill, 77)
  assert.equal(t.unitsWithSkillAtTrigger, 67)
  assert.equal(t.unitsCastingAtTrigger, 67)
  assert.equal(t.unitsWithoutSkillAtTrigger, 15)
  assert.equal(t.castsByUnitsWithoutSkill, 0)
  assert.equal(t.castsOnAmpApplication, 76)
  assert.equal(t.castsOnCastRow, 0)
  assert.equal(t.castsWithoutCrit, 0)
  assert.equal(t.castsOnFirstCrit, 0)
  assert.deepEqual([...t.stacksAtCast], [[4, 67], [5, 9]])
  assert.deepEqual([...t.rowsByPhase], [[1, 76], [3, 76], [11, 76]])
  assert.deepEqual([...t.markerSkillRows], [])
  assert.deepEqual([...t.removals], [])
  assert.equal(t.critRowsWithoutCast, 699)
  assert.equal(t.ampApplicationsWithoutCast, 298)
  assert.equal(t.sincePrevCrit.n, 76)
  assert.equal(t.sincePrevCrit.min, 150)
  assert.equal(t.sincePrevCrit.median, 1550)
  assert.equal(t.sincePrevCrit.max, 13936)
  assert.equal(t.gaps.n, 9)
  assert.equal(t.gaps.min, 1550)
  assert.equal(t.gaps.median, 1550)
  assert.equal(t.gaps.max, 9300)
  assert.equal(t.triggerEvidence.reports, 67)
  assert.equal(t.triggerEvidence.instances, 82)
})

corpusTest('Step A: the recorded splash amount does not vary with the target defence proxy', () => {
  const sd = res.stepA.splashDefense
  assert.equal(sd.hits, 8532)
  assert.equal(sd.hitsUnreadableDefense, 1977)
  assert.equal(sd.rows, 2937)
  assert.equal(sd.rowsReadableDefense, 1783)
  assert.equal(sd.rowsUnreadableDefense, 1154)
  assert.equal(sd.rowsEqualDamage, 1783)
  assert.equal(sd.rowsDistinctDefense, 1783)
  assert.equal(sd.rowsSpread, 973)
  assert.equal(sd.rowsSpreadEqualDamage, 973)
  assert.equal(sd.rowsSpreadWithShield, 390)
  assert.equal(sd.rowsSpreadWithShieldEqualDamage, 390)
  assert.equal(sd.reports, 47)
  assert.equal(sd.instances, 54)
  const md = res.stepA.mainDefense
  assert.equal(md.pairsSkippedUnreadable, 4704)
  assert.deepEqual(Object.fromEntries(Object.entries(md.buckets).map(([k, v]) => [k, [v.pairs, v.lower]])),
    { lt1: [1556, 1009], '1to5': [2860, 1724], '5to10': [3044, 1884], ge10: [3231, 2428] })
  assert.ok(Math.abs(md.buckets.ge10.ratio.median - 0.7128842728392545) < 1e-12)
  assert.ok(Math.abs(md.buckets.lt1.ratio.median - 0.8096501927111285) < 1e-12)
  assert.deepEqual([...res.stepA.defenseProxy].map(([k, v]) => [k, v.units, v.missing]),
    [['1', 1470, 13], ['2', 292, 292], ['4', 251, 251]])
})

corpusTest('Step A: the 500942 and 500940 applications against the 500945 critical hits', () => {
  const s = res.stepA
  assert.deepEqual({ ...s.stackByCast }, {
    ids: 5772, idsWithCrit: 775, idsWithApp: 435, idsWithAmp: 374, idsWithCritAndApp: 0, idsWithMoreThanOneApp: 0
  })
  assert.deepEqual({ ...s.stackByTime }, {
    critMoments: 775, critMomentsWithApp: 435, critMomentsWithAmp: 374,
    appsWithoutCritMoment: 0, ampWithoutCritMoment: 0
  })
  assert.equal(s.amp.applications, 374)
  assert.equal(s.amp.units, 98)
  assert.deepEqual([...s.amp.sources], [['500945 P3', 374]])
  assert.deepEqual([...s.amp.hist], [[1, 6], [2, 3], [3, 7], [4, 69], [5, 13]])
  assert.equal(s.amp.unitsAtCap, 13)
  assert.equal(s.amp.unitsBelowCap, 61)
  assert.equal(s.amp.unitsPrefixOfCrits, 94)
  assert.equal(s.amp.removals, 0)
  assert.deepEqual(s.launchByBuff, { stackBuff: { exact: 114, low: 116 }, ampBuff: { exact: 114, low: 179 } })
  assert.deepEqual(s.sourceRows[500960], { id: 500960, g: 500960, ml: 1, nr: 1, tt: 7, at: 2, apt: 1, iv: 90000, dr: 1, pr: 3, bf: '500941' })
  assert.deepEqual(s.engineModel, {
    intervalMs: 3100, firstCastMs: 15094, castsWithDamage: 0, buffIds: ['500941'], buffEffectCounts: { 500941: 0 }
  })
})
