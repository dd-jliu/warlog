// WL-TASK-004 (phase 1, read-only): reconcile Kimberly's Barrage Strike II (500955)
// against the existing 16-entry volley rule in src/sim41-kimberly-barrage-volley.js.
//
// This tool only reads. It decodes the frozen corpus with src/read.js (through the
// already merged scripts/report-evidence.mjs decoder), groups every 500955 action row
// into its cast, and compares - per trigger - the hit count, targets, timing and damage
// with what the rule would produce. It changes no engine file, no fitted table and no
// test expectation, and it proposes no count change: a branch that is not decided here
// keeps the existing rule, and the 16-entry count is not to be widened on this evidence.
//
// Input:  a scan list (one .bin path per line). Path comes from an explicit argument or
//         the WARLOG_BARRAGE_LIST environment variable - never from a baked-in location.
// Output: a deterministic text report (stdout, or --out <file>). No timestamp, no path,
//         no account name and no session id is written.
//
// Run:    node scripts/kimberly-barrage-reconcile.mjs [scan-list.txt] [--out report.txt]
//         The scan list may be given as a positional argument with or without --out, or
//         through WARLOG_BARRAGE_LIST.
//
// ── Conventions ────────────────────────────────────────────────────────────────
// * A missing `time` stays null (unknown). It is never 0 and never backfilled; a row
//   without a time is excluded from every offset, gap and "at or before" test and is
//   counted separately instead.
// * A cast is one action id of skill 500955 that carries a phase-1 row. Phase-11 rows
//   are registrations and phase-7 rows are removals; a group with neither a phase-1
//   row nor any hit row is not a cast.
// * "main hit" = a phase-2 row without actionParamType (one damaged target).
//   "splash row" = a phase-2 row with actionParamType 3 (equal damage on each target).
//   "launch row" = a phase-5 row. "bullet row" = a phase-6 row (carries bulletIndex).
// * "settled" = the cast was observed to the end of its stream:
//     main hit rows are launches or launches + 1, and either there is no splash row and
//     no bullet row, or bullet rows = splash rows = main hit rows.
//   A cast that is not settled is reported with its censor flags and is never mixed
//   into a per-cast count distribution.
// * attack = effect 50015 on the caster unit (the value scripts/skillmodel.mjs measures
//   a hit against). A caster without it yields null ratios, not zeros.
// * Cross-report = at least 2 reports and at least 2 caster instances (report + caster).
// * The launch-row relation "15 + 2 x (500942 applications on the caster)" and the 500960
//   splash gate are CORPUS OBSERVATIONS, not source-table declarations. The source table
//   (src/dict/heroskills.js, 500955) declares a fixed 16 projectile entries, dp
//   [[16, 0], [1.3508, 0.0506]], and that count does not grow with level.
// * Section [5] corroborates where those two observations come from: every 500942 application
//   and every 500960 cast is checked against the 500945 critical hits of the same unit. That
//   too is a corpus observation; the source tables declare no such rule. It is reported
//   outside the three finding classes, which keep their own counts.

import { writeFileSync } from 'node:fs'
import { decodeCorpus } from './report-evidence.mjs'
import { KIMBERLY_BARRAGE_VOLLEY as RULE } from '../src/sim41-kimberly-barrage-volley.js'
import { heroSkills } from '../src/dict/heroskills.js'
import { skillOf } from '../src/skillmodel.js'

const BARRAGE = RULE.skillId
const EFFECT = RULE.effectId
const ATTACK_EFFECT = 50015
const STACK_BUFF = 500942   // applied on the caster by 500945
const STACK_SOURCE_SKILL = 500945
const STACK_CAP = 5         // most 500942 applications the log shows on one unit
const STATE_SKILL = 500960  // whose phase-1 cast gates the splash rows
const STATE_BUFF = 500941
// Step A (offline corroboration only, no behaviour change). AMP_BUFF is the second buff the
// same 500945 phase-3 rows apply on the caster; the log keeps its applications apart from the
// 500942 ones, so both are counted. DEFENSE_EFFECT is the unit attribute the engine reads as
// defence - the proxy section [6] uses, with its limits stated there.
const AMP_BUFF = 500940
const DEFENSE_EFFECT = 50017
const DEFENSE_SPREAD = 1.10   // "the two targets differ by at least 10% in defence"
const TRIGGER_STACKS = 4       // 500940 applications on the caster at which the log shows a 500960 cast
// The defence buckets of the main-hit control: [label, lower bound, upper bound).
const DEFENSE_BUCKETS = Object.freeze([
  Object.freeze({ key: 'lt1', min: 1, max: 1.01 }),
  Object.freeze({ key: '1to5', min: 1.01, max: 1.05 }),
  Object.freeze({ key: '5to10', min: 1.05, max: 1.10 }),
  Object.freeze({ key: 'ge10', min: 1.10, max: Infinity })
])
// The single-report figures of the gap-analysis Codex report: per caster, main hit rows,
// splash target hits (the rows times their targets) and phase-6 rows. 63 + 99 = 162,
// 135 + 206 = 341, 45 + 77 = 122.
const CODEX_SIGNATURE = Object.freeze({
  2: Object.freeze({ main: 63, splashHits: 135, bullet: 45 }),
  7: Object.freeze({ main: 99, splashHits: 206, bullet: 77 })
})
const SPLASH_WINDOW_MS = 60
const NEAR_END_MS = 4000
const SOURCE_HERO = RULE.heroId

// The source-table row the rule is built on, read only: its dp declares the projectile
// entries (16, fixed). Null when the table does not carry exactly one 500955 row.
function sourceRow () {
  const rows = (heroSkills[SOURCE_HERO]?.skills || []).filter(s => s.id === BARRAGE)
  return rows.length === 1 ? rows[0] : null
}

// The declared row of any skill of the source hero, read only. Null when the table does not
// carry exactly one row with that id.
function sourceSkillRow (id) {
  const rows = (heroSkills[SOURCE_HERO]?.skills || []).filter(s => s.id === id)
  return rows.length === 1 ? rows[0] : null
}

// ── small helpers ────────────────────────────────────────────────────────────

export function resolveListPath (explicit) {
  const value = (explicit || process.env.WARLOG_BARRAGE_LIST || '').trim()
  return value.length ? value : null
}

// CLI arguments: a positional scan-list path and an optional --out <file>. An option is any
// argument starting with '--'; the value that follows --out is its file and never a positional.
// An unknown option is dropped, never taken for the list path. The positional path works
// with and without --out.
export function parseArgs (argv) {
  const positional = []
  let outPath = null
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--out') {
      if (i + 1 < argv.length) { outPath = argv[i + 1]; i++ }
      continue
    }
    if (a.startsWith('--')) continue
    positional.push(a)
  }
  return { positional, outPath }
}

const bump = (map, key, n = 1) => map.set(key, (map.get(key) || 0) + n)
const sortedKeys = map => [...map.keys()].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))
const quantile = (list, p) => {
  if (!list.length) return null
  const sorted = [...list].sort((x, y) => x - y)
  return sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))]
}
const fixed = (x, digits = 4) => (typeof x === 'number' && Number.isFinite(x) ? x.toFixed(digits) : 'null')
const int = x => (typeof x === 'number' && Number.isFinite(x) ? String(Math.round(x)) : 'null')
const hist = map => (map.size ? sortedKeys(map).map(k => `${k}:${map.get(k)}`).join(' ') : '(none)')
const effectOf = (unit, id) => {
  const e = (unit?.effects || []).find(x => (x.effectId ?? x.id) === id)
  const v = e ? (e.value ?? e.val) : null
  return typeof v === 'number' && Number.isFinite(v) ? v : null
}
const numOf = v => (typeof v === 'number' && Number.isFinite(v) ? v : null)
const unitTypeOf = (units, index) => units.get(index)?.unitType ?? null
const sideOfIndex = index => (index >= 1 && index <= 5 ? 0 : index >= 6 && index <= 10 ? 1 : -1)
const slotOf = (units, casterIndex, targetIndex) => {
  const type = unitTypeOf(units, targetIndex)
  if (type === 1) return String(sideOfIndex(casterIndex) === 0 ? targetIndex - 5 : targetIndex)
  if (type === 4) return 'gorilla'
  return 'other'
}
const evidence = () => ({ reports: new Set(), instances: new Set() })
const witness = (ev, reportId, casterIndex) => { ev.reports.add(reportId); ev.instances.add(reportId + ':' + casterIndex) }
const evCount = ev => ({ reports: ev.reports.size, instances: ev.instances.size })
// Cross-report needs more than one report and more than one caster instance.
export const classifyEvidence = (reports, instances) =>
  (reports >= 2 && instances >= 2 ? 'confirmed' : 'insufficient')

function rowClass (a) {
  if (a.phase === 1) return 'P1'
  if (a.phase === 2) {
    if (a.actionParamType === 3) return 'P2param3'
    return a.actionParamType == null ? 'P2' : 'P2otherParam'
  }
  if (a.phase === 5) return 'P5'
  if (a.phase === 6) return 'P6'
  if (a.phase === 7) return 'P7'
  if (a.phase === 11) return 'P11'
  return 'otherPhase'
}
const branchOf = a => (a.skillId === BARRAGE ? 'barrage' : a.skillId == null ? 'noSkill' : 'other')
const CLASSES = ['P1', 'P2', 'P2param3', 'P2otherParam', 'P5', 'P6', 'P7', 'P11', 'otherPhase']

// ── analysis ─────────────────────────────────────────────────────────────────

export function analyze (reports) {
  const matrix = {}
  for (const branch of ['barrage', 'other', 'noSkill']) {
    matrix[branch] = { rows: 0, reports: new Set(), bulletRows: 0, bulletReports: new Set(), effectRows: 0, classes: {} }
    for (const cls of CLASSES) matrix[branch].classes[cls] = { rows: 0, reports: new Set(), bulletRows: 0 }
  }
  const otherSkills = new Map()
  const otherBulletEvidence = evidence()
  const casts = []
  const groupsWithoutP1 = { p11: 0, p7: 0, other: 0, reports: new Set() }
  const p11 = { rows: 0, paired: 0, unpaired: 0, reports: new Set() }
  const castAnomalies = { multiP1Groups: 0, effectOnlyRows: 0, rowsWithoutTime: 0, stackRowsWithoutTime: 0 }
  const ratios = { mainNonCrit: [], mainCrit: [], splash: [], mixture: [] }
  const slotHist = { declared: new Map(), main: new Map(), splash: new Map() }
  const unitTypes = { main: new Map(), splash: new Map() }
  const codexMatches = []
  const codexRows = []
  const gapHist = new Map()
  const gapEvidence = new Map()
  const afterExtra = new Map()
  const firstRelease = { at9090: 0, other: 0, evidence: evidence(), otherEvidence: evidence() }
  const bullet = {
    rows: 0, uniqueMain: 0, indexEqualsMainTarget: 0, mainTargetAbsent: 0,
    targetCounts: new Map(), evidence: evidence(), mismatchEvidence: evidence()
  }
  const pairing = {
    p6: 0, p6Matched: 0, p6MatchedExact: 0, p6MatchedSubset: 0, p3: 0, p3Matched: 0, delays: new Map(), delayList: [],
    equalDamageRows: 0, ratioChecked: 0, ratioWithin1: 0, ratioList: [],
    mainAbsentChecked: 0, mainAbsent: 0
  }
  const gate = { withState: { p6: 0, noP6: 0 }, withoutState: { p6: 0, noP6: 0 }, skippedNoTime: 0, stateEvidence: evidence(), noStateEvidence: evidence() }
  const gateExceptions = { total: 0, laterActive: new Map(), reports: new Set(), instances: new Set() }
  const mechanism = {
    stack: {
      applications: 0, withCritHit: 0, withoutCritHit: 0, sources: new Map(), critHits: 0,
      critsWithoutAppBelowCap: 0, appsAboveCap: 0, units: 0, unitsWithApplications: 0,
      unitsCountEqualsMin5Crits: 0, unitsAtCap: 0, maxPerUnit: 0, evidence: evidence()
    },
    state: {
      casts: 0, castsWithoutTime: 0, withCritHit: 0, withoutCritHit: 0, instances: 0,
      castsPerInstance: new Map(), firstCastMin: null, firstCastMax: null,
      buffApplications: 0, buffOnSelf: 0, buffSources: new Map(), evidence: evidence()
    }
  }
  // Step A counters. Nothing here feeds a finding class or a rule; it is reported in [6].
  const stepA = {
    amp: {
      applications: 0, sources: new Map(), units: 0, unitsAtCap: 0, unitsBelowCap: 0,
      unitsPrefixOfCrits: 0, removals: 0, hist: new Map(), evidence: evidence()
    },
    stackByCast: {
      ids: 0, idsWithCrit: 0, idsWithApp: 0, idsWithAmp: 0, idsWithCritAndApp: 0,
      idsWithMoreThanOneApp: 0
    },
    stackByTime: {
      critMoments: 0, critMomentsWithApp: 0, critMomentsWithAmp: 0,
      appsWithoutCritMoment: 0, ampWithoutCritMoment: 0
    },
    timer: {
      unitsWithSkill: 0, unitsWithSkillAtTrigger: 0, unitsCastingAtTrigger: 0,
      unitsWithoutSkillAtTrigger: 0, castsByUnitsWithoutSkill: 0,
      castsOnAmpApplication: 0, castsOnCastRow: 0, castsOnFirstCrit: 0, castsWithoutCrit: 0,
      stacksAtCast: new Map(), sincePrevCrit: [], gaps: [],
      critRowsWithoutCast: 0, ampApplicationsWithoutCast: 0,
      rowsByPhase: new Map(), markerSkillRows: new Map(), removals: new Map(),
      triggerEvidence: evidence()
    },
    splashDefense: {
      rows: 0, rowsReadableDefense: 0, rowsUnreadableDefense: 0, rowsEqualDamage: 0,
      rowsDistinctDefense: 0, rowsSpread: 0, rowsSpreadEqualDamage: 0,
      rowsSpreadWithShield: 0, rowsSpreadWithShieldEqualDamage: 0,
      hits: 0, hitsUnreadableDefense: 0, evidence: evidence()
    },
    mainDefense: {
      pairsSkippedUnreadable: 0,
      buckets: Object.fromEntries(DEFENSE_BUCKETS.map(b => [b.key, { pairs: 0, lower: 0, ratios: [] }])),
      evidence: evidence()
    },
    // Coverage of the defence proxy: unit type -> { units, missing }.
    defenseProxy: new Map()
  }

  for (const report of reports) {
    const reportId = String(report.id)
    const actions = [...(report.actions || [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    const units = new Map((report.units || []).map(u => [u.index, u]))
    let reportEnd = null
    for (const a of actions) if (a.time != null && (reportEnd == null || a.time > reportEnd)) reportEnd = a.time
    for (const u of units.values()) {
      const key = String(u.unitType)
      if (!stepA.defenseProxy.has(key)) stepA.defenseProxy.set(key, { units: 0, missing: 0 })
      const cell = stepA.defenseProxy.get(key)
      cell.units++
      if (effectOf(u, DEFENSE_EFFECT) == null) cell.missing++
    }

    // ── branch isolation ──
    for (const a of actions) {
      const branch = branchOf(a)
      const cls = rowClass(a)
      const cell = matrix[branch]
      const cc = cell.classes[cls]
      cell.rows++; cell.reports.add(reportId)
      cc.rows++; cc.reports.add(reportId)
      if (a.bulletIndex != null) {
        cell.bulletRows++; cell.bulletReports.add(reportId)
        cc.bulletRows++
      }
      if (a.effectId === EFFECT) cell.effectRows++
      if (a.skillId === BARRAGE && a.effectId !== EFFECT && a.phase !== 11) castAnomalies.effectOnlyRows++
      if (a.skillId === STATE_SKILL) bump(stepA.timer.rowsByPhase, a.phase)
      // A row whose skill id is one of the three buff ids would be a marker row; the log is
      // searched for them, never assumed.
      if (a.skillId === AMP_BUFF || a.skillId === STACK_BUFF || a.skillId === STATE_BUFF) {
        bump(stepA.timer.markerSkillRows, a.skillId)
      }
      if (a.skillId != null && a.skillId !== BARRAGE) {
        let s = otherSkills.get(a.skillId)
        if (!s) otherSkills.set(a.skillId, s = { skillId: a.skillId, rows: 0, P1: 0, P2: 0, P2param3: 0, P5: 0, P6: 0, P7: 0, P11: 0, bullet: 0, reports: new Set() })
        s.rows++; s.reports.add(reportId)
        if (cls in s) s[cls]++
        if (a.bulletIndex != null) {
          s.bullet++
          witness(otherBulletEvidence, reportId, a.casterIndex)
        }
      }
    }

    // ── per-unit application times of the stack buff, and 500960 casts per caster ──
    const stackTimes = new Map()
    const ampTimes = new Map()
    const stateCasts = new Map()
    for (const a of actions) {
      if (a.skillId === STATE_SKILL && a.phase === 1 && a.time != null) {
        if (!stateCasts.has(a.casterIndex)) stateCasts.set(a.casterIndex, [])
        stateCasts.get(a.casterIndex).push(a.time)
      }
      for (const t of a.targets || []) {
        for (const b of t.buffChanges || []) {
          if (b.remove) {
            if (b.buffId === AMP_BUFF || b.buffId === STACK_BUFF || b.buffId === STATE_BUFF) {
              bump(stepA.timer.removals, b.buffId)
              if (b.buffId === AMP_BUFF) stepA.amp.removals++
            }
            continue
          }
          if (b.buffId === STATE_BUFF) {
            mechanism.state.buffApplications++
            if (t.index === a.casterIndex) mechanism.state.buffOnSelf++
            bump(mechanism.state.buffSources, `${a.skillId ?? 'none'} P${a.phase}`)
          }
          if (b.buffId === AMP_BUFF) {
            bump(stepA.amp.sources, `${a.skillId ?? 'none'} P${a.phase}`)
            if (a.time != null) {
              if (!ampTimes.has(t.index)) ampTimes.set(t.index, [])
              ampTimes.get(t.index).push(a.time)
            }
          }
          if (b.buffId !== STACK_BUFF) continue
          if (a.time == null) { castAnomalies.stackRowsWithoutTime++; continue }
          if (!stackTimes.has(t.index)) stackTimes.set(t.index, [])
          stackTimes.get(t.index).push(a.time)
          bump(mechanism.stack.sources, `${a.skillId ?? 'none'} P${a.phase}`)
        }
      }
    }
    for (const list of stateCasts.values()) list.sort((x, y) => x - y)
    for (const list of stackTimes.values()) list.sort((x, y) => x - y)
    for (const list of ampTimes.values()) list.sort((x, y) => x - y)
    const stateBefore = (caster, time) => (stateCasts.get(caster) || []).some(x => x <= time)
    const stacksAt = (caster, time) => (stackTimes.get(caster) || []).filter(x => x <= time).length
    const ampAt = (caster, time) => (ampTimes.get(caster) || []).filter(x => x <= time).length

    // ── mechanism corroboration: 500945 critical hits against 500942 stacks and 500960 casts ──
    // The critical hits of 500945, per caster, as the moments its phase-2 rows carry a crit.
    const critTimes = new Map()
    for (const a of actions) {
      if (a.skillId !== STACK_SOURCE_SKILL || a.phase !== 2 || a.time == null) continue
      if (!(a.targets || []).some(t => t.crit)) continue
      if (!critTimes.has(a.casterIndex)) critTimes.set(a.casterIndex, [])
      critTimes.get(a.casterIndex).push(a.time)
      mechanism.stack.critHits++
    }
    for (const list of critTimes.values()) list.sort((x, y) => x - y)
    const critAt = (unit, time) => (critTimes.get(unit) || []).includes(time)
    const ms = mechanism.stack
    for (const unit of new Set([...stackTimes.keys(), ...critTimes.keys()])) {
      const apps = stackTimes.get(unit) || []
      const crits = critTimes.get(unit) || []
      ms.units++
      ms.applications += apps.length
      if (apps.length) { ms.unitsWithApplications++; witness(ms.evidence, reportId, unit) }
      ms.maxPerUnit = Math.max(ms.maxPerUnit, apps.length)
      if (apps.length >= STACK_CAP) ms.unitsAtCap++
      if (apps.length === Math.min(STACK_CAP, crits.length)) ms.unitsCountEqualsMin5Crits++
      for (const tm of apps) {
        if (critAt(unit, tm)) ms.withCritHit++
        else ms.withoutCritHit++
      }
      // Walk the critical hits in order: below the cap each one must carry an application,
      // at or above the cap none may.
      let granted = 0
      for (const tm of crits) {
        const has = apps.includes(tm)
        if (granted < STACK_CAP) {
          if (has) granted++
          else ms.critsWithoutAppBelowCap++
        } else if (has) ms.appsAboveCap++
      }
    }
    const mt = mechanism.state
    for (const [caster, times] of stateCasts) {
      mt.instances++
      bump(mt.castsPerInstance, times.length)
      witness(mt.evidence, reportId, caster)
      const first = times[0]
      mt.firstCastMin = mt.firstCastMin == null ? first : Math.min(mt.firstCastMin, first)
      mt.firstCastMax = mt.firstCastMax == null ? first : Math.max(mt.firstCastMax, first)
      for (const tm of times) {
        mt.casts++
        if (critAt(caster, tm)) mt.withCritHit++
        else mt.withoutCritHit++
      }
    }
    mt.castsWithoutTime += actions.filter(a => a.skillId === STATE_SKILL && a.phase === 1 && a.time == null).length

    // ── Step A6: the 500942 / 500940 applications against the critical hits ──
    // The phase-3 rows that apply the buffs carry their own action id and never share one with
    // a critical-hit row, so the pairing is done by (caster, time), not by action id. The
    // action-id shape is still counted, because it is what the log actually shows.
    const cast945 = new Map()
    for (const a of actions) {
      if (a.skillId !== STACK_SOURCE_SKILL) continue
      let c = cast945.get(a.id)
      if (!c) cast945.set(a.id, c = { crits: 0, apps: 0, amp: 0 })
      if (a.phase === 2 && (a.targets || []).some(t => t.crit)) c.crits++
      for (const t of a.targets || []) {
        if (t.index !== a.casterIndex) continue
        for (const b of t.buffChanges || []) {
          if (b.remove) continue
          if (b.buffId === STACK_BUFF) c.apps++
          if (b.buffId === AMP_BUFF) c.amp++
        }
      }
    }
    const sbc = stepA.stackByCast
    for (const c of cast945.values()) {
      sbc.ids++
      if (c.crits > 0) sbc.idsWithCrit++
      if (c.apps > 0) sbc.idsWithApp++
      if (c.amp > 0) sbc.idsWithAmp++
      if (c.crits > 0 && c.apps > 0) sbc.idsWithCritAndApp++
      if (c.apps > 1) sbc.idsWithMoreThanOneApp++
    }
    // Every distinct (unit, time) at which a 500945 critical hit row carries a crit, against the
    // buff applications of the same unit at the same time.
    const sbt = stepA.stackByTime
    const amp = stepA.amp
    for (const unit of new Set([...critTimes.keys(), ...stackTimes.keys(), ...ampTimes.keys()])) {
      const crits = new Set(critTimes.get(unit) || [])
      const apps = stackTimes.get(unit) || []
      const amps = ampTimes.get(unit) || []
      for (const tm of crits) {
        sbt.critMoments++
        if (apps.includes(tm)) sbt.critMomentsWithApp++
        if (amps.includes(tm)) sbt.critMomentsWithAmp++
      }
      for (const tm of apps) if (!crits.has(tm)) sbt.appsWithoutCritMoment++
      for (const tm of amps) if (!crits.has(tm)) sbt.ampWithoutCritMoment++
      // The 500940 applications against the critical hits of the same unit.
      if (!amps.length) continue
      const critList = critTimes.get(unit) || []
      amp.units++
      amp.applications += amps.length
      bump(amp.hist, amps.length)
      witness(amp.evidence, reportId, unit)
      if (amps.length >= STACK_CAP) amp.unitsAtCap++
      if (amps.length < Math.min(STACK_CAP, critList.length)) amp.unitsBelowCap++
      if (amps.every((tm, i) => tm === critList[i])) amp.unitsPrefixOfCrits++
    }

    // ── Step A4: what the log shows about the 500960 trigger ──
    const timer = stepA.timer
    const castRowTimes = new Map()
    for (const a of actions) {
      if (a.skillId !== STACK_SOURCE_SKILL || a.phase !== 1 || a.time == null) continue
      if (!castRowTimes.has(a.casterIndex)) castRowTimes.set(a.casterIndex, [])
      castRowTimes.get(a.casterIndex).push(a.time)
    }
    const carriesState = index => (units.get(index)?.skills || []).some(s => (s.skillId ?? s.id) === STATE_SKILL)
    // Every unit that takes part in the 500945 mechanism, casting or not.
    for (const caster of new Set([...critTimes.keys(), ...ampTimes.keys(), ...stackTimes.keys()])) {
      const carries = carriesState(caster)
      const amps = ampTimes.get(caster) || []
      const times = stateCasts.get(caster) || []
      if (carries) timer.unitsWithSkill++
      if (amps.length >= TRIGGER_STACKS) {
        witness(timer.triggerEvidence, reportId, caster)
        if (carries) {
          timer.unitsWithSkillAtTrigger++
          if (times.includes(amps[TRIGGER_STACKS - 1])) timer.unitsCastingAtTrigger++
        } else {
          timer.unitsWithoutSkillAtTrigger++
          timer.castsByUnitsWithoutSkill += times.length
        }
      }
      for (const tm of critTimes.get(caster) || []) if (!times.includes(tm)) timer.critRowsWithoutCast++
      for (const tm of amps) if (!times.includes(tm)) timer.ampApplicationsWithoutCast++
    }
    for (const [caster, times] of stateCasts) {
      const amps = ampTimes.get(caster) || []
      const crits = critTimes.get(caster) || []
      const castRows = castRowTimes.get(caster) || []
      for (const tm of times) {
        if (amps.includes(tm)) timer.castsOnAmpApplication++
        bump(timer.stacksAtCast, amps.filter(x => x <= tm).length)
        if (castRows.includes(tm)) timer.castsOnCastRow++
        const i = crits.indexOf(tm)
        if (i > 0) timer.sincePrevCrit.push(tm - crits[i - 1])
        else if (i === 0) timer.castsOnFirstCrit++
        else timer.castsWithoutCrit++
      }
      for (let i = 1; i < times.length; i++) timer.gaps.push(times[i] - times[i - 1])
    }

    // ── last time each unit appears (caster or target), for the later-activity proxy ──
    const lastSeen = new Map()
    for (const a of actions) {
      if (a.time == null) continue
      lastSeen.set(a.casterIndex, Math.max(lastSeen.get(a.casterIndex) ?? -1, a.time))
      for (const t of a.targets || []) lastSeen.set(t.index, Math.max(lastSeen.get(t.index) ?? -1, a.time))
    }

    // ── group 500955 rows by action id ──
    const groups = new Map()
    for (const a of actions) {
      if (a.skillId !== BARRAGE) continue
      if (a.time == null) castAnomalies.rowsWithoutTime++
      if (!groups.has(a.id)) groups.set(a.id, [])
      groups.get(a.id).push(a)
    }
    const p1Keys = new Set()
    const reportCasts = []
    for (const [id, rows] of groups) {
      const p1Rows = rows.filter(r => r.phase === 1)
      if (!p1Rows.length) {
        const phases = new Set(rows.map(r => r.phase))
        if (phases.has(11) && phases.size === 1) groupsWithoutP1.p11++
        else if (phases.has(7) && phases.size === 1) groupsWithoutP1.p7++
        else groupsWithoutP1.other++
        groupsWithoutP1.reports.add(reportId)
        continue
      }
      if (p1Rows.length > 1) castAnomalies.multiP1Groups++
      const p1 = p1Rows[0]
      const caster = p1.casterIndex
      const time = p1.time ?? null
      if (time != null) p1Keys.add(caster + ':' + time)
      const launches = rows.filter(r => r.phase === 5)
      const mainRows = rows.filter(r => r.phase === 2 && r.actionParamType == null)
      const splashRows = rows.filter(r => r.phase === 2 && r.actionParamType === 3)
      const bulletRows = rows.filter(r => r.phase === 6)
      const otherParamRows = rows.filter(r => r.phase === 2 && r.actionParamType != null && r.actionParamType !== 3)
      const otherPhaseRows = rows.filter(r => ![1, 2, 5, 6].includes(r.phase))
      const times = rows.map(r => r.time).filter(t => t != null)
      const lastTime = times.length ? Math.max(...times) : null
      const attack = effectOf(units.get(caster), ATTACK_EFFECT)

      const mainTargets = mainRows.flatMap(r => (r.targets || []).map(t => ({ ...t, time: r.time ?? null })))
      const splashTargets = splashRows.flatMap(r => (r.targets || []).map(t => ({ ...t, time: r.time ?? null })))
      const launchTargets = launches.flatMap(r => (r.targets || []).map(t => t.index))
      const declared = (p1.targets || []).map(t => t.index)
      const mainDamage = mainTargets.reduce((s, t) => s + (numOf(t.damage) ?? 0), 0)
      const splashDamage = splashTargets.reduce((s, t) => s + (numOf(t.damage) ?? 0), 0)
      const mainTimes = mainRows.map(r => r.time).filter(t => t != null)
      const launchTimes = launches.map(r => r.time).filter(t => t != null)

      const settled = mainRows.length > 0 &&
        (mainRows.length === launches.length || mainRows.length === launches.length + 1) &&
        (splashRows.length === 0
          ? bulletRows.length === 0
          : bulletRows.length === splashRows.length && splashRows.length === mainRows.length)
      const nearEnd = time != null && reportEnd != null && time + NEAR_END_MS > reportEnd
      const casterSilent = lastTime == null || !actions.some(a => a.casterIndex === caster && a.time != null && a.time > lastTime)

      const cast = {
        reportId, casterIndex: caster, id, time,
        declaredTargets: declared.length, declared,
        launches: launches.length, launchTargets: launchTargets.length,
        launchRowsWithoutTarget: launches.filter(r => !(r.targets || []).length).length,
        launchFirstOffset: time != null && launchTimes.length ? Math.min(...launchTimes) - time : null,
        launchLastOffset: time != null && launchTimes.length ? Math.max(...launchTimes) - time : null,
        mainRows: mainRows.length, mainHits: mainTargets.length,
        mainCrit: mainTargets.filter(t => t.crit).length,
        mainDamage, splashRows: splashRows.length, splashHits: splashTargets.length, splashDamage,
        bulletRows: bulletRows.length, otherParamRows: otherParamRows.length, otherPhaseRows: otherPhaseRows.length,
        mainFirstOffset: time != null && mainTimes.length ? Math.min(...mainTimes) - time : null,
        mainLastOffset: time != null && mainTimes.length ? Math.max(...mainTimes) - time : null,
        distinctMainRecipients: new Set(mainTargets.map(t => t.index)).size,
        distinctAllRecipients: new Set([...mainTargets, ...splashTargets].map(t => t.index)).size,
        declaredTargetHits: declared.length === 1 ? mainTargets.filter(t => t.index === declared[0]).length : null,
        attack,
        mainDamagePerAttack: attack ? mainDamage / attack : null,
        splashDamagePerAttack: attack ? splashDamage / attack : null,
        totalDamagePerAttack: attack ? (mainDamage + splashDamage) / attack : null,
        stacks: time != null ? stacksAt(caster, time) : null,
        ampStacks: time != null ? ampAt(caster, time) : null,
        stateAtRelease: time != null ? stateBefore(caster, time) : null,
        settled, nearEnd, casterSilent
      }
      casts.push(cast)
      reportCasts.push(cast)

      // ── per-hit ratios, slots and unit types ──
      for (const t of mainTargets) {
        bump(unitTypes.main, String(unitTypeOf(units, t.index)))
        bump(slotHist.main, slotOf(units, caster, t.index))
        const d = numOf(t.damage)
        if (attack && d != null) {
          if (t.crit) ratios.mainCrit.push(d / attack)
          else { ratios.mainNonCrit.push(d / attack); ratios.mixture.push(d / attack) }
        }
      }
      for (const t of splashTargets) {
        bump(unitTypes.splash, String(unitTypeOf(units, t.index)))
        bump(slotHist.splash, slotOf(units, caster, t.index))
        const d = numOf(t.damage)
        if (attack && d != null) { ratios.splash.push(d / attack); ratios.mixture.push(d / attack) }
      }
      for (const index of declared) bump(slotHist.declared, slotOf(units, caster, index))

      // ── Step A5: does the recorded amount depend on the target's defence attribute? ──
      // Proxy: effect 50017 on the target unit, the id the engine reads as defence. It is a
      // battle-start attribute of the unit, not the live value at the hit, so it is a proxy
      // only; what it can and cannot settle is stated in section [6].
      const defenseOf = index => effectOf(units.get(index), DEFENSE_EFFECT)
      const sd = stepA.splashDefense
      for (const t of splashTargets) {
        sd.hits++
        if (defenseOf(t.index) == null) sd.hitsUnreadableDefense++
      }
      for (const r of splashRows) {
        const ts = r.targets || []
        if (ts.length < 2) continue
        sd.rows++
        witness(sd.evidence, reportId, caster)
        const defs = ts.map(t => defenseOf(t.index))
        const damages = ts.map(t => numOf(t.damage))
        const equal = damages.length > 0 && damages.every(d => d != null && d === damages[0])
        if (defs.some(d => d == null || d <= 0)) { sd.rowsUnreadableDefense++; continue }
        sd.rowsReadableDefense++
        if (equal) sd.rowsEqualDamage++
        if (new Set(defs).size > 1) sd.rowsDistinctDefense++
        if (Math.max(...defs) / Math.min(...defs) >= DEFENSE_SPREAD) {
          sd.rowsSpread++
          if (equal) sd.rowsSpreadEqualDamage++
          if (ts.some(t => t.shieldChange != null)) {
            sd.rowsSpreadWithShield++
            if (equal) sd.rowsSpreadWithShieldEqualDamage++
          }
        }
      }
      // Control: pairs of non-critical main hits of the same cast on two different targets.
      const md = stepA.mainDefense
      const singleMain = mainRows.filter(r => (r.targets || []).length === 1 &&
        !r.targets[0].crit && numOf(r.targets[0].damage) != null)
      for (let i = 0; i < singleMain.length; i++) {
        for (let j = i + 1; j < singleMain.length; j++) {
          const a = singleMain[i].targets[0], b = singleMain[j].targets[0]
          if (a.index === b.index) continue
          const da = defenseOf(a.index), db = defenseOf(b.index)
          if (da == null || db == null || da <= 0 || db <= 0) { md.pairsSkippedUnreadable++; continue }
          const hi = da >= db ? a : b, lo = da >= db ? b : a
          const spread = Math.max(da, db) / Math.min(da, db)
          const bucket = DEFENSE_BUCKETS.find(x => spread >= x.min && spread < x.max)
          if (!bucket) continue
          const cell = md.buckets[bucket.key]
          cell.pairs++
          if (hi.damage < lo.damage) cell.lower++
          cell.ratios.push(hi.damage / lo.damage)
          witness(md.evidence, reportId, caster)
        }
      }

      // ── bullet rows: bulletIndex against the main hit at the same time ──
      const mainByTime = new Map()
      for (const r of mainRows) {
        if (r.time == null) continue
        if (!mainByTime.has(r.time)) mainByTime.set(r.time, [])
        mainByTime.get(r.time).push(r)
      }
      const bulletTimes = new Set(bulletRows.map(r => r.time))
      for (const r of bulletRows) {
        bullet.rows++
        witness(bullet.evidence, reportId, caster)
        const p6Targets = (r.targets || []).map(t => t.index)
        bump(bullet.targetCounts, p6Targets.length)
        const same = mainByTime.get(r.time) || []
        if (same.length === 1 && (same[0].targets || []).length === 1) {
          bullet.uniqueMain++
          const mainTarget = same[0].targets[0].index
          if (r.bulletIndex === mainTarget) bullet.indexEqualsMainTarget++
          else witness(bullet.mismatchEvidence, reportId, caster)
          if (!p6Targets.includes(mainTarget)) bullet.mainTargetAbsent++
          pairing.mainAbsentChecked++
          if (!p6Targets.includes(mainTarget)) pairing.mainAbsent++
        }
      }

      // ── splash rows paired with the bullet row they settle ──
      // Pass 1 pairs a bullet row with the splash row that lists the same targets in the same
      // order. Pass 2 pairs what is left with a splash row inside the window whose targets are
      // a proper subset of the bullet row's (a target can die between the two rows). Anything
      // still unpaired is counted, never guessed.
      const used = new Set()
      const pending = []
      const pairWith = (b, bTargets, subset) => splashRows.find((s, i) => !used.has(i) && s.time != null &&
        s.time >= b.time && s.time <= b.time + SPLASH_WINDOW_MS &&
        (s.targets || []).length > 0 &&
        (subset
          ? (s.targets || []).length < bTargets.length && (s.targets || []).every(t => bTargets.includes(t.index))
          : (s.targets || []).length === bTargets.length && (s.targets || []).every((t, k) => t.index === bTargets[k])))
      const settlePair = (b, match, exact) => {
        used.add(splashRows.indexOf(match))
        pairing.p6Matched++
        if (exact) pairing.p6MatchedExact++
        else pairing.p6MatchedSubset++
        const delay = match.time - b.time
        bump(pairing.delays, delay)
        pairing.delayList.push(delay)
        const damages = (match.targets || []).map(t => numOf(t.damage))
        if (damages.length && damages.every(d => d != null && d === damages[0])) pairing.equalDamageRows++
        const same = mainByTime.get(b.time) || []
        if (same.length === 1 && (same[0].targets || []).length === 1 && damages.length && damages[0] != null) {
          const mainDamageOfHit = numOf(same[0].targets[0].damage)
          if (mainDamageOfHit) {
            pairing.ratioChecked++
            pairing.ratioList.push(damages[0] / mainDamageOfHit)
            if (Math.abs(damages[0] - 0.05 * mainDamageOfHit) <= 1) pairing.ratioWithin1++
          }
        }
      }
      for (const b of bulletRows) {
        pairing.p6++
        if (b.time == null) continue
        const bTargets = (b.targets || []).map(t => t.index)
        const match = pairWith(b, bTargets, false)
        if (match) settlePair(b, match, true)
        else pending.push(b)
      }
      for (const b of pending) {
        const bTargets = (b.targets || []).map(t => t.index)
        const match = pairWith(b, bTargets, true)
        if (match) settlePair(b, match, false)
      }
      pairing.p3 += splashRows.length
      pairing.p3Matched += used.size

      // ── splash gate: a prior 500960 cast by the same caster ──
      const enemyUnits = new Set()
      const casterSide = sideOfIndex(caster)
      for (const [index, u] of units) {
        if (u.unitType === 1 && sideOfIndex(index) === 1 - casterSide) enemyUnits.add(index)
      }
      for (const index of [...mainTargets, ...splashTargets].map(t => t.index)) {
        if (unitTypeOf(units, index) === 4) enemyUnits.add(index)
      }
      for (const r of mainRows) {
        if (r.time == null) { gate.skippedNoTime++; continue }
        const has = bulletTimes.has(r.time)
        const state = stateBefore(caster, r.time)
        if (state) {
          witness(gate.stateEvidence, reportId, caster)
          if (has) gate.withState.p6++
          else {
            gate.withState.noP6++
            gateExceptions.total++
            gateExceptions.reports.add(reportId)
            gateExceptions.instances.add(reportId + ':' + caster)
            let active = 0
            for (const index of enemyUnits) if ((lastSeen.get(index) ?? -1) >= r.time) active++
            bump(gateExceptions.laterActive, Math.min(active, 3))
          }
        } else {
          witness(gate.noStateEvidence, reportId, caster)
          if (has) gate.withoutState.p6++
          else gate.withoutState.noP6++
        }
      }
    }

    // ── phase-11 registration rows against phase-1 rows ──
    for (const a of actions) {
      if (a.skillId !== BARRAGE || a.phase !== 11) continue
      p11.rows++; p11.reports.add(reportId)
      if (a.time != null && p1Keys.has(a.casterIndex + ':' + a.time)) p11.paired++
      else p11.unpaired++
    }

    // ── Codex single-report signature ──
    const byCaster = new Map()
    for (const a of actions) {
      if (a.skillId !== BARRAGE || !CODEX_SIGNATURE[a.casterIndex]) continue
      let c = byCaster.get(a.casterIndex)
      if (!c) byCaster.set(a.casterIndex, c = { P1: 0, P2: 0, P2param3: 0, P2param3Hits: 0, P5: 0, P6: 0, P11: 0 })
      const cls = rowClass(a)
      if (cls in c) c[cls]++
      if (cls === 'P2param3') c.P2param3Hits += (a.targets || []).length
    }
    const matches = Object.entries(CODEX_SIGNATURE).every(([caster, want]) => {
      const c = byCaster.get(Number(caster))
      return c && c.P2 === want.main && c.P2param3Hits === want.splashHits && c.P6 === want.bullet
    })
    if (matches) {
      codexMatches.push(reportId)
      for (const caster of Object.keys(CODEX_SIGNATURE).map(Number)) {
        const c = byCaster.get(caster)
        codexRows.push({ reportId, casterIndex: caster, ...c })
      }
    }

    // ── release clock per caster instance ──
    const perCaster = new Map()
    for (const cast of reportCasts) {
      if (cast.time == null) continue
      if (!perCaster.has(cast.casterIndex)) perCaster.set(cast.casterIndex, [])
      perCaster.get(cast.casterIndex).push(cast.time)
    }
    for (const [caster, times] of perCaster) {
      times.sort((x, y) => x - y)
      if (times[0] === RULE.firstCastMs) { firstRelease.at9090++; witness(firstRelease.evidence, reportId, caster) }
      else { firstRelease.other++; witness(firstRelease.otherEvidence, reportId, caster) }
      for (let i = 1; i < times.length; i++) {
        const gap = times[i] - times[i - 1]
        const cast = reportCasts.find(x => x.casterIndex === caster && x.time === times[i])
        if (cast) cast.prevGap = gap
        if (gap < 1000) {
          const key = i + 1 < times.length ? times[i + 1] - times[i] : 'end of report'
          if (!afterExtra.has(key)) afterExtra.set(key, { count: 0, ev: evidence() })
          const entry = afterExtra.get(key)
          entry.count++
          witness(entry.ev, reportId, caster)
        }
        bump(gapHist, gap)
        if (!gapEvidence.has(gap)) gapEvidence.set(gap, evidence())
        witness(gapEvidence.get(gap), reportId, caster)
      }
    }
  }

  return summarize({
    reports, matrix, otherSkills, casts, groupsWithoutP1, p11, castAnomalies, ratios,
    slotHist, unitTypes, codexMatches, codexRows, gapHist, gapEvidence, firstRelease,
    bullet, pairing, gate, gateExceptions, afterExtra, otherBulletEvidence, mechanism, stepA
  })
}

// ── aggregation ──────────────────────────────────────────────────────────────

// ── Step A aggregation ───────────────────────────────────────────────────────
// Offline corroboration only: every number here is a corpus observation or a read of a
// declaration, and none of it feeds a finding class, the rule or any engine file.
function stepASummary (s, extra) {
  const spread = list => ({
    n: list.length,
    min: list.length ? Math.min(...list) : null,
    p25: quantile(list, 0.25), median: quantile(list, 0.5), p75: quantile(list, 0.75),
    max: list.length ? Math.max(...list) : null
  })
  const buckets = {}
  for (const b of DEFENSE_BUCKETS) {
    const cell = s.mainDefense.buckets[b.key]
    buckets[b.key] = { pairs: cell.pairs, lower: cell.lower, ratio: spread(cell.ratios) }
  }
  const fitted = extra.fittedState
  return {
    amp: { ...s.amp, evidence: undefined, ...evCount(s.amp.evidence) },
    stackByCast: { ...s.stackByCast },
    stackByTime: { ...s.stackByTime },
    defenseProxy: s.defenseProxy,
    timer: {
      ...s.timer,
      sincePrevCrit: spread(s.timer.sincePrevCrit),
      gaps: spread(s.timer.gaps),
      triggerEvidence: evCount(s.timer.triggerEvidence)
    },
    splashDefense: { ...s.splashDefense, evidence: undefined, ...evCount(s.splashDefense.evidence) },
    mainDefense: {
      pairsSkippedUnreadable: s.mainDefense.pairsSkippedUnreadable,
      buckets,
      ...evCount(s.mainDefense.evidence)
    },
    launchByBuff: {
      stackBuff: { exact: extra.stackExact.length, low: extra.stackLow.length },
      ampBuff: { exact: extra.ampExact.length, low: extra.ampLow.length }
    },
    sourceRows: {
      [BARRAGE]: sourceSkillRow(BARRAGE),
      [STACK_SOURCE_SKILL]: sourceSkillRow(STACK_SOURCE_SKILL),
      [STATE_SKILL]: sourceSkillRow(STATE_SKILL)
    },
    engineModel: fitted
      ? {
          intervalMs: fitted.intervalMs ?? null,
          firstCastMs: fitted.firstCastMs ?? null,
          castsWithDamage: fitted.castsWithDamage ?? null,
          buffIds: Object.keys(fitted.buffs || {}).sort(),
          buffEffectCounts: Object.fromEntries(
            Object.keys(fitted.buffs || {}).sort().map(k => [k, Object.keys(fitted.buffs[k]?.effects || {}).length])
          )
        }
      : null
  }
}

function summarize (d) {
  const { matrix, casts } = d
  const settled = casts.filter(c => c.settled)
  const unsettled = casts.filter(c => !c.settled)
  const instKey = c => c.reportId + ':' + c.casterIndex
  const spread = list => ({
    n: list.length,
    min: list.length ? Math.min(...list) : null,
    p25: quantile(list, 0.25), median: quantile(list, 0.5), p75: quantile(list, 0.75),
    max: list.length ? Math.max(...list) : null
  })
  const ev = list => ({ reports: new Set(list.map(c => c.reportId)).size, instances: new Set(list.map(instKey)).size })
  const histOf = (list, key) => { const m = new Map(); for (const x of list) bump(m, x[key]); return m }

  const branches = {}
  for (const branch of Object.keys(matrix)) {
    const cell = matrix[branch]
    const withP1 = casts.filter(c => branch === 'barrage')
    branches[branch] = {
      rows: cell.rows, reports: cell.reports.size,
      bulletRows: cell.bulletRows, bulletReports: cell.bulletReports.size,
      effectRows: cell.effectRows,
      classes: Object.fromEntries(CLASSES.map(cls => [cls, {
        rows: cell.classes[cls].rows, reports: cell.classes[cls].reports.size, bulletRows: cell.classes[cls].bulletRows
      }])),
      casts: branch === 'barrage' ? withP1.length : null,
      castReports: branch === 'barrage' ? new Set(withP1.map(c => c.reportId)).size : null,
      castInstances: branch === 'barrage' ? new Set(withP1.map(instKey)).size : null
    }
  }
  // Casts of every other skill: one action id with a phase-1 row.
  const otherCastIds = new Map()
  for (const r of d.reports) {
    for (const a of r.actions || []) {
      if (a.skillId == null || a.skillId === BARRAGE) continue
      const key = String(r.id) + ':' + a.id
      if (a.phase === 1) otherCastIds.set(key, true)
      else if (!otherCastIds.has(key)) otherCastIds.set(key, false)
    }
  }
  branches.other.casts = [...otherCastIds.values()].filter(Boolean).length
  branches.noSkill.casts = null

  const launchHist = histOf(settled, 'launches')
  const mainHist = histOf(settled, 'mainRows')
  const mainMinusLaunch = new Map()
  for (const c of settled) bump(mainMinusLaunch, c.mainRows - c.launches)
  const stackTable = new Map()
  for (const c of settled) {
    if (c.stacks == null) continue
    if (!stackTable.has(c.stacks)) stackTable.set(c.stacks, { casts: 0, reports: new Set(), instances: new Set(), launches: new Map(), stateCasts: 0 })
    const row = stackTable.get(c.stacks)
    row.casts++; row.reports.add(c.reportId); row.instances.add(instKey(c))
    bump(row.launches, c.launches)
    if (c.stateAtRelease) row.stateCasts++
  }
  const stackRows = [...stackTable.keys()].sort((x, y) => x - y).map(k => {
    const r = stackTable.get(k)
    return { stacks: k, casts: r.casts, reports: r.reports.size, instances: r.instances.size, stateCasts: r.stateCasts, launches: r.launches }
  })
  const stackExact = settled.filter(c => c.stacks != null && c.stacks <= 4 && c.launches === 15 + 2 * c.stacks)
  const stackLow = settled.filter(c => c.stacks != null && c.stacks <= 4)
  const stackPlateau = settled.filter(c => c.stacks === 5)
  const stackResidual = settled.filter(c => c.stacks != null && c.stacks <= 4 && c.launches !== 15 + 2 * c.stacks)
  // The same launch-row relation read against the 500940 applications instead, to show which
  // of the two buffs the launch count follows. Reported, never used by the rule.
  const ampExact = settled.filter(c => c.ampStacks != null && c.ampStacks <= 4 && c.launches === 15 + 2 * c.ampStacks)
  const ampLow = settled.filter(c => c.ampStacks != null && c.ampStacks <= 4)

  const over16 = settled.filter(c => c.mainRows > RULE.entryCount)
  const at16 = settled.filter(c => c.mainRows === RULE.entryCount)
  const under16 = settled.filter(c => c.mainRows < RULE.entryCount)
  const splashCasts = casts.filter(c => c.splashRows > 0)
  const settledSplash = settled.filter(c => c.splashRows > 0)
  const base16 = at16.filter(c => c.stacks === 0 && c.splashRows === 0)

  const firstOffsets = casts.filter(c => c.mainFirstOffset != null).map(c => c.mainFirstOffset)
  const lastOffsets = casts.filter(c => c.mainLastOffset != null).map(c => c.mainLastOffset)
  const launchFirst = casts.filter(c => c.launchFirstOffset != null).map(c => c.launchFirstOffset)
  const launchGaps = new Map()
  for (const r of d.reports) {
    const rows = (r.actions || []).filter(a => a.skillId === BARRAGE && a.phase === 5 && a.time != null)
    const perId = new Map()
    for (const a of rows) {
      if (!perId.has(a.id)) perId.set(a.id, [])
      perId.get(a.id).push(a.time)
    }
    for (const times of perId.values()) {
      times.sort((x, y) => x - y)
      for (let i = 1; i < times.length; i++) bump(launchGaps, times[i] - times[i - 1])
    }
  }

  // Launch targets against arrival targets, per settled cast: how much of the launch multiset is
  // contained in the hit multiset (1 = every launched target took a hit as often as it was
  // launched), and how often launch i and main hit i + 1 name the same unit.
  const counts = list => { const m = new Map(); for (const x of list) bump(m, x); return m }
  const overlap = []
  const positional = []
  for (const r of d.reports) {
    const perId = new Map()
    for (const a of r.actions || []) {
      if (a.skillId !== BARRAGE) continue
      if (!perId.has(a.id)) perId.set(a.id, { launch: [], main: [] })
      if (a.phase === 5) perId.get(a.id).launch.push(...(a.targets || []).map(t => t.index))
      if (a.phase === 2 && a.actionParamType == null) perId.get(a.id).main.push(...(a.targets || []).map(t => t.index))
    }
    for (const cast of casts.filter(c => c.reportId === String(r.id) && c.settled)) {
      const g = perId.get(cast.id)
      if (!g || !g.launch.length || !g.main.length) continue
      const cl = counts(g.launch), cm = counts(g.main)
      let shared = 0
      for (const [k, v] of cl) shared += Math.min(v, cm.get(k) || 0)
      overlap.push({ cast, value: shared / g.launch.length })
      if (g.main.length === g.launch.length + 1) {
        let same = 0
        for (let i = 0; i < g.launch.length; i++) if (g.launch[i] === g.main[i + 1]) same++
        positional.push({ cast, value: same / g.launch.length })
      }
    }
  }
  const contained = overlap.filter(x => x.value === 1).map(x => x.cast)
  const leaked = overlap.filter(x => x.value < 1).map(x => x.cast)

  const declaredOne = casts.filter(c => c.declaredTargets === 1)
  const declaredHit = declaredOne.filter(c => (c.declaredTargetHits ?? 0) > 0)
  const declaredShare = declaredOne.filter(c => c.mainHits > 0).map(c => c.declaredTargetHits / c.mainHits)

  const gaps = [...d.gapHist.keys()].sort((x, y) => x - y).map(g => ({
    gap: g, count: d.gapHist.get(g), ...evCount(d.gapEvidence.get(g))
  }))
  const extraReleases = casts.filter(c => c.prevGap != null && c.prevGap < 1000)

  const fitted = skillOf(BARRAGE)
  const fittedState = skillOf(STATE_SKILL)
  const fittedRatio = fitted?.damageOverAttack?.median ?? null
  const fittedSlots = fitted?.enemySlots ?? null
  const engineBasePerRelease = fittedRatio != null ? RULE.entryCount * fittedRatio : null

  const castSummary = {
    casts: casts.length,
    ...ev(casts),
    settled: settled.length,
    settledReports: ev(settled).reports,
    settledInstances: ev(settled).instances,
    unsettled: unsettled.length,
    unsettledNearEnd: unsettled.filter(c => c.nearEnd).length,
    unsettledCasterSilent: unsettled.filter(c => c.casterSilent).length,
    unsettledNeitherFlag: unsettled.filter(c => !c.nearEnd && !c.casterSilent).length,
    declaredTargets: histOf(casts, 'declaredTargets'),
    launchHist, mainHist, mainMinusLaunch,
    mainHits: spread(settled.map(c => c.mainRows)),
    totalHitRows: spread(settled.map(c => c.mainHits + c.splashHits)),
    launchFirstOffsets: spread(launchFirst),
    launchGaps,
    launchRowsWithoutTarget: casts.reduce((s, c) => s + c.launchRowsWithoutTarget, 0),
    over16: { casts: over16.length, ...ev(over16) },
    at16: { casts: at16.length, ...ev(at16) },
    under16: { casts: under16.length, ...ev(under16) },
    base16: { casts: base16.length, ...ev(base16) },
    stackRows, stackExact: { casts: stackExact.length, ...ev(stackExact) },
    stackLow: { casts: stackLow.length, ...ev(stackLow) },
    stackPlateau: { casts: stackPlateau.length, ...ev(stackPlateau), launches: histOf(stackPlateau, 'launches') },
    stackResidual: stackResidual.map(c => ({ reportId: c.reportId, casterIndex: c.casterIndex, id: c.id, time: c.time, stacks: c.stacks, launches: c.launches, mainRows: c.mainRows })),
    splash: {
      casts: splashCasts.length, ...ev(splashCasts),
      settledCasts: settledSplash.length, settledReports: ev(settledSplash).reports, settledInstances: ev(settledSplash).instances,
      splashRows: casts.reduce((s, c) => s + c.splashRows, 0),
      splashHits: casts.reduce((s, c) => s + c.splashHits, 0),
      splashHitsPerSettledSplashCast: spread(settledSplash.map(c => c.splashHits)),
      totalHitRowsPerSettledSplashCast: spread(settledSplash.map(c => c.mainHits + c.splashHits))
    },
    firstOffsets: spread(firstOffsets),
    lastOffsets: spread(lastOffsets),
    overlap: {
      compared: overlap.length, values: spread(overlap.map(x => x.value)),
      contained: { casts: contained.length, ...ev(contained) },
      leaked: { casts: leaked.length, ...ev(leaked) }
    },
    positional: { compared: positional.length, values: spread(positional.map(x => x.value)), ...ev(positional.map(x => x.cast)) },
    declaredHit: { casts: declaredHit.length, compared: declaredOne.filter(c => c.mainHits > 0).length, ...ev(declaredHit) },
    declaredShare: spread(declaredShare),
    distinctMainRecipients: spread(settled.map(c => c.distinctMainRecipients)),
    noAttackCasts: casts.filter(c => c.attack == null).length,
    timed: ev(casts.filter(c => c.mainFirstOffset != null)),
    timedCasts: casts.filter(c => c.mainFirstOffset != null).length,
    attacked: ev(settled.filter(c => c.totalDamagePerAttack != null)),
    attackedCasts: settled.filter(c => c.totalDamagePerAttack != null).length
  }

  const damage = {
    fittedRatio, engineBasePerRelease,
    fittedP25: fitted?.damageOverAttack?.p25 ?? null,
    fittedP75: fitted?.damageOverAttack?.p75 ?? null,
    fittedN: fitted?.damageOverAttack?.n ?? null,
    mainNonCrit: spread(d.ratios.mainNonCrit),
    mainCrit: spread(d.ratios.mainCrit),
    splash: spread(d.ratios.splash),
    mixture: spread(d.ratios.mixture),
    castTotal: spread(settled.filter(c => c.totalDamagePerAttack != null).map(c => c.totalDamagePerAttack)),
    castMain: spread(settled.filter(c => c.mainDamagePerAttack != null).map(c => c.mainDamagePerAttack)),
    castSplash: spread(settledSplash.filter(c => c.splashDamagePerAttack != null).map(c => c.splashDamagePerAttack))
  }

  const otherBulletRows = [...d.otherSkills.values()].filter(s => s.bullet > 0)
  const otherP5P6 = [...d.otherSkills.values()].filter(s => s.P5 > 0 || s.P6 > 0 || s.P2param3 > 0 || s.bullet > 0)
    .sort((a, b) => a.skillId - b.skillId)
    .map(s => ({ skillId: s.skillId, P1: s.P1, P2: s.P2, P2param3: s.P2param3, P5: s.P5, P6: s.P6, bullet: s.bullet, reports: s.reports.size }))

  const res = {
    listed: null, decoded: d.reports.length, skipped: null,
    sourceTable: { dp: sourceRow()?.dp ?? null, maxLevel: sourceRow()?.ml ?? null },
    rule: {
      skillId: BARRAGE, effectId: EFFECT, entryCount: RULE.entryCount, perHitRatio: RULE.perHitRatio,
      firstCastMs: RULE.firstCastMs, repeatMs: RULE.repeatMs, declaredTargets: RULE.declaredTargets,
      nominalEntryIntervalMs: RULE.nominalEntryIntervalMs
    },
    branches,
    groupsWithoutP1: { p11: d.groupsWithoutP1.p11, p7: d.groupsWithoutP1.p7, other: d.groupsWithoutP1.other, reports: d.groupsWithoutP1.reports.size },
    p11: { rows: d.p11.rows, paired: d.p11.paired, unpaired: d.p11.unpaired, reports: d.p11.reports.size },
    anomalies: d.castAnomalies,
    codex: {
      signature: CODEX_SIGNATURE, matches: d.codexMatches, rows: d.codexRows,
      corpus: {
        P2: branches.barrage.classes.P2.rows,
        P2param3: branches.barrage.classes.P2param3.rows,
        P2param3Hits: casts.reduce((s, c) => s + c.splashHits, 0),
        P6: branches.barrage.classes.P6.rows,
        bulletRowsBarrage: branches.barrage.bulletRows,
        bulletRowsOther: branches.other.bulletRows,
        bulletRowsOtherReports: branches.other.bulletReports
      }
    },
    otherP5P6,
    otherBulletRows: otherBulletRows.map(s => ({ skillId: s.skillId, rows: s.bullet, reports: s.reports.size })),
    otherBulletEvidence: evCount(d.otherBulletEvidence),
    mechanism: {
      stack: { ...d.mechanism.stack, evidence: undefined, ...evCount(d.mechanism.stack.evidence) },
      state: { ...d.mechanism.state, evidence: undefined, ...evCount(d.mechanism.state.evidence) }
    },
    stepA: stepASummary(d.stepA, { ampExact, ampLow, stackExact, stackLow, fittedState }),
    casts: castSummary,
    damage,
    slots: {
      declared: d.slotHist.declared, main: d.slotHist.main, splash: d.slotHist.splash,
      fitted: fittedSlots
    },
    unitTypes: d.unitTypes,
    bullet: {
      rows: d.bullet.rows, uniqueMain: d.bullet.uniqueMain,
      indexEqualsMainTarget: d.bullet.indexEqualsMainTarget,
      mainTargetAbsent: d.bullet.mainTargetAbsent,
      targetCounts: d.bullet.targetCounts,
      ...evCount(d.bullet.evidence),
      mismatch: evCount(d.bullet.mismatchEvidence)
    },
    pairing: {
      p6: d.pairing.p6, p6Matched: d.pairing.p6Matched, p6MatchedExact: d.pairing.p6MatchedExact,
      p6MatchedSubset: d.pairing.p6MatchedSubset, p3: d.pairing.p3, p3Matched: d.pairing.p3Matched,
      delays: d.pairing.delays, delaySpread: spread(d.pairing.delayList),
      equalDamageRows: d.pairing.equalDamageRows,
      ratioChecked: d.pairing.ratioChecked, ratioWithin1: d.pairing.ratioWithin1,
      ratioSpread: spread(d.pairing.ratioList),
      mainAbsentChecked: d.pairing.mainAbsentChecked, mainAbsent: d.pairing.mainAbsent
    },
    gate: {
      withState: d.gate.withState, withoutState: d.gate.withoutState, skippedNoTime: d.gate.skippedNoTime,
      stateEvidence: evCount(d.gate.stateEvidence), noStateEvidence: evCount(d.gate.noStateEvidence),
      exceptions: {
        total: d.gateExceptions.total, reports: d.gateExceptions.reports.size,
        instances: d.gateExceptions.instances.size, laterActive: d.gateExceptions.laterActive
      }
    },
    clock: {
      firstRelease: { at9090: d.firstRelease.at9090, other: d.firstRelease.other, ...evCount(d.firstRelease.evidence), otherEvidence: evCount(d.firstRelease.otherEvidence) },
      gaps, afterExtra: [...d.afterExtra].map(([k, v]) => ({ gap: k, count: v.count, ...evCount(v.ev) })),
      extraReleases: { casts: extraReleases.length, ...ev(extraReleases), times: histOf(extraReleases, 'time') }
    }
  }
  res.findings = buildFindings(res)
  // Every exposed Map is rebuilt in key order so a consumer never depends on insertion order.
  const sortMaps = value => {
    if (value instanceof Map) {
      return new Map([...value].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)).map(([k, v]) => [k, sortMaps(v)]))
    }
    if (Array.isArray(value)) return value.map(sortMaps)
    if (value && typeof value === 'object') {
      const out = {}
      for (const k of Object.keys(value)) out[k] = sortMaps(value[k])
      return out
    }
    return value
  }
  res.findingCounts = {
    confirmed: res.findings.filter(f => f.cls === 'confirmed').length,
    insufficient: res.findings.filter(f => f.cls === 'insufficient').length,
    consistent: res.findings.filter(f => f.cls === 'consistent').length
  }
  return sortMaps(res)
}

// ── findings ─────────────────────────────────────────────────────────────────

// The share of main hits a declared target would take if hits were independent of the
// declaration: the declared-slot mix crossed with the main-hit slot mix.
function slotMixBaseline (res) {
  const declared = res.slots.declared, hits = res.slots.main
  const dTotal = [...declared.values()].reduce((s, x) => s + x, 0)
  const hTotal = [...hits.values()].reduce((s, x) => s + x, 0)
  if (!dTotal || !hTotal) return null
  let sum = 0
  for (const [k, v] of declared) sum += (v / dTotal) * ((hits.get(k) || 0) / hTotal)
  return sum
}

function buildFindings (res) {
  const out = []
  const REASON = {
    confirmed: 'cross-report: 2 or more reports and 2 or more caster instances',
    consistent: 'matches the existing rule',
    insufficient: 'fewer than 2 reports or fewer than 2 caster instances'
  }
  const add = (id, dimension, cls, reports, instances, text, reason = REASON[cls]) =>
    out.push({ id, dimension, cls, reports, instances, text, reason })
  const c = res.casts
  const d = res.damage

  {
    const e = c.over16
    add('count-main-hits', 'hits', classifyEvidence(e.reports, e.instances), e.reports, e.instances,
      `settled casts with more main hits than the rule's ${res.rule.entryCount}: ${e.casts} of ${c.settled} ` +
      `(reports ${e.reports}, instances ${e.instances}), equal ${c.at16.casts}, under ${c.under16.casts}; ` +
      `settled main hits median ${int(c.mainHits.median)} (min ${int(c.mainHits.min)}, max ${int(c.mainHits.max)}); ` +
      'direction: the rule under-counts main hits')
  }
  {
    const e = c.base16
    add('count-base-16', 'hits', 'consistent', e.reports, e.instances,
      `settled casts with exactly ${res.rule.entryCount} main hits: ${e.casts} (reports ${e.reports}, instances ${e.instances}); ` +
      `all of them are casts with 0 stack buff and no splash row, so ${res.rule.entryCount} matches the unbuffed base only`)
  }
  {
    const e = c.splash
    add('count-splash-branch', 'hits', classifyEvidence(e.reports, e.instances), e.reports, e.instances,
      `casts carrying actionParamType-3 splash rows: ${e.casts} (reports ${e.reports}, instances ${e.instances}); ` +
      `${e.splashRows} splash rows, ${e.splashHits} splash target hits; a settled splash cast carries median ` +
      `${int(e.splashHitsPerSettledSplashCast.median)} splash target hits and median ` +
      `${int(e.totalHitRowsPerSettledSplashCast.median)} hit rows in total against the rule's ${res.rule.entryCount}; ` +
      'direction: the rule has no splash branch')
  }
  {
    const e = c.stackExact
    add('count-launch-stacks', 'hits', classifyEvidence(e.reports, e.instances), e.reports, e.instances,
      `launch rows = 15 + 2 x (buff ${STACK_BUFF} applications on the caster at release) for 0..4 stacks in ` +
      `${e.casts} of ${c.stackLow.casts} settled casts (reports ${e.reports}, instances ${e.instances}); ` +
      `at 5 stacks ${c.stackPlateau.casts} casts (reports ${c.stackPlateau.reports}, instances ${c.stackPlateau.instances}) ` +
      `give ${hist(c.stackPlateau.launches)}; residual casts ${c.stackResidual.length}`,
      `cross-report corpus observation, not a source-table declaration: heroskills ${BARRAGE} dp ` +
      `${JSON.stringify(res.sourceTable.dp)} declares 16 projectile entries and does not grow with level`)
  }
  {
    add('timing-arrival', 'time', classifyEvidence(c.timed.reports, c.timed.instances), c.timed.reports, c.timed.instances,
      `main hits land ${int(c.firstOffsets.min)}..${int(c.lastOffsets.max)} ms after the release ` +
      `(first hit offset median ${int(c.firstOffsets.median)}, last hit offset median ${int(c.lastOffsets.median)}); ` +
      'the rule settles every entry at the release time; direction: observed hits are later')
  }
  {
    const p = res.pairing
    add('timing-splash-delay', 'time', classifyEvidence(res.bullet.reports, res.bullet.instances), res.bullet.reports, res.bullet.instances,
      `a splash row follows its bullet row by median ${int(p.delaySpread.median)} ms (min ${int(p.delaySpread.min)}, ` +
      `max ${int(p.delaySpread.max)} over ${p.p6Matched} matched pairs); the rule has no arrival stagger`)
  }
  {
    add('damage-per-hit', 'damage', classifyEvidence(c.attacked.reports, c.attacked.instances), c.attacked.reports, c.attacked.instances,
      `non-critical main hit / attack median ${fixed(d.mainNonCrit.median)} (p25 ${fixed(d.mainNonCrit.p25)}, ` +
      `p75 ${fixed(d.mainNonCrit.p75)}, n ${d.mainNonCrit.n}); splash target / attack median ${fixed(d.splash.median)} ` +
      `(n ${d.splash.n}); the two mixed median ${fixed(d.mixture.median)} (p25 ${fixed(d.mixture.p25)}, p75 ${fixed(d.mixture.p75)}, ` +
      `n ${d.mixture.n}) against the fitted per-entry ratio ${fixed(d.fittedRatio)} (p25 ${fixed(d.fittedP25)}, p75 ${fixed(d.fittedP75)}, ` +
      `n ${d.fittedN}); direction: the fitted ratio sits in the splash band and is below the main-hit median`)
  }
  {
    add('damage-per-cast', 'damage', classifyEvidence(c.attacked.reports, c.attacked.instances), c.attacked.reports, c.attacked.instances,
      `settled cast total damage / attack median ${fixed(d.castTotal.median)} (p25 ${fixed(d.castTotal.p25)}, ` +
      `p75 ${fixed(d.castTotal.p75)}, n ${d.castTotal.n}) against the rule's base ${res.rule.entryCount} x ` +
      `${fixed(d.fittedRatio)} = ${fixed(d.engineBasePerRelease)} per release before its crit, defence and state factors; ` +
      'direction: the rule is far below the observed per-cast total (the factors are not applied here)')
  }
  {
    const p = res.pairing
    add('damage-splash-share', 'damage', classifyEvidence(res.bullet.reports, res.bullet.instances), res.bullet.reports, res.bullet.instances,
      `splash damage per target is within 1 point of 5% of its main hit's damage in ${p.ratioWithin1} of ${p.ratioChecked} ` +
      `checked pairs (median ratio ${fixed(p.ratioSpread.median)}); equal damage on every target of a splash row in ` +
      `${p.equalDamageRows} of ${p.p6Matched} matched rows`)
  }
  {
    const o = c.overlap
    const share = o.compared ? o.contained.casts / o.compared : 0
    add('target-launch-hit-multiset', 'targets', share >= 0.9 ? 'consistent' : 'insufficient',
      o.contained.reports, o.contained.instances,
      `every launch target takes a main hit as often as it was launched in ${o.contained.casts} of ${o.compared} settled casts ` +
      `(reports ${o.contained.reports}, instances ${o.contained.instances}); overlap median ${fixed(o.values.median, 3)}, ` +
      `minimum ${fixed(o.values.min, 3)}; ${o.leaked.casts} casts below 1 (reports ${o.leaked.reports}, instances ${o.leaked.instances}); ` +
      'the rule fixes every target at the release and does not reroll',
      share >= 0.9 ? 'matches the existing rule' : 'fewer than 2 reports or fewer than 2 caster instances')
  }
  {
    const p = c.positional
    add('target-order', 'targets', 'insufficient', p.reports, p.instances,
      `launch row i and main hit i + 1 name the same unit in median ${fixed(p.values.median, 3)} of positions ` +
      `(p25 ${fixed(p.values.p25, 3)}, n ${p.compared} casts with one more hit than launch rows); ` +
      'the per-projectile order is not determined here',
      'undecided: the per-projectile launch-to-arrival order is not determined here')
  }
  {
    const e = c.declaredHit
    add('target-declared', 'targets', classifyEvidence(e.reports, e.instances), e.reports, e.instances,
      `the phase-1 declared target takes at least one main hit in ${e.casts} of ${e.compared} casts with one declared target ` +
      `(reports ${e.reports}, instances ${e.instances}), median share of main hits ${fixed(c.declaredShare.median, 3)}; ` +
      `the share the declared-slot mix alone would give is ${fixed(slotMixBaseline(res), 3)}; ` +
      'the rule draws its targets from slot weights and gives the declared target no weight')
  }
  {
    const b = res.bullet
    add('field-bulletIndex', 'fields', classifyEvidence(b.reports, b.instances), b.reports, b.instances,
      `bulletIndex equals the main-hit target index in ${b.indexEqualsMainTarget} of ${b.uniqueMain} bullet rows with a ` +
      `unique same-time main hit (bullet rows ${b.rows}, reports ${b.reports}, instances ${b.instances}); ` +
      `the main target is absent from the bullet row's own target list in ${b.mainTargetAbsent} of them; ` +
      'the rule reads no bulletIndex')
  }
  {
    const o = res.otherBulletRows
    if (o.length) {
      const rows = o.reduce((s, x) => s + x.rows, 0)
      const ev = res.otherBulletEvidence
      add('field-bulletIndex-other-skill', 'fields', classifyEvidence(ev.reports, ev.instances), ev.reports, ev.instances,
        `bulletIndex rows outside ${BARRAGE}: ${rows} (${o.map(x => `skill ${x.skillId}: ${x.rows} rows in ${x.reports} reports`).join('; ')}); ` +
        'so bulletIndex is not exclusive to 500955 in the whole corpus')
    }
  }
  {
    const g = res.gate
    const se = g.stateEvidence
    add('gate-500960', 'branches', classifyEvidence(se.reports, se.instances), se.reports, se.instances,
      `a main hit carries a bullet row only if the same caster had cast ${STATE_SKILL} at or before it: with such a cast ` +
      `${g.withState.p6} hits carry one and ${g.withState.noP6} do not; without one ${g.withoutState.p6} carry one and ` +
      `${g.withoutState.noP6} do not; the ${g.exceptions.total} exceptions (reports ${g.exceptions.reports}, ` +
      `instances ${g.exceptions.instances}) by count of enemy units still active later in the report ${hist(g.exceptions.laterActive)} (1, 2, 3 or more; proxy); ` +
      'the rule does not read this skill')
  }
  for (const g of res.clock.gaps) {
    if (g.gap === res.rule.repeatMs) continue
    const kind = g.gap < 1000
      ? 'an extra release right after a regular one'
      : `a release ${res.rule.repeatMs - g.gap} ms earlier than the ${res.rule.repeatMs} ms grid would put it`
    add(`clock-gap-${g.gap}`, 'time', classifyEvidence(g.reports, g.instances), g.reports, g.instances,
      `consecutive release gap ${g.gap} ms instead of ${res.rule.repeatMs}: ${g.count} times ` +
      `(reports ${g.reports}, instances ${g.instances}); ${kind}`)
  }
  {
    const rows = res.clock.afterExtra.filter(x => x.gap !== 'end of report')
    if (rows.length) {
      const total = rows.reduce((s, x) => s + x.count, 0)
      const onGrid = rows.filter(x => x.gap === res.rule.repeatMs)
      const n = onGrid.reduce((s, x) => s + x.count, 0)
      const reports = new Set(onGrid.map(x => x.reports)).size ? Math.max(...onGrid.map(x => x.reports)) : 0
      const instances = Math.max(...onGrid.map(x => x.instances))
      const all = n === total
      add('clock-extra-resets-grid', 'time', all ? classifyEvidence(reports, instances) : 'insufficient', reports, instances,
        `after an extra release the next release of the same caster comes ${res.rule.repeatMs} ms after the extra one in ` +
        `${n} of ${total} cases that have a next release (reports ${reports}, instances ${instances}); ` +
        'the rule keeps its grid on the regular release and does not model the extra release')
    }
  }
  {
    const f = res.clock.firstRelease
    add('clock-first-release', 'time', 'consistent', f.reports, f.instances,
      `first release at ${res.rule.firstCastMs} ms in ${f.at9090} caster instances; other first releases ${f.other}`)
  }
  {
    const g = res.clock.gaps.find(x => x.gap === res.rule.repeatMs)
    add('clock-repeat', 'time', 'consistent', g ? g.reports : 0, g ? g.instances : 0,
      `consecutive release gap ${res.rule.repeatMs} ms in ${g ? g.count : 0} of ${res.clock.gaps.reduce((s, x) => s + x.count, 0)} gaps`)
  }
  {
    const h = res.casts.declaredTargets
    const one = h.get(1) || 0
    const total = [...h.values()].reduce((s, x) => s + x, 0)
    add('declared-targets', 'targets', 'consistent', c.reports, c.instances,
      `one declared target in ${one} of ${total} casts (declared target counts ${hist(h)}) against declaredTargets ${res.rule.declaredTargets}`)
  }
  {
    const p = res.p11
    add('p11-registration', 'fields', 'consistent', p.reports, null,
      `phase-11 rows ${p.rows}, paired with a phase-1 row by caster and time ${p.paired}, unpaired ${p.unpaired}; ` +
      'a registration is not a second cast')
  }
  {
    const drones = (res.unitTypes.main.get('2') || 0) + (res.unitTypes.splash.get('2') || 0)
    add('pool-unit-types', 'targets', 'consistent', c.reports, c.instances,
      `main hit targets by unit type ${hist(res.unitTypes.main)}, splash targets ${hist(res.unitTypes.splash)}; ` +
      `drone targets ${drones}; the rule's pool is heroes plus the Gorilla`)
  }
  {
    const fit = res.slots.fitted
    if (fit) {
      const total = [...res.slots.main.values()].reduce((s, x) => s + x, 0)
      const fitTotal = Object.values(fit).reduce((s, x) => s + x, 0)
      const keys = ['1', '2', '3', '4', '5', 'gorilla']
      const worst = Math.max(...keys.map(k => Math.abs((res.slots.main.get(k) || 0) / (total || 1) - (fit[k] || 0) / (fitTotal || 1))))
      add('slot-distribution', 'targets', 'insufficient', c.reports, c.instances,
        `main hits by enemy slot ${hist(res.slots.main)}; fitted declared-target slots ${JSON.stringify(fit)}; ` +
        `largest share difference ${fixed(worst * 100, 1)} points; the compiled weights the rule draws with were not read here`,
        'undecided: the compiled slot weights the rule draws with were not read here')
    }
  }
  return out
}

// ── text ─────────────────────────────────────────────────────────────────────

export function format (res) {
  const L = []
  const push = (...parts) => L.push(parts.join(' '))
  const r = res.rule
  push('WL-TASK-004 Kimberly 500955 barrage reconciliation (phase 1, read-only)')
  push(`rule: skill ${r.skillId} effect ${r.effectId} entryCount ${r.entryCount} perHitRatio ${r.perHitRatio} firstCastMs ${r.firstCastMs} repeatMs ${r.repeatMs} declaredTargets ${r.declaredTargets} nominalEntryIntervalMs ${r.nominalEntryIntervalMs}`)
  push(`corpus: listed ${res.listed} decoded ${res.decoded} skipped ${res.skipped}`)
  push('')

  push('[1] branch isolation: rows by class (reports in brackets)')
  push('class            500955 rows [reports]   other rows [reports]   no-skill rows [reports]')
  for (const cls of CLASSES) {
    const b = res.branches.barrage.classes[cls]
    const o = res.branches.other.classes[cls]
    const n = res.branches.noSkill.classes[cls]
    push(cls.padEnd(16), `${b.rows} [${b.reports}]`.padEnd(23), `${o.rows} [${o.reports}]`.padEnd(22), `${n.rows} [${n.reports}]`)
  }
  for (const branch of ['barrage', 'other', 'noSkill']) {
    const b = res.branches[branch]
    push(`${branch}: rows ${b.rows} [${b.reports}] bulletIndex rows ${b.bulletRows} [${b.bulletReports}] effect ${r.effectId} rows ${b.effectRows} casts ${b.casts === null ? 'n/a' : b.casts}` +
      (b.castReports == null ? '' : ` [${b.castReports} reports, ${b.castInstances} caster instances]`))
  }
  push(`500955 groups without a phase-1 row: phase-11 only ${res.groupsWithoutP1.p11}, phase-7 only ${res.groupsWithoutP1.p7}, other ${res.groupsWithoutP1.other} [${res.groupsWithoutP1.reports} reports]`)
  push(`anomalies: groups with more than one phase-1 row ${res.anomalies.multiP1Groups}; 500955 rows without effect ${r.effectId} (not phase 11) ${res.anomalies.effectOnlyRows}; 500955 rows without time ${res.anomalies.rowsWithoutTime}; ${STACK_BUFF} rows without time ${res.anomalies.stackRowsWithoutTime}`)
  push('other skills carrying P5 / P6 / bulletIndex / param 3 (rows):')
  for (const s of res.otherP5P6) push(`  skill ${s.skillId}: P1 ${s.P1} P2 ${s.P2} P2param3 ${s.P2param3} P5 ${s.P5} P6 ${s.P6} bulletIndex ${s.bullet} [${s.reports} reports]`)
  push('')

  push('[2] Codex single report (single-report figures, not a corpus rule)')
  const sig = Object.entries(res.codex.signature).map(([caster, s]) => `caster ${caster}: ${s.main}/${s.splashHits}/${s.bullet}`).join('; ')
  push(`signature (main hit rows / splash target hits / phase-6 rows) ${sig}`)
  push(`reports matching the signature: ${res.codex.matches.length}${res.codex.matches.length ? ' (' + res.codex.matches.join(', ') + ')' : ''}`)
  for (const row of res.codex.rows) push(`  caster ${row.casterIndex}: P1 ${row.P1} P11 ${row.P11} P2 ${row.P2} P2param3 rows ${row.P2param3} P2param3 target hits ${row.P2param3Hits} P5 ${row.P5} P6 ${row.P6}`)
  const ct = res.codex.rows.reduce((s, row) => ({ main: s.main + row.P2, splash: s.splash + row.P2param3, hits: s.hits + row.P2param3Hits, bullet: s.bullet + row.P6 }), { main: 0, splash: 0, hits: 0, bullet: 0 })
  push(`  total: main hit rows ${ct.main}, splash target hits ${ct.hits} in ${ct.splash} splash rows, phase-6 rows ${ct.bullet}`)
  const cx = res.codex.corpus
  push(`whole corpus: P2 rows ${cx.P2}, P2param3 rows ${cx.P2param3} (${cx.P2param3Hits} target hits), P6 rows ${cx.P6}, bulletIndex rows on 500955 ${cx.bulletRowsBarrage}, on other skills ${cx.bulletRowsOther} [${cx.bulletRowsOtherReports} reports]`)
  push('')

  push('[3] per-trigger comparison')
  const c = res.casts
  push(`casts ${c.casts} [${c.reports} reports, ${c.instances} caster instances]; settled ${c.settled} [${c.settledReports} reports, ${c.settledInstances} instances]; not settled ${c.unsettled} (release + ${NEAR_END_MS} ms is past the last timed row of the report: ${c.unsettledNearEnd}; caster has no later row: ${c.unsettledCasterSilent}; neither flag: ${c.unsettledNeitherFlag})`)
  push(`declared targets per cast ${hist(c.declaredTargets)}; casts without attack effect ${ATTACK_EFFECT}: ${c.noAttackCasts}`)
  push(`settled launch rows per cast ${hist(c.launchHist)}`)
  push(`settled main hit rows per cast ${hist(c.mainHist)}`)
  push(`settled main hit rows minus launch rows ${hist(c.mainMinusLaunch)}`)
  push(`settled main hits vs ${r.entryCount}: over ${c.over16.casts} [${c.over16.reports} reports, ${c.over16.instances} instances], equal ${c.at16.casts} [${c.at16.reports}, ${c.at16.instances}], under ${c.under16.casts} [${c.under16.reports}, ${c.under16.instances}]; equal-and-unbuffed ${c.base16.casts} [${c.base16.reports}, ${c.base16.instances}]`)
  push(`settled main hits min ${int(c.mainHits.min)} p25 ${int(c.mainHits.p25)} median ${int(c.mainHits.median)} p75 ${int(c.mainHits.p75)} max ${int(c.mainHits.max)}`)
  push(`settled hit rows in total (main + splash targets) min ${int(c.totalHitRows.min)} median ${int(c.totalHitRows.median)} max ${int(c.totalHitRows.max)}`)
  push(`launch rows by ${STACK_BUFF} applications on the caster at release (settled casts):`)
  for (const s of c.stackRows) push(`  stacks ${s.stacks}: casts ${s.casts} [${s.reports} reports, ${s.instances} instances], with a ${STATE_SKILL} cast at release ${s.stateCasts}, launch rows ${hist(s.launches)}`)
  push(`  15 + 2 x stacks holds for stacks 0..4 in ${c.stackExact.casts} of ${c.stackLow.casts} casts [${c.stackExact.reports} reports, ${c.stackExact.instances} instances]; residual ${c.stackResidual.length}`)
  push(`  corpus observation, not a source-table declaration: heroskills ${r.skillId} dp ${JSON.stringify(res.sourceTable.dp)} declares ${r.entryCount} projectile entries and does not grow with level (max level ${res.sourceTable.maxLevel})`)
  for (const x of c.stackResidual) push(`  residual: report ${x.reportId} caster ${x.casterIndex} id ${x.id} time ${x.time} stacks ${x.stacks} launches ${x.launches} main ${x.mainRows}`)
  push(`splash branch: casts ${c.splash.casts} [${c.splash.reports} reports, ${c.splash.instances} instances], settled ${c.splash.settledCasts} [${c.splash.settledReports}, ${c.splash.settledInstances}]; splash rows ${c.splash.splashRows}, splash target hits ${c.splash.splashHits}; per settled splash cast splash target hits median ${int(c.splash.splashHitsPerSettledSplashCast.median)} (min ${int(c.splash.splashHitsPerSettledSplashCast.min)}, max ${int(c.splash.splashHitsPerSettledSplashCast.max)}), total hit rows median ${int(c.splash.totalHitRowsPerSettledSplashCast.median)}`)
  push(`timing: first main hit offset min ${int(c.firstOffsets.min)} p25 ${int(c.firstOffsets.p25)} median ${int(c.firstOffsets.median)} max ${int(c.firstOffsets.max)}; last main hit offset min ${int(c.lastOffsets.min)} median ${int(c.lastOffsets.median)} p75 ${int(c.lastOffsets.p75)} max ${int(c.lastOffsets.max)}; first launch offset min ${int(c.launchFirstOffsets.min)} median ${int(c.launchFirstOffsets.median)} max ${int(c.launchFirstOffsets.max)}; launch gaps ${hist(c.launchGaps)}; launch rows without a target ${c.launchRowsWithoutTarget}`)
  const p = res.pairing
  push(`splash pairing: bullet rows ${p.p6} matched ${p.p6Matched} (same targets ${p.p6MatchedExact}, subset ${p.p6MatchedSubset}); splash rows ${p.p3} matched ${p.p3Matched}; delays ${hist(p.delays)}; equal damage on all targets ${p.equalDamageRows} of ${p.p6Matched}; within 1 point of 5% of the main hit ${p.ratioWithin1} of ${p.ratioChecked} (median ratio ${fixed(p.ratioSpread.median)})`)
  push(`targets: launch multiset contained in the main-hit multiset in ${c.overlap.contained.casts} of ${c.overlap.compared} settled casts [${c.overlap.contained.reports} reports, ${c.overlap.contained.instances} instances], overlap median ${fixed(c.overlap.values.median, 3)} min ${fixed(c.overlap.values.min, 3)}, below 1 in ${c.overlap.leaked.casts} casts [${c.overlap.leaked.reports} reports, ${c.overlap.leaked.instances} instances]; launch i equals main hit i + 1 in median ${fixed(c.positional.values.median, 3)} of positions (n ${c.positional.compared}); declared target hit in ${c.declaredHit.casts} of ${c.declaredHit.compared} casts [${c.declaredHit.reports}, ${c.declaredHit.instances}], median share ${fixed(c.declaredShare.median, 3)}; distinct main recipients per settled cast min ${int(c.distinctMainRecipients.min)} median ${int(c.distinctMainRecipients.median)} max ${int(c.distinctMainRecipients.max)}`)
  push(`unit types hit: main ${hist(res.unitTypes.main)} splash ${hist(res.unitTypes.splash)}`)
  push(`slots: declared ${hist(res.slots.declared)}; main hits ${hist(res.slots.main)}; splash ${hist(res.slots.splash)}; fitted declared-target slots ${JSON.stringify(res.slots.fitted)}`)
  const b = res.bullet
  push(`bulletIndex: rows ${b.rows} [${b.reports} reports, ${b.instances} instances]; with a unique same-time main hit ${b.uniqueMain}; equals the main-hit target index ${b.indexEqualsMainTarget}; main target absent from the bullet row targets ${b.mainTargetAbsent}; bullet row target counts ${hist(b.targetCounts)}`)
  const g = res.gate
  push(`splash gate (${STATE_SKILL} cast by the same caster at or before the hit): with cast bullet ${g.withState.p6} no bullet ${g.withState.noP6}; without cast bullet ${g.withoutState.p6} no bullet ${g.withoutState.noP6}; hits skipped for missing time ${g.skippedNoTime}; exceptions ${g.exceptions.total} [${g.exceptions.reports} reports, ${g.exceptions.instances} instances] by later-active enemy units ${hist(g.exceptions.laterActive)}`)
  const d = res.damage
  push(`damage per hit / attack: main non-crit n ${d.mainNonCrit.n} p25 ${fixed(d.mainNonCrit.p25)} median ${fixed(d.mainNonCrit.median)} p75 ${fixed(d.mainNonCrit.p75)}; main crit n ${d.mainCrit.n} median ${fixed(d.mainCrit.median)}; splash target n ${d.splash.n} p25 ${fixed(d.splash.p25)} median ${fixed(d.splash.median)} p75 ${fixed(d.splash.p75)}; mixed n ${d.mixture.n} p25 ${fixed(d.mixture.p25)} median ${fixed(d.mixture.median)} p75 ${fixed(d.mixture.p75)}; fitted ${fixed(d.fittedRatio)} (p25 ${fixed(d.fittedP25)} p75 ${fixed(d.fittedP75)} n ${d.fittedN})`)
  push(`damage per settled cast / attack: total n ${d.castTotal.n} p25 ${fixed(d.castTotal.p25)} median ${fixed(d.castTotal.median)} p75 ${fixed(d.castTotal.p75)}; main median ${fixed(d.castMain.median)}; splash (splash casts) median ${fixed(d.castSplash.median)}; rule base ${r.entryCount} x ${fixed(d.fittedRatio)} = ${fixed(d.engineBasePerRelease)}`)
  push(`clock: first release at ${r.firstCastMs} ms in ${res.clock.firstRelease.at9090} instances, other ${res.clock.firstRelease.other}; consecutive gaps ${res.clock.gaps.map(x => `${x.gap}:${x.count} [${x.reports}r,${x.instances}i]`).join(' ')}`)
  push(`extra releases (gap under 1000 ms): ${res.clock.extraReleases.casts} [${res.clock.extraReleases.reports} reports, ${res.clock.extraReleases.instances} instances] at times ${hist(res.clock.extraReleases.times)}; gap after an extra release ${res.clock.afterExtra.map(x => `${x.gap}:${x.count} [${x.reports}r,${x.instances}i]`).join(' ') || '(none)'}`)
  push(`phase-11 rows ${res.p11.rows} paired with a phase-1 row ${res.p11.paired} unpaired ${res.p11.unpaired} [${res.p11.reports} reports]`)
  push('')

  push(`[4] findings: confirmed ${res.findingCounts.confirmed}, insufficient ${res.findingCounts.insufficient}, consistent ${res.findingCounts.consistent}`)
  for (const f of res.findings) push(`  ${f.cls} | ${f.id} | ${f.dimension} | reports ${f.reports === null ? 'n/a' : f.reports} instances ${f.instances === null ? 'n/a' : f.instances} | ${f.reason} | ${f.text}`)
  push('')
  push('[5] mechanism corroboration (corpus observation; the source tables declare none of it; not counted in [4])')
  const ms = res.mechanism.stack, mt = res.mechanism.state
  push(`500942 applications: ${ms.applications} [${ms.reports} reports, ${ms.instances} units] from rows ${hist(ms.sources)}; coinciding with a ${STACK_SOURCE_SKILL} critical hit by the same unit at the same time ${ms.withCritHit}, not coinciding ${ms.withoutCritHit}`)
  push(`500942 cap: ${STACK_SOURCE_SKILL} critical hit rows ${ms.critHits}; critical hits without an application below ${STACK_CAP} ${ms.critsWithoutAppBelowCap}; applications at or above the ${STACK_CAP}th critical hit ${ms.appsAboveCap}; units whose applications equal min(${STACK_CAP}, critical hits) ${ms.unitsCountEqualsMin5Crits} of ${ms.units}; units at the cap ${ms.unitsAtCap}; most applications on one unit ${ms.maxPerUnit}`)
  push(`500960 casts: ${mt.casts} [${mt.reports} reports, ${mt.instances} caster instances]; coinciding with a ${STACK_SOURCE_SKILL} critical hit by the same caster at the same time ${mt.withCritHit}, not coinciding ${mt.withoutCritHit}; casts per caster instance ${hist(mt.castsPerInstance)}; first cast min ${int(mt.firstCastMin)} max ${int(mt.firstCastMax)} ms; casts without time ${mt.castsWithoutTime}`)
  push(`500941 applications: ${mt.buffApplications}, on the caster ${mt.buffOnSelf}, from rows ${hist(mt.buffSources)}`)
  push('')

  // ── [6] Step A corroboration ──
  const a = res.stepA
  const t = a.timer
  push('[6] Step A corroboration (offline, read-only; corpus observations and declarations; not counted in [4])')
  push(`[6.1] ${STATE_SKILL} timer: casts ${mt.casts} on ${mt.instances} caster instances; casts on a ${AMP_BUFF} application of the same caster at the same time ${t.castsOnAmpApplication}; casts at a ${STACK_SOURCE_SKILL} phase-1 row time ${t.castsOnCastRow}; casts without a ${STACK_SOURCE_SKILL} critical hit at that time ${t.castsWithoutCrit}; casts on the first critical hit of the caster ${t.castsOnFirstCrit}`)
  push(`[6.1] ${AMP_BUFF} applications on the caster at the cast ${hist(t.stacksAtCast)}; time since the previous ${STACK_SOURCE_SKILL} critical hit of the same caster n ${t.sincePrevCrit.n} min ${int(t.sincePrevCrit.min)} median ${int(t.sincePrevCrit.median)} max ${int(t.sincePrevCrit.max)} ms; gap between two casts of one instance n ${t.gaps.n} min ${int(t.gaps.min)} median ${int(t.gaps.median)} max ${int(t.gaps.max)} ms`)
  push(`[6.1] reverse: ${STACK_SOURCE_SKILL} critical hit rows without a ${STATE_SKILL} cast at the same time ${t.critRowsWithoutCast}; ${AMP_BUFF} applications without a cast at the same time ${t.ampApplicationsWithoutCast}; so a critical hit alone does not cast ${STATE_SKILL}`)
  push(`[6.1] caster instances carrying ${STATE_SKILL} in the unit skill list ${t.unitsWithSkill}; of those with at least ${TRIGGER_STACKS} ${AMP_BUFF} applications ${t.unitsWithSkillAtTrigger}, casting at the ${TRIGGER_STACKS}th application ${t.unitsCastingAtTrigger} [${t.triggerEvidence.reports} reports, ${t.triggerEvidence.instances} instances]; instances without the skill and with at least ${TRIGGER_STACKS} applications ${t.unitsWithoutSkillAtTrigger}, their casts ${t.castsByUnitsWithoutSkill}`)
  push(`[6.1] ${STATE_SKILL} rows by phase ${hist(t.rowsByPhase)}; rows whose skill id is ${AMP_BUFF}, ${STACK_BUFF} or ${STATE_BUFF} ${hist(t.markerSkillRows)}; removal rows for those three buffs ${hist(t.removals)}`)
  push(`[6.1] declared source row (src/dict/heroskills.js, hero ${SOURCE_HERO}) ${STATE_SKILL}: ${JSON.stringify(a.sourceRows[STATE_SKILL])}`)
  push(`[6.1] fitted engine model ${STATE_SKILL}: ${JSON.stringify(a.engineModel)} (read only; the engine keeps no ${STATE_BUFF} marker)`)
  push(`[6.2] splash against target defence, proxy = effect ${DEFENSE_EFFECT} on the target unit (the id the engine reads as defence; a battle-start attribute, not the live value at the hit): splash target hits ${a.splashDefense.hits}, defence unreadable ${a.splashDefense.hitsUnreadableDefense}; splash rows with 2 or more targets ${a.splashDefense.rows}, defence readable on every target ${a.splashDefense.rowsReadableDefense}, unreadable ${a.splashDefense.rowsUnreadableDefense}; of the readable rows equal damage on every target ${a.splashDefense.rowsEqualDamage}, differing defence among the targets ${a.splashDefense.rowsDistinctDefense}, defence spread >= ${DEFENSE_SPREAD} ${a.splashDefense.rowsSpread} of which equal damage ${a.splashDefense.rowsSpreadEqualDamage}, and of those with a shieldChange on some target ${a.splashDefense.rowsSpreadWithShield} of which equal damage ${a.splashDefense.rowsSpreadWithShieldEqualDamage} [${a.splashDefense.reports} reports, ${a.splashDefense.instances} instances]`)
  push(`[6.2] proxy coverage: units by unit type (units, defence unreadable) ${hist(new Map([...a.defenseProxy].map(([k, v]) => [k, `${v.units}/${v.missing}`])))}`)
  push(`[6.2] control, non-critical main hits of one cast on two different targets: pairs skipped for unreadable defence ${a.mainDefense.pairsSkippedUnreadable} [${a.mainDefense.reports} reports, ${a.mainDefense.instances} instances]`)
  for (const b of DEFENSE_BUCKETS) {
    const c = a.mainDefense.buckets[b.key]
    push(`[6.2]   defence spread ${b.key}: pairs ${c.pairs}, higher-defence target took the lower damage in ${c.lower}${c.pairs ? ' (' + (100 * c.lower / c.pairs).toFixed(1) + '%)' : ''}, damage ratio higher/lower defence median ${fixed(c.ratio.median)}`)
  }
  push('[6.2] reading: the recorded splash amount does not vary with the splash target defence proxy; whether the settled amount is reduced by that defence is not decidable from this log (no per-hit HP, no per-hit defence field)')
  push(`[6.3] ${STACK_SOURCE_SKILL} action ids ${a.stackByCast.ids}: with a critical-hit row ${a.stackByCast.idsWithCrit}, with a ${STACK_BUFF} application ${a.stackByCast.idsWithApp}, with a ${AMP_BUFF} application ${a.stackByCast.idsWithAmp}, with both a critical hit and a ${STACK_BUFF} application ${a.stackByCast.idsWithCritAndApp}, with more than one ${STACK_BUFF} application ${a.stackByCast.idsWithMoreThanOneApp} (the buff rows carry their own action id, so the pairing below is by caster and time)`)
  push(`[6.3] distinct (caster, time) moments with a ${STACK_SOURCE_SKILL} critical hit ${a.stackByTime.critMoments}; with a ${STACK_BUFF} application at the same moment ${a.stackByTime.critMomentsWithApp}; with a ${AMP_BUFF} application at the same moment ${a.stackByTime.critMomentsWithAmp}; ${STACK_BUFF} applications at a moment without a critical hit ${a.stackByTime.appsWithoutCritMoment}; ${AMP_BUFF} applications at a moment without a critical hit ${a.stackByTime.ampWithoutCritMoment}`)
  push(`[6.3] ${AMP_BUFF} applications: ${a.amp.applications} [${a.amp.reports} reports, ${a.amp.instances} units] from rows ${hist(a.amp.sources)}; applications per unit ${hist(a.amp.hist)}; units at the cap ${STACK_CAP} ${a.amp.unitsAtCap}; units below min(${STACK_CAP}, critical hits) ${a.amp.unitsBelowCap}; units whose applications are the first critical hits in order ${a.amp.unitsPrefixOfCrits} of ${a.amp.units}; removal rows ${a.amp.removals}`)
  push(`[6.3] launch rows = 15 + 2 x stacks for stacks 0..4: against ${STACK_BUFF} ${a.launchByBuff.stackBuff.exact} of ${a.launchByBuff.stackBuff.low} settled casts, against ${AMP_BUFF} ${a.launchByBuff.ampBuff.exact} of ${a.launchByBuff.ampBuff.low} settled casts (the launch count follows ${STACK_BUFF})`)
  push(`[6.3] declared source rows (src/dict/heroskills.js, hero ${SOURCE_HERO}) ${STACK_SOURCE_SKILL}: ${JSON.stringify(a.sourceRows[STACK_SOURCE_SKILL])}; ${BARRAGE}: ${JSON.stringify(a.sourceRows[BARRAGE])}`)
  push('')
  push('Phase 1 is read-only. No engine change and no count change is proposed here: an undecided branch keeps the existing rule, and the 16-entry count is not widened on this evidence.')
  return L.join('\n') + '\n'
}

// ── entry points ─────────────────────────────────────────────────────────────

export function decode (listPath) {
  const { reports, skipped, listed } = decodeCorpus(listPath)
  return { reports, listed, skipped: skipped.length }
}

export function run (listPath) {
  const { reports, listed, skipped } = decode(listPath)
  const res = analyze(reports)
  res.listed = listed
  res.skipped = skipped
  return { res, text: format(res) }
}

const invokedDirectly = process.argv[1] && import.meta.url === `file://${process.argv[1]}`
if (invokedDirectly) {
  process.stdout.on('error', e => { if (e && e.code === 'EPIPE') process.exit(0); throw e })
  const { positional, outPath } = parseArgs(process.argv.slice(2))
  const list = resolveListPath(positional[0])
  if (!list) {
    process.stdout.write('skip: no corpus list; pass a scan-list path or set WARLOG_BARRAGE_LIST\n')
  } else {
    let decoded
    try {
      decoded = decode(list)
    } catch (e) {
      // The message can carry the caller's path; print only the error code.
      process.stderr.write(`cannot read the corpus list (${(e && e.code) || 'error'})\n`)
      process.exitCode = 1
    }
    if (decoded) {
      // An analysis failure is a defect, not a missing corpus: let it surface with its stack.
      const res = analyze(decoded.reports)
      res.listed = decoded.listed
      res.skipped = decoded.skipped
      const text = format(res)
      if (outPath) writeFileSync(outPath, text)
      else process.stdout.write(text)
    }
  }
}
