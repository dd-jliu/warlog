// WL-TASK-006 read-only reconciliation tool: the drone damage channel and settlement.
//
// Two questions are answered from a battle-report corpus and nothing else:
//   (1) where a drone's damage is recorded in a report, how the engine books it today, and
//       which parts of the report the engine can and cannot reach;
//   (2) what the report's settlement fields say and what src/soldier-settlement.js says
//       about the same sides.
//
// This file never mutates a report and never changes the engine, the settlement formula, a
// fit table or an existing test expectation. It reads the normalized objects `src/read.js`
// returns, calls `soldierSettlement` and `loadoutOf` as pure functions, and walks the raw
// bytes of each report only for the root settlement fields `src/read.js` does not project.
// A value that is absent stays absent: it is written as missing (`null`), never coerced to
// zero, and a negative stays negative. Output ordering and number rendering are fixed, so
// two runs over the same input are byte-identical.
//
// Portability: the corpus location is NEVER hardcoded here. The list path comes from an
// explicit argument or the WARLOG_DRONE_LIST environment variable. The list file is an
// external, machine-specific manifest of .bin paths; this repo stores no absolute paths,
// account names or session identifiers, and this tool prints none.
//
// Run:  node scripts/drone-settlement-reconcile.mjs <scan-list.txt>
//   or: WARLOG_DRONE_LIST=<scan-list.txt> node scripts/drone-settlement-reconcile.mjs
// With no list at all the tool prints why it skipped and exits 0. With a list that cannot
// be read (the list itself or any listed file) it fails with a non-zero exit code.

import { readFileSync } from 'node:fs'
import os from 'node:os'
import { read } from '../src/read.js'
import { soldierSettlement } from '../src/soldier-settlement.js'
import { loadoutOf, droppedOf } from '../src/sim4.js'
import { droneUnitOf } from '../src/drone-unit.js'
import { analyze as evidenceAnalyze, parseSkillMap } from './report-evidence.mjs'

const UNIT_KIND = { 1: 'hero', 2: 'drone', 4: 'gorilla' }
// The reconciliation band of scripts/report-evidence.mjs, restated here so this tool can
// expand its residual per unit. `crossCheck` below proves the two agree on the corpus.
const ULP_BAND = 4
const ABS_TOL_FLOOR = 1e-3
// The drone's own attack effects, as src/drone-unit.js reads them: 50082 is the value before the
// panel's bonus round and 50099 the value after it. `WARLOG_DRONE_FINAL_ATTACK=1` follows the
// engine's `droneFinalAttack` switch and reads 50099 first.
const DRONE_ATTACK_BASE = 50082
const DRONE_ATTACK_FINAL = 50099
const DRONE_FINAL = process.env.WARLOG_DRONE_FINAL_ATTACK === '1' || process.argv.includes('--drone-final-attack')
const DRONE_OPTS = { droneFinalAttack: DRONE_FINAL }
// Every LwBattleUnitStat field, so "absent" is counted against a fixed list, not against
// whatever a given report happens to carry.
const STAT_FIELDS = [
  'damage', 'injured', 'enhance', 'weaken', 'critDamage', 'critNum', 'dizzyNum',
  'physicalInjured', 'magicInjured', 'dotDamage', 'sputterDamage', 'physicalDamage',
  'magicDamage', 'damageNum', 'defenseNum', 'defenseDamage', 'dispelNum', 'dispelDebufNum',
  'realDamage', 'shieldDamage', 'immuneBuffCount', 'summonDamage', 'skillDamageMap', 'skillInjuredMap',
]
const LOST_ROW_FIELDS = ['soldierId', 'total', 'lost', 'dead', 'injured', 'wounded', 'degrade']
// Root settlement fields src/read.js does not project (schema field numbers of LwBattleReport).
const ROOT_FIELDS = [
  ['winKillSoldier', 13], ['plunderValue', 14], ['maxPlunderValue', 15], ['overTime', 17],
  ['isAllKill', 24], ['winKillSoldierDetail', 31], ['hospitalFullDeadDetail', 32], ['ricochetDetail', 33],
]
const ROOT_ROW_FIELDS = { 1: 'soldierId', 2: 'lost', 3: 'injured', 4: 'wounded', 5: 'dead', 6: 'total', 7: 'degrade' }
const PLAYER_COUNT_FIELDS = { 22: 'woundedToRemainDetail', 27: 'seasonPvpDeadReduce' }
const COUNT_ROW_FIELDS = { 1: 'soldierId', 2: 'count' }
// Candidate skills per chip cfgId, transcribed from the RE gap-fill report
// (WL-RE-LIBRARY-GAP-FILL-20261230-REPORT.md, section 7, D.skill_id / additional_skill_id,
// release 1.0.328). This is an external input: no chip table ships in this repository, so a
// cfgId without a row here is reported as "no table row", never guessed.
const CHIP_CANDIDATES = {
  1502: { name: 'Absolute Quantum Field', main: [714040, 714050], additional: [714140, 714150] },
  2502: { name: 'Lethal Firestorm', main: [744040, 744050], additional: [744140, 744150] },
  3502: { name: 'Memory Ultra Fission', main: [724040, 724050], additional: null },
  4502: { name: 'Gravitational Resonance Armor', main: [734040, 734050], additional: null },
}
const inRange = (key, range) => Array.isArray(range) && key >= range[0] && key <= range[1]

// ---------- corpus loading ----------

// Explicit argument wins, then the environment variable. null means "no corpus given".
export function resolveListPath(explicit) {
  const value = (explicit || process.env.WARLOG_DRONE_LIST || '').trim()
  return value.length ? value : null
}

export function expandHome(file) {
  const home = os.homedir()
  return file.startsWith('~/') ? home + file.slice(1) : file
}

// Decode every listed .bin with src/read.js. Reading the bytes is NOT caught: a list that
// points at a file that cannot be read is an error, not a corpus. Only a file that read()
// rejects (not a supported single-field PvP replay) is skipped, and it is skipped without
// its path, so nothing machine-specific can reach the output.
export function loadCorpus(listPath) {
  const path = resolveListPath(listPath)
  if (!path) return null
  const lines = readFileSync(expandHome(path), 'utf8').split('\n').map(s => s.trim()).filter(Boolean)
  const entries = []
  const skipped = []
  for (const line of lines) {
    const bytes = new Uint8Array(readFileSync(expandHome(line)))
    let report
    try {
      report = read(bytes)
    } catch (e) {
      skipped.push({ error: String((e && e.message) || e) })
      continue
    }
    entries.push({ report, bytes })
  }
  entries.sort((a, b) => (a.report.id < b.report.id ? -1 : a.report.id > b.report.id ? 1 : 0))
  return { entries, reports: entries.map(e => e.report), skipped, listed: lines.length }
}

// ---------- raw root walk (only for what src/read.js does not project) ----------

// Minimal protobuf reader for the root message and the two player count lists. It reads
// nothing else and skips every other field by wire type. Its output is validated against
// the read() projection before any of it is used (see `rootOf`).

// A validated root view of one report: null unless the raw walk agrees with read() on
// identity, version, type, fight result, the player count and every soldierLost row.
export function rootOf(entry) {
  if (!entry || !entry.bytes) return null
  let walked
  try {
    walked = walkRootFull(entry.bytes)
  } catch {
    return { validated: false, root: {}, players: [] }
  }
  const r = entry.report
  const same = walked.root.uuid === r.id && walked.root.version === r.version && walked.root.type === r.type &&
    walked.root.fightResult === r.fightResult && walked.players.length === r.sides.length &&
    walked.players.every((p, j) => stable(p.soldierLost) === stable(r.sides[j].lostDetail || []))
  return { validated: same, root: walked.root, players: walked.players }
}

// Key order is not part of a row's identity: compare rows with their keys sorted.
function stable(value) {
  if (Array.isArray(value)) return '[' + value.map(stable).join(',') + ']'
  if (value && typeof value === 'object') return '{' + Object.keys(value).sort().map(k => JSON.stringify(k) + ':' + stable(value[k])).join(',') + '}'
  return JSON.stringify(value)
}

function walkRootFull(bytes) {
  const state = { i: 0, bytes, view: new DataView(bytes.buffer, bytes.byteOffset, bytes.length) }
  const root = {}
  const players = []
  while (state.i < bytes.length) {
    const tag = Number(varint(state, bytes.length))
    const field = tag >>> 3
    const wire = tag & 7
    if (wire === 0) {
      const v = varint(state, bytes.length)
      if (field === 1) root.uuid = String(v)
      else if (field === 2) root.type = Number(BigInt.asIntN(32, v))
      else if (field === 5) root.fightResult = Number(BigInt.asIntN(32, v))
      else if (field === 20) root.version = Number(BigInt.asIntN(32, v))
      else {
        const named = ROOT_FIELDS.find(([, n]) => n === field)
        if (named) root[named[0]] = String(v)
      }
    } else if (wire === 5) state.i += 4
    else if (wire === 1) state.i += 8
    else if (wire === 2) {
      // The length must be read before the end is computed: reading it moves the cursor.
      const length = Number(varint(state, bytes.length))
      const stop = state.i + length
      if (stop > bytes.length) throw new Error('length beyond the message')
      if (field === 6) players.push(walkPlayerFull(state, stop))
      else {
        const named = ROOT_FIELDS.find(([, n]) => n === field)
        if (named && named[0].endsWith('Detail')) (root[named[0]] ??= []).push(walkRowFull(state, stop, ROOT_ROW_FIELDS))
      }
      state.i = stop
    } else throw new Error('unsupported wire type ' + wire)
  }
  return { root, players }
}

function varint(state, end) {
  let v = 0n
  let shift = 0n
  for (let k = 0; k < 10 && state.i < end; k++) {
    const b = state.bytes[state.i++]
    v |= BigInt(b & 127) << shift
    shift += 7n
    if (b < 128) return v
  }
  throw new Error('truncated varint')
}

function walkPlayerFull(state, stop) {
  const p = { soldierLost: [], woundedToRemainDetail: [], seasonPvpDeadReduce: [] }
  while (state.i < stop) {
    const tag = Number(varint(state, stop))
    const field = tag >>> 3
    const wire = tag & 7
    if (wire === 0) {
      const v = varint(state, stop)
      if (field === 15) p.soldierCount = Number(BigInt.asIntN(32, v))
      else if (field === 14) p.soldierCountBeforeStart = Number(BigInt.asIntN(32, v))
    } else if (wire === 5) state.i += 4
    else if (wire === 1) state.i += 8
    else if (wire === 2) {
      const length = Number(varint(state, stop))
      const end = state.i + length
      if (field === 7) p.soldierLost.push(walkRowFull(state, end, ROOT_ROW_FIELDS))
      else if (PLAYER_COUNT_FIELDS[field]) p[PLAYER_COUNT_FIELDS[field]].push(walkRowFull(state, end, COUNT_ROW_FIELDS))
      state.i = end
    } else throw new Error('unsupported wire type ' + wire)
  }
  return p
}

function walkRowFull(state, stop, names) {
  const row = {}
  while (state.i < stop) {
    const tag = Number(varint(state, stop))
    const field = tag >>> 3
    const wire = tag & 7
    if (wire === 0) {
      const v = Number(BigInt.asIntN(32, varint(state, stop)))
      if (names[field]) row[names[field]] = v
    } else if (wire === 5) state.i += 4
    else if (wire === 1) state.i += 8
    else if (wire === 2) {
      const length = Number(varint(state, stop))
      state.i += length
    }
    else throw new Error('unsupported wire type ' + wire)
  }
  return row
}

// ---------- small deterministic helpers ----------

const finiteOrNull = v => (typeof v === 'number' && Number.isFinite(v) ? v : null)
const bump = (map, key, n = 1) => map.set(key, (map.get(key) || 0) + n)
const entries = map => [...map.entries()].sort((a, b) => {
  const na = Number(a[0])
  const nb = Number(b[0])
  if (Number.isNaN(na) || Number.isNaN(nb)) return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0
  return na - nb
})

function quantile(values, p) {
  const s = [...values].sort((a, b) => a - b)
  if (!s.length) return null
  const at = (s.length - 1) * p
  const lo = Math.floor(at)
  const hi = Math.ceil(at)
  return lo === hi ? s[lo] : s[lo] + (s[hi] - s[lo]) * (at - lo)
}

function spread(values) {
  const finite = values.filter(v => v !== null)
  if (!finite.length) return { n: 0, min: null, median: null, max: null, negative: 0, zero: 0 }
  return {
    n: finite.length,
    min: Math.min(...finite),
    median: quantile(finite, 0.5),
    max: Math.max(...finite),
    negative: finite.filter(v => v < 0).length,
    zero: finite.filter(v => v === 0).length,
  }
}

function float32Ulp(x) {
  const a = Math.abs(x)
  if (!Number.isFinite(a) || a === 0) return ABS_TOL_FLOOR
  const exp = Math.floor(Math.log2(a))
  return Math.max(Math.pow(2, exp - 23), ABS_TOL_FLOOR)
}

// Same classification as scripts/report-evidence.mjs: a stat that is absent is a data gap,
// a difference inside the float32 band is floating error, anything beyond it is a residual.
export function classifyDiff(statValue, sum) {
  if (statValue === null) return { statAbsent: true, diff: null, abs: Infinity, ulp: Infinity, withinFloat: false }
  const diff = statValue - sum
  const abs = Math.abs(diff)
  const ulp = abs / float32Ulp(statValue)
  return { statAbsent: false, diff, abs, ulp, withinFloat: ulp <= ULP_BAND }
}

const blankBand = () => ({ unitsWithMap: 0, floatOnly: 0, residual: 0, statAbsent: 0, maxFloatAbs: 0, maxFloatUlp: 0, maxFloatFloor: 0, maxResidualAbs: 0, missingDetail: 0 })

function bandTally(band, statValue, map) {
  const parsed = parseSkillMap(map)
  if (!parsed.exists || parsed.rows.length === 0) {
    band.missingDetail++
    return { parsed, sum: null, cls: null }
  }
  const sum = parsed.rows.reduce((a, e) => a + e.value, 0)
  const c = classifyDiff(statValue === undefined ? null : statValue, sum)
  band.unitsWithMap++
  if (c.statAbsent) { band.statAbsent++; band.residual++ }
  else if (c.withinFloat) {
    band.floatOnly++
    if (c.abs > band.maxFloatAbs) band.maxFloatAbs = c.abs
    if (c.ulp > band.maxFloatUlp) band.maxFloatUlp = c.ulp
    const floor = ULP_BAND * float32Ulp(statValue)
    if (floor > band.maxFloatFloor) band.maxFloatFloor = floor
  } else {
    band.residual++
    if (c.abs > band.maxResidualAbs) band.maxResidualAbs = c.abs
  }
  return { parsed, sum, cls: c }
}

// Which side a unit index stands on. Only the fixed formation layout is known: heroes 1-5,
// drone 11 and Gorilla 13 on side 0; heroes 6-10, drone 12 and Gorilla 14 on side 1.
export function sideOfIndex(index) {
  if (index >= 1 && index <= 5) return 0
  if (index >= 6 && index <= 10) return 1
  if (index === 11 || index === 13) return 0
  if (index === 12 || index === 14) return 1
  return -1
}

// ---------- analysis ----------

export function analyze(entries) {
  const reports = entries.map(e => e.report)
  const corpus = {
    listed: entries.length, decoded: reports.length,
    distinctIds: new Set(reports.map(r => r.id)).size,
    walkValidated: 0, walkUnvalidated: 0,
  }

  // ---- drone channel ----
  const drone = {
    units: 0, reportsWithDrone: 0, bothMaps: 0, noDamageStat: 0, perReport: new Map(), byIndex: new Map(), byHeroId: new Map(),
    hpAfter: { present: 0, missing: 0, positive: 0 }, maxHpPositive: 0, openingHpPositive: 0,
    attack: { both: 0, onlyFinal: 0, onlyBase: 0, neither: 0, differ: 0, engineMissing: 0 },
    statFields: new Map(STAT_FIELDS.map(f => [f, { present: 0, nonzero: 0 }])),
    actions: {
      total: 0, byPhase: new Map(), withTargets: 0, targets: 0, targetsWithDamage: 0, targetsWithoutDamage: 0,
      damageSum: 0, damagePhases: new Map(), bySkill: new Map(),
      fields: new Map(), critHits: 0,
      shield: { hits: 0, withShield: 0, equal: 0, less: 0, greater: 0 },
      buffChanges: 0, buffIds: new Map(), buffRemoved: new Map(), negativeHits: [],
    },
    asTarget: { hits: 0, withDamage: 0, damage: 0, buffChanges: 0, byCasterKind: new Map(), buffIds: new Map() },
    attackBackByCasterKind: new Map(),
    band: { damage: blankBand(), injured: blankBand() },
    residualUnits: [],
    missingDetail: { damage: { statPresent: 0, statAbsent: 0 }, injured: { statPresent: 0, statAbsent: 0 } },
    physical: { withStat: 0, exact: 0, withinBand: 0, mismatch: [], mismatchOnNoHpTarget: 0 },
    hitsVsDamageNum: { withDamageNum: 0, equal: 0 },
    gap: [], gapRatio: [],
    keysWithoutAction: new Map(),
    injuredKeys: new Map(),
    chip: { unitsWithChips: 0, perUnit: new Map(), byCfg: new Map(), mapKeys: 0, mapKeysCarried: 0, unitsWithoutTableRow: new Set() },
    excess: { aboveFloor: 0, total: 0, values: [] },
    injuredTotal: 0, injuredUnits: 0,
    hyp: { units: 0, sideAbsorb: 0, ownGrants: 0, perKeyGrants: 0, perKeyUnits: 0 },
    hitRatio: new Map(),
    engine: { carried: new Map(), kept: new Map(), dropped: new Map(), damageSkills: new Map(), keptNoAction: 0, droppedNoAction: 0, droppedIds: new Map(), keptRatioZero: 0 },
    heroExact: { withDamage: 0, exact: 0 },
  }

  for (const entry of entries) {
    const r = entry.report
    const kindOf = new Map(r.units.map(u => [u.index, UNIT_KIND[u.unitType] || 'other']))
    const unitByIndex = new Map(r.units.map(u => [u.index, u]))
    const drones = r.units.filter(u => u.unitType === 2)
    if (drones.length) drone.reportsWithDrone++
    bump(drone.perReport, drones.length)

    // Per-unit action tallies: only hits that carry a damage value count as damage.
    const acted = new Map()
    const sideAbsorb = [0, 0]
    const ownGrants = new Map()
    for (const a of r.actions) {
      const casterKind = kindOf.get(a.casterIndex) || 'unknown'
      const targets = a.targets || []
      if (casterKind === 'drone') {
        drone.actions.total++
        bump(drone.actions.byPhase, a.phase === undefined ? '(absent)' : a.phase)
        if (targets.length) drone.actions.withTargets++
      }
      for (const t of targets) {
        if (!t) continue
        if (t.attackBack) bump(drone.attackBackByCasterKind, casterKind)
        if (casterKind === 'drone') {
          drone.actions.targets++
          for (const k of Object.keys(t)) bump(drone.actions.fields, k)
          if (t.damage === undefined) drone.actions.targetsWithoutDamage++
          else {
            drone.actions.targetsWithDamage++
            drone.actions.damageSum += t.damage
            bump(drone.actions.damagePhases, a.phase === undefined ? '(absent)' : a.phase)
            const on = kindOf.get(t.index) || 'other'
            let row = drone.actions.bySkill.get(a.skillId)
            if (!row) { row = { hits: 0, onHero: 0, onGorilla: 0, onOther: 0, damage: 0 }; drone.actions.bySkill.set(a.skillId, row) }
            row.hits++
            row.damage += t.damage
            if (on === 'hero') row.onHero++
            else if (on === 'gorilla') row.onGorilla++
            else row.onOther++
            if (t.crit) drone.actions.critHits++
            if (t.damage < 0) drone.actions.negativeHits.push({ id: r.id, unit: a.casterIndex, skillId: a.skillId, target: t.index, damage: t.damage })
            drone.actions.shield.hits++
            if (t.shieldChange !== undefined) {
              drone.actions.shield.withShield++
              if (t.shieldChange === t.damage) drone.actions.shield.equal++
              else if (t.shieldChange < t.damage) drone.actions.shield.less++
              else drone.actions.shield.greater++
            }
          }
          for (const b of t.buffChanges || []) {
            drone.actions.buffChanges++
            bump(drone.actions.buffIds, b.buffId)
            if (b.remove) bump(drone.actions.buffRemoved, b.buffId)
          }
        }
        if (kindOf.get(t.index) === 'drone') {
          drone.asTarget.hits++
          bump(drone.asTarget.byCasterKind, casterKind)
          if (t.damage !== undefined) { drone.asTarget.withDamage++; drone.asTarget.damage += t.damage }
          for (const b of t.buffChanges || []) { drone.asTarget.buffChanges++; bump(drone.asTarget.buffIds, b.buffId) }
        }
        if (t.shieldChange !== undefined && casterKind !== 'drone') {
          const s = sideOfIndex(t.index)
          if (s >= 0) sideAbsorb[s] += t.shieldChange
        }
        if (casterKind === 'drone' && t.shieldChange !== undefined) {
          const key = a.casterIndex + ':' + a.skillId
          ownGrants.set(key, (ownGrants.get(key) || 0) + t.shieldChange)
        }
      }
      if (casterKind !== 'unknown' && targets.length) {
        let x = acted.get(a.casterIndex)
        if (!x) { x = { sum: 0, hits: 0, bySkill: new Map() }; acted.set(a.casterIndex, x) }
        for (const t of targets) {
          if (!t || t.damage === undefined) continue
          x.sum += t.damage
          x.hits++
          x.bySkill.set(a.skillId, (x.bySkill.get(a.skillId) || 0) + t.damage)
        }
      }
    }

    for (const u of r.units) {
      const st = u.stat || {}
      const x = acted.get(u.index) || { sum: 0, hits: 0, bySkill: new Map() }
      if (u.unitType === 1 && st.damage !== undefined) {
        drone.heroExact.withDamage++
        if (st.damage === x.sum) drone.heroExact.exact++
      }
      if (u.unitType !== 2) continue
      drone.units++
      bump(drone.byIndex, u.index)
      bump(drone.byHeroId, u.heroId)
      if (u.hpAfter === null || u.hpAfter === undefined) drone.hpAfter.missing++
      else { drone.hpAfter.present++; if (u.hpAfter > 0) drone.hpAfter.positive++ }
      if (u.maxHp > 0) drone.maxHpPositive++
      if (u.hp > 0) drone.openingHpPositive++
      for (const f of STAT_FIELDS) {
        if (st[f] === undefined) continue
        const cell = drone.statFields.get(f)
        cell.present++
        const v = Array.isArray(st[f]) ? st[f].length : st[f]
        if (v !== 0) cell.nonzero++
      }
      const base = (u.effects || []).find(e => e.effectId === DRONE_ATTACK_BASE)?.value
      const final = (u.effects || []).find(e => e.effectId === DRONE_ATTACK_FINAL)?.value
      if (final !== undefined && base !== undefined) { drone.attack.both++; if (final !== base) drone.attack.differ++ }
      else if (final !== undefined) drone.attack.onlyFinal++
      else if (base !== undefined) drone.attack.onlyBase++
      else drone.attack.neither++

      // What the engine would carry for this drone, and what it would do with each skill.
      const projected = droneUnitOf(u, DRONE_OPTS)
      if (projected.attack === undefined) drone.attack.engineMissing++
      for (const s of projected.skills || []) bump(drone.engine.carried, s.skillId)
      const loadout = loadoutOf(projected)
      const keptIds = new Set()
      for (const s of loadout) {
        keptIds.add(s.id)
        bump(drone.engine.kept, s.id)
        if (s.ratio > 0) {
          let row = drone.engine.damageSkills.get(s.id)
          if (!row) { row = { kept: 0, ratio: s.ratio, at: s.at, every: s.every, enemyCount: s.enemyCount, gorilla: s.gorilla, shield: s.shield ? s.shield.perCast : null }; drone.engine.damageSkills.set(s.id, row) }
          row.kept++
        } else drone.engine.keptRatioZero++
      }
      for (const id of droppedOf(projected)) { bump(drone.engine.dropped, id); bump(drone.engine.droppedIds, id) }

      // Report-side per-skill damage of this drone, against its own map.
      const actionSkills = new Set(x.bySkill.keys())
      const dmg = bandTally(drone.band.damage, st.damage, st.skillDamageMap)
      if (dmg.parsed.rows.length && parseSkillMap(st.skillInjuredMap).rows.length) drone.bothMaps++
      if (dmg.cls === null) {
        if (st.damage !== undefined) drone.missingDetail.damage.statPresent++
        else drone.missingDetail.damage.statAbsent++
      } else if (dmg.cls.statAbsent || !dmg.cls.withinFloat) {
        drone.residualUnits.push({ id: r.id, index: u.index, phase: 'damage', diff: dmg.cls.diff, stat: st.damage ?? null, sum: dmg.sum })
      }
      const inj = bandTally(drone.band.injured, st.injured, st.skillInjuredMap)
      for (const row of inj.parsed.rows) {
        const key = Number(row.key)
        let cell = drone.injuredKeys.get(key)
        if (!cell) { cell = { units: 0, reports: new Set(), total: 0, min: row.value, max: row.value, keptByEngine: keptIds.has(key), ratio: (loadout.find(s => s.id === key) || {}).ratio ?? null }; drone.injuredKeys.set(key, cell) }
        cell.units++
        cell.reports.add(r.id)
        cell.total += row.value
        if (row.value < cell.min) cell.min = row.value
        if (row.value > cell.max) cell.max = row.value
      }
      if (inj.cls === null) {
        if (st.injured !== undefined) drone.missingDetail.injured.statPresent++
        else drone.missingDetail.injured.statAbsent++
      } else if (inj.cls.statAbsent || !inj.cls.withinFloat) {
        drone.residualUnits.push({ id: r.id, index: u.index, phase: 'injured', diff: inj.cls.diff, stat: st.injured ?? null, sum: inj.sum })
      }

      // Chips: which cfgIds the side's drone carries, and how the map keys relate to them.
      const carried = new Set((u.skills || []).map(sk => sk.skillId))
      const mapKeys = new Set([...dmg.parsed.rows, ...inj.parsed.rows].map(row => Number(row.key)))
      for (const row of [...dmg.parsed.rows, ...inj.parsed.rows]) {
        drone.chip.mapKeys++
        if (carried.has(Number(row.key))) drone.chip.mapKeysCarried++
      }
      const chips = (r.sides[sideOfIndex(u.index)]?.chips) || []
      if (chips.length) drone.chip.unitsWithChips++
      bump(drone.chip.perUnit, chips.length)
      for (const c of chips) {
        const table = CHIP_CANDIDATES[c.cfgId] || null
        if (!table) drone.chip.unitsWithoutTableRow.add(r.id + ':' + u.index)
        let cell = drone.chip.byCfg.get(c.cfgId)
        if (!cell) { cell = { units: 0, table, inRange: 0, mainStar: 0, carriedMainStar: 0, carriedAddStar: 0, keys: new Map(), starMissing: 0 }; drone.chip.byCfg.set(c.cfgId, cell) }
        cell.units++
        if (c.star === undefined) cell.starMissing++
        for (const key of mapKeys) bump(cell.keys, key)
        if (!table) continue
        const main = [...mapKeys].filter(key => inRange(key, table.main))
        const additional = [...mapKeys].filter(key => inRange(key, table.additional))
        if (main.length || additional.length) cell.inRange++
        if (main.some(key => key % 10 === c.star)) cell.mainStar++
        if ([...carried].some(key => inRange(key, table.main) && key % 10 === c.star)) cell.carriedMainStar++
        if (table.additional && [...carried].some(key => inRange(key, table.additional) && key % 10 === c.star)) cell.carriedAddStar++
      }

      // The action-visible part: physicalDamage against the sum of this drone's own hits.
      if (st.physicalDamage !== undefined) {
        drone.physical.withStat++
        if (st.physicalDamage === x.sum) drone.physical.exact++
        else {
          const c = classifyDiff(st.physicalDamage, x.sum)
          if (c.withinFloat) drone.physical.withinBand++
          const hitNoHp = r.actions.some(a => a.casterIndex === u.index && (a.targets || []).some(t => t && t.damage !== undefined && (unitByIndex.get(t.index)?.hpAfter ?? null) === null))
          if (hitNoHp) drone.physical.mismatchOnNoHpTarget++
          drone.physical.mismatch.push({ id: r.id, index: u.index, physical: st.physicalDamage, actionSum: x.sum, diff: st.physicalDamage - x.sum, hits: x.hits })
        }
      }
      if (st.damageNum !== undefined) {
        drone.hitsVsDamageNum.withDamageNum++
        if (st.damageNum === x.hits) drone.hitsVsDamageNum.equal++
      }
      if (st.damage === undefined) drone.noDamageStat++
      else {
        drone.gap.push(st.damage - x.sum)
        if (x.sum > 0) drone.gapRatio.push(st.damage / x.sum)
      }

      // Map keys with no damage-bearing action of this drone, and the excess on keys that have one.
      if (dmg.parsed.rows.length) {
        const floor = st.damage !== undefined ? ULP_BAND * float32Ulp(st.damage) : 0
        let unitExcess = 0
        for (const row of dmg.parsed.rows) {
          const key = Number(row.key)
          if (!actionSkills.has(key)) {
            let cell = drone.keysWithoutAction.get(key)
            if (!cell) { cell = { units: 0, reports: new Set(), total: 0, min: row.value, max: row.value, keptByEngine: keptIds.has(key), ratio: (loadout.find(s => s.id === key) || {}).ratio ?? null }; drone.keysWithoutAction.set(key, cell) }
            cell.units++
            cell.reports.add(r.id)
            cell.total += row.value
            if (row.value < cell.min) cell.min = row.value
            if (row.value > cell.max) cell.max = row.value
            if (keptIds.has(key)) drone.engine.keptNoAction++; else drone.engine.droppedNoAction++
          } else {
            const excess = row.value - (x.bySkill.get(key) || 0)
            if (excess > floor) { unitExcess += excess; drone.excess.values.push(excess) }
          }
        }
        if (unitExcess > 0) { drone.excess.aboveFloor++; drone.excess.total += unitExcess }
      }

      // The injured side has no action counterpart; record what two candidate readings give.
      if (st.injured !== undefined) {
        drone.injuredUnits++
        drone.injuredTotal += st.injured
        drone.hyp.units++
        const side = sideOfIndex(u.index)
        if (side >= 0 && Math.abs(st.injured - sideAbsorb[side]) <= 1) drone.hyp.sideAbsorb++
        let grants = 0
        let perKey = 0
        let perKeySeen = 0
        for (const row of inj.parsed.rows) {
          const g = ownGrants.get(u.index + ':' + Number(row.key))
          if (g === undefined) continue
          perKeySeen++
          grants += g
          if (Math.abs(g - row.value) <= 1) perKey++
        }
        if (Math.abs(st.injured - grants) <= 1) drone.hyp.ownGrants++
        drone.hyp.perKeyUnits += perKeySeen ? 1 : 0
        drone.hyp.perKeyGrants += perKey
      }
    }
  }

  // Per-hit damage over the drone's own attack, per skill (needs the caster's effects).
  for (const entry of entries) {
    const r = entry.report
    const unitByIndex = new Map(r.units.map(u => [u.index, u]))
    for (const a of r.actions) {
      const caster = unitByIndex.get(a.casterIndex)
      if (!caster || caster.unitType !== 2) continue
      const base = (caster.effects || []).find(e => e.effectId === DRONE_ATTACK_BASE)?.value
      const final = (caster.effects || []).find(e => e.effectId === DRONE_ATTACK_FINAL)?.value
      const attack = DRONE_FINAL ? (final > 0 ? final : base) : (base > 0 ? base : final)
      if (!(attack > 0)) continue
      for (const t of a.targets || []) {
        if (!t || t.damage === undefined) continue
        let row = drone.hitRatio.get(a.skillId)
        if (!row) { row = []; drone.hitRatio.set(a.skillId, row) }
        row.push(t.damage / attack)
      }
    }
  }

  // ---- root fields the projection drops (validated raw walk, one view per report) ----
  const rootViews = new Map(entries.map(e => [e.report.id, rootOf(e)]))
  const root = analyzeRoot(entries, rootViews)

  // ---- settlement ----
  const settlement = analyzeSettlement(entries, rootViews)

  const res = { corpus, drone, settlement, root }
  res.evidence = crossCheck(reports, res)
  res.conclusions = conclusions(res)
  return res
}

function analyzeRoot(entries, rootViews) {
  const root = { validated: 0, unvalidated: 0, presence: new Map(ROOT_FIELDS.map(([name]) => [name, 0])), ricochetRows: [], overTime: new Map(), seasonPvpSides: 0, woundedToRemainSides: 0 }
  for (const entry of entries) {
    const view = rootViews.get(entry.report.id)
    if (!view || !view.validated) { root.unvalidated++; continue }
    root.validated++
    for (const [name] of ROOT_FIELDS) if (view.root[name] !== undefined) bump(root.presence, name)
    if (view.root.overTime !== undefined) bump(root.overTime, view.root.overTime)
    for (const row of view.root.ricochetDetail || []) root.ricochetRows.push({ id: entry.report.id, row })
    for (const p of view.players) {
      if (p.seasonPvpDeadReduce.length) root.seasonPvpSides++
      if (p.woundedToRemainDetail.length) root.woundedToRemainSides++
    }
  }
  return root
}

function analyzeSettlement(entries, rootViews) {
  const s = {
    sides: 0, reports: 0,
    sideFields: new Map(), rowFields: new Map(LOST_ROW_FIELDS.map(f => [f, 0])), rowMissing: new Map(LOST_ROW_FIELDS.map(f => [f, 0])),
    rows: 0, sidesWithRows: 0, sidesWithTwoRows: 0, soldierIds: new Map(), ranges: new Map(LOST_ROW_FIELDS.map(f => [f, []])),
    degrade: new Map(), degradeRows: [], degradeSides: 0,
    rates: { deadRate: { present: 0, values: [] }, injuredRate: { present: 0, values: new Map() } },
    breakdowns: { deadItems: new Map(), injuredItems: new Map(), deadSources: new Map(), injuredSources: new Map() },
    remain: { sides: 0, rows: 0, values: new Map(), countMissing: 0 },
    season: { sides: 0, rows: 0 },
    beforeStart: { eq: 0, eqMax: 0, differ: 0 },
    hpAfter: new Map(), fightResult: { present: 0, missing: 0, values: new Map(), winMissingHp: 0, loseMissingHp: 0, withResult: 0 },
    ricochet: { reports: 0, dead: 0, sidesWithCount: 0, plainFails: 0, fixedByRicochet: 0, stillFails: 0, rows: [] },
    engine: {
      entry: 0, entryScopeIssue: 0, issues: new Map(), adjusted: new Map(),
      states: new Map(), observedEq: { killed: 0, hospital: 0, light: 0, survive: 0 },
      observedN: { killed: 0, hospital: 0, light: 0, survive: 0 },
      derivedKilledZero: 0, derivedKilledResidual: 0,
      surviveIdentity: 0, surviveIdentityAdjusted: 0, surviveAdjustedObserved: 0, surviveIdentityAdjustedOk: 0,
      surviveDerived: 0, surviveDerivedOk: 0, surviveUnknown: 0, surviveUnknownAllLost: 0, surviveUnknownAdjusted: 0,
      surviveConflict: [],
      partition: { rows: 0, complete: 0, completeEq: 0, incomplete: 0, incompleteZero: 0, incompleteOther: 0, noLost: 0 },
      deadRateVsBreakdown: { n: 0, eq: 0 }, deadRateVsDead: { n: 0, near: 0, round: 0, within1: 0 },
      injuredRateVsInjured: { n: 0, near: 0, round: 0, within1: 0 },
      degradeOnSides: { withSoldierCount: 0, withoutSoldierCount: 0, allLost: 0, notAllLost: 0 },
      exceptions: [],
    },
  }
  for (const entry of entries) {
    const r = entry.report
    s.reports++
    const missing = [0, 0]
    for (const u of r.units) {
      const key = (u.hpAfter === null || u.hpAfter === undefined ? 'missing' : 'present') + ':' + (UNIT_KIND[u.unitType] || 'other')
      bump(s.hpAfter, key)
      if (u.hpAfter === null || u.hpAfter === undefined) { const side = sideOfIndex(u.index); if (side >= 0) missing[side]++ }
    }
    if (r.fightResult === undefined) s.fightResult.missing++
    else {
      s.fightResult.present++
      s.fightResult.withResult++
      bump(s.fightResult.values, r.fightResult)
      // read.js names side 0 the attacker and side 1 the defender; the field list gives
      // 1 = attacker wins, 0 = defender wins. Only the reports that carry the field are
      // split here; an absent field is not read as a win.
      const winner = r.fightResult === 1 ? 0 : 1
      if (missing[winner]) s.fightResult.winMissingHp++
      if (missing[1 - winner]) s.fightResult.loseMissingHp++
    }
    const view = rootViews.get(r.id)
    // null when the report carries no ricochetDetail at all, so "0 dead" is never confused
    // with "the field is absent".
    const ricochetRows = view && view.validated ? view.root.ricochetDetail : undefined
    const ricochetDead = ricochetRows ? ricochetRows.reduce((a, row) => a + (row.dead || 0), 0) : null
    if (ricochetDead !== null) { s.ricochet.reports++; s.ricochet.dead += ricochetDead }
    for (const [j, side] of (r.sides || []).entries()) {
      s.sides++
      // A projected key with an undefined value is absent on the wire; count it as absent.
      for (const k of Object.keys(side)) if (side[k] !== undefined) bump(s.sideFields, k)
      const rows = side.lostDetail || []
      if (rows.length) s.sidesWithRows++
      if (rows.length > 1) s.sidesWithTwoRows++
      s.rows += rows.length
      for (const row of rows) {
        for (const f of LOST_ROW_FIELDS) {
          if (row[f] === undefined) { bump(s.rowMissing, f); continue }
          bump(s.rowFields, f)
          s.ranges.get(f).push(row[f])
          if (f === 'soldierId') bump(s.soldierIds, row[f])
          if (f === 'degrade') { bump(s.degrade, row[f]); s.degradeRows.push({ id: r.id, side: j, row }) }
        }
      }
      if (rows.some(row => row.degrade !== undefined && row.degrade !== 0)) {
        s.degradeSides++
        if (side.soldierCount === undefined) s.engine.degradeOnSides.withoutSoldierCount++; else s.engine.degradeOnSides.withSoldierCount++
        const sumLost = rows.reduce((a, row) => a + (row.lost || 0), 0)
        if (side.soldiers !== undefined && sumLost === side.soldiers) s.engine.degradeOnSides.allLost++; else s.engine.degradeOnSides.notAllLost++
      }
      if (side.deadRate !== undefined) { s.rates.deadRate.present++; s.rates.deadRate.values.push(side.deadRate) }
      if (side.injuredRate !== undefined) { s.rates.injuredRate.present++; bump(s.rates.injuredRate.values, String(Number(side.injuredRate.toFixed(6)))) }
      for (const [items, sources, key] of [[side.deadRateBreakdown || [], s.breakdowns.deadSources, 'deadItems'], [side.injuredRateBreakdown || [], s.breakdowns.injuredSources, 'injuredItems']]) {
        bump(s.breakdowns[key], items.length)
        for (const item of items) bump(sources, item.source_id ?? item.id ?? '(no id)')
      }
      const remain = side.woundedToRemainDetail || []
      if (remain.length) {
        s.remain.sides++
        s.remain.rows += remain.length
        for (const row of remain) {
          if (finiteOrNull(row.count) === null) s.remain.countMissing++
          else bump(s.remain.values, row.soldierId + ':' + row.count)
        }
      }
      const season = side.seasonPvpDeadReduce || []
      if (season.length) { s.season.sides++; s.season.rows += season.length }
      const before = (side.soldierBeforeStart || []).reduce((a, row) => a + (row.total || 0), 0)
      if (before === side.soldiers) s.beforeStart.eq++
      else { s.beforeStart.differ++; if (before === side.maxSoldierCount) s.beforeStart.eqMax++ }

      // What src/soldier-settlement.js says about this side, against the same rows.
      const out = soldierSettlement(side)
      const sum = f => rows.reduce((a, row) => a + (row[f] || 0), 0)
      const sumRows = out.entry !== null ? rows.reduce((a, row) => a + (row.total || 0), 0) : null
      if (out.entry !== null && sumRows === out.entry) s.engine.entry++
      for (const issue of out.issues) bump(s.engine.issues, issue)
      bump(s.engine.adjusted, out.adjusted)
      for (const k of ['killed', 'hospital', 'light', 'survive']) {
        bump(s.engine.states, k + ':' + out.units[k].state)
        if (out.units[k].state === 'observed') {
          s.engine.observedN[k]++
          const field = { killed: 'dead', hospital: 'injured', light: 'wounded', survive: 'soldierCount' }[k]
          if (out.units[k].value === (field === 'soldierCount' ? side.soldierCount : sum(field))) s.engine.observedEq[k]++
        }
      }
      if (out.units.killed.state === 'derived') {
        if (rows.some(row => row.dead !== undefined)) s.engine.derivedKilledResidual++; else s.engine.derivedKilledZero++
      }
      const remainCount = remain.reduce((a, row) => a + (row.count || 0), 0)
      const identity = side.soldiers !== undefined ? side.soldiers - sum('lost') + remainCount : null
      // Where the plain identity fails, test the only root-level casualty list this corpus
      // carries: does subtracting ricochetDetail.dead make it hold?
      if (side.soldierCount !== undefined && identity !== null && ricochetDead !== null) {
        s.ricochet.sidesWithCount++
        if (side.soldierCount !== identity) {
          s.ricochet.plainFails++
          const fixed = side.soldierCount === identity - ricochetDead
          if (fixed) s.ricochet.fixedByRicochet++; else s.ricochet.stillFails++
          s.ricochet.rows.push({ id: r.id, side: j, entry: side.soldiers, lost: sum('lost'), remain: remainCount, ricochetDead, identity, soldierCount: side.soldierCount, fixed })
        }
      }
      if (out.units.survive.state === 'observed') {
        if (out.units.survive.value === identity) s.engine.surviveIdentity++
        else s.engine.exceptions.push({ id: r.id, side: j, what: 'soldierCount != entry - lost + woundedToRemain', entry: side.soldiers, lost: sum('lost'), remain: remainCount, soldierCount: side.soldierCount })
        if (out.adjusted) { s.engine.surviveAdjustedObserved++; if (out.units.survive.value === identity) s.engine.surviveIdentityAdjustedOk++ }
      } else if (out.units.survive.state === 'derived') {
        s.engine.surviveDerived++
        if (out.units.survive.value === identity) s.engine.surviveDerivedOk++
      } else if (out.units.survive.state === 'unknown') {
        s.engine.surviveUnknown++
        if (out.adjusted) s.engine.surviveUnknownAdjusted++
        if (side.soldiers !== undefined && sum('lost') === side.soldiers) s.engine.surviveUnknownAllLost++
      } else if (out.units.survive.state === 'conflict') {
        s.engine.surviveConflict.push({ id: r.id, side: j, entry: side.soldiers, reported: out.units.survive.reported, fromLoss: out.units.survive.fromLoss, lost: sum('lost'), remain: remainCount, ricochet: ricochetDead })
      }
      if (out.adjusted && out.units.survive.state === 'observed' && out.units.survive.value !== identity) s.engine.surviveIdentityAdjusted++
      for (const row of rows) {
        s.engine.partition.rows++
        if (row.lost === undefined) { s.engine.partition.noLost++; continue }
        const present = ['dead', 'injured', 'wounded'].filter(k => row[k] !== undefined)
        const known = present.reduce((a, k) => a + row[k], 0)
        if (present.length === 3) { s.engine.partition.complete++; if (known === row.lost) s.engine.partition.completeEq++ }
        else { s.engine.partition.incomplete++; if (known === row.lost) s.engine.partition.incompleteZero++; else s.engine.partition.incompleteOther++ }
      }
      // Rate fields against the counts they sit next to. A near-identity is reported with its
      // tolerance; nothing here is used to derive a count the report does not carry.
      const deadSum = sum('dead')
      const lostSum = sum('lost')
      const drb = (side.deadRateBreakdown || []).reduce((a, item) => a + (item.value || 0), 0)
      if (side.deadRate !== undefined && (side.deadRateBreakdown || []).length) {
        s.engine.deadRateVsBreakdown.n++
        if (Math.abs(side.deadRate - drb) <= 1e-4) s.engine.deadRateVsBreakdown.eq++
      }
      if (side.deadRate !== undefined && rows.length && rows.every(row => row.dead !== undefined) && lostSum > 0) {
        s.engine.deadRateVsDead.n++
        if (Math.abs(side.deadRate - deadSum / lostSum) <= 1e-4) s.engine.deadRateVsDead.near++
        if (Math.round(lostSum * side.deadRate) === deadSum) s.engine.deadRateVsDead.round++
        if (Math.abs(deadSum - lostSum * side.deadRate) <= 1) s.engine.deadRateVsDead.within1++
      }
      const irb = (side.injuredRateBreakdown || []).reduce((a, item) => a + (item.value || 0), 0)
      if (side.injuredRate !== undefined && rows.length && rows.every(row => row.injured !== undefined) && lostSum > 0) {
        s.engine.injuredRateVsInjured.n++
        if (Math.abs(side.injuredRate - sum('injured') / lostSum) <= 1e-3) s.engine.injuredRateVsInjured.near++
        if (Math.round(lostSum * irb) === sum('injured')) s.engine.injuredRateVsInjured.round++
        if (Math.abs(sum('injured') - lostSum * irb) <= 1) s.engine.injuredRateVsInjured.within1++
      }
    }
  }
  return s
}

// The residual this tool expands must be the residual scripts/report-evidence.mjs reports.
// Any difference is printed, never hidden.
function crossCheck(reports, res) {
  const ref = evidenceAnalyze(reports)
  const mine = res.drone.band
  const pairs = [
    ['damage.unitsWithMap', ref.recon.damage.drone.unitsWithMap, mine.damage.unitsWithMap],
    ['damage.floatOnly', ref.recon.damage.drone.floatOnly, mine.damage.floatOnly],
    ['damage.residual', ref.recon.damage.drone.residual, mine.damage.residual],
    ['damage.statAbsent', ref.recon.damage.drone.statAbsent, mine.damage.statAbsent],
    ['damage.missingDetail', ref.recon.damage.drone.missingDetail, mine.damage.missingDetail],
    ['damage.maxFloatAbs', ref.recon.damage.drone.maxFloatAbs, mine.damage.maxFloatAbs],
    ['damage.maxResidualAbs', ref.recon.damage.drone.maxResidualAbs, mine.damage.maxResidualAbs],
    ['injured.unitsWithMap', ref.recon.injured.drone.unitsWithMap, mine.injured.unitsWithMap],
    ['injured.floatOnly', ref.recon.injured.drone.floatOnly, mine.injured.floatOnly],
    ['injured.residual', ref.recon.injured.drone.residual, mine.injured.residual],
    ['injured.statAbsent', ref.recon.injured.drone.statAbsent, mine.injured.statAbsent],
    ['injured.missingDetail', ref.recon.injured.drone.missingDetail, mine.injured.missingDetail],
    ['injured.maxFloatAbs', ref.recon.injured.drone.maxFloatAbs, mine.injured.maxFloatAbs],
    ['injured.maxResidualAbs', ref.recon.injured.drone.maxResidualAbs, mine.injured.maxResidualAbs],
    ['coverage.droneUnits', ref.coverage.droneUnits, res.drone.units],
    ['coverage.droneDoubleMapUnits', ref.coverage.droneDoubleMapUnits, res.drone.bothMaps],
    ['settlement.negativeRows', ref.settlement.negativeRows, res.settlement.degradeRows.filter(x => x.row.degrade < 0).length],
    ['settlement.minNegative', ref.settlement.minNegative, res.settlement.degradeRows.length ? Math.min(...res.settlement.degradeRows.map(x => x.row.degrade)) : null],
    ['settlement.degradeRows', ref.settlement.degradeRows, res.settlement.rows],
    ['remain.rows', ref.remain.rows, res.settlement.remain.rows],
  ]
  const diffs = pairs.filter(([, a, b]) => a !== b).map(([name, a, b]) => ({ name, evidence: a, here: b }))
  return {
    agrees: diffs.length === 0, diffs,
    ref: {
      residualDamage: ref.recon.damage.drone.residual, residualInjured: ref.recon.injured.drone.residual,
      reportsWithNegative: ref.settlement.reportsWithNegative, negativeRows: ref.settlement.negativeRows,
      minNegative: ref.settlement.minNegative, adjustRows: ref.settlement.adjustRows,
    },
  }
}

// Three buckets. A = reconciled now (holds across the corpus and its source is explicit),
// B = needs a newer dump or a packet capture, C = evidence is insufficient. The tag is this
// tool's reading; every line carries the counts it was drawn from. No line proposes a change
// to damage, casualties or the winner.
function conclusions(res) {
  const d = res.drone
  const s = res.settlement
  const e = s.engine
  const out = []
  const dmgSkills = [...d.actions.bySkill.keys()].sort((a, b) => a - b)
  const keptAll = dmgSkills.every(id => (d.engine.damageSkills.get(id)?.kept || 0) > 0)
  const attackBackTotal = [...d.attackBackByCasterKind.values()].reduce((a, b) => a + b, 0)
  const keysNoAction = [...d.keysWithoutAction.values()]
  const noActionTotal = keysNoAction.reduce((a, c) => a + c.total, 0)

  out.push({ tag: 'A', text: `无人机 skillDamageMap 之和 = stat.damage：${d.band.damage.floatOnly}/${d.band.damage.unitsWithMap} 单位在 float32 带内（最大差 ${fmt(d.band.damage.maxFloatAbs)}，检测下限 ${fmt(d.band.damage.maxFloatFloor)}），带外残差 ${d.band.damage.residual} 单位` })
  out.push({ tag: 'A', text: `无人机 skillInjuredMap 之和 = stat.injured：${d.band.injured.floatOnly}/${d.band.injured.unitsWithMap} 单位在带内（最大差 ${fmt(d.band.injured.maxFloatAbs)}，检测下限 ${fmt(d.band.injured.maxFloatFloor)}），带外残差 ${d.band.injured.residual} 单位` })
  out.push({ tag: 'A', text: `无人机 damageNum = 自身带伤害命中数：${d.hitsVsDamageNum.equal}/${d.hitsVsDamageNum.withDamageNum}` })
  out.push({ tag: 'A', text: `带伤害命中只来自技能 ${dmgSkills.join('/')}（phase ${entries(d.actions.damagePhases).map(([k, v]) => `${k}×${v}`).join('，')}）；引擎 loadout 全部保留且 ratio>0：${keptAll ? '是' : '否'}（${dmgSkills.map(id => `${id}×${d.engine.damageSkills.get(id)?.kept || 0}`).join('，')}）` })
  out.push({ tag: 'A', text: `无人机施法目标 ${d.actions.targets} 个上 attackBack ${d.actions.fields.get('attackBack') || 0} 次、defense ${d.actions.fields.get('defense') || 0} 次、miss ${d.actions.fields.get('miss') || 0} 次；全语料 attackBack ${attackBackTotal} 次，均在 ${entries(d.attackBackByCasterKind).map(([k, v]) => `${k}×${v}`).join('，')} 施法的目标上` })
  out.push({ tag: 'A', text: `无人机作为带伤害命中的目标 ${d.asTarget.withDamage} 次（受击目标 ${d.asTarget.hits} 次全部无 damage 字段）；引擎中无人机 target:false、hp=Infinity，与之一致` })
  out.push({ tag: 'A', text: `无人机命中伤害含被盾吸收部分：带 shieldChange 的 ${d.actions.shield.withShield} 次命中中 shieldChange ≤ damage ${d.actions.shield.equal + d.actions.shield.less} 次、> damage ${d.actions.shield.greater} 次` })
  out.push({ tag: 'A', text: `英雄 stat.damage 与自身行动伤害和相差 0 的单位 ${d.heroExact.exact}/${d.heroExact.withDamage}：在这些单位上英雄统计不含无人机命中（无人机命中是独立的 casterIndex）` })
  out.push({ tag: 'A', text: `deadRate = Σ dead_rate_breakdown：${e.deadRateVsBreakdown.eq}/${e.deadRateVsBreakdown.n}（1e-4 内）` })
  out.push({ tag: 'A', text: `soldierSettlement：entry = Σ lostDetail[].total ${e.entry}/${s.sides}；三齐全行 dead+injured+wounded = lost ${e.partition.completeEq}/${e.partition.complete}；缺项行已知部分和 = lost ${e.partition.incompleteZero}/${e.partition.incomplete}；issues ${entries(e.issues).map(([k, v]) => `${k}×${v}`).join('，') || '无'}` })
  out.push({ tag: 'A', text: `observed survive = entry − lost + Σ woundedToRemain：${e.surviveIdentity}/${e.observedN.survive}（例外 ${e.observedN.survive - e.surviveIdentity}）` })
  out.push({ tag: 'A', text: `soldierCount = entry − lost + Σ woundedToRemain − Σ ricochetDetail.dead：带 ricochetDetail 的 ${s.ricochet.reports} 份报告中，不满足前式的 ${s.ricochet.plainFails} 个侧被修正 ${s.ricochet.fixedByRicochet} 个（样本仅 ${s.ricochet.reports} 份；引擎不读 ricochetDetail，不据此改任何数）` })
  const droppedWithHits = [...d.engine.dropped.keys()].filter(id => d.actions.bySkill.has(id)).length
  out.push({ tag: 'A', text: `引擎保留的无人机技能 ${d.engine.kept.size} 种、丢弃 ${d.engine.dropped.size} 种；带伤害技能全部保留（见上），被丢弃的技能中带伤害命中的 ${droppedWithHits} 种` })
  out.push({ tag: 'A', text: `每条 map 记录的 key 都是该无人机自己携带的技能：${d.chip.mapKeysCarried}/${d.chip.mapKeys}（未携带的 key ${d.chip.mapKeys - d.chip.mapKeysCarried} 条）` })
  const tableChips = entries(d.chip.byCfg).filter(([, c]) => c.table)
  out.push({ tag: 'A', text: `有表行的芯片（${tableChips.map(([id]) => id).join('/')}）：携带该芯片的无人机中，map key 落在候选区间内 ${tableChips.map(([id, c]) => `${id} ${c.inRange}/${c.units}`).join('、')}` })

  out.push({ tag: 'B', text: `无人机 stat.damage 中无行动对应的部分：${keysNoAction.length} 个 map key 没有带伤害行动（合计 ${fmt(noActionTotal)}），另有带伤害 key 的超出部分合计 ${fmt(d.excess.total)}（${d.excess.aboveFloor} 单位高于检测下限）；引擎对这些 key 只给 buff/盾（ratio 0）或丢弃（保留 ${d.engine.keptNoAction}、丢弃 ${d.engine.droppedNoAction} 单位次）→ 归因需换芯前后 map 或抓包` })
  const injPrefix = new Map()
  for (const key of d.injuredKeys.keys()) bump(injPrefix, Math.floor(key / 1000))
  out.push({ tag: 'B', text: `无人机 stat.injured / skillInjuredMap（${d.injuredUnits} 单位，合计 ${fmt(d.injuredTotal)}，${d.injuredKeys.size} 个 key，前缀 ${list(injPrefix)}）语义未定：无人机从不作为带伤害目标；两个候选读法（己方被吸收盾量、自身施法授予盾量）命中 ${d.hyp.sideAbsorb}/${d.hyp.units} 与 ${d.hyp.ownGrants}/${d.hyp.units}，逐 key 命中 ${d.hyp.perKeyGrants}/${d.hyp.perKeyUnits}` })
  out.push({ tag: 'B', text: `degrade 负值 ${s.degradeRows.length} 行（${entries(s.degrade).map(([k, v]) => `${k}×${v}`).join('，')}）语义未定：所在侧 ${s.degradeSides} 个，其中无 soldierCount ${e.degradeOnSides.withoutSoldierCount} 个、lost = entry ${e.degradeOnSides.allLost} 个` })
  out.push({ tag: 'B', text: `physicalDamage < 自身行动伤害和的无人机 ${d.physical.mismatch.length}/${d.physical.withStat} 单位，其中 ${d.physical.mismatchOnNoHpTarget} 个含对无 hpAfter 单位的命中；是否死亡截断未证 → 需逐次命中 HP` })
  out.push({ tag: 'B', text: `无表行的芯片 cfgId（${entries(d.chip.byCfg).filter(([, c]) => !c.table).map(([id, c]) => `${id}×${c.units}`).join('、')}）涉及 ${d.chip.unitsWithoutTableRow.size} 架无人机；它们的 map key 只能按携带技能记录，芯片到技能的对应需新版 D 表` })
  out.push({ tag: 'B', text: `hpAfter 缺省语义未定：${s.fightResult.withResult} 份有 fightResult，其中胜方侧有缺省 ${s.fightResult.winMissingHp} 份、败方侧有缺省 ${s.fightResult.loseMissingHp} 份；fightResult 自身缺省 ${s.fightResult.missing} 份` })
  out.push({ tag: 'B', text: `根结算字段无法对账：winKillSoldier ${res.root.presence.get('winKillSoldier')}/${res.root.validated}、winKillSoldierDetail ${res.root.presence.get('winKillSoldierDetail')}/${res.root.validated}、hospitalFullDeadDetail ${res.root.presence.get('hospitalFullDeadDetail')}/${res.root.validated}、ricochetDetail ${res.root.presence.get('ricochetDetail')}/${res.root.validated}、isAllKill ${res.root.presence.get('isAllKill')}/${res.root.validated} 份存在` })
  out.push({ tag: 'B', text: `injured_rate → injured、deadRate → dead 的换算未定：round(lost × Σ injured_rate_breakdown) = injured ${e.injuredRateVsInjured.round}/${e.injuredRateVsInjured.n}（±1 内 ${e.injuredRateVsInjured.within1}）；deadRate ≈ dead/lost（1e-4）${e.deadRateVsDead.near}/${e.deadRateVsDead.n}（round 相等 ${e.deadRateVsDead.round}，±1 内 ${e.deadRateVsDead.within1}）` })
  out.push({ tag: 'B', text: `seasonPvpDeadReduce ${s.season.sides}/${s.sides} 侧存在（原始字节 ${res.root.seasonPvpSides}/${res.root.validated * 2} 侧）；引擎只把它当作 adjusted 标志` })

  out.push({ tag: 'C', text: `无人机受 buff ${d.asTarget.buffChanges} 次全部来自无人机施法（${entries(d.asTarget.byCasterKind).map(([k, v]) => `${k}×${v}`).join('，')}）；enhance/weaken 非零各 ${d.statFields.get('enhance').nonzero}/${d.statFields.get('weaken').nonzero} 单位，语义未定` })
  out.push({ tag: 'C', text: `soldierSettlement survivors 冲突 ${e.surviveConflict.length} 例${e.surviveConflict.map(c => `（${c.id} 侧 ${c.side}：entry ${c.entry} − lost ${c.lost} = ${c.fromLoss}，报告 ${c.reported}，该报告 ricochetDetail.dead ${fmt(c.ricochet)}）`).join('')}` })
  out.push({ tag: 'C', text: `adjusted 且有 soldierCount 的侧 ${e.surviveAdjustedObserved} 个，其中 ${e.surviveAdjustedObserved - e.surviveIdentityAdjustedOk} 个不满足 entry − lost + Σ woundedToRemain` })
  out.push({ tag: 'C', text: `引擎 ratio 与本语料“命中伤害 ÷ 无人机攻击”中位数（口径不同：未除目标防御与状态因子，只记录；本轮攻击按 ${DRONE_FINAL ? '50099（>0）否则 50082' : '50082（>0）否则 50099'} 取）：${dmgSkills.map(id => `${id} 引擎 ${fmt(d.engine.damageSkills.get(id)?.ratio ?? null)} / 语料 ${fmt(quantile(d.hitRatio.get(id) || [], 0.5))}（n ${(d.hitRatio.get(id) || []).length}）`).join('；')}` })
  out.push({ tag: 'C', text: `携带技能末位数字 = 芯片 star：${tableChips.map(([id, c]) => `${id} ${c.carriedMainStar}/${c.units}`).join('、')}（例外未解释；RE 报告要求不默认数组下标即星级，此处为实测）` })
  out.push({ tag: 'C', text: `无人机 50082 ≠ 50099 的单位 ${d.attack.differ}/${d.attack.both}；引擎${DRONE_FINAL ? '开 droneFinalAttack：先取 50099（>0）否则 50082' : '默认取 50082（>0）否则 50099'}` })
  out.push({ tag: 'C', text: `引擎里无人机命中会进入目标的反击触发列表（src/sim41-core.js 的 recordAdamCounterTrigger 对每次命中调用，不区分施法者；反击目标选择排除 target:false 的无人机）；战报里无人机施法的 ${d.actions.targets} 个目标上 attackBack 从未出现（带伤害命中 ${d.actions.targetsWithDamage} 次）——引擎与战报可能不一致，仅记录，不改` })
  out.push({ tag: 'C', text: `无人机带伤害命中中伤害为负的 ${d.actions.negativeHits.length} 次${d.actions.negativeHits.map(h => `（${h.id} 单位 ${h.unit} 技能 ${h.skillId} 目标 ${h.target}：${h.damage}）`).join('')}` })
  out.push({ tag: 'C', text: `无人机暴击：战报 ${d.actions.critHits} 次命中带 crit、${d.statFields.get('critNum').nonzero} 单位 critNum 非零；引擎无人机 critRate 0` })
  out.push({ tag: 'C', text: `只有 1 架无人机的报告 ${d.perReport.get(1) || 0} 份；无 stat.damage 的无人机 ${d.noDamageStat} 单位` })
  out.push({ tag: 'C', text: `soldierBeforeStart Σtotal ≠ side.soldiers 的侧 ${s.beforeStart.differ}/${s.sides}（其中等于 maxSoldierCount 的 ${s.beforeStart.eqMax} 侧）；引擎不读 soldierBeforeStart` })
  out.push({ tag: 'C', text: `引擎不产出：deadRate、injuredRate 及其 breakdown、degrade 的数值、woundedToRemainDetail 的数值、hpAfter、根结算字段；引擎不读根结算字段（src/read.js 不投影）` })
  return out
}

// ---------- formatting ----------

const fmt = n => {
  if (n === null || n === undefined) return 'missing'
  if (Number.isInteger(n)) return String(n)
  const rounded = Number(n.toFixed(6))
  return Object.is(rounded, -0) ? '0' : String(rounded)
}
const pad = (s, w) => `${s}${' '.repeat(Math.max(0, w - String(s).length))}`
const pct = (n, d) => `${n}/${d}`
const list = (map, w = 0) => entries(map).map(([k, v]) => `${k}=${v}`).join(', ') || '(none)'
const quant = values => {
  const s = spread(values)
  return `n ${s.n} min ${fmt(s.min)} p25 ${fmt(quantile(values.filter(v => v !== null), 0.25))} median ${fmt(s.median)} p75 ${fmt(quantile(values.filter(v => v !== null), 0.75))} max ${fmt(s.max)}`
}

export function format(res) {
  const out = []
  const push = (...l) => out.push(l.join(' '))
  const d = res.drone
  const s = res.settlement
  const e = s.engine

  push('WL-TASK-006 drone damage channel & settlement reconciliation (read-only)')
  push('reports analysed:', res.corpus.decoded, 'listed', res.corpus.listed, 'distinct ids', res.corpus.distinctIds)
  for (const sk of res.skipped || []) push('skipped (not a supported PvP replay):', sk.error)
  push('raw root walk validated:', pct(res.root.validated, res.corpus.decoded), 'unvalidated', res.root.unvalidated)
  push('')

  push('== cross-check with scripts/report-evidence.mjs ==')
  push('agrees:', res.evidence.agrees ? 'yes' : 'NO')
  for (const x of res.evidence.diffs) push('  differs', x.name, 'evidence', fmt(x.evidence), 'here', fmt(x.here))
  push('evidence residual (damage/injured):', res.evidence.ref.residualDamage, res.evidence.ref.residualInjured)
  push('evidence degrade: reports', res.evidence.ref.reportsWithNegative, 'rows', res.evidence.ref.negativeRows, 'min', fmt(res.evidence.ref.minNegative), 'non-zero rows', res.evidence.ref.adjustRows)
  push('')

  push('== drone units ==')
  push('drone units:', d.units, 'reports with a drone:', d.reportsWithDrone, '| with both maps:', d.bothMaps, '| without stat.damage:', d.noDamageStat)
  push('drones per report:', list(d.perReport))
  push('unit index:', list(d.byIndex))
  push('heroId:', list(d.byHeroId))
  push('hpAfter present/missing/positive:', d.hpAfter.present, d.hpAfter.missing, d.hpAfter.positive, '| maxHp > 0:', d.maxHpPositive, '| opening hp > 0:', d.openingHpPositive)
  push('attack effects 50082/50099 both/onlyFinal/onlyBase/neither/differ:', d.attack.both, d.attack.onlyFinal, d.attack.onlyBase, d.attack.neither, d.attack.differ, '| engine attack missing:', d.attack.engineMissing)
  push('stat field               present  nonzero')
  for (const [f, cell] of d.statFields) push(pad(f, 26), pad(cell.present, 8), cell.nonzero)
  push('')

  push('== drone actions ==')
  push('drone actions:', d.actions.total, 'with targets:', d.actions.withTargets)
  push('by phase:', list(d.actions.byPhase))
  push('targets:', d.actions.targets, 'with damage:', d.actions.targetsWithDamage, 'without damage:', d.actions.targetsWithoutDamage, 'damage sum:', d.actions.damageSum)
  push('phases of damage-bearing hits:', list(d.actions.damagePhases))
  push('target fields seen:', list(d.actions.fields))
  push('crit hits:', d.actions.critHits)
  push('shield on damage hits: with shieldChange', d.actions.shield.withShield, 'equal to damage', d.actions.shield.equal, 'less', d.actions.shield.less, 'greater', d.actions.shield.greater)
  push('buffChanges on drone-cast targets:', d.actions.buffChanges, 'removed:', list(d.actions.buffRemoved))
  push('buffIds on drone-cast targets:', list(d.actions.buffIds))
  push('skill      hits  onHero  onGorilla  onOther  damage')
  for (const [id, row] of entries(d.actions.bySkill)) push(pad(id, 10), pad(row.hits, 6), pad(row.onHero, 8), pad(row.onGorilla, 11), pad(row.onOther, 8), fmt(row.damage))
  push(`hit damage / drone attack (${DRONE_FINAL ? '50099, else 50082' : '50082, else 50099'}), per skill — raw, before any target-side factor:`)
  for (const [id, values] of entries(d.hitRatio)) push('  skill', id, quant(values), '| engine ratio', fmt(d.engine.damageSkills.get(id)?.ratio ?? null))
  push('drone as a target: hits', d.asTarget.hits, 'with damage', d.asTarget.withDamage, 'damage', d.asTarget.damage, 'buffChanges', d.asTarget.buffChanges, 'by caster kind', list(d.asTarget.byCasterKind))
  push('buffIds on drone targets:', list(d.asTarget.buffIds))
  push('attackBack flags by caster kind (whole corpus):', list(d.attackBackByCasterKind))
  push('')

  push('== drone accounting: report positions ==')
  push(`band: |diff| within ${ULP_BAND} float32 ULP of |stat| is floating error; beyond = residual (same band as report-evidence)`)
  for (const phase of ['damage', 'injured']) {
    const b = d.band[phase]
    push(`-- ${phase}: map sum vs stat.${phase} --`)
    push('units with map', b.unitsWithMap, 'float only', b.floatOnly, 'residual', b.residual, 'stat absent', b.statAbsent,
      'max float abs', fmt(b.maxFloatAbs), 'max float ulp', fmt(b.maxFloatUlp), 'detect floor', fmt(b.maxFloatFloor), 'max residual abs', fmt(b.maxResidualAbs), 'missing detail', b.missingDetail)
    push('  missing detail: stat present', d.missingDetail[phase].statPresent, 'stat absent', d.missingDetail[phase].statAbsent)
  }
  push('residual units (beyond the band):', d.residualUnits.length)
  for (const x of d.residualUnits) push('  ', x.id, 'unit', x.index, x.phase, 'stat', fmt(x.stat), 'map sum', fmt(x.sum), 'diff', fmt(x.diff))
  push('stat.physicalDamage vs own action damage sum: with stat', d.physical.withStat, 'exact', d.physical.exact, 'within band', d.physical.withinBand, 'different', d.physical.mismatch.length, 'of which with a hit on a unit without hpAfter', d.physical.mismatchOnNoHpTarget)
  for (const m of d.physical.mismatch) push('  ', m.id, 'unit', m.index, 'physicalDamage', fmt(m.physical), 'action sum', fmt(m.actionSum), 'diff', fmt(m.diff), 'hits', m.hits)
  push('stat.damageNum vs own damage-bearing hits:', pct(d.hitsVsDamageNum.equal, d.hitsVsDamageNum.withDamageNum))
  push('stat.damage - own action damage sum:', quant(d.gap), '| negative', spread(d.gap).negative, 'zero', spread(d.gap).zero)
  push('stat.damage / own action damage sum:', quant(d.gapRatio))
  push('map keys with no damage-bearing action of that drone:')
  push('  key       units  reports  total           min             max             engine')
  for (const [key, c] of entries(d.keysWithoutAction)) push(' ', pad(key, 9), pad(c.units, 7), pad(c.reports.size, 8), pad(fmt(c.total), 15), pad(fmt(c.min), 15), pad(fmt(c.max), 15), c.keptByEngine ? `kept ratio ${fmt(c.ratio)}` : 'dropped')
  push('excess on keys that do have a damage action (map - action sum, above the unit detect floor): units', d.excess.aboveFloor, 'total', fmt(d.excess.total), quant(d.excess.values))
  push('stat.injured: units', d.injuredUnits, 'total', fmt(d.injuredTotal))
  push('skillInjuredMap keys (no drone is ever a damage target, so none of them has an action):')
  push('  key       units  reports  total           min             max             engine')
  for (const [key, c] of entries(d.injuredKeys)) push(' ', pad(key, 9), pad(c.units, 7), pad(c.reports.size, 8), pad(fmt(c.total), 15), pad(fmt(c.min), 15), pad(fmt(c.max), 15), c.keptByEngine ? `kept ratio ${fmt(c.ratio)}` : 'dropped')
  push('candidate readings of stat.injured: equals shield absorbed on its own side', pct(d.hyp.sideAbsorb, d.hyp.units), '| equals shield granted by its own injured-map skills', pct(d.hyp.ownGrants, d.hyp.units), '| per key', pct(d.hyp.perKeyGrants, d.hyp.perKeyUnits))
  push('')

  push('== chip mapping (side.chips; candidate ranges from the RE gap-fill report, an external input) ==')
  push('drone units with chips:', d.chip.unitsWithChips, 'chips per unit:', list(d.chip.perUnit))
  push('map entries whose key is a skill the drone itself carries:', pct(d.chip.mapKeysCarried, d.chip.mapKeys))
  push('drone units carrying at least one cfgId without a table row:', d.chip.unitsWithoutTableRow.size)
  push('cfgId  units  table  keyInRange  mainLastDigitEqStar  carriedMainEqStar  carriedAddEqStar  starMissing  distinctKeys')
  for (const [cfgId, c] of entries(d.chip.byCfg)) {
    push(pad(cfgId, 7), pad(c.units, 6), pad(c.table ? 'yes' : 'no', 6), pad(c.table ? c.inRange : '-', 11), pad(c.table ? c.mainStar : '-', 20), pad(c.table ? c.carriedMainStar : '-', 19), pad(c.table ? (c.table.additional ? c.carriedAddStar : 'n/a') : '-', 18), pad(c.starMissing, 12), c.keys.size)
  }
  // Units that carry the same chip set share the same key list; print each distinct list once.
  const keyGroups = new Map()
  for (const [cfgId, c] of entries(d.chip.byCfg)) {
    const signature = JSON.stringify(entries(c.keys))
    if (!keyGroups.has(signature)) keyGroups.set(signature, [])
    keyGroups.get(signature).push(cfgId)
  }
  for (const [signature, cfgIds] of keyGroups) {
    const first = d.chip.byCfg.get(cfgIds[0])
    push('  keys of the units carrying cfgId', cfgIds.join('/'), first.table ? `(${first.table.name} and the other chips of the same set)` : '(no table row)', list(first.keys))
  }
  push('')

  push('== engine accounting for the drone (static reading of src/sim4.js and src/sim41-core.js; not measured here) ==')
  push('unit: supportOf() gives the drone slot 7, hp Infinity, target false, def 0, critRate 0, critMult 1, attack num(drone.attack), skills loadoutOf(drone)')
  push('cast gate: (ak < heroes[aj] || (useDrone && me.attack > 0)) && sk.ratio > 0 && sk.enemyCount > 0 && live.length')
  push('hit: damage = attack * ratio * rate * heroFactor * spread * crit * cut * counter * statics * dealtScale * takenScale * scale; a shield absorbs part of it')
  push('booked: hero caster -> dealt[side][k]; drone caster -> dealtSupport[side] (never in result.damage)')
  push('taken: hero target -> taken[side][k]; Gorilla target -> takenSupport[side]; the drone is never a target')
  push('exposed: result.damageSupport only under opts.support; result.takenSupport only under opts.taken')
  push('shield: a drone shield skill gives sk.shield.perCast (perAttack is null for every drone skill below)')
  push('projection: players.js toPlayer() carries the drone as {id, level, skills, attack}; no stat, no map')
  push('measured through loadoutOf():')
  push('  carried skill ids', d.engine.carried.size, 'kept', d.engine.kept.size, 'dropped', d.engine.dropped.size, '| kept skill instances with ratio 0', d.engine.keptRatioZero)
  push('  skill    kept  ratio    at      every    enemyCount  gorilla  shieldPerCast')
  for (const [id, row] of entries(d.engine.damageSkills)) push(' ', pad(id, 8), pad(row.kept, 6), pad(fmt(row.ratio), 8), pad(fmt(row.at), 8), pad(fmt(row.every), 8), pad(row.enemyCount, 11), pad(row.gorilla, 8), fmt(row.shield))
  push('  dropped ids (id=unit count):', list(d.engine.droppedIds))
  push('')

  push('== settlement: report fields ==')
  push('sides:', s.sides, 'reports:', s.reports, 'sides with lostDetail:', s.sidesWithRows, 'sides with two rows:', s.sidesWithTwoRows, 'rows:', s.rows)
  push('side field presence:', list(s.sideFields))
  push('lostDetail row field   present  missing  min     max')
  for (const f of LOST_ROW_FIELDS) {
    const r = spread(s.ranges.get(f))
    push(pad(f, 22), pad(s.rowFields.get(f), 9), pad(s.rowMissing.get(f), 9), pad(fmt(r.min), 8), fmt(r.max))
  }
  push('soldierId:', list(s.soldierIds))
  push('degrade values:', list(s.degrade), 'rows', s.degradeRows.length, 'sides', s.degradeSides)
  for (const x of s.degradeRows) push('  ', x.id, 'side', x.side, JSON.stringify(x.row))
  push('deadRate present:', s.rates.deadRate.present, quant(s.rates.deadRate.values))
  push('injuredRate present:', s.rates.injuredRate.present, 'values:', list(s.rates.injuredRate.values))
  push('dead_rate_breakdown items per side:', list(s.breakdowns.deadItems), 'source ids:', list(s.breakdowns.deadSources))
  push('injured_rate_breakdown items per side:', list(s.breakdowns.injuredItems), 'source ids:', list(s.breakdowns.injuredSources))
  push('woundedToRemainDetail: sides', s.remain.sides, 'rows', s.remain.rows, 'count missing', s.remain.countMissing, 'soldierId:count', list(s.remain.values))
  push('seasonPvpDeadReduce: sides', s.season.sides, 'rows', s.season.rows)
  push('soldierBeforeStart sum == side.soldiers:', pct(s.beforeStart.eq, s.sides), 'differ', s.beforeStart.differ, 'of which equal to maxSoldierCount', s.beforeStart.eqMax)
  push('hpAfter by unit kind (all reports):', list(s.hpAfter))
  push('fightResult present/missing:', s.fightResult.present, s.fightResult.missing, 'values', list(s.fightResult.values), '| of the reports with one: winner side has a missing hpAfter', s.fightResult.winMissingHp, 'loser side has one', s.fightResult.loseMissingHp)
  push('ricochetDetail: reports', s.ricochet.reports, 'dead', s.ricochet.dead, '| sides with soldierCount in those reports', s.ricochet.sidesWithCount, 'plain identity fails', s.ricochet.plainFails, 'fixed by subtracting ricochetDetail.dead', s.ricochet.fixedByRicochet, 'still fails', s.ricochet.stillFails)
  for (const x of s.ricochet.rows) push('  ', x.id, 'side', x.side, 'entry', fmt(x.entry), 'lost', fmt(x.lost), 'remain', fmt(x.remain), 'ricochet dead', fmt(x.ricochetDead), 'identity', fmt(x.identity), 'soldierCount', fmt(x.soldierCount), x.fixed ? 'fixed' : 'NOT fixed')
  push('')

  push('== settlement: root fields src/read.js does not project (validated raw walk) ==')
  for (const [name] of ROOT_FIELDS) push(pad(name, 24), pct(res.root.presence.get(name), res.root.validated))
  push('overTime values:', list(res.root.overTime))
  for (const x of res.root.ricochetRows) push('  ricochetDetail', x.id, JSON.stringify(x.row))
  push('raw players with woundedToRemainDetail:', res.root.woundedToRemainSides, 'with seasonPvpDeadReduce:', res.root.seasonPvpSides)
  push('')

  push('== settlement: src/soldier-settlement.js on the same sides ==')
  push('entry == sum of lostDetail[].total:', pct(e.entry, s.sides))
  push('issues:', list(e.issues))
  push('adjusted:', list(e.adjusted))
  push('unit states:', list(e.states))
  push('observed vs the report field it sums: killed', pct(e.observedEq.killed, e.observedN.killed), 'hospital', pct(e.observedEq.hospital, e.observedN.hospital), 'light', pct(e.observedEq.light, e.observedN.light), 'survive', pct(e.observedEq.survive, e.observedN.survive))
  push('derived killed: zero (no dead field, residual 0)', e.derivedKilledZero, 'from a residual', e.derivedKilledResidual)
  push('survive observed == entry - lost + sum(woundedToRemain):', pct(e.surviveIdentity, e.observedN.survive), '| adjusted and observed', pct(e.surviveIdentityAdjustedOk, e.surviveAdjustedObserved))
  push('survive derived == entry - lost:', pct(e.surviveDerivedOk, e.surviveDerived), '| unknown', e.surviveUnknown, 'of which adjusted', e.surviveUnknownAdjusted, 'and lost == entry', e.surviveUnknownAllLost)
  push('survive conflict:', e.surviveConflict.length)
  for (const c of e.surviveConflict) push('  ', c.id, 'side', c.side, 'entry', fmt(c.entry), 'lost', fmt(c.lost), 'fromLoss', fmt(c.fromLoss), 'reported', fmt(c.reported), 'remain', fmt(c.remain), 'ricochet dead', fmt(c.ricochet))
  push('row partition: rows', e.partition.rows, 'complete', e.partition.complete, 'complete and equal', e.partition.completeEq, 'incomplete', e.partition.incomplete, 'incomplete with known parts == lost', e.partition.incompleteZero, 'other', e.partition.incompleteOther, 'rows without lost', e.partition.noLost)
  push('deadRate == sum(dead_rate_breakdown) within 1e-4:', pct(e.deadRateVsBreakdown.eq, e.deadRateVsBreakdown.n))
  push('deadRate vs dead/lost: within 1e-4', pct(e.deadRateVsDead.near, e.deadRateVsDead.n), 'round(lost * deadRate) == dead', pct(e.deadRateVsDead.round, e.deadRateVsDead.n), 'within 1', pct(e.deadRateVsDead.within1, e.deadRateVsDead.n))
  push('injuredRate vs injured/lost: within 1e-3', pct(e.injuredRateVsInjured.near, e.injuredRateVsInjured.n), 'round(lost * sum(injured_rate_breakdown)) == injured', pct(e.injuredRateVsInjured.round, e.injuredRateVsInjured.n), 'within 1', pct(e.injuredRateVsInjured.within1, e.injuredRateVsInjured.n))
  push('degrade sides: with soldierCount', e.degradeOnSides.withSoldierCount, 'without', e.degradeOnSides.withoutSoldierCount, '| lost == entry', e.degradeOnSides.allLost, 'otherwise', e.degradeOnSides.notAllLost)
  push('exceptions:', e.exceptions.length)
  for (const x of e.exceptions) push('  ', x.id, 'side', x.side, x.what, 'entry', fmt(x.entry), 'lost', fmt(x.lost), 'remain', fmt(x.remain), 'soldierCount', fmt(x.soldierCount))
  push('not produced by the engine: deadRate, injuredRate, both breakdowns, the degrade value, the woundedToRemainDetail counts, hpAfter, the root settlement fields')
  push('')

  push('== conclusions (A reconciled now / B needs a newer dump or a capture / C evidence insufficient) ==')
  for (const tag of ['A', 'B', 'C']) {
    const rows = res.conclusions.filter(c => c.tag === tag)
    push(`[${tag}] ${rows.length}`)
    for (const c of rows) push(`  ${tag}`, c.text)
  }
  push('counts: A', res.conclusions.filter(c => c.tag === 'A').length, 'B', res.conclusions.filter(c => c.tag === 'B').length, 'C', res.conclusions.filter(c => c.tag === 'C').length)
  return out.join('\n') + '\n'
}

export function run(listPath) {
  const corpus = loadCorpus(listPath)
  if (!corpus) return { skipped: true, text: 'skipped: no corpus list (pass a path as argv[2] or set WARLOG_DRONE_LIST); nothing was read\n' }
  const res = analyze(corpus.entries)
  res.skipped = corpus.skipped
  res.corpus.listed = corpus.listed
  return { skipped: false, res, text: format(res) }
}

const invokedDirectly = process.argv[1] && import.meta.url === `file://${process.argv[1]}`
if (invokedDirectly) {
  // Piping into `head` closes stdout early; treat EPIPE as a clean exit, not a crash.
  process.stdout.on('error', e => { if (e && e.code === 'EPIPE') process.exit(0); throw e })
  const list = resolveListPath(process.argv[2])
  if (!list) {
    process.stdout.write('skipped: no corpus list (pass a path as argv[2] or set WARLOG_DRONE_LIST); nothing was read\n')
    process.exitCode = 0
  } else {
    try {
      const { text } = run(list)
      process.stdout.write(text)
    } catch (err) {
      // The path is deliberately not echoed: it is machine-specific.
      // Only the error code is printed: a Node message would repeat the absolute path.
      process.stderr.write(`cannot read the corpus: ${(err && err.code) || 'error'}\n`)
      process.exitCode = 1
    }
  }
}
