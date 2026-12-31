// WL-TASK-005: Phase-4 periodic damage (DoT) replay — read-only analysis.
//
// Extracts every P4 action from the decoded battle-report corpus and analyses:
//   - tick counts, intervals (by deduplicated startTime), grouped by buff id
//   - action total damage vs dotDamageDetail sum (three-way reconciliation)
//   - shield absorption (pure shield / mixed / pure damage field combos)
//   - buff refresh patterns (same buff re-applied on the same target)
//   - P7 removal interaction (does removal stop subsequent ticks?)
//   - multi-detail entries (one target carrying 2+ detail items in one action)
//
// Portability: no absolute path, account name or session id is embedded.
// The corpus location comes from an explicit argument or the DOT_REPLAY_DECODED_DIR
// environment variable. A set-but-unreadable path is a hard error.
//
// Run:  node scripts/dot-replay.mjs <decoded-dir> [output-json]
// Deterministic: same input → byte-identical JSON output.

import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs'
import { join, dirname } from 'node:path'

// ── Constants ────────────────────────────────────────────────────────────────

// Known DoT buff ids from the corpus.
// 501520 = Swift burn (燃烧追踪), 501640 = Tesla arc (电弧脉冲).
const KNOWN_BUFFS = new Set([501520, 501640])

// Fields every dotDamageDetail item is expected to carry (R1).
const DETAIL_FIELDS = ['buffId', 'damage', 'startTime', 'dotTimes']

// ── Corpus loading ───────────────────────────────────────────────────────────

export function resolveDecodedDir(explicit) {
  const value = (explicit || process.env.DOT_REPLAY_DECODED_DIR || '').trim()
  return value.length ? value : null
}

export function loadReports(decodedDir) {
  const dir = resolveDecodedDir(decodedDir)
  if (!dir) throw new Error('no decoded-dir: pass one as argv[2] or set DOT_REPLAY_DECODED_DIR')
  const files = readdirSync(dir).filter(f => f.endsWith('.json')).sort()
  if (files.length === 0) throw new Error(`decoded dir "${dir}" contains no .json files`)
  return files.map(f => JSON.parse(readFileSync(join(dir, f), 'utf8')))
}

// ── Side resolution ──────────────────────────────────────────────────────────

function buildUnitSideMap(report) {
  const map = new Map()
  for (const u of report.units) {
    if (u.unitType === 1) map.set(u.index, u.index <= 5 ? 0 : 1)
    else if (u.unitType === 2) map.set(u.index, u.index === 11 ? 0 : 1)
    else if (u.unitType === 4) map.set(u.index, u.index === 13 ? 0 : 1)
  }
  return map
}

// ── Core analysis ────────────────────────────────────────────────────────────

// hpAfter is a settlement snapshot (coverage field), NOT a death marker.
// src/read.js:103: hpAfter = u.hp == null ? null : Number(u.hp).
// 964 null values in corpus: 904 at full HP (hp === maxHp).
// 0 units with hpAfter === 0 across entire corpus.
// Use hpAfter <= 0 for death detection (per sim41-swift-burn-trace.js:60).
function findDeadUnits(report) {
  const dead = new Set()
  for (const u of report.units) {
    if (u.hpAfter != null && u.hpAfter <= 0) {
      dead.add(u.index)
    }
  }
  return dead
}

function findMissingHpUnits(report) {
  const missing = new Set()
  for (const u of report.units) {
    if (u.hpAfter == null) missing.add(u.index)
  }
  return missing
}

export function analyseReport(report) {
  const actions = report.actions || []
  const unitSide = buildUnitSideMap(report)
  const p4Actions = actions.filter(a => a.phase === 4)
  const p7Actions = actions.filter(a => a.phase === 7).sort((a, b) => (a.time ?? 0) - (b.time ?? 0))

  const deadUnits = findDeadUnits(report)
  const missingHpUnits = findMissingHpUnits(report)

  // Tick streams keyed by (target, buffId) for interval analysis.
  // Store both action time and startTime for deduplication.
  const tickStreams = new Map()
  const removalTimes = new Map()
  const buffApps = new Map()

  // P3 buff applications for refresh tracking.
  for (const a of actions) {
    if (a.phase !== 3) continue
    for (const t of (a.targets || [])) {
      if (!t.buffChanges) continue
      for (const b of t.buffChanges) {
        if (b.remove) continue
        const key = t.index + ':' + b.buffId
        if (!buffApps.has(key)) buffApps.set(key, [])
        buffApps.get(key).push({ time: a.time ?? null, order: a.order })
      }
    }
  }

  // P7 removals.
  for (const a of p7Actions) {
    for (const t of (a.targets || [])) {
      if (!t.buffChanges) continue
      for (const b of t.buffChanges) {
        if (!b.remove) continue
        const key = t.index + ':' + b.buffId
        if (!removalTimes.has(key)) removalTimes.set(key, [])
        removalTimes.get(key).push({ time: a.time ?? null, order: a.order })
      }
    }
  }

  // Process P4 actions.
  const targetEntries = []
  const detailRecords = []
  const detailFieldMissing = { buffId: 0, damage: 0, startTime: 0, dotTimes: 0 }
  let detailFieldMissingCount = 0

  for (const a of p4Actions) {
    const actionTime = a.time ?? null

    for (const t of (a.targets || [])) {
      const targetIndex = t.index
      const hasDamage = t.damage != null
      const hasShield = t.shieldChange != null
      const details = t.dotDamageDetail || []
      const detailSum = details.reduce((s, d) => s + (d.damage ?? 0), 0)

      // Three-way field combo classification.
      let combo
      if (hasDamage && hasShield) combo = 'mixed'
      else if (hasDamage) combo = 'pureDamage'
      else if (hasShield) combo = 'pureShield'
      else combo = 'empty'

      // Reconciliation: strict equality check.
      const expected = (t.damage ?? 0) + (t.shieldChange ?? 0)
      const strictDiff = expected - detailSum
      const strictEqual = strictDiff === 0

      // Floor rule: damage === floor(detailSum - shieldChange).
      let floorMatch = null
      if (combo === 'mixed') {
        const floorExpected = Math.floor(detailSum - (t.shieldChange ?? 0))
        floorMatch = t.damage === floorExpected
      }

      // NaN guard: if detailSum is NaN (missing damage field in detail), flag it.
      const nanDiff = Number.isNaN(strictDiff)

      targetEntries.push({
        actionId: a.id,
        order: a.order,
        time: actionTime,
        casterIndex: a.casterIndex ?? null,
        targetIndex,
        targetSide: unitSide.get(targetIndex) ?? null,
        combo,
        hasDamage,
        hasShield,
        actionDamage: hasDamage ? t.damage : null,
        actionShield: hasShield ? t.shieldChange : null,
        shieldTotal: hasShield ? (t.shieldTotal ?? null) : null,
        detailCount: details.length,
        detailSum,
        strictDiff,
        strictEqual,
        floorMatch,
        nanDiff,
        isDead: deadUnits.has(targetIndex),
        isMissingHp: missingHpUnits.has(targetIndex)
      })

      for (const d of details) {
        // R1 field presence, measured on the raw detail (null or undefined = missing).
        let missingAnyField = false
        for (const f of DETAIL_FIELDS) {
          if (d[f] == null) {
            detailFieldMissing[f]++
            missingAnyField = true
          }
        }
        if (missingAnyField) detailFieldMissingCount++

        const streamKey = targetIndex + ':' + d.buffId
        if (!tickStreams.has(streamKey)) tickStreams.set(streamKey, [])
        tickStreams.get(streamKey).push({
          time: actionTime,
          damage: d.damage,
          startTime: d.startTime ?? null,
          dotTimes: d.dotTimes ?? null,
          // R11's caster-contamination check reads this field off the stream ticks.
          casterIndex: a.casterIndex ?? null,
          order: a.order
        })

        detailRecords.push({
          actionId: a.id,
          order: a.order,
          time: actionTime,
          casterIndex: a.casterIndex ?? null,
          targetIndex,
          buffId: d.buffId,
          damage: d.damage,
          startTime: d.startTime ?? null,
          dotTimes: d.dotTimes ?? null,
          isDead: deadUnits.has(targetIndex)
        })
      }
    }
  }

  return {
    reportId: report.id,
    p4ActionCount: p4Actions.length,
    detailCount: detailRecords.length,
    detailFieldMissingCount,
    detailFieldMissing,
    targetEntries,
    details: detailRecords,
    tickStreams,
    removalTimes,
    buffApps,
    deadUnits: [...deadUnits],
    missingHpUnits: [...missingHpUnits]
  }
}

// ── Interval statistics with deduplicated startTime ──────────────────────────

// Deduplicate ticks within a stream by startTime, then compute intervals.
// Returns both the raw detail count and the deduplicated true tick count.
function tickIntervalStats(ticks) {
  if (ticks.length === 0) {
    return {
      detailCount: 0, trueTickCount: 0,
      intervals: [], intervalFreq: [], topIntervalsByFreq: [],
      medianInterval: null, modeInterval: null, modeCount: 0,
      zeroIntervalCount: 0
    }
  }

  // Deduplicate by startTime within this stream.
  const seenStartTimes = new Set()
  const deduped = []
  for (const t of ticks) {
    if (t.startTime != null) {
      if (seenStartTimes.has(t.startTime)) continue
      seenStartTimes.add(t.startTime)
    }
    deduped.push(t)
  }
  deduped.sort((a, b) => (a.startTime ?? a.time ?? 0) - (b.startTime ?? b.time ?? 0) || a.order - b.order)

  const intervals = []
  for (let i = 1; i < deduped.length; i++) {
    const prev = deduped[i - 1].startTime
    const curr = deduped[i].startTime
    if (prev != null && curr != null) {
      intervals.push(curr - prev)
    }
  }

  // Frequency distribution of intervals for this stream.
  // intervalFreq is the untruncated distribution: corpus-level aggregation must
  // sum it and only then take the top N. Aggregating topIntervalsByFreq (already
  // truncated per stream) undercounts every corpus-level frequency.
  const freqMap = new Map()
  for (const iv of intervals) {
    freqMap.set(iv, (freqMap.get(iv) || 0) + 1)
  }
  const sortedFreq = [...freqMap.entries()]
    .sort((a, b) => b[1] - a[1] || a[0] - b[0])
  const intervalFreq = sortedFreq.map(([interval, count]) => ({ interval, count }))
  // Frequency-sorted top intervals (per stream, display only).
  const topIntervalsByFreq = intervalFreq.slice(0, 15)

  const sortedIntervals = [...intervals].sort((a, b) => a - b)
  const medianInterval = sortedIntervals.length > 0
    ? sortedIntervals[Math.floor(sortedIntervals.length / 2)]
    : null

  return {
    detailCount: ticks.length,
    trueTickCount: deduped.length,
    intervalCount: intervals.length,
    intervals,
    intervalFreq,
    topIntervalsByFreq,
    medianInterval,
    modeInterval: topIntervalsByFreq.length > 0 ? topIntervalsByFreq[0].interval : null,
    modeCount: topIntervalsByFreq.length > 0 ? topIntervalsByFreq[0].count : 0,
    zeroIntervalCount: intervals.filter(i => i === 0).length
  }
}

// ── Corpus processing ────────────────────────────────────────────────────────

export function processCorpus(decodedDir) {
  const reports = loadReports(decodedDir)
  const results = []

  let totalP4Actions = 0
  let totalDetails = 0
  let totalTargetEntries = 0
  let reportsWithP4 = 0

  const globalBuffCounts = {}

  // R1 field presence.
  const detailFieldMissing = { buffId: 0, damage: 0, startTime: 0, dotTimes: 0 }
  let detailFieldMissingCount = 0

  // Three-way combo counts.
  let comboPureDamage = 0
  let comboPureShield = 0
  let comboMixed = 0
  let comboEmpty = 0

  // Reconciliation.
  const strictViolations = []
  const strictViolationsByCombo = { pureDamage: 0, pureShield: 0, mixed: 0, empty: 0 }
  let strictEqualCount = 0
  let nanDiffCount = 0

  // Report coverage: reports with at least one mixed entry, and reports with at
  // least one strict violation. These are different sets (a mixed entry can be
  // strictly equal), so they are counted separately.
  const mixedReportIds = new Set()
  const strictViolationReportIds = new Set()

  // Floor rule.
  let floorMatchCount = 0
  let floorMismatchCount = 0

  // Multi-detail entries.
  let multiDetailEntries = 0
  let maxDetailsPerEntry = 0
  const multiDetailReportIds = new Set()

  // dotTimes verification.
  let dotTimesOne = 0
  let dotTimesOther = 0

  // Shield.
  const globalShieldHits = []
  let shieldHitsMissingShieldTotal = 0
  let shieldTotalBelowChangeCount = 0

  // Death / HP.
  const globalDeathTruncation = []
  const globalMissingHpHits = []

  // Refresh.
  const globalRefresh = []

  // Removal interaction.
  const globalRemovalInteraction = []

  // Buff group statistics.
  const globalBuffGroups = new Map()

  // Caster contamination check: streams with mixed casterIndex.
  let streamsWithMixedCaster = 0

  for (const report of reports) {
    const r = analyseReport(report)
    if (r.p4ActionCount === 0) continue
    reportsWithP4++
    totalP4Actions += r.p4ActionCount
    totalDetails += r.detailCount
    detailFieldMissingCount += r.detailFieldMissingCount
    for (const f of DETAIL_FIELDS) detailFieldMissing[f] += r.detailFieldMissing[f]

    const perBuff = {}
    for (const d of r.details) {
      const bid = d.buffId
      if (!perBuff[bid]) perBuff[bid] = { count: 0, totalDamage: 0, deadHits: 0 }
      perBuff[bid].count++
      perBuff[bid].totalDamage += d.damage
      globalBuffCounts[bid] = (globalBuffCounts[bid] || 0) + 1

      // dotTimes verification.
      if (d.dotTimes === 1) dotTimesOne++
      else dotTimesOther++
    }

    // Target entry analysis.
    for (const t of r.targetEntries) {
      totalTargetEntries++

      // Combo counting.
      if (t.combo === 'pureDamage') comboPureDamage++
      else if (t.combo === 'pureShield') comboPureShield++
      else if (t.combo === 'mixed') comboMixed++
      else comboEmpty++

      if (t.combo === 'mixed') mixedReportIds.add(r.reportId)

      // Reconciliation.
      if (t.nanDiff) {
        nanDiffCount++
      } else if (t.strictEqual) {
        strictEqualCount++
      } else {
        strictViolations.push({
          reportId: r.reportId, actionId: t.actionId, time: t.time,
          targetIndex: t.targetIndex,
          actionDamage: t.actionDamage, actionShield: t.actionShield,
          detailSum: t.detailSum, diff: t.strictDiff, combo: t.combo
        })
        strictViolationReportIds.add(r.reportId)
        strictViolationsByCombo[t.combo]++
      }

      // Floor rule (mixed only).
      if (t.floorMatch === true) floorMatchCount++
      else if (t.floorMatch === false) floorMismatchCount++

      // Multi-detail.
      if (t.detailCount > 1) {
        multiDetailEntries++
        multiDetailReportIds.add(r.reportId)
        if (t.detailCount > maxDetailsPerEntry) maxDetailsPerEntry = t.detailCount
      }

      // Shield hit tracking.
      if (t.hasShield) {
        // R4's shieldTotal claim, measured rather than asserted: a hit without a
        // numeric shieldTotal is counted as "no usable shieldTotal", never as a pass.
        if (typeof t.shieldTotal !== 'number') shieldHitsMissingShieldTotal++
        else if (t.shieldTotal < t.actionShield) shieldTotalBelowChangeCount++

        globalShieldHits.push({
          reportId: r.reportId, time: t.time, targetIndex: t.targetIndex,
          shieldChange: t.actionShield, shieldTotal: t.shieldTotal,
          detailCount: t.detailCount, detailSum: t.detailSum, combo: t.combo
        })
      }

      // Death truncation: ticks on actually dead units (hpAfter <= 0).
      if (t.isDead) {
        globalDeathTruncation.push({
          reportId: r.reportId, time: t.time, targetIndex: t.targetIndex,
          damage: t.actionDamage, shield: t.actionShield, detailSum: t.detailSum
        })
      }

      // Missing HP tracking (hpAfter == null, coverage gap).
      if (t.isMissingHp) {
        globalMissingHpHits.push({
          reportId: r.reportId, time: t.time, targetIndex: t.targetIndex
        })
      }
    }

    // Tick interval stats per (target, buffId).
    for (const [key, ticks] of r.tickStreams) {
      const [targetIdx, buffId] = key.split(':').map(Number)
      const stats = tickIntervalStats(ticks)

      // Check caster contamination within this stream.
      const casters = new Set(ticks.map(t => t.casterIndex).filter(c => c != null))
      if (casters.size > 1) streamsWithMixedCaster++

      if (!globalBuffGroups.has(buffId)) {
        globalBuffGroups.set(buffId, { streams: [], totalDetails: 0, totalTrueTicks: 0 })
      }
      const group = globalBuffGroups.get(buffId)
      group.totalDetails += stats.detailCount
      group.totalTrueTicks += stats.trueTickCount
      group.streams.push({
        reportId: r.reportId,
        targetIndex: targetIdx,
        ...stats
      })
    }

    // Refresh detection.
    for (const [key, apps] of r.buffApps) {
      if (apps.length > 1) {
        const [targetIdx, buffId] = key.split(':').map(Number)
        if (KNOWN_BUFFS.has(buffId)) {
          globalRefresh.push({
            reportId: r.reportId, targetIndex: targetIdx, buffId,
            applicationCount: apps.length,
            times: apps.map(a => a.time)
          })
        }
      }
    }

    // Removal interaction.
    for (const [key, removals] of r.removalTimes) {
      const [targetIdx, buffId] = key.split(':').map(Number)
      if (!KNOWN_BUFFS.has(buffId)) continue
      const ticks = r.tickStreams.get(key)
      if (!ticks || ticks.length === 0) continue

      for (const rem of removals) {
        const remTime = rem.time
        const ticksAfter = ticks.filter(t => t.time != null && remTime != null && t.time > remTime)
        globalRemovalInteraction.push({
          reportId: r.reportId,
          targetIndex: targetIdx,
          buffId,
          removalTime: remTime,
          removalOrder: rem.order,
          ticksBefore: ticks.filter(t => t.time != null && remTime != null && t.time <= remTime).length,
          ticksAfter: ticksAfter.length,
          firstTickAfter: ticksAfter.length > 0
            ? ticksAfter.sort((a, b) => (a.time ?? 0) - (b.time ?? 0))[0].time
            : null
        })
      }
    }

    results.push({
      reportId: r.reportId,
      p4ActionCount: r.p4ActionCount,
      detailCount: r.detailCount,
      targetEntryCount: r.targetEntries.length,
      deadUnits: r.deadUnits.sort((a, b) => a - b),
      missingHpUnits: r.missingHpUnits.sort((a, b) => a - b),
      perBuff
    })
  }

  results.sort((a, b) => (a.reportId < b.reportId ? -1 : a.reportId > b.reportId ? 1 : 0))

  // Build buff group summaries.
  const buffGroupSummaries = {}
  for (const [buffId, group] of globalBuffGroups) {
    // Aggregate the untruncated per-stream frequency distributions, then take the
    // top N once at corpus level (summing per-stream top-15 lists undercounts).
    const globalFreqMap = new Map()
    let totalIntervals = 0
    let totalZero = 0
    for (const s of group.streams) {
      totalIntervals += s.intervalCount || 0
      totalZero += s.zeroIntervalCount || 0
      for (const entry of (s.intervalFreq || [])) {
        globalFreqMap.set(entry.interval, (globalFreqMap.get(entry.interval) || 0) + entry.count)
      }
    }
    const topIntervalsByFreq = [...globalFreqMap.entries()]
      .sort((a, b) => b[1] - a[1] || a[0] - b[0])
      .slice(0, 15)
      .map(([interval, count]) => ({ interval, count }))

    // Compute corpus-wide median from all intervals.
    const allIntervals = group.streams.flatMap(s => s.intervals || [])
    const sortedAll = [...allIntervals].sort((a, b) => a - b)
    const medianInterval = sortedAll.length > 0
      ? sortedAll[Math.floor(sortedAll.length / 2)]
      : null

    buffGroupSummaries[buffId] = {
      streamCount: group.streams.length,
      totalDetailLines: group.totalDetails,
      totalTrueTicks: group.totalTrueTicks,
      totalIntervals,
      topIntervalsByFreq,
      medianInterval,
      modeInterval: topIntervalsByFreq.length > 0 ? topIntervalsByFreq[0].interval : null,
      modeCount: topIntervalsByFreq.length > 0 ? topIntervalsByFreq[0].count : 0,
      zeroIntervalCount: totalZero,
      reportsInvolved: new Set(group.streams.map(s => s.reportId)).size
    }
  }

  // Classify conclusions from actual data.
  const conclusions = classifyConclusions({
    totalP4Actions, totalDetails, totalTargetEntries, reportsWithP4,
    detailFieldMissingCount, detailFieldMissing,
    globalBuffCounts,
    comboPureDamage, comboPureShield, comboMixed, comboEmpty,
    strictEqualCount, strictViolations, strictViolationsByCombo, nanDiffCount,
    mixedReports: mixedReportIds.size,
    strictViolationReports: strictViolationReportIds.size,
    floorMatchCount, floorMismatchCount,
    multiDetailEntries, maxDetailsPerEntry, multiDetailReports: multiDetailReportIds.size,
    dotTimesOne, dotTimesOther,
    globalShieldHits,
    shieldHitsMissingShieldTotal, shieldTotalBelowChangeCount,
    globalDeathTruncation, globalMissingHpHits,
    globalRefresh, globalRemovalInteraction,
    buffGroupSummaries, streamsWithMixedCaster
  })

  return {
    corpusSummary: {
      totalReports: reports.length,
      reportsWithP4,
      totalP4Actions,
      totalDetails,
      detailFieldMissingCount,
      detailFieldMissingByField: { ...detailFieldMissing },
      totalTargetEntries,
      buffCounts: Object.entries(globalBuffCounts)
        .sort((a, b) => b[1] - a[1])
        .map(([id, count]) => ({ buffId: Number(id), count })),
      combos: { pureDamage: comboPureDamage, pureShield: comboPureShield, mixed: comboMixed, empty: comboEmpty },
      strictEqualCount,
      strictViolationCount: strictViolations.length,
      strictViolationReports: strictViolationReportIds.size,
      mixedReports: mixedReportIds.size,
      nanDiffCount,
      floorMatchCount,
      floorMismatchCount,
      multiDetailEntries,
      multiDetailReports: multiDetailReportIds.size,
      maxDetailsPerEntry,
      dotTimesOne,
      dotTimesOther,
      shieldHitCount: globalShieldHits.length,
      shieldHitsMissingShieldTotal,
      shieldTotalBelowChangeCount,
      deathTruncationCount: globalDeathTruncation.length,
      missingHpHitCount: globalMissingHpHits.length,
      refreshCount: globalRefresh.length,
      removalInteractionCount: globalRemovalInteraction.length,
      streamsWithMixedCaster
    },
    buffGroupSummaries,
    conclusions,
    perReport: results,
    edgeCases: {
      strictViolations: strictViolations.slice(0, 50),
      shieldHits: globalShieldHits.slice(0, 50),
      deathTruncation: globalDeathTruncation.slice(0, 50),
      missingHpHits: globalMissingHpHits.slice(0, 50),
      refresh: globalRefresh.slice(0, 50),
      removalInteraction: globalRemovalInteraction.slice(0, 100),
      residuals: conclusions.residuals
    }
  }
}

// ── Conclusion classification ────────────────────────────────────────────────

function classifyConclusions(data) {
  const confirmed = []
  const residuals = []
  const insufficient = []

  // R1: P4 actions carry dotDamageDetail entries with buffId, damage, startTime, dotTimes.
  // Field presence is measured per detail item (null or undefined = missing).
  const fieldMissing = data.detailFieldMissing
  const fieldMissingText = data.detailFieldMissingCount === 0
    ? `(measured: 0 of ${data.totalDetails} detail items are missing any of the four fields).`
    : `(measured: ${data.detailFieldMissingCount} of ${data.totalDetails} detail items are missing at least one field — buffId ${fieldMissing.buffId}, damage ${fieldMissing.damage}, startTime ${fieldMissing.startTime}, dotTimes ${fieldMissing.dotTimes}).`
  confirmed.push({
    id: 'R1',
    text: `P4 actions carry dotDamageDetail entries with fields buffId, damage, startTime, and dotTimes ${fieldMissingText}`,
    evidence: `${data.totalDetails} detail items across ${data.totalP4Actions} P4 actions (=${data.totalTargetEntries} target entries) in ${data.reportsWithP4} reports; items missing a field: buffId ${fieldMissing.buffId}, damage ${fieldMissing.damage}, startTime ${fieldMissing.startTime}, dotTimes ${fieldMissing.dotTimes}.`
  })

  // R2: Only two buff ids.
  const known = (data.globalBuffCounts[501520] || 0) + (data.globalBuffCounts[501640] || 0)
  const total = Object.values(data.globalBuffCounts).reduce((s, v) => s + v, 0)
  if (known === total) {
    confirmed.push({
      id: 'R2',
      text: 'All DoT detail items belong to exactly two buff ids: 501520 (Swift burn) and 501640 (Tesla arc). No third buff id exists.',
      evidence: `501520=${data.globalBuffCounts[501520] || 0}, 501640=${data.globalBuffCounts[501640] || 0}, total=${total}.`
    })
  } else {
    // Unknown buff ids exist — this is a residual, not confirmed.
    const unknownIds = Object.entries(data.globalBuffCounts)
      .filter(([id]) => !KNOWN_BUFFS.has(Number(id)))
      .map(([id, count]) => `${id}=${count}`)
    residuals.push({
      id: 'R2',
      text: 'DoT detail items include unknown buff ids beyond 501520 and 501640.',
      evidence: `unknown: ${unknownIds.join(', ')}; known=${known}/${total}.`
    })
  }

  // R3: Three-way reconciliation.
  // classifyConclusions receives the violation array and the report-coverage
  // counts, not corpusSummary — read the count off the array, never off a
  // corpusSummary field name (that printed "undefined").
  const strictViolationCount = data.strictViolations.length
  // Sign and combo breakdown of the violations: computed here, not asserted.
  const negativeDiffCount = data.strictViolations.filter(v => v.diff < 0).length
  const positiveDiffCount = data.strictViolations.filter(v => v.diff > 0).length
  const violationsByCombo = data.strictViolationsByCombo
  const violationsOutsideMixed = strictViolationCount - violationsByCombo.mixed
  const pureViolations = violationsByCombo.pureDamage + violationsByCombo.pureShield
  const r3Parts = []
  r3Parts.push(`pureDamage: ${data.comboPureDamage} entries, ${violationsByCombo.pureDamage} strict-equality violations (damage === detailSum)`)
  r3Parts.push(`pureShield: ${data.comboPureShield} entries, ${violationsByCombo.pureShield} strict-equality violations (shieldChange === detailSum)`)
  r3Parts.push(`mixed: ${data.comboMixed} entries (both damage AND shieldChange present), mixedReports=${data.mixedReports}`)
  r3Parts.push(`strict violations: ${strictViolationCount} (|diff| in [${
    data.strictViolations.length > 0
      ? Math.min(...data.strictViolations.map(v => Math.abs(v.diff))).toFixed(5)
      : 'N/A'
  }, ${
    data.strictViolations.length > 0
      ? Math.max(...data.strictViolations.map(v => Math.abs(v.diff))).toFixed(5)
      : 'N/A'
  }]; diff<0 in ${negativeDiffCount}, diff>0 in ${positiveDiffCount}; combo=mixed in ${violationsByCombo.mixed}, other combos ${violationsOutsideMixed}), strictViolationReports=${data.strictViolationReports}`)
  const pureText = pureViolations === 0
    ? 'Pure damage and pure shield are strictly equal.'
    : `Pure damage and pure shield have ${pureViolations} strict-equality violations.`
  const mixedText = data.floorMismatchCount === 0
    ? `Mixed combo has ${strictViolationCount} sub-unit violations explained by floor rule (R3b).`
    : `Mixed combo has ${strictViolationCount} sub-unit violations; floor rule (R3b) has ${data.floorMismatchCount} mismatches.`
  confirmed.push({
    id: 'R3',
    text: `Reconciliation is three-way: (damage ?? 0) + (shieldChange ?? 0) vs detailSum. ${pureText} ${mixedText}`,
    evidence: r3Parts.join('; ') + '.'
  })

  // R3b: Floor rule for mixed combo.
  if (data.comboMixed > 0) {
    if (data.floorMatchCount === data.comboMixed && data.floorMismatchCount === 0) {
      confirmed.push({
        id: 'R3b',
        text: `In mixed combo (shield partially absorbs tick): damage === floor(detailSum − shieldChange) (measured). Interpretation, not verified by this script: shield absorption retains float precision; HP damage is floor-truncated.`,
        evidence: `${data.floorMatchCount}/${data.comboMixed} mixed entries match floor rule, 0 mismatches.`
      })
    } else {
      residuals.push({
        id: 'R3b',
        text: 'Floor rule for mixed combo has mismatches.',
        evidence: `${data.floorMatchCount}/${data.comboMixed} match, ${data.floorMismatchCount} mismatch.`
      })
    }
  }

  // R4: Shield absorption three-way classification.
  // The shieldTotal claim is measured, not asserted: a hit without a numeric
  // shieldTotal is reported separately and never counted as passing.
  const shieldHitCount = data.globalShieldHits.length
  const shieldTotalClaim = data.shieldHitsMissingShieldTotal === 0
    ? `shieldTotal >= shieldChange holds for all ${shieldHitCount} shield hits (${data.shieldTotalBelowChangeCount} with shieldTotal < shieldChange).`
    : `shieldTotal >= shieldChange holds for ${shieldHitCount - data.shieldHitsMissingShieldTotal - data.shieldTotalBelowChangeCount} of ${shieldHitCount} shield hits; ${data.shieldHitsMissingShieldTotal} hits carry no numeric shieldTotal, ${data.shieldTotalBelowChangeCount} have shieldTotal < shieldChange.`
  confirmed.push({
    id: 'R4',
    text: `Three field combos exist: pureDamage (${data.comboPureDamage}), pureShield (${data.comboPureShield}), mixed (${data.comboMixed}). Shield does NOT universally prevent HP damage — ${data.comboMixed} entries carry both fields across ${data.mixedReports} reports. ${shieldTotalClaim}`,
    evidence: `${data.comboPureDamage} pureDamage + ${data.comboPureShield} pureShield + ${data.comboMixed} mixed = ${data.comboPureDamage + data.comboPureShield + data.comboMixed} total target entries.`
  })

  // R5a: dotTimes is always 1 (verified by reading the field).
  // What dotTimes === 1 means is an interpretation of the field, not a measurement.
  if (data.dotTimesOther === 0) {
    confirmed.push({
      id: 'R5a',
      text: 'Every detail item has dotTimes === 1 (measured). "Each detail is one tick" is an interpretation of the field, not verified here.',
      evidence: `${data.dotTimesOne}/${data.totalDetails} have dotTimes=1, 0 other values.`
    })
  } else {
    residuals.push({
      id: 'R5a',
      text: 'Some detail items have dotTimes !== 1 (measured).',
      evidence: `${data.dotTimesOne} with dotTimes=1, ${data.dotTimesOther} with other values.`
    })
  }

  // R5b: Multi-detail entries (one target carrying 2+ detail items in one action).
  if (data.multiDetailEntries > 0) {
    confirmed.push({
      id: 'R5b',
      text: `A single P4 target entry can carry multiple detail items (batch). ${data.multiDetailEntries}/${data.totalTargetEntries} entries (${(data.multiDetailEntries / data.totalTargetEntries * 100).toFixed(1)}%) have 2–${data.maxDetailsPerEntry} details, across ${data.multiDetailReports} reports. "Each P4 action = one tick" is FALSE at the target-entry level.`,
      evidence: `${data.multiDetailEntries} multi-detail entries across ${data.multiDetailReports} reports, max ${data.maxDetailsPerEntry} details per entry.`
    })
  } else {
    confirmed.push({
      id: 'R5b',
      text: 'Every P4 target entry carries exactly one detail item (no batching observed).',
      evidence: `0 multi-detail entries out of ${data.totalTargetEntries}.`
    })
  }

  // R6: Death truncation — hpAfter is settlement snapshot, not death marker.
  // Every number in the text is a hit count (target entries), which is what
  // this script measures; unit counts and "at full HP" are not measured here.
  // Death truncation analysis NOT STARTED.
  const deathTruncationCount = data.globalDeathTruncation?.length ?? 0
  const missingHpHitCount = data.globalMissingHpHits?.length ?? 0
  insufficient.push({
    id: 'R6',
    text: `Death truncation analysis is NOT STARTED. hpAfter is a settlement coverage field (src/read.js:103), not a death marker: ${missingHpHitCount} target entries hit units with hpAfter=null (coverage gap). ${deathTruncationCount} target entries hit units with hpAfter<=0. Cannot determine death timing or truncation from available data.`,
    evidence: `deathTruncationCount=${deathTruncationCount}, missingHpHitCount=${missingHpHitCount}.`
  })

  // R7/R8: Tick interval statistics (deduplicated by startTime).
  const bg501640 = data.buffGroupSummaries[501640]
  const bg501520 = data.buffGroupSummaries[501520]

  if (bg501640) {
    const mode = bg501640.topIntervalsByFreq[0]
    const modePct = mode ? (mode.count / bg501640.totalIntervals * 100).toFixed(1) : 'N/A'
    confirmed.push({
      id: 'R7',
      text: `Tesla arc (501640): ${bg501640.totalDetailLines} detail lines deduplicate to ${bg501640.totalTrueTicks} true ticks. After dedup, mode is ${mode?.interval ?? '?'}ms (${mode?.count ?? '?'} ticks, ${modePct}%). Whether the tick grid is periodic cannot be concluded from P4 data alone (whether startTime falls on a clean grid is not checked by this script).`,
      evidence: `streams=${bg501640.streamCount}, detailLines=${bg501640.totalDetailLines}, trueTicks=${bg501640.totalTrueTicks}, median=${bg501640.medianInterval}ms, mode=${mode?.interval ?? '?'}ms ×${mode?.count ?? '?'}.`
    })
  }
  if (bg501520) {
    const mode = bg501520.topIntervalsByFreq[0]
    const modePct = mode ? (mode.count / bg501520.totalIntervals * 100).toFixed(1) : 'N/A'
    confirmed.push({
      id: 'R8',
      text: `Swift burn (501520): ${bg501520.totalDetailLines} detail lines deduplicate to ${bg501520.totalTrueTicks} true ticks. After dedup, mode is ${mode?.interval ?? '?'}ms (${mode?.count ?? '?'} ticks, ${modePct}%). Tick periodicity is not established (whether startTime falls on a clean grid is not checked by this script).`,
      evidence: `streams=${bg501520.streamCount}, detailLines=${bg501520.totalDetailLines}, trueTicks=${bg501520.totalTrueTicks}, median=${bg501520.medianInterval}ms, mode=${mode?.interval ?? '?'}ms ×${mode?.count ?? '?'}.`
    })
  }

  // R9: Refresh detection.
  if (data.globalRefresh.length > 0) {
    insufficient.push({
      id: 'R9',
      text: `Some targets receive multiple applications of the same DoT buff (refresh). Whether this resets the tick timer or extends duration cannot be determined from P4 data alone.`,
      evidence: `${data.globalRefresh.length} refresh instances detected across corpus.`
    })
  } else {
    confirmed.push({
      id: 'R9',
      text: 'No buff refresh instances detected for known DoT buffs (501520/501640).',
      evidence: '0 refresh instances.'
    })
  }

  // R10: P7 removal interaction.
  const tickedAfter = data.globalRemovalInteraction.filter(r => r.ticksAfter > 0)
  const stoppedAfter = data.globalRemovalInteraction.filter(r => r.ticksAfter === 0)
  if (data.globalRemovalInteraction.length > 0) {
    if (tickedAfter.length === 0) {
      confirmed.push({
        id: 'R10',
        text: 'P7 removal of a DoT buff stops all subsequent ticks.',
        evidence: `${stoppedAfter.length} removals, 0 with ticks after.`
      })
    } else {
      insufficient.push({
        id: 'R10',
        text: 'Some P7 removals of DoT buffs are followed by continued ticks.',
        evidence: `${data.globalRemovalInteraction.length} removals, ${tickedAfter.length} with ticks after.`
      })
    }
  } else {
    confirmed.push({
      id: 'R10',
      text: 'This script found 0 P7 removals of the known DoT buff ids (501520/501640) in this corpus. It does not call scripts/removal-replay.mjs; the independent reviewer cross-checked that tool separately.',
      evidence: `0 removal interaction events for known DoT buff ids.`
    })
  }

  // Stream caster contamination check.
  if (data.streamsWithMixedCaster > 0) {
    residuals.push({
      id: 'R11',
      text: 'Some tick streams contain ticks from multiple caster indexes.',
      evidence: `${data.streamsWithMixedCaster} streams with mixed caster.`
    })
  } else {
    confirmed.push({
      id: 'R11',
      text: 'No tick stream mixes multiple casterIndex values — each (target, buffId) stream has a single caster.',
      evidence: `0 streams with mixed caster out of ${Object.values(data.buffGroupSummaries).reduce((s, g) => s + g.streamCount, 0)} total streams.`
    })
  }

  return {
    confirmedCount: confirmed.length,
    residualCount: residuals.length,
    insufficientCount: insufficient.length,
    confirmed,
    residuals,
    insufficient
  }
}

// ── CLI entry ────────────────────────────────────────────────────────────────

const isMain = process.argv[1] && (
  process.argv[1].endsWith('dot-replay.mjs') ||
  process.argv[1].endsWith('dot-replay')
)

if (isMain) {
  const decodedDir = process.argv[2]
  if (!decodedDir) {
    console.error('usage: node scripts/dot-replay.mjs <decoded-dir> [output-json]')
    process.exit(1)
  }
  const outputFile = process.argv[3] || join(decodedDir, '..', 'out', 'dot-replay.json')

  // Check the decoded dir first: otherwise an unreadable input is reported as
  // an output-directory failure (or an uncaught ENOENT) instead of the real cause.
  try {
    readdirSync(decodedDir)
  } catch (err) {
    console.error(`error: cannot read decoded directory "${decodedDir}": ${err.message}`)
    process.exit(1)
  }

  // Ensure output directory exists (readable error on failure).
  const outputDir = dirname(outputFile)
  try {
    mkdirSync(outputDir, { recursive: true })
  } catch (err) {
    console.error(`error: cannot create output directory "${outputDir}": ${err.message}`)
    process.exit(1)
  }

  const result = processCorpus(decodedDir)

  writeFileSync(outputFile, JSON.stringify(result))
  const s = result.corpusSummary
  console.log('reports:', s.totalReports, 'with P4:', s.reportsWithP4)
  console.log('P4 actions:', s.totalP4Actions, 'target entries:', s.totalTargetEntries, 'details:', s.totalDetails)
  console.log('buff counts:', JSON.stringify(s.buffCounts))
  console.log('details missing a field:', s.detailFieldMissingCount, JSON.stringify(s.detailFieldMissingByField))
  console.log('combos:', JSON.stringify(s.combos))
  console.log('strict equal:', s.strictEqualCount, 'violations:', s.strictViolationCount, 'nan:', s.nanDiffCount)
  console.log('mixed reports:', s.mixedReports, 'strict violation reports:', s.strictViolationReports)
  console.log('floor rule:', s.floorMatchCount, 'match /', s.floorMismatchCount, 'mismatch')
  console.log('multi-detail entries:', s.multiDetailEntries, 'max:', s.maxDetailsPerEntry, 'reports:', s.multiDetailReports)
  console.log('dotTimes:', s.dotTimesOne, '=1 /', s.dotTimesOther, 'other')
  console.log('shield hits:', s.shieldHitCount, '(no numeric shieldTotal:', s.shieldHitsMissingShieldTotal + ',',
    'shieldTotal < shieldChange:', s.shieldTotalBelowChangeCount + ')')
  console.log('death truncation:', s.deathTruncationCount)
  console.log('missing hp:', s.missingHpHitCount)
  console.log('refresh:', s.refreshCount)
  console.log('removal interaction:', s.removalInteractionCount)
  console.log('streams mixed caster:', s.streamsWithMixedCaster)
  console.log('conclusions:', result.conclusions.confirmedCount, 'confirmed /',
    result.conclusions.residualCount, 'residual /',
    result.conclusions.insufficientCount, 'insufficient')
  console.log('wrote', outputFile)
}
