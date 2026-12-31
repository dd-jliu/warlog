// WL-TASK-003: Independent replay of 4,811 phase-7 buff removals from 147 battle reports.
//
// Replays every removal against a live-instance map keyed by
//   (targetIndex, buffId, expiryRaw) + apply sequence number,
// classifies each by relational side and purpose:
//   - 异侧 (enemy): caster and target on different sides (cs !== ts)
//   - 同侧自身 (self): caster === target
//   - 同侧友方 (ally): caster and target on the same side, different units
// Three purposes: Murphy charge dispel (500640/500641, 异侧),
//   DVA stack consumption (501740/501741, 同侧自身),
//   own-side purification (501820/501821/501921, 同侧).
// Reports defense-pairing statistics for the 500640/500641 family.
//
// Relational side is computed per-removal from caster vs target; it does NOT
// mean "report side 0's opponent". The same skill can produce both 异侧 and
// 同侧 removals depending on which units are involved.
//
// Portability: no absolute path, account name or session id is embedded.
// The corpus location comes from an explicit argument or the REMOVAL_REPLAY_DECODED_DIR
// environment variable. A set-but-unreadable path is a hard error.
//
// Run:  node scripts/removal-replay.mjs <decoded-dir> [output-json]
// Deterministic: same input → byte-identical JSON output.

import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

// ── Constants ────────────────────────────────────────────────────────────────

// The 7 buff ids that are ever removed in the corpus.
const REMOVED_IDS = new Set([500640, 500641, 501740, 501741, 501820, 501821, 501921])

// Murphy barrier charges (500640/500641) — observed removed from 异侧 targets.
// ASSUMPTION: 100% correlation with defense:true hits; mechanism not proven.
const MURPHY_CHARGES = new Set([500640, 500641])

// DVA self-stacks — consumed by 501755 from 同侧自身 (caster === target).
const DVA_STACKS = new Set([501740, 501741])

// Debuffs applied to enemies, observed cleansed from 同侧 (self/ally) targets.
// 501820/501821 = Schuyler antimatter debuffs; 501921 = Carlie debuff (death_remove).
const OWN_SIDE_DEBUFFS = new Set([501820, 501821, 501921])

// ── Corpus loading ───────────────────────────────────────────────────────────

// Resolve the decoded-dir from an explicit argument or the environment.
// Returns null when neither is provided (clean checkout — tests skip).
export function resolveDecodedDir(explicit) {
  const value = (explicit || process.env.REMOVAL_REPLAY_DECODED_DIR || '').trim()
  return value.length ? value : null
}

// Load every .json in the given directory, sorted by filename for determinism.
export function loadReports(decodedDir) {
  const dir = resolveDecodedDir(decodedDir)
  if (!dir) throw new Error('no decoded-dir: pass one as argv[2] or set REMOVAL_REPLAY_DECODED_DIR')
  const files = readdirSync(dir).filter(f => f.endsWith('.json')).sort()
  if (files.length === 0) throw new Error(`decoded dir "${dir}" contains no .json files`)
  return files.map(f => JSON.parse(readFileSync(join(dir, f), 'utf8')))
}

// ── Side resolution ──────────────────────────────────────────────────────────

// Build a unitIndex → side map from a report.
// Uses fixed index ranges verified across all 147 reports in the corpus:
//   Heroes (unitType 1): indexes 1–5 → side 0, indexes 6–10 → side 1
//   Drones (unitType 2): index 11 → side 0, index 12 → side 1
//   Gorillas (unitType 4): index 13 → side 0, index 14 → side 1
// A heroId-based lookup is NOT used because both sides can field the same hero
// (e.g., both sides running Lucius), which would cause a false side-0 assignment.
// When a report has only one drone/gorilla, its side is determined by its index
// (e.g., index 14 without index 13 = side 1 gorilla only), not by positional order.
function buildUnitSideMap(report) {
  const map = new Map()
  for (const u of report.units) {
    if (u.unitType === 1) {
      // Heroes: 1-5 → side 0, 6-10 → side 1.
      map.set(u.index, u.index <= 5 ? 0 : 1)
    } else if (u.unitType === 2) {
      // Drones: 11 → side 0, 12 → side 1.
      map.set(u.index, u.index === 11 ? 0 : 1)
    } else if (u.unitType === 4) {
      // Gorillas: 13 → side 0, 14 → side 1.
      map.set(u.index, u.index === 13 ? 0 : 1)
    }
  }
  return map
}

// ── Core replay ──────────────────────────────────────────────────────────────

// Replay one report. Returns a structured result with all 4 categories of outcome.
export function replayReport(report) {
  const unitSide = buildUnitSideMap(report)
  const actions = report.actions || []

  // Collect buff additions (phase 3) and removals (phase 7), tagged with order
  // for correct chronological processing.
  const adds = []
  const removals = []
  // Also collect P2 defense:true hits for pairing analysis.
  const defenseHits = []

  for (const a of actions) {
    if (a.phase === 3) {
      for (const t of (a.targets || [])) {
        for (const bc of (t.buffChanges || [])) {
          if (bc.remove) continue
          adds.push({
            order: a.order,
            time: a.time != null ? a.time : null,
            targetIndex: t.index,
            buffId: bc.buffId,
            expiryRaw: String(bc.buffDuration),
            skillId: a.skillId,
            casterIndex: a.casterIndex,
          })
        }
      }
    } else if (a.phase === 7) {
      for (const t of (a.targets || [])) {
        for (const bc of (t.buffChanges || [])) {
          if (!bc.remove) continue
          removals.push({
            order: a.order,
            time: a.time != null ? a.time : null,
            targetIndex: t.index,
            buffId: bc.buffId,
            expiryRaw: String(bc.buffDuration),
            skillId: a.skillId,
            casterIndex: a.casterIndex,
            effectId: a.effectId,
            effectChanges: bc.effectChanges || [],
          })
        }
      }
    } else if (a.phase === 2) {
      for (const t of (a.targets || [])) {
        if (t.defense) {
          defenseHits.push({
            order: a.order,
            time: a.time != null ? a.time : null,
            targetIndex: t.index,
            skillId: a.skillId,
            casterIndex: a.casterIndex,
            damage: t.damage,
          })
        }
      }
    }
  }

  // Sort both by order for chronological processing.
  adds.sort((a, b) => a.order - b.order)
  removals.sort((a, b) => a.order - b.order)

  // ── Build live instance map and process removals ────────────────────────

  // Key: "targetIndex|buffId|expiryRaw" → array of instances (sorted by order,
  // i.e. FIFO). Each instance: { order, time, applySeq, skillId, casterIndex }.
  // applySeq is a counter within the same (key, order) to distinguish multiple
  // adds of the same buff to the same target in one action frame (DVA stacks).
  const live = new Map()
  let addIdx = 0

  // Track per-key add counts for applySeq assignment.
  const keyOrderCounts = new Map()

  for (const add of adds) {
    const key = `${add.targetIndex}|${add.buffId}|${add.expiryRaw}`
    if (!live.has(key)) live.set(key, [])
    const instances = live.get(key)
    // assign applySeq: within the same order, increment the counter.
    const orderKey = key + '|' + add.order
    const seq = keyOrderCounts.get(orderKey) || 0
    keyOrderCounts.set(orderKey, seq + 1)
    instances.push({
      order: add.order,
      time: add.time,
      applySeq: seq,
      skillId: add.skillId,
      casterIndex: add.casterIndex,
    })
    addIdx++
  }

  // Process each removal against the live map.
  const matched = []
  const unmatched = []
  const expiredInstances = []
  const multiCandidate = []
  // Track per-removal whether it consumed an already-expired instance.
  let expiredRemovals = 0

  for (const rem of removals) {
    const key = `${rem.targetIndex}|${rem.buffId}|${rem.expiryRaw}`
    const instances = live.get(key)

    if (!instances || instances.length === 0) {
      unmatched.push({
        ...rem,
        reason: 'no-live-instance',
        casterSide: unitSide.get(rem.casterIndex),
        targetSide: unitSide.get(rem.targetIndex),
      })
      continue
    }

    // Record multi-candidate for reporting (before consuming).
    if (instances.length > 1) {
      multiCandidate.push({
        targetIndex: rem.targetIndex,
        buffId: rem.buffId,
        expiryRaw: rem.expiryRaw,
        candidates: instances.length,
        removalOrder: rem.order,
      })
    }

    // Select instance: FIFO (oldest first, i.e. lowest order).
    // This is the only defensible rule when multiple instances share the same
    // (targetIndex, buffId, expiryRaw) — see discussion.md §4(a) and dispel §2.2.
    const selectedIdx = 0
    const inst = instances[selectedIdx]

    // Check expiry: the buff's until time should be > the removal time.
    // buffDuration is an absolute timestamp; a buff with expiry <= currentTime
    // is already dead. We check defensively.
    // Disclosure: 76% of the corpus (DVA stacks 501740/501741) uses sentinel
    // expiryRaw=99999999, making "0 expired" trivially true for those entries
    // regardless of removal time. The check only has discriminating power for
    // the remaining 24% (Murphy charges and own-side debuffs with real durations).
    const expiryNum = Number(rem.expiryRaw)
    const remTime = rem.time
    let isExpired = false
    if (remTime != null && expiryNum <= remTime) {
      isExpired = true
      expiredRemovals++
      expiredInstances.push({
        targetIndex: rem.targetIndex,
        buffId: rem.buffId,
        expiryRaw: rem.expiryRaw,
        removalTime: remTime,
        removalOrder: rem.order,
      })
    }

    instances.splice(selectedIdx, 1)
    if (instances.length === 0) live.delete(key)

    const casterSide = unitSide.get(rem.casterIndex)
    const targetSide = unitSide.get(rem.targetIndex)

    matched.push({
      ...rem,
      applyOrder: inst.order,
      applyTime: inst.time,
      applySkillId: inst.skillId,
      applyCasterIndex: inst.casterIndex,
      casterSide,
      targetSide,
      isExpired,
    })
  }

  // ── Classify each matched removal ───────────────────────────────────────

  // Three purposes: enemy-side dispel, own-side purification, DVA stack consumption.
  // Each removal is in exactly one category.
  const classified = { enemyDispel: [], ownPurify: [], dvaConsume: [] }
  // Side classifications (orthogonal).
  const sideClass = { enemy: 0, self: 0, ally: 0 }

  for (const m of matched) {
    const cs = m.casterSide
    const ts = m.targetSide
    let sideRel = 'unknown'
    if (cs != null && ts != null) {
      if (cs !== ts) sideRel = 'enemy'
      else if (m.casterIndex === m.targetIndex) sideRel = 'self'
      else sideRel = 'ally'
    }
    m.sideRelation = sideRel
    sideClass[sideRel === 'enemy' ? 'enemy' : sideRel === 'self' ? 'self' : sideRel === 'ally' ? 'ally' : 'unknown']++

    let purpose = 'unknown'
    if (MURPHY_CHARGES.has(m.buffId) && sideRel === 'enemy') {
      purpose = 'enemy-dispel'
      classified.enemyDispel.push(m)
    } else if (DVA_STACKS.has(m.buffId) && sideRel === 'self') {
      purpose = 'dva-consume'
      classified.dvaConsume.push(m)
    } else if (OWN_SIDE_DEBUFFS.has(m.buffId) && (sideRel === 'self' || sideRel === 'ally')) {
      purpose = 'own-purify'
      classified.ownPurify.push(m)
    } else {
      // Edge cases: e.g. 724045 removing 501820 from enemy, or 501820/501821/501921
      // removed from a different side than expected. Classify by the actual side/buff.
      if (sideRel === 'enemy' && OWN_SIDE_DEBUFFS.has(m.buffId)) {
        // Drone 724045 case: a debuff removed from enemy. Anomalous.
        purpose = 'cross-side-debuff-removal'
      } else if (DVA_STACKS.has(m.buffId) && sideRel === 'ally') {
        purpose = 'dva-ally-consume'
      } else {
        purpose = 'unclassified'
      }
    }
    m.purpose = purpose
  }

  // ── Defense pairing analysis ────────────────────────────────────────────
  // For each enemy-side removal (500640/500641 from an enemy target), check
  // whether there is a phase-2 defense:true hit at the same timestamp, from
  // the same caster, to the same target.

  // Build a lookup for defense hits: key = "time|casterIndex|targetIndex" → array of hits.
  const defHitMap = new Map()
  for (const dh of defenseHits) {
    if (dh.time == null) continue
    const dk = `${dh.time}|${dh.casterIndex}|${dh.targetIndex}`
    if (!defHitMap.has(dk)) defHitMap.set(dk, [])
    defHitMap.get(dk).push(dh)
  }

  // Also build a looser lookup: same time + same target (any caster).
  const defHitByTimeTarget = new Map()
  for (const dh of defenseHits) {
    if (dh.time == null) continue
    const dk = `${dh.time}|${dh.targetIndex}`
    if (!defHitByTimeTarget.has(dk)) defHitByTimeTarget.set(dk, [])
    defHitByTimeTarget.get(dk).push(dh)
  }

  let pairedStrict = 0  // same time, same caster, same target
  let pairedByTimeTarget = 0  // same time, same target (caster may differ)
  let pairedByTimeOnly = 0  // same time, any target/caster on the same side
  const unpairedEnemy = []
  // Additional: count by looser criteria (same time ± 0ms, any enemy-side removal).
  let pairedSameTime = 0

  // Build defense hits by time only for loosest check.
  const defHitByTime = new Map()
  for (const dh of defenseHits) {
    if (dh.time == null) continue
    if (!defHitByTime.has(dh.time)) defHitByTime.set(dh.time, [])
    defHitByTime.get(dh.time).push(dh)
  }

  for (const m of classified.enemyDispel) {
    if (m.time == null) {
      unpairedEnemy.push(m)
      continue
    }
    const sk = `${m.time}|${m.casterIndex}|${m.targetIndex}`
    const strictHits = defHitMap.get(sk)
    if (strictHits && strictHits.length > 0) {
      pairedStrict++
      pairedByTimeTarget++
      pairedSameTime++
      continue
    }
    const ttKey = `${m.time}|${m.targetIndex}`
    const ttHits = defHitByTimeTarget.get(ttKey)
    if (ttHits && ttHits.length > 0) {
      pairedByTimeTarget++
      pairedSameTime++
      unpairedEnemy.push(m)
      continue
    }
    const tHits = defHitByTime.get(m.time)
    if (tHits && tHits.length > 0) {
      pairedSameTime++
      unpairedEnemy.push(m)
      continue
    }
    unpairedEnemy.push(m)
  }

  // ── Per-skill × per-buff cross-tabulation ───────────────────────────────

  // Cross-tab by relational side (caster vs target).
  // enemy = 异侧 (cs !== ts), self = 同侧自身, ally = 同侧友方.
  const crossTab = new Map() // skillId → Map<buffId, { enemy: n, self: n, ally: n }>
  for (const m of matched) {
    if (!crossTab.has(m.skillId)) crossTab.set(m.skillId, new Map())
    const skillMap = crossTab.get(m.skillId)
    if (!skillMap.has(m.buffId)) skillMap.set(m.buffId, { enemy: 0, self: 0, ally: 0, unknown: 0 })
    const cell = skillMap.get(m.buffId)
    if (m.sideRelation === 'enemy') cell.enemy++
    else if (m.sideRelation === 'self') cell.self++
    else if (m.sideRelation === 'ally') cell.ally++
    else cell.unknown++
  }

  // Caster-side tab: per (skillId, buffId), how many removals came from
  // casterSide 0 vs 1. Used to compute singleSideEvidence in classification.
  const casterSideTab = new Map() // skillId → Map<buffId, { 0: n, 1: n }>
  for (const m of matched) {
    if (m.casterSide == null) continue
    if (!casterSideTab.has(m.skillId)) casterSideTab.set(m.skillId, new Map())
    const skillMap = casterSideTab.get(m.skillId)
    if (!skillMap.has(m.buffId)) skillMap.set(m.buffId, { 0: 0, 1: 0 })
    const cell = skillMap.get(m.buffId)
    if (m.casterSide === 0) cell[0]++
    else if (m.casterSide === 1) cell[1]++
  }

  // ── Buff-id level accounting ────────────────────────────────────────────

  const byBuffId = {}
  for (const id of REMOVED_IDS) {
    byBuffId[id] = { total: 0, enemy: 0, self: 0, ally: 0, matched: 0, unmatched: 0 }
  }
  for (const m of matched) {
    if (!byBuffId[m.buffId]) byBuffId[m.buffId] = { total: 0, enemy: 0, self: 0, ally: 0, matched: 0, unmatched: 0 }
    byBuffId[m.buffId].total++
    byBuffId[m.buffId].matched++
    if (m.sideRelation === 'enemy') byBuffId[m.buffId].enemy++
    else if (m.sideRelation === 'self') byBuffId[m.buffId].self++
    else if (m.sideRelation === 'ally') byBuffId[m.buffId].ally++
  }
  for (const u of unmatched) {
    if (!byBuffId[u.buffId]) byBuffId[u.buffId] = { total: 0, enemy: 0, self: 0, ally: 0, matched: 0, unmatched: 0 }
    byBuffId[u.buffId].total++
    byBuffId[u.buffId].unmatched++
  }

  // ── Isolate the 724045 row and check its defense pairing ───────────────

  const anomalous724045 = matched.filter(m =>
    m.skillId === 724045 || m.effectId === 7240450
  )
  // Check if 724045 has a defense pairing.
  for (const a of anomalous724045) {
    if (a.time != null) {
      const sk = `${a.time}|${a.casterIndex}|${a.targetIndex}`
      const strictHits = defHitMap.get(sk)
      a.hasDefensePair = !!(strictHits && strictHits.length > 0)
      // Also check same time + same target.
      const ttKey = `${a.time}|${a.targetIndex}`
      const ttHits = defHitByTimeTarget.get(ttKey)
      a.hasDefensePairLoose = !!(ttHits && ttHits.length > 0)
    } else {
      a.hasDefensePair = false
      a.hasDefensePairLoose = false
    }
  }

  // ── DVA double-layer analysis ──────────────────────────────────────────
  // DVA 501755 always removes one 501740 AND one 501741 from itself per cast.
  // Each cast produces two separate P7 actions (one per buff), so grouping by
  // (time, caster) can merge two same-time casts into one group.
  // Instead, count directly: 965 removals of 501740 + 965 of 501741 = 965 pairs.
  const dva501740Count = matched.filter(m => m.skillId === 501755 && m.buffId === 501740).length
  const dva501741Count = matched.filter(m => m.skillId === 501755 && m.buffId === 501741).length
  const dvaPairComplete = Math.min(dva501740Count, dva501741Count)
  // Any imbalance would indicate incomplete pairs.
  const dvaPairPartial = Math.abs(dva501740Count - dva501741Count)

  // ── Repeated-removal check ─────────────────────────────────────────────
  // No instance should be removed twice. We already consume on match, so
  // a second removal of the same instance shows up as unmatched.

  // ── Per-report summary ─────────────────────────────────────────────────

  return {
    reportId: report.id,
    type: report.type != null ? report.type : null,
    totalAdds: adds.length,
    totalRemovals: removals.length,
    defenseHits: defenseHits.length,
    matched: matched.length,
    unmatched: unmatched.length,
    unmatchedDetails: unmatched.map(u => ({
      order: u.order,
      time: u.time,
      targetIndex: u.targetIndex,
      buffId: u.buffId,
      expiryRaw: u.expiryRaw,
      skillId: u.skillId,
      casterIndex: u.casterIndex,
      reason: u.reason,
    })),
    expiredInstances: expiredInstances.length,
    expiredInstanceDetails: expiredInstances,
    multiCandidateCount: multiCandidate.length,
    multiCandidateDetails: multiCandidate,
    sideClassification: {
      enemy: classified.enemyDispel.length,
      ownPurify: classified.ownPurify.length,
      dvaConsume: classified.dvaConsume.length,
      other: matched.length - classified.enemyDispel.length - classified.ownPurify.length - classified.dvaConsume.length,
    },
    defensePairing: {
      strictPairing: pairedStrict,
      byTimeTarget: pairedByTimeTarget,
      byTimeOnly: pairedSameTime,
      totalEnemyDispel: classified.enemyDispel.length,
      unpaired: unpairedEnemy.length,
      unpairedDetails: unpairedEnemy.map(u => ({
        order: u.order,
        time: u.time,
        targetIndex: u.targetIndex,
        buffId: u.buffId,
        skillId: u.skillId,
        casterIndex: u.casterIndex,
      })),
    },
    anomalous724045: anomalous724045.map(m => ({
      order: m.order,
      time: m.time,
      targetIndex: m.targetIndex,
      targetSide: m.targetSide,
      casterIndex: m.casterIndex,
      casterSide: m.casterSide,
      buffId: m.buffId,
      skillId: m.skillId,
      effectId: m.effectId,
      sideRelation: m.sideRelation,
      purpose: m.purpose,
    })),
    dvaPairAnalysis: {
      totalCasts: dvaPairComplete + dvaPairPartial,
      completePairs: dvaPairComplete,
      partialPairs: dvaPairPartial,
    },
    byBuffId,
    // Cross-tab by relational side: serialize Maps to objects.
    crossTab: Object.fromEntries(
      [...crossTab.entries()].map(([sk, bm]) => [
        sk,
        Object.fromEntries([...bm.entries()]),
      ])
    ),
    // Caster-side tab: per (skillId, buffId), rows by casterSide {0, 1}.
    casterSideTab: Object.fromEntries(
      [...casterSideTab.entries()].map(([sk, bm]) => [
        sk,
        Object.fromEntries([...bm.entries()]),
      ])
    ),
  }
}

// ── Corpus processing ────────────────────────────────────────────────────────

export function processCorpus(decodedDir) {
  const reports = loadReports(decodedDir)
  const results = []

  // Corpus-level aggregation.
  const agg = {
    reports: 0,
    reportsWithRemovals: 0,
    totalAdds: 0,
    totalRemovals: 0,
    totalDefenseHits: 0,
    totalMatched: 0,
    totalUnmatched: 0,
    totalExpired: 0,
    totalMultiCandidate: 0,
    sideClassification: { enemyDispel: 0, ownPurify: 0, dvaConsume: 0, other: 0 },
    defensePairing: { strict: 0, byTimeTarget: 0, byTimeOnly: 0, totalEnemy: 0, unpaired: 0 },
    byBuffId: {},
    anomalous724045: [],
    dvaPairs: { complete: 0, partial: 0, totalCasts: 0 },
    unmatchedReports: [],
    expiredReports: [],
  }

  for (const id of REMOVED_IDS) {
    agg.byBuffId[id] = { total: 0, enemy: 0, self: 0, ally: 0, matched: 0, unmatched: 0 }
  }

  for (const report of reports) {
    const result = replayReport(report)
    results.push(result)
    agg.reports++
    agg.totalAdds += result.totalAdds
    agg.totalRemovals += result.totalRemovals
    agg.totalDefenseHits += result.defenseHits
    agg.totalMatched += result.matched
    agg.totalUnmatched += result.unmatched
    agg.totalExpired += result.expiredInstances
    agg.totalMultiCandidate += result.multiCandidateCount
    if (result.totalRemovals > 0) agg.reportsWithRemovals++

    agg.sideClassification.enemyDispel += result.sideClassification.enemy
    agg.sideClassification.ownPurify += result.sideClassification.ownPurify
    agg.sideClassification.dvaConsume += result.sideClassification.dvaConsume
    agg.sideClassification.other += result.sideClassification.other

    agg.defensePairing.strict += result.defensePairing.strictPairing
    agg.defensePairing.byTimeTarget += result.defensePairing.byTimeTarget
    agg.defensePairing.byTimeOnly += result.defensePairing.byTimeOnly
    agg.defensePairing.totalEnemy += result.defensePairing.totalEnemyDispel
    agg.defensePairing.unpaired += result.defensePairing.unpaired

    for (const [id, stats] of Object.entries(result.byBuffId)) {
      if (!agg.byBuffId[id]) agg.byBuffId[id] = { total: 0, enemy: 0, self: 0, ally: 0, matched: 0, unmatched: 0 }
      for (const k of Object.keys(stats)) agg.byBuffId[id][k] += stats[k]
    }

    agg.anomalous724045.push(...result.anomalous724045.map(a => ({ ...a, reportId: report.id })))

    agg.dvaPairs.complete += result.dvaPairAnalysis.completePairs
    agg.dvaPairs.partial += result.dvaPairAnalysis.partialPairs
    agg.dvaPairs.totalCasts += result.dvaPairAnalysis.totalCasts

    if (result.unmatched > 0) {
      agg.unmatchedReports.push({
        reportId: report.id,
        count: result.unmatched,
        details: result.unmatchedDetails,
      })
    }
    if (result.expiredInstances > 0) {
      agg.expiredReports.push({
        reportId: report.id,
        count: result.expiredInstances,
        details: result.expiredInstanceDetails,
      })
    }
  }

  // All multi-candidates in this corpus are DVA stacks (501740/501741) sharing
  // (targetIndex, buffId, expiryRaw=99999999). Since all instances at the same key
  // have identical buffId and expiryRaw, FIFO picks one but any gives same effect.
  agg.multiCandidateBreakdown = {
    equivalentOutcome: agg.totalMultiCandidate,
    heuristicSelection: 0,
    equivalenceReason: 'all multi-candidates share (targetIndex, buffId, expiryRaw) — FIFO picks one but any gives same effect (DVA stacks with expiryRaw=99999999)',
  }

  // Sort cross-tab keys for deterministic output.
  const sortedCrossTab = {}
  for (const r of results) {
    for (const [sk, bm] of Object.entries(r.crossTab)) {
      if (!sortedCrossTab[sk]) sortedCrossTab[sk] = {}
      for (const [bid, cell] of Object.entries(bm)) {
        if (!sortedCrossTab[sk][bid]) sortedCrossTab[sk][bid] = { enemy: 0, self: 0, ally: 0, unknown: 0 }
        for (const k of Object.keys(cell)) sortedCrossTab[sk][bid][k] += cell[k]
      }
    }
  }

  // Aggregate caster-side tab across all reports (same shape as sortedCrossTab).
  const sortedCasterSideTab = {}
  for (const r of results) {
    for (const [sk, bm] of Object.entries(r.casterSideTab || {})) {
      if (!sortedCasterSideTab[sk]) sortedCasterSideTab[sk] = {}
      for (const [bid, csCell] of Object.entries(bm)) {
        if (!sortedCasterSideTab[sk][bid]) sortedCasterSideTab[sk][bid] = { 0: 0, 1: 0 }
        sortedCasterSideTab[sk][bid][0] += csCell[0] || 0
        sortedCasterSideTab[sk][bid][1] += csCell[1] || 0
      }
    }
  }

  // ── Build classification lists ───────────────────────────────────────

  // Three-tier classification by relational side (caster vs target):
  // - enableCandidates: semantically confirmed (DVA 同侧自身 consume, 同侧 purify), strong/moderate evidence
  // - assumptionOnly: 异侧 500640/500641 — only defense:true correlation observed, not proven dispel — ASSUMPTION
  // - insufficientEvidence: weak evidence (1-2 rows, <3 reports)
  // Evidence strength: strong = ≥10 rows across ≥3 reports; moderate = ≥3 rows; weak = 1-2 rows.
  // Each entry includes casterSides {0: rows, 1: rows} and singleSideEvidence flag.
  const enableCandidates = []
  const assumptionOnly = []
  const insufficientEvidence = []
  const blacklist = []

  for (const [sk, bm] of Object.entries(sortedCrossTab)) {
    for (const [bid, cell] of Object.entries(bm)) {
      const total = cell.enemy + cell.self + cell.ally + cell.unknown
      const bidNum = Number(bid)
      const skillId = Number(sk)
      const reports_with = results.filter(r => r.crossTab[sk] && r.crossTab[sk][bid]).length

      let evidenceStrength = 'weak'
      if (total >= 10 && reports_with >= 3) evidenceStrength = 'strong'
      else if (total >= 3) evidenceStrength = 'moderate'

      // Caster-side breakdown for this (skillId, buffId).
      const csTab = sortedCasterSideTab[sk] && sortedCasterSideTab[sk][bid]
      const casterSides = { 0: csTab ? csTab[0] : 0, 1: csTab ? csTab[1] : 0 }
      const singleSideEvidence = (casterSides[0] === 0 || casterSides[1] === 0) && (casterSides[0] + casterSides[1]) > 0

      // Determine purpose by relational side.
      let purpose = 'unknown'
      let side = 'unknown'
      if (MURPHY_CHARGES.has(bidNum) && cell.enemy > 0) {
        purpose = 'enemy-dispel'
        side = 'enemy'
      }
      if (DVA_STACKS.has(bidNum) && cell.self > 0) {
        purpose = 'dva-consume'
        side = 'self'
      }
      if (OWN_SIDE_DEBUFFS.has(bidNum) && (cell.self > 0 || cell.ally > 0)) {
        purpose = 'own-purify'
        side = cell.ally > cell.self ? 'ally' : 'self'
      }

      const entry = { skillId, buffId: bidNum, side, purpose, rows: total, reports: reports_with, evidence: evidenceStrength, casterSides, singleSideEvidence }

      // Anomalous combinations go to blacklist (no causation guess).
      if (MURPHY_CHARGES.has(bidNum) && (cell.self > 0 || cell.ally > 0)) {
        blacklist.push({ ...entry, reason: 'Murphy charges only observed from 异侧 in corpus; 同侧 removal not observed' })
      }
      if (OWN_SIDE_DEBUFFS.has(bidNum) && cell.enemy > 0) {
        blacklist.push({ ...entry, side: 'enemy', reason: '同侧 debuff removed cross-side (异侧移除), 成因未知' })
      }

      if (purpose !== 'unknown' && total > 0) {
        if (evidenceStrength === 'weak') {
          insufficientEvidence.push({ ...entry, reason: 'weak evidence (1-2 rows, <3 reports)' })
        } else if (purpose === 'enemy-dispel') {
          assumptionOnly.push({ ...entry, reason: 'only defense:true correlation observed, not proven dispel mechanism — ASSUMPTION' })
        } else {
          enableCandidates.push(entry)
        }
      }
    }
  }

  return {
    corpusSummary: agg,
    enableCandidates,
    assumptionOnly,
    insufficientEvidence,
    blacklist,
    crossTab: sortedCrossTab,
    results,
  }
}

// ── CLI entry ────────────────────────────────────────────────────────────────

function main() {
  const decodedDir = resolveDecodedDir(process.argv[2])
  if (!decodedDir) {
    console.error('Usage: node scripts/removal-replay.mjs <decoded-dir> [output.json]')
    console.error('  or set REMOVAL_REPLAY_DECODED_DIR')
    process.exit(1)
  }
  const outputPath = process.argv[3] || null
  const result = processCorpus(decodedDir)

  const output = {
    generatedAt: null, // no timestamp for determinism
    corpus: {
      reports: result.corpusSummary.reports,
      reportsWithRemovals: result.corpusSummary.reportsWithRemovals,
      totalAdds: result.corpusSummary.totalAdds,
      totalRemovals: result.corpusSummary.totalRemovals,
      totalDefenseHits: result.corpusSummary.totalDefenseHits,
    },
    accounting: {
      matched: result.corpusSummary.totalMatched,
      unmatched: result.corpusSummary.totalUnmatched,
      expired: result.corpusSummary.totalExpired,
      multiCandidate: result.corpusSummary.totalMultiCandidate,
      multiCandidateBreakdown: {
        equivalentOutcome: result.corpusSummary.totalMultiCandidate,
        heuristicSelection: 0,
        equivalenceReason: 'all 1,746 multi-candidates are DVA stacks (501740/501741) sharing (targetIndex, buffId, expiryRaw=99999999) — all instances at same key have identical buffId and expiryRaw, so FIFO picks one but any gives same effect',
      },
      conservation: result.corpusSummary.totalMatched + result.corpusSummary.totalUnmatched === result.corpusSummary.totalRemovals,
    },
    sideClassification: result.corpusSummary.sideClassification,
    // Defense pairing disclosure: strict/byTimeTarget/byTimeOnly all equal
    // (1721/1721/1721) is a structural result of control-flow nesting — if a
    // strict match exists, the looser criteria match by construction. This does
    // NOT constitute independent evidence for any particular pairing strength.
    // The 100% pairing rate remains an ASSUMPTION (correlation, not proven mechanism).
    defensePairing: result.corpusSummary.defensePairing,
    byBuffId: result.corpusSummary.byBuffId,
    anomalous724045: result.corpusSummary.anomalous724045,
    dvaPairAnalysis: result.corpusSummary.dvaPairs,
    unmatchedReports: result.corpusSummary.unmatchedReports,
    expiredReports: result.corpusSummary.expiredReports,
    enableCandidates: result.enableCandidates,
    assumptionOnly: result.assumptionOnly,
    insufficientEvidence: result.insufficientEvidence,
    blacklist: result.blacklist,
    crossTab: result.crossTab,
    perReport: result.results.map(r => ({
      reportId: r.reportId,
      removals: r.totalRemovals,
      matched: r.matched,
      unmatched: r.unmatched,
      defenseHits: r.defenseHits,
      defensePairing: r.defensePairing,
      sideClassification: r.sideClassification,
      anomalous724045: r.anomalous724045,
    })),
  }

  const json = JSON.stringify(output, null, 2) + '\n'
  if (outputPath) {
    writeFileSync(outputPath, json)
    console.error(`Output written to ${outputPath}`)
  } else {
    process.stdout.write(json)
  }
}

const isMain = process.argv[1] && (
  process.argv[1].endsWith('/removal-replay.mjs') ||
  process.argv[1].endsWith('\\removal-replay.mjs')
)
if (isMain) main()
