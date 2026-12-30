// WL-TASK-001: Parse decoded battle reports into a six-category event attribution.
// Categories: normal, counter (attackBack), p3 (buff recipient), p7 (buff removal),
//   registration (P11-only opening), unknown.
// Input: decoded JSON files (one JSON per report, from src/read.js output).
// Run:  node scripts/warlog-events.mjs <decoded-dir> [output-dir]
// Output: deterministic per-report event accounting for item 31 and downstream tasks.
//
// ── Time convention (NaN / silent-zero guard) ─────────────────────────────────
// `time` is absent on the rows that open a fight. Everywhere in this file and in its
// output — event.time, row.time, target.rowTime, buffApplication.applyTime — a missing
// time is `null`, and null means UNKNOWN. It is never 0, and 0 is never a valid stand-in.
// Consumers must therefore:
//   1. keep null as null (no `?? 0`, `|| 0`, `Number(x)` or `+x` on these fields);
//   2. exclude null-applyTime records from any duration, interval or gap computation
//      instead of letting them through as an unknown-but-numbered cast;
//   3. never derive a duration from `applyTime` and `expiryRaw` together: `expiryRaw` is
//      the absolute buffDuration from the report, `applyTime` is the row's time, and the
//      two are deliberately kept as separate fields — summing or subtracting them is
//      outside this contract.
// The hazard is live: scripts/skillmodel.mjs:147 and :149 do `a.time ?? 0` and then
// `until: (a.time ?? 0) + Number(buffDuration)`, so an unknown apply time silently becomes
// a buff that expires at the raw timestamp — i.e. "expiry − 0", a giant duration spanning
// the whole fight. Item 31 must not inherit that; filter on applyTime != null first.
// The count of null applyTime records is disclosed, not dropped:
// corpusSummary.buffApplicationsNoApplyTime (3,065 of 50,809 in the 147-report corpus).
// ──────────────────────────────────────────────────────────────────────────────
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'

// ── Grouping ────────────────────────────────────────────────────────────────

// P11 (opening registration) never merges with P1–P3. When P11 shares an id
// with P4, the P4 part is a separate DoT event; the P11 part is a registration.
// We split these so reused ids do not produce false casts.
//
// Grouping key: (report id, action id, casterIndex:skillId, P1 anchor).
// Report id is implicit (each report processed independently).
// P1 anchor: when a group has multiple P1 rows (same id/skill/caster), each P1
// starts a separate event and subsequent rows attach by order proximity.
// This prevents cross-time merging of same-key casts. In the 147-report corpus,
// zero (id,skill,caster) groups have >1 P1 row, so this split is defensive only.
export function groupActions(actions) {
  const byId = new Map()
  for (const a of actions) {
    if (!byId.has(a.id)) byId.set(a.id, [])
    byId.get(a.id).push(a)
  }

  const events = []
  for (const [id, rows] of byId) {
    const nonP11 = rows.filter(r => r.phase !== 11)
    const p11Rows = rows.filter(r => r.phase === 11)

    if (nonP11.length > 0) {
      const subGroups = splitByCastIdentity(nonP11)
      for (const sg of subGroups) {
        for (const anchored of splitByP1Anchor(sg)) {
          events.push(buildEvent(id, anchored))
        }
      }
    }
    if (p11Rows.length > 0) {
      const subGroups = splitByCastIdentity(p11Rows)
      for (const sg of subGroups) {
        events.push(buildEvent(id, sg))
      }
    }
  }

  events.sort((a, b) => a.firstOrder - b.firstOrder)
  return events
}

// Split rows that share an id but have different (skillId, casterIndex) into
// separate groups. Rows without skillId or casterIndex are attached to the
// nearest group by order proximity, or form their own group.
function splitByCastIdentity(rows) {
  const identityMap = new Map()
  const orphans = []

  for (const r of rows) {
    if (r.skillId == null && r.casterIndex == null) {
      orphans.push(r)
      continue
    }
    const key = r.casterIndex + ':' + r.skillId
    if (!identityMap.has(key)) identityMap.set(key, [])
    identityMap.get(key).push(r)
  }

  if (identityMap.size <= 1 && orphans.length === 0) {
    return [rows]
  }

  if (identityMap.size === 0) {
    return [orphans]
  }

  const groups = [...identityMap.values()]
  for (const orphan of orphans) {
    let bestGroup = groups[0]
    let bestDist = Infinity
    for (const g of groups) {
      for (const r of g) {
        const dist = Math.abs(r.order - orphan.order)
        if (dist < bestDist) {
          bestDist = dist
          bestGroup = g
        }
      }
    }
    bestGroup.push(orphan)
  }

  return groups
}

// Split a same-identity group by P1 anchor rows. Each P1 row starts a new
// sub-event; non-P1 rows attach to the nearest P1 by order. If there are
// zero or one P1 rows, the group is returned unchanged.
function splitByP1Anchor(rows) {
  const p1Rows = rows.filter(r => r.phase === 1)
  if (p1Rows.length <= 1) return [rows]

  const nonP1 = rows.filter(r => r.phase !== 1)
  const subGroups = p1Rows.map(p1 => [p1])

  for (const r of nonP1) {
    let bestGroup = subGroups[0]
    let bestDist = Infinity
    for (const sg of subGroups) {
      const anchor = sg[0]
      const dist = Math.abs(anchor.order - r.order)
      if (dist < bestDist) {
        bestDist = dist
        bestGroup = sg
      }
    }
    bestGroup.push(r)
  }

  return subGroups
}

function buildEvent(id, rows) {
  const phases = new Set(rows.map(r => r.phase))
  let skillId = null, casterIndex = null
  let firstOrder = Infinity, earliestTime = null

  for (const r of rows) {
    if (r.skillId != null && skillId == null) skillId = r.skillId
    if (r.casterIndex != null && casterIndex == null) casterIndex = r.casterIndex
    if (r.order < firstOrder) firstOrder = r.order
    if (r.time != null && (earliestTime == null || r.time < earliestTime)) {
      earliestTime = r.time
    }
  }

  const allTargets = []
  const attackBackTargets = []
  const normalTargets = []
  const p3Targets = []
  const p7Targets = []

  for (const r of rows) {
    for (const t of (r.targets || [])) {
      const entry = { ...t, phase: r.phase, actionId: id, order: r.order, rowTime: r.time ?? null }
      allTargets.push(entry)
      if (r.phase === 2 && t.attackBack) {
        attackBackTargets.push(entry)
      } else if (r.phase === 3) {
        p3Targets.push(entry)
      } else if (r.phase === 7) {
        p7Targets.push(entry)
      } else {
        normalTargets.push(entry)
      }
    }
  }

  const isCounter = attackBackTargets.length > 0
  const isP3Only = phases.has(3) && !phases.has(1) && !phases.has(2)
  const isP7Only = phases.has(7) && !phases.has(1) && !phases.has(2) && !phases.has(3)
  const isP11Only = phases.has(11) && phases.size === 1

  let category
  if (isCounter) {
    category = 'counter'
  } else if (isP11Only) {
    category = 'registration'
  } else if (isP7Only) {
    category = 'p7'
  } else if (isP3Only) {
    category = 'p3'
  } else if (skillId != null) {
    category = 'normal'
  } else {
    category = 'unknown'
  }

  return {
    id,
    skillId,
    casterIndex,
    // earliestTime stays null when no row carries a time: unknown, not 0.
    time: earliestTime,
    firstOrder,
    phases: [...phases].sort((a, b) => a - b),
    category,
    rows: rows.map(r => ({
      order: r.order,
      time: r.time ?? null,
      phase: r.phase,
      skillId: r.skillId ?? null,
      casterIndex: r.casterIndex ?? null,
      effectId: r.effectId ?? null,
      actionParamType: r.actionParamType ?? null,
      bulletIndex: r.bulletIndex ?? null,
      casterState: r.casterState ?? null,
      targetCount: (r.targets || []).length
    })),
    targets: {
      all: allTargets,
      counter: attackBackTargets,
      normal: normalTargets,
      p3: p3Targets,
      p7: p7Targets
    },
    targetCounts: {
      total: allTargets.length,
      counter: attackBackTargets.length,
      normal: normalTargets.length,
      p3: p3Targets.length,
      p7: p7Targets.length
    }
  }
}

// ── Per-report processing ───────────────────────────────────────────────────

export function processReport(report) {
  const events = groupActions(report.actions || [])

  const summary = {
    normal: { events: 0, targets: 0 },
    counter: { events: 0, targets: 0 },
    p3: { events: 0, targets: 0 },
    p7: { events: 0, targets: 0 },
    registration: { events: 0, targets: 0 },
    unknown: { events: 0, targets: 0 }
  }

  for (const ev of events) {
    summary[ev.category].events++
    summary.normal.targets += ev.targetCounts.normal
    summary.counter.targets += ev.targetCounts.counter
    summary.p3.targets += ev.targetCounts.p3
    summary.p7.targets += ev.targetCounts.p7
  }

  return {
    reportId: report.id,
    type: report.type ?? null,
    eventCount: events.length,
    summary,
    events
  }
}

// ── Corpus processing ───────────────────────────────────────────────────────

export function processCorpus(decodedDir) {
  const files = readdirSync(decodedDir).filter(f => f.endsWith('.json')).sort()
  const results = []
  let decoded = 0, failed = 0

  const corpusSummary = {
    reports: 0,
    events: { normal: 0, counter: 0, p3: 0, p7: 0, registration: 0, unknown: 0 },
    targets: { normal: 0, counter: 0, p3: 0, p7: 0 },
    counterTargetsBySkill: new Map(),
    ambiguousEvents: 0,
    ambiguousLines: 0,
    buffApplicationsTotal: 0,
    buffApplicationsNoApplyTime: 0
  }

  for (const file of files) {
    let report
    try {
      report = JSON.parse(readFileSync(join(decodedDir, file), 'utf8'))
    } catch (e) {
      failed++
      continue
    }
    decoded++
    const result = processReport(report)
    results.push(result)
    corpusSummary.reports++

    for (const ev of result.events) {
      corpusSummary.events[ev.category]++
      if (ev.category === 'counter') {
        const skillKey = ev.skillId ?? null
        corpusSummary.counterTargetsBySkill.set(
          skillKey,
          (corpusSummary.counterTargetsBySkill.get(skillKey) || 0) + ev.targetCounts.counter
        )
      }
      corpusSummary.targets.normal += ev.targetCounts.normal
      corpusSummary.targets.counter += ev.targetCounts.counter
      corpusSummary.targets.p3 += ev.targetCounts.p3
      corpusSummary.targets.p7 += ev.targetCounts.p7

      if (ev.category === 'unknown') {
        corpusSummary.ambiguousEvents++
        corpusSummary.ambiguousLines += ev.rows.length
      }
    }
  }

  corpusSummary.counterTargetTotal = corpusSummary.targets.counter
  corpusSummary.counterTargetsBySkill = [...corpusSummary.counterTargetsBySkill]
    .sort((a, b) => b[1] - a[1])
    .map(([skillId, count]) => ({ skillId, count }))

  // Count buff applications and null applyTime across normal samples.
  const normalSamples = exportNormalSamples(results)
  for (const s of normalSamples) {
    for (const ba of s.buffApplications || []) {
      corpusSummary.buffApplicationsTotal++
      if (ba.applyTime == null) corpusSummary.buffApplicationsNoApplyTime++
    }
  }

  return { results, corpusSummary, decoded, failed }
}

// ── Export for item 31 ──────────────────────────────────────────────────────

// Normal samples: all events classified as 'normal' (excludes P11-only registrations)
// with their cast data, ready for fit correction (item 31).
// Each buff record carries applyTime (the row's time) and expiryRaw (buffDuration)
// as separate fields — never summed, never treated as duration.
// P7 removal rows (remove=true) are excluded from buff applications.
// applyTime may be null when the source action lacks a time field; the count of
// such records is reported in corpusSummary.buffApplicationsNoApplyTime.
// NULL IS UNKNOWN, NOT ZERO: a consumer that writes `applyTime ?? 0` turns an unknown
// apply time into "cast at t=0" and any duration built from it into a nonsense window
// (see the time convention at the top of this file). Keep null, filter it out of
// duration/interval math, and report it as missing data.
export function exportNormalSamples(results) {
  const samples = []
  for (const r of results) {
    for (const ev of r.events) {
      if (ev.category !== 'normal') continue
      samples.push({
        reportId: r.reportId,
        eventId: ev.id,
        skillId: ev.skillId,
        casterIndex: ev.casterIndex,
        time: ev.time,
        phases: ev.phases,
        targetCount: ev.targetCounts.normal,
        targets: ev.targets.normal.map(t => ({
          index: t.index,
          damage: t.damage ?? 0,
          crit: t.crit ?? 0,
          shieldChange: t.shieldChange ?? 0,
          shieldTotal: t.shieldTotal ?? 0
        })),
        buffApplications: extractBuffApplications(ev)
      })
    }
  }
  return samples
}

// Extract buff applications from an event's P3 targets.
// Each entry: { targetIndex, buffId, applyTime, expiryRaw, effects }
// applyTime = the action row's time field (when the buff was applied); null = unknown
//   apply time, never 0 — a consumer must not backfill it or subtract it from expiryRaw.
// expiryRaw = the buffDuration string from the report (absolute expiry timestamp).
// These two values are kept separate — never summed, never converted to duration.
// P7 removal rows (remove=true) are excluded.
function extractBuffApplications(ev) {
  const apps = []
  for (const t of ev.targets.p3) {
    if (!t.buffChanges) continue
    for (const b of t.buffChanges) {
      if (b.remove) continue
      apps.push({
        targetIndex: t.index,
        buffId: b.buffId,
        applyTime: t.rowTime ?? null,
        expiryRaw: b.buffDuration ?? null,
        effects: (b.effectChanges || []).map(ch => ({
          effectId: ch.effectId ?? ch.id,
          value: ch.value ?? ch.val ?? 0
        }))
      })
    }
  }
  return apps
}

// Ambiguity list: all unknown events with their reason classification.
export function exportAmbiguityList(results) {
  const items = []
  for (const r of results) {
    for (const ev of r.events) {
      if (ev.category !== 'unknown') continue
      const reason = classifyAmbiguity(ev)
      items.push({
        reportId: r.reportId,
        eventId: ev.id,
        phases: ev.phases,
        reason,
        rowCount: ev.rows.length,
        rows: ev.rows
      })
    }
  }
  return items
}

function classifyAmbiguity(ev) {
  if (ev.skillId == null && ev.casterIndex == null) return 'no-skill-no-caster'
  if (ev.skillId == null) return 'no-skill'
  if (ev.casterIndex == null) return 'no-caster'
  if (ev.phases.length === 0) return 'no-phase'
  return 'other'
}

// ── CLI entry ───────────────────────────────────────────────────────────────

const isMain = process.argv[1] && (
  process.argv[1].endsWith('warlog-events.mjs') ||
  process.argv[1].endsWith('warlog-events')
)

if (isMain) {
  const decodedDir = process.argv[2]
  if (!decodedDir) {
    console.error('usage: node scripts/warlog-events.mjs <decoded-dir> [output-dir]')
    process.exit(1)
  }
  const outputDir = process.argv[3] || join(decodedDir, '..', 'out', 'events')
  mkdirSync(outputDir, { recursive: true })

  const { results, corpusSummary, decoded, failed } = processCorpus(decodedDir)

  for (const r of results) {
    writeFileSync(
      join(outputDir, r.reportId + '.json'),
      JSON.stringify(r)
    )
  }

  const normalSamples = exportNormalSamples(results)
  writeFileSync(join(outputDir, '_normal-samples.json'), JSON.stringify(normalSamples))

  const ambiguityList = exportAmbiguityList(results)
  writeFileSync(join(outputDir, '_ambiguity-list.json'), JSON.stringify(ambiguityList))

  const totalEvents = results.reduce((n, r) => n + r.eventCount, 0)
  const summary = {
    decoded,
    failed,
    reports: corpusSummary.reports,
    totalEvents,
    events: corpusSummary.events,
    targets: corpusSummary.targets,
    counterTargetTotal: corpusSummary.counterTargetTotal,
    counterTargetsBySkill: corpusSummary.counterTargetsBySkill,
    ambiguousEventCount: corpusSummary.ambiguousEvents,
    ambiguousLineCount: corpusSummary.ambiguousLines,
    buffApplicationsTotal: corpusSummary.buffApplicationsTotal,
    buffApplicationsNoApplyTime: corpusSummary.buffApplicationsNoApplyTime,
    normalSampleCount: normalSamples.length
  }
  writeFileSync(join(outputDir, '_summary.json'), JSON.stringify(summary, null, 2))

  console.log('decoded:', decoded, 'failed:', failed)
  console.log('reports:', corpusSummary.reports)
  console.log('events:', JSON.stringify(corpusSummary.events))
  console.log('targets:', JSON.stringify(corpusSummary.targets))
  console.log('counter targets:', corpusSummary.counterTargetTotal)
  console.log('ambiguous:', corpusSummary.ambiguousEvents, 'events /', corpusSummary.ambiguousLines, 'lines')
  console.log('buff applications:', corpusSummary.buffApplicationsTotal,
    '(no applyTime:', corpusSummary.buffApplicationsNoApplyTime + ')')
  console.log('normal samples:', normalSamples.length)
  console.log('wrote', outputDir)
}
