// WL-TASK-002 read-only evidence tool.
//
// Reconciles a battle-report corpus in two ways: (1) source coverage — how many
// reports carry each origin signal, and which of them may raise a source receipt
// under the existing gate; (2) post-battle statistics — per-unit skill-breakdown
// detail against the LwBattleUnitStat totals, plus signed settlement adjustments.
//
// This file reads only the normalized objects that `src/read.js` returns and the
// source-threshold predicate in `src/report-analysis-mode.js`. It never touches
// the schema, the players projection, opening admission or prediction inputs, and
// it never mutates a report. A value that is absent stays absent: it is written as
// missing (`null`) and never coerced to zero. Output ordering and number rendering
// are fixed so two runs over the same input are byte-identical.
//
// Portability: the corpus location is NEVER hardcoded here. The list path comes
// from an explicit argument or the WARLOG_EVIDENCE_LIST environment variable. The
// list file is an external, machine-specific manifest of .bin paths; this repo
// stores no absolute paths, account names or session identifiers.
//
// Source-receipt criterion: `isOrdinaryReportAnalysis` (version 8 + type 8 + two
// ordinary player sides). The stricter `typedReport` in src/sim41-opened-report.js
// is a superset guard that also requires per-side hero lists; on the audited corpus
// it yields the identical 35, so the receipt count is not a replacement of the gate.

import { readFileSync } from 'node:fs'
import os from 'node:os'
import { read } from '../src/read.js'
import { isOrdinaryReportAnalysis } from '../src/report-analysis-mode.js'

const UNIT_KIND = { 1: 'hero', 2: 'drone', 4: 'gorilla' }
// skillDamageMap / skillInjuredMap entries and stat totals are float32-representable
// on the wire. A map-sum vs stat difference is therefore floating error up to a few
// float32 ULP; classify anything beyond this ULP band as an unmapped residual so the
// detection floor scales with magnitude instead of hiding small chips on large units.
const ULP_BAND = 4
const ABS_TOL_FLOOR = 1e-3

// Corpus list resolution: explicit argument wins, then the environment variable.
// Returns null when neither is set — callers decide how to report the gap.
export function resolveListPath(explicit) {
  const value = (explicit || process.env.WARLOG_EVIDENCE_LIST || '').trim()
  return value.length ? value : null
}

export function resolvePath(file) {
  const home = os.homedir()
  return file.startsWith('~/') ? home + file.slice(1) : file
}

// Decode every listed .bin with src/read.js. A file that read() rejects is not a
// supported single-field PvP replay and is skipped, never fabricated.
export function decodeCorpus(listPath) {
  const path = resolveListPath(listPath)
  if (!path) throw new Error('no corpus list: pass a path or set WARLOG_EVIDENCE_LIST')
  const lines = readFileSync(resolvePath(path), 'utf8').split('\n').map(s => s.trim()).filter(Boolean)
  const reports = []
  const skipped = []
  for (const line of lines) {
    try {
      const bytes = new Uint8Array(readFileSync(resolvePath(line)))
      reports.push(read(bytes))
    } catch (e) {
      skipped.push({ line, error: String((e && e.message) || e) })
    }
  }
  reports.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
  return { reports, skipped, listed: lines.length }
}

// Present-only finite number: a missing or non-finite value stays null so the
// reconciliation reports the gap instead of inventing a zero.
const finiteOrNull = v => (typeof v === 'number' && Number.isFinite(v) ? v : null)

// skillDamageMap / skillInjuredMap arrive as repeated map entries [{key,value}] but
// hand-built fixtures may use a {key:value} object. Normalise both, count non-finite
// entries that are dropped, and report whether the map exists at all.
export function parseSkillMap(map) {
  if (Array.isArray(map)) {
    let dropped = 0
    const rows = []
    for (const e of map) {
      const v = finiteOrNull(e && e.value)
      if (v === null) dropped++
      else rows.push({ key: e && e.key !== undefined ? String(e.key) : null, value: v })
    }
    return { exists: true, rows, dropped }
  }
  if (map && typeof map === 'object') {
    let dropped = 0
    const rows = []
    for (const [key, value] of Object.entries(map)) {
      const v = finiteOrNull(value)
      if (v === null) dropped++
      else rows.push({ key: String(key), value: v })
    }
    return { exists: true, rows, dropped }
  }
  return { exists: false, rows: [], dropped: 0 }
}

// float32 unit in the last place at |x|, floored so tiny/zero values keep an
// absolute detection floor instead of collapsing to exact-equality.
function float32Ulp(x) {
  const a = Math.abs(x)
  if (!Number.isFinite(a) || a === 0) return ABS_TOL_FLOOR
  const exp = Math.floor(Math.log2(a))
  return Math.max(Math.pow(2, exp - 23), ABS_TOL_FLOOR)
}

// statValue is null when the stat field itself is absent: that is a data gap, kept
// distinct from both "floating error" and a real unmapped residual.
function classifyDiff(statValue, sum) {
  if (statValue === null) return { statAbsent: true, diff: null, abs: Infinity, ulp: Infinity, withinFloat: false }
  const diff = statValue - sum
  const abs = Math.abs(diff)
  const ulp = abs / float32Ulp(statValue)
  return { statAbsent: false, diff, abs, ulp, withinFloat: ulp <= ULP_BAND }
}

export function analyze(reports) {
  const type = { missing: 0, eq8: 0, other: 0, values: new Map() }
  // A structurally ordinary two-player report that is not type 8 is analysable but
  // not receiptable. A report that fails the ordinary-structure test (an NPC or
  // monster side, a non-8 version) is excluded, not merely "without a receipt".
  const receipt = { issuable: 0, missingTypeIssuable: 0, analysableNoReceipt: 0, excludedNonStandard: 0 }

  const coverage = {
    reports: reports.length,
    gorillaReports: 0, gorillaUnits: 0,
    droneReports: 0, droneUnits: 0, droneDoubleMapReports: 0, droneDoubleMapUnits: 0,
    defenseNumReports: 0, defenseNumUnits: 0, defenseNumUnitsNonzero: 0,
    defenseDamageReports: 0, defenseDamageUnits: 0,
    defenseTargetReports: 0, defenseTargets: 0,
    immuneReports: 0, immuneUnits: 0, immuneUnitsNonzero: 0,
    casterStateReports: 0, casterStateActions: 0,
    shieldReports: 0, shieldTargets: 0,
    skillDamageMapReports: 0, skillDamageMapUnits: 0,
    skillInjuredMapReports: 0, skillInjuredMapUnits: 0,
    missingHpReports: 0, missingHpUnits: 0,
    otherUnits: 0,
    droppedMapEntries: 0,
    unitsTotal: 0,
  }

  const blankRecon = () => ({
    unitsWithMap: 0, floatOnly: 0, residual: 0, statAbsent: 0,
    maxFloatAbs: 0, maxFloatUlp: 0, maxFloatFloor: 0, maxResidualAbs: 0,
    missingDetail: 0, // stat present but skill map absent/empty -> reported, not summed as a zero gap
  })
  const recon = {
    damage: { hero: blankRecon(), drone: blankRecon(), gorilla: blankRecon() },
    injured: { hero: blankRecon(), drone: blankRecon(), gorilla: blankRecon() },
  }

  // Settlement (degrade) bookkeeping: the signed wire adjustment lives on
  // side.lostDetail[].degrade (src/soldier-settlement.js). Never clamp sign, never
  // fill a missing value.
  const settlement = { reportsWithNegative: 0, negativeRows: 0, minNegative: null, adjustRows: 0, degradeRows: 0, illegalDegrade: 0 }
  // {soldierId,count} rows are separate from the signed degrade adjustment.
  const remain = { reports: 0, rows: 0, countMissing: 0 }

  for (const r of reports) {
    const t = r.type
    const tKey = t === undefined || t === null ? '(absent)' : String(t)
    type.values.set(tKey, (type.values.get(tKey) || 0) + 1)
    if (tKey === '(absent)') type.missing++
    else if (t === 8) type.eq8++
    else type.other++

    const issuable = isOrdinaryReportAnalysis(r)
    if (issuable) receipt.issuable++
    else if (ordinaryStructure(r)) receipt.analysableNoReceipt++
    else receipt.excludedNonStandard++
    // A report with no root type must be analysable but never receiptable.
    if (issuable && tKey === '(absent)') receipt.missingTypeIssuable++

    let hasGorillaUnit = false, hasDroneDoubleMap = false
    let hasDefenseNum = false, hasDefenseDamage = false, hasDefenseTarget = false
    let hasImmune = false, hasSkillDamageMap = false, hasSkillInjuredMap = false, hasMissingHp = false

    for (const u of r.units) {
      coverage.unitsTotal++
      const kind = UNIT_KIND[u.unitType] || 'other'
      const bucket = recon.damage[kind] ? kind : null
      if (kind === 'other') coverage.otherUnits++
      if (u.unitType === 4) { hasGorillaUnit = true; coverage.gorillaUnits++ }
      if (u.unitType === 2) {
        coverage.droneUnits++
        if (usableMap(u.stat?.skillDamageMap) && usableMap(u.stat?.skillInjuredMap)) { coverage.droneDoubleMapUnits++; hasDroneDoubleMap = true }
      }
      if (u.hpAfter === null || u.hpAfter === undefined) { coverage.missingHpUnits++; hasMissingHp = true }

      const stat = u.stat
      if (stat) {
        if (stat.defenseNum !== undefined) { coverage.defenseNumUnits++; hasDefenseNum = true; if (Number(stat.defenseNum) !== 0) coverage.defenseNumUnitsNonzero++ }
        if (stat.defenseDamage !== undefined) { coverage.defenseDamageUnits++; hasDefenseDamage = true }
        if (stat.immuneBuffCount !== undefined) { coverage.immuneUnits++; hasImmune = true; if (Number(stat.immuneBuffCount) !== 0) coverage.immuneUnitsNonzero++ }
      }

      const tally = (phase, statValue, map) => {
        const b = bucket ? recon[phase][bucket] : null
        if (!b) return null
        const parsed = parseSkillMap(map)
        coverage.droppedMapEntries += parsed.dropped
        if (!parsed.exists || parsed.rows.length === 0) { b.missingDetail++; return null }
        const sum = parsed.rows.reduce((a, e) => a + e.value, 0)
        const c = classifyDiff(statValue === undefined ? null : statValue, sum)
        b.unitsWithMap++
        if (c.statAbsent) { b.statAbsent++; b.residual++ }
        else if (c.withinFloat) {
          b.floatOnly++
          if (c.abs > b.maxFloatAbs) b.maxFloatAbs = c.abs
          if (c.ulp > b.maxFloatUlp) b.maxFloatUlp = c.ulp
          const floor = ULP_BAND * float32Ulp(statValue)
          if (floor > b.maxFloatFloor) b.maxFloatFloor = floor
        } else { b.residual++; if (c.abs > b.maxResidualAbs) b.maxResidualAbs = c.abs }
        return parsed.rows.length
      }

      const dmgUsable = tally('damage', stat?.damage, stat?.skillDamageMap)
      if (dmgUsable) { coverage.skillDamageMapUnits++; hasSkillDamageMap = true }
      const injUsable = tally('injured', stat?.injured, stat?.skillInjuredMap)
      if (injUsable) { coverage.skillInjuredMapUnits++; hasSkillInjuredMap = true }
    }

    let hasCasterState = false, hasShield = false
    for (const a of r.actions) {
      if (a.casterState !== undefined) { coverage.casterStateActions++; hasCasterState = true }
      for (const tgt of (a.targets || [])) {
        if (!tgt) continue
        if (tgt.shieldChange !== undefined || tgt.shieldTotal !== undefined) { coverage.shieldTargets++; hasShield = true }
        if (tgt.defense !== undefined) { coverage.defenseTargets++; hasDefenseTarget = true }
      }
    }

    let negReport = false, remainReport = false
    for (const s of r.sides) {
      for (const row of (s.lostDetail || [])) {
        settlement.degradeRows++
        const d = row && row.degrade
        if (d !== undefined && d !== null && !Number.isSafeInteger(d)) { settlement.illegalDegrade++; continue }
        if (Number.isSafeInteger(d) && d !== 0) {
          settlement.adjustRows++
          if (d < 0) {
            settlement.negativeRows++; negReport = true
            if (settlement.minNegative === null || d < settlement.minNegative) settlement.minNegative = d
          }
        }
      }
      for (const rows of [s.woundedToRemainDetail, s.seasonPvpDeadReduce]) {
        for (const row of (rows || [])) {
          remain.rows++; remainReport = true
          if (finiteOrNull(row && row.count) === null) remain.countMissing++
        }
      }
    }
    if (negReport) settlement.reportsWithNegative++
    if (remainReport) remain.reports++

    if (hasGorillaUnit || r.sides.some(x => x.gorilla)) coverage.gorillaReports++
    if (r.units.some(x => x.unitType === 2)) coverage.droneReports++
    if (hasDroneDoubleMap) coverage.droneDoubleMapReports++
    if (hasDefenseNum) coverage.defenseNumReports++
    if (hasDefenseDamage) coverage.defenseDamageReports++
    if (hasDefenseTarget) coverage.defenseTargetReports++
    if (hasImmune) coverage.immuneReports++
    if (hasCasterState) coverage.casterStateReports++
    if (hasShield) coverage.shieldReports++
    if (hasSkillDamageMap) coverage.skillDamageMapReports++
    if (hasSkillInjuredMap) coverage.skillInjuredMapReports++
    if (hasMissingHp) coverage.missingHpReports++
  }

  const totals = phase => Object.values(recon[phase]).reduce((a, b) => ({
    unitsWithMap: a.unitsWithMap + b.unitsWithMap,
    floatOnly: a.floatOnly + b.floatOnly,
    residual: a.residual + b.residual,
    statAbsent: a.statAbsent + b.statAbsent,
    maxFloatAbs: Math.max(a.maxFloatAbs, b.maxFloatAbs),
    maxFloatUlp: Math.max(a.maxFloatUlp, b.maxFloatUlp),
    maxFloatFloor: Math.max(a.maxFloatFloor, b.maxFloatFloor),
    maxResidualAbs: Math.max(a.maxResidualAbs, b.maxResidualAbs),
    missingDetail: a.missingDetail + b.missingDetail,
  }), { unitsWithMap: 0, floatOnly: 0, residual: 0, statAbsent: 0, maxFloatAbs: 0, maxFloatUlp: 0, maxFloatFloor: 0, maxResidualAbs: 0, missingDetail: 0 })

  // Absent first, then numeric type values ascending (deterministic ordering).
  // Non-numeric keys fall back to a stable string compare so the sort never
  // receives NaN (a NaN comparator result leaves order undefined).
  const values = [...type.values.entries()].sort((a, b) => {
    if (a[0] === '(absent)') return b[0] === '(absent)' ? 0 : -1
    if (b[0] === '(absent)') return 1
    const na = Number(a[0]); const nb = Number(b[0])
    if (Number.isNaN(na) || Number.isNaN(nb)) return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0
    return na - nb
  })

  return {
    total: reports.length,
    type: { missing: type.missing, eq8: type.eq8, other: type.other, values },
    receipt,
    coverage,
    recon,
    reconTotals: { damage: totals('damage'), injured: totals('injured') },
    settlement,
    remain,
  }
}

// Structural ordinary-PvP shape check (version/side identity), independent of type.
// MUST NOT be used to decide receipt-issuable: a source receipt requires the full
// gate (this shape AND type === 8) via isOrdinaryReportAnalysis. Here it only splits
// "analysable but no receipt" from "excluded non-standard shape".
function ordinaryStructure(r) {
  return r?.version === 8 && Array.isArray(r?.sides) && r.sides.length === 2 &&
    r.sides.every(s => s?.npc === false && s?.monster === 0)
}

// A skill map is "usable" only when it exists and holds at least one finite entry,
// so coverage and reconciliation share one definition (an empty array is missing).
function usableMap(map) {
  const p = parseSkillMap(map)
  return p.exists && p.rows.length > 0
}

const fmt = n => {
  if (n === null || n === undefined) return 'missing'
  if (Number.isInteger(n)) return String(n)
  const rounded = Number(n.toFixed(6))
  return Object.is(rounded, -0) ? '0' : String(rounded)
}
const pct = (n, d) => `${n}/${d}`
const pad = (s, w) => `${s}${' '.repeat(Math.max(0, w - String(s).length))}`

export function format(res) {
  const out = []
  const push = (...l) => out.push(l.join(' '))

  push('WL-TASK-002 source coverage & post-battle reconciliation (read-only)')
  push('reports analysed:', res.total)
  push('')

  push('== root type coverage ==')
  push('missing type :', res.type.missing)
  push('type = 8     :', res.type.eq8)
  push('other type   :', res.type.other)
  push('distinct type values:', res.type.values.map(([k, v]) => `${k}=${v}`).join(', '))
  push('')

  push('== source receipt (isOrdinaryReportAnalysis, gate unchanged) ==')
  push('receipt-issuable        :', pct(res.receipt.issuable, res.total))
  push('missing type issuable   :', res.receipt.missingTypeIssuable, '(must be 0: analysable, not receiptable)')
  push('analysable, no receipt  :', res.receipt.analysableNoReceipt, '(ordinary structure, type != 8)')
  push('excluded non-standard   :', res.receipt.excludedNonStandard, '(PvE/other shape, not counted as analysable)')
  push('')

  push('== per-unit / field coverage (reports) ==')
  const cov = res.coverage
  const crows = [
    ['Gorilla fielded', cov.gorillaReports],
    ['drone present', cov.droneReports],
    ['drone double map', cov.droneDoubleMapReports],
    ['defense: stat.defenseNum', cov.defenseNumReports],
    ['defense: stat.defenseDamage', cov.defenseDamageReports],
    ['defense: TargetHit.defense', cov.defenseTargetReports],
    ['immune (stat.immuneBuffCount)', cov.immuneReports],
    ['casterState (actions)', cov.casterStateReports],
    ['shieldChange/shieldTotal (targets)', cov.shieldReports],
    ['skillDamageMap (>=1 finite entry)', cov.skillDamageMapReports],
    ['skillInjuredMap (>=1 finite entry)', cov.skillInjuredMapReports],
    ['>=1 missing-hp unit (report)', cov.missingHpReports],
  ]
  for (const [label, n] of crows) push(pad(label, 40), pad(pct(n, cov.reports), 9), 'no-report', cov.reports - n)
  push('')

  push('== per-unit coverage (units) ==')
  push('total units          :', cov.unitsTotal)
  push('drone units          :', cov.droneUnits, 'both-map', cov.droneDoubleMapUnits)
  push('gorilla units        :', cov.gorillaUnits, '(unitType 4)')
  push('other unitType units :', cov.otherUnits, '(unrecognised, still counted in total)')
  push('defenseNum present   :', cov.defenseNumUnits, 'nonzero', cov.defenseNumUnitsNonzero)
  push('defenseDamage present:', cov.defenseDamageUnits)
  push('defense targets      :', cov.defenseTargets, '(reports', cov.defenseTargetReports + ')')
  push('immuneBuff present   :', cov.immuneUnits, 'nonzero', cov.immuneUnitsNonzero)
  push('skillDamageMap units :', cov.skillDamageMapUnits)
  push('skillInjuredMap units:', cov.skillInjuredMapUnits)
  push('dropped map entries  :', cov.droppedMapEntries, '(non-finite, not summed)')
  push('casterState actions  :', cov.casterStateActions)
  push('shield targets       :', cov.shieldTargets)
  push('missing-hp units     :', cov.missingHpUnits, '(reports', cov.missingHpReports + ')')
  push('')

  push('== reconciliation: skill-map sum vs stat total ==')
  push(`band: |diff| within ${ULP_BAND} float32 ULP of |stat| is floating error; beyond = unmapped`)
  for (const phase of ['damage', 'injured']) {
    const statField = phase === 'damage' ? 'stat.damage' : 'stat.injured'
    push(`-- ${phase} detail vs ${statField} --`)
    push(pad('unit', 8), pad('withMap', 8), pad('floatErr', 8), pad('unmapped', 9), pad('statAbsent', 11), pad('maxFloatAbs', 12), pad('maxFloatUlp', 12), pad('detectFloor', 13), 'missingDetail')
    for (const kind of ['hero', 'drone', 'gorilla']) {
      const b = res.recon[phase][kind]
      push(pad(kind, 8), pad(b.unitsWithMap, 8), pad(b.floatOnly, 8), pad(b.residual, 9), pad(b.statAbsent, 11),
        pad(fmt(b.maxFloatAbs), 12), pad(fmt(b.maxFloatUlp), 12), pad(fmt(b.maxFloatFloor), 13), b.missingDetail)
    }
    const t = res.reconTotals[phase]
    push(pad('TOTAL', 8), pad(t.unitsWithMap, 8), pad(t.floatOnly, 8), pad(t.residual, 9), pad(t.statAbsent, 11),
      pad(fmt(t.maxFloatAbs), 12), pad(fmt(t.maxFloatUlp), 12), pad(fmt(t.maxFloatFloor), 13), t.missingDetail)
  }
  push('note: residual 0 holds only above the detectFloor column (largest value a chip could hide).')
  push('')

  push('== settlement (degrade): signed adjustment, negatives kept ==')
  push('reports with negative degrade :', res.settlement.reportsWithNegative)
  push('negative degrade rows         :', res.settlement.negativeRows, 'min', fmt(res.settlement.minNegative))
  push('non-zero degrade rows (all)   :', res.settlement.adjustRows)
  push('lostDetail rows scanned (den) :', res.settlement.degradeRows, 'illegal non-integer degrade', res.settlement.illegalDegrade)
  push('remain rows (woundedToRemain / seasonPvpDeadReduce, {soldierId,count}) :')
  push('  reports', res.remain.reports, 'rows', res.remain.rows, 'count-missing', res.remain.countMissing)

  return out.join('\n') + '\n'
}

export function run(listPath) {
  const { reports, skipped, listed } = decodeCorpus(listPath)
  const res = analyze(reports)
  res.listed = listed
  res.skipped = skipped.length
  res.skippedErrors = skipped
  return { res, text: format(res) }
}

const invokedDirectly = process.argv[1] && import.meta.url === `file://${process.argv[1]}`
if (invokedDirectly) {
  // Piping into `head` closes stdout early; treat EPIPE as a clean exit, not a crash.
  process.stdout.on('error', e => { if (e && e.code === 'EPIPE') process.exit(0); throw e })
  const list = resolveListPath(process.argv[2])
  if (!list) {
    process.stderr.write('usage: node scripts/report-evidence.mjs <scan-list.txt>\n   or set WARLOG_EVIDENCE_LIST=<scan-list.txt>\n')
    process.exitCode = 1
  } else {
    try {
      const { res, text } = run(list)
      process.stdout.write(text)
      if (res.skipped) process.stdout.write(`(skipped ${res.skipped} of ${res.listed} listed files: not a supported PvP replay)\n`)
    } catch (e) {
      process.stderr.write(`cannot read corpus list ${list}: ${(e && e.message) || e}\n`)
      process.exitCode = 1
    }
  }
}
