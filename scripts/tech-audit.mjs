// WL-TECH-STEP01 read-only audit: what the engine reads of a side's technology (科技), what it
// does not read, and which technology products are unmodelled.
//
// For every side of every report in a corpus this tool answers, from the report alone:
//   (1) which technology-related ids the engine reads off the unit effect lists, and the values
//       it reads - measured through the engine's own readers (lineUp4, resistOf, attackOf ...),
//       not assumed;
//   (2) which technology ids the side carries in `scienceEffects` that no unit on the side
//       reads, with the value and the reason (the channel table of
//       src/sim41-tech-input-note.js, transcribed from the research report);
//   (3) the unmodelled T1 / T2 products per hero and the context nodes per side. Every one of
//       them is labelled "语义未决" (semantics undecided): this tool never says a product is in
//       effect, and the engine is not touched by anything here;
//   (4) the summary counts, including the numbers the research report
//       (WL-TECH-RESEARCH-20261231-REPORT.md, sections 2-4) published, each next to what this
//       corpus measures. A number that does not match is printed as a mismatch, never adjusted.
//
// This file never mutates a report and never changes the engine, a fit table or a test. It reads
// the normalized objects `src/read.js` returns and calls engine readers as pure functions. A
// value that is absent stays absent (`null`), never coerced to zero. Output ordering and number
// rendering are fixed, so two runs over the same input are byte-identical.
//
// Portability: the corpus location is NEVER hardcoded here. The list path comes from an
// explicit argument or the WARLOG_TECH_LIST environment variable. The list file is an external,
// machine-specific manifest of .bin paths; this repo stores no absolute paths, account names or
// session identifiers, and this tool prints none. Account identity is used in memory only, to
// pair two sides of the same account; it is never written.
//
// Run:  node scripts/tech-audit.mjs <scan-list.txt> [--json] [--summary]
//   or: WARLOG_TECH_LIST=<scan-list.txt> node scripts/tech-audit.mjs
// With no list at all the tool prints why it skipped and exits 0. With a list that cannot be
// read (the list itself or any listed file) it fails with a non-zero exit code.

import { readFileSync } from 'node:fs'
import os from 'node:os'
import { read } from '../src/read.js'
import { lineUp4 } from '../src/sim4.js'
import { resistOf, REDUCE_TAKEN, RESIST_ALL, RESIST_PHYSICAL, RESIST_ENERGY, DAMAGE_REDUCTION } from '../src/scalemodel.js'
import { ATTACK, DEFENSE, CRIT_RATE, CRIT_DAMAGE } from '../src/sim.js'
import { CRIT_CHANCE_TAKEN, CRIT_DAMAGE_TAKEN } from '../src/critmodel.js'
import { heroArmy } from '../src/lookup.js'
import { buffName } from '../src/buffs.js'
import { TECH_TROOP_BOOST, TECH_CHANNELS, TECH_EFFECT_CLASS, techEffectClass, techRowsOf } from '../src/sim41-tech-input-note.js'

const num = v => (typeof v === 'number' && Number.isFinite(v) ? v : 0)
const fx = (v, d = 4) => (v == null ? '-' : Number(v).toFixed(d))
const UNDECIDED = '语义未决'

// The counter boost src/sim4.js reads through staticFields (COUNTER_BOOST there is not
// exported). The audit checks the value the engine reports against the unit effect of this id.
const COUNTER_BOOST = 50151
// Every unit effect id the engine reads besides the technology ones, with the field of the
// line-up unit the engine's reader fills in (lineUp4 calls attackOf / defenseOf / critRateOf /
// critMultOf of src/sim.js for the first four). None of these is a technology id in the corpus;
// they are listed so that "what the engine reads off a unit" is a fixed list and not "whatever
// a report happens to carry".
const OTHER_READERS = [
  { id: ATTACK, reader: 'lineUp4.attack (attackOf)', of: u => num(u.attack) },
  { id: DEFENSE, reader: 'lineUp4.def (defenseOf)', of: u => num(u.def) },
  { id: CRIT_RATE, reader: 'lineUp4.critRate (critRateOf)', of: u => num(u.critRate) },
  { id: CRIT_DAMAGE, reader: 'lineUp4.critMult (critMultOf)', of: u => num(u.critMult) },
  { id: COUNTER_BOOST, reader: 'staticFields.counterBoost', of: u => num(u.counterBoost) },
  { id: CRIT_CHANCE_TAKEN, reader: 'staticFields.critTaken', of: u => num(u.critTaken?.get(CRIT_CHANCE_TAKEN)) },
  { id: CRIT_DAMAGE_TAKEN, reader: 'staticFields.critTaken', of: u => num(u.critTaken?.get(CRIT_DAMAGE_TAKEN)) },
  { id: RESIST_ALL, reader: 'resistOf', of: u => num(u.res?.[RESIST_ALL]) },
  { id: RESIST_PHYSICAL, reader: 'resistOf', of: u => num(u.res?.[RESIST_PHYSICAL]) },
  { id: RESIST_ENERGY, reader: 'resistOf', of: u => num(u.res?.[RESIST_ENERGY]) },
  { id: DAMAGE_REDUCTION, reader: 'resistOf', of: u => num(u.res?.[DAMAGE_REDUCTION]) }
]

// The unmodelled channels of the research report, section 6.
// T1 shared factors: every hero, whatever its troop type.
const T1_SHARED = [75150, 75156, 75950, 75954, 75955]
// T1 own-troop attack, T1 own-troop damage (three nodes each, summed inside the group as the
// research report's section 7 does) and T2 own-troop damage reduction.
const T1_OWN_ATTACK = { tank: 75166, missile: 75167, air: 75168 }
const T1_OWN_DAMAGE = { tank: [75957, 75962, 75965], missile: [75958, 75963, 75966], air: [75959, 75964, 75967] }
const T2_OWN_REDUCTION = { tank: 76151, missile: 76152, air: 76153 }
// Context nodes: which one applies depends on the side's role (side 0 attacks, side 1 defends).
const CONTEXT_NODES = [
  { key: 'pvp-attacker', id: 75172, role: 0 },
  { key: 'pvp-defender', id: 75173, role: 1 },
  { key: 'siege-assault', id: 75159, role: 0 },
  { key: 'base-defense', id: 75152, role: 1 }
]
const STACKING = 'assumed: own-troop damage ids summed inside the group, groups multiplied (question 3 undecided)'

// ---------- corpus loading ----------

// Explicit argument wins, then the environment variable. null means "no corpus given".
export function resolveListPath(explicit) {
  const value = (explicit || process.env.WARLOG_TECH_LIST || '').trim()
  return value.length ? value : null
}

export function expandHome(file) {
  const home = os.homedir()
  return file.startsWith('~/') ? home + file.slice(1) : file
}

// Decode every listed .bin with src/read.js. Reading the bytes is NOT caught: a list that
// points at a file that cannot be read is an error, not a corpus. Only a file that read()
// rejects (not a supported single-field PvP replay) is skipped, and it is skipped without its
// path, so nothing machine-specific can reach the output.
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
    entries.push({ report })
  }
  entries.sort((a, b) => (a.report.id < b.report.id ? -1 : a.report.id > b.report.id ? 1 : 0))
  return { entries, reports: entries.map(e => e.report), skipped, listed: lines.length }
}

// ---------- helpers ----------

// The value a unit carries for one effect id, or null when it carries none. The engine's
// readers coerce a non-finite value to 0; a non-finite value here is counted, not hidden.
function unitValue(unit, id) {
  const e = (unit?.effects || []).find(x => x.effectId === id)
  if (!e) return null
  return typeof e.value === 'number' && Number.isFinite(e.value) ? e.value : null
}

function range(values) {
  const v = values.filter(x => x != null)
  if (!v.length) return null
  return { min: Math.min(...v), max: Math.max(...v), n: v.length }
}

function median(values) {
  const v = values.filter(x => x != null).sort((a, b) => a - b)
  if (!v.length) return null
  const m = v.length >> 1
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2
}

const sideOfUnit = u => (u.index >= 1 && u.index <= 5 ? 0 : u.index >= 6 && u.index <= 10 ? 1
  : u.index === 11 || u.index === 13 ? 0 : u.index === 12 || u.index === 14 ? 1 : -1)

// ---------- one side ----------

export function sideView(report, j) {
  const side = report.sides[j]
  const heroes = side.heroes || []
  const lineup = lineUp4(side)
  const tech = techRowsOf(side)
  const mismatches = []

  // (1) What the engine reads that is a technology id, measured through the engine's readers.
  const read = []
  const readIds = new Set()
  heroes.forEach((hero, k) => {
    const unit = lineup[k]
    const army = unit.army
    const boostId = army ? TECH_TROOP_BOOST[army] : null
    const rows = []
    if (boostId != null) {
      const carried = unitValue(hero, boostId)
      // The engine reads the boost only when the unit carries the id; otherwise it is 0.
      if (carried != null) rows.push({ id: boostId, value: unit.boost, unitValue: carried, reader: 'lineUp4.boost' })
      if (unit.boost !== num(carried)) mismatches.push({ hero: hero.id, id: boostId, engine: unit.boost, unit: carried })
    }
    const res = resistOf(hero)
    const taken = unitValue(hero, REDUCE_TAKEN)
    if (taken != null) rows.push({ id: REDUCE_TAKEN, value: res[REDUCE_TAKEN], unitValue: taken, reader: 'resistOf' })
    if (res[REDUCE_TAKEN] !== num(taken)) mismatches.push({ hero: hero.id, id: REDUCE_TAKEN, engine: res[REDUCE_TAKEN], unit: taken })
    for (const r of rows) {
      readIds.add(r.id)
      read.push({ hero: hero.id, slot: k + 1, army, ...r, name: buffName(r.id), techValue: tech.get(r.id)?.hasValue ? tech.get(r.id).value : null })
    }
  })
  // The Gorilla stands on the field as a target, so the scale reads its effect list too.
  const gorilla = side.gorilla && Number(side.gorilla.hp ?? side.gorilla.maxHp) > 0 ? side.gorilla : null
  if (gorilla) {
    const res = resistOf(gorilla)
    const taken = unitValue(gorilla, REDUCE_TAKEN)
    if (taken != null) {
      readIds.add(REDUCE_TAKEN)
      read.push({ hero: gorilla.id, slot: null, army: null, id: REDUCE_TAKEN, name: buffName(REDUCE_TAKEN), value: res[REDUCE_TAKEN], unitValue: taken, reader: 'resistOf', unit: 'gorilla', techValue: tech.get(REDUCE_TAKEN)?.hasValue ? tech.get(REDUCE_TAKEN).value : null })
    }
    if (res[REDUCE_TAKEN] !== num(taken)) mismatches.push({ hero: gorilla.id, id: REDUCE_TAKEN, engine: res[REDUCE_TAKEN], unit: taken })
  }

  // (1b) Every other unit effect id the engine reads, with the value the engine reports. These
  // are not technology ids; `engineMatchesUnit` says the engine's value is the unit's value.
  // critRateOf clamps to [0, 1] and critMultOf floors at 1, so a difference on those two ids is
  // counted apart (`clamped`) instead of as a mismatch.
  const clampedIds = new Set([CRIT_RATE, CRIT_DAMAGE])
  const others = OTHER_READERS.map(r => {
    const values = heroes.map((hero, k) => ({ carried: unitValue(hero, r.id), engine: r.of(lineup[k]) }))
      .filter(x => x.carried != null)
    const different = values.filter(x => num(x.carried) !== x.engine).length
    return {
      id: r.id, name: buffName(r.id), reader: r.reader, carried: range(values.map(x => x.carried)),
      engine: range(values.map(x => x.engine)), different, clamped: clampedIds.has(r.id)
    }
  })

  // (2) Technology ids no unit on the side reads.
  const unread = []
  for (const r of tech.values()) {
    if (readIds.has(r.id)) continue
    const cls = techEffectClass(r.id)
    let reason = cls.reason
    if (cls.channel === 'engine') reason = r.id === REDUCE_TAKEN ? '引擎不读该 id（本 side 无单位携带该效果）' : '引擎不读该 id（本 side 无对应兵种英雄）'
    const onUnits = range(heroes.map(h => unitValue(h, r.id)))
    unread.push({ id: r.id, name: buffName(r.id), techValue: r.hasValue ? r.value : null, rows: r.rows, rowsWithoutValue: r.rowsWithoutValue, channel: cls.channel, reason, unitValue: onUnits })
  }
  unread.sort((a, b) => a.id - b.id)

  // (3) Unmodelled products. Unit values fold every source (technology, skin, decoration ...);
  // the technology-only value is the `scienceEffects` value. Both are shown; neither is applied.
  const products = heroes.map((hero, k) => {
    const army = lineup[k].army
    const factors = []
    const factor = (id, group = null) => ({ id, group, unit: unitValue(hero, id), tech: tech.get(id)?.hasValue ? tech.get(id).value : null })
    for (const id of T1_SHARED) factors.push(factor(id))
    if (army) factors.push(factor(T1_OWN_ATTACK[army], 'own-troop'))
    const ownDamage = army ? T1_OWN_DAMAGE[army] : []
    const unitSum = ownDamage.reduce((n, id) => n + num(unitValue(hero, id)), 0)
    const techSum = ownDamage.reduce((n, id) => n + num(tech.get(id)?.value), 0)
    const anyUnit = ownDamage.some(id => unitValue(hero, id) != null)
    const anyTech = ownDamage.some(id => tech.get(id)?.hasValue)
    const groupFactor = {
      id: ownDamage.join('+'), group: 'own-troop-damage',
      unit: anyUnit ? unitSum : null, tech: anyTech ? techSum : null
    }
    const t1Factors = [...factors, groupFactor]
    const product = (pick, sign) => t1Factors.reduce((p, f) => p * (1 + sign * num(pick(f))), 1)
    const reduction = army ? [T2_OWN_REDUCTION[army]] : []
    const t2 = reduction.map(id => ({ id, unit: unitValue(hero, id), tech: tech.get(id)?.hasValue ? tech.get(id).value : null }))
    return {
      hero: hero.id, slot: k + 1, army, semantics: UNDECIDED, stacking: STACKING,
      t1: { factors: t1Factors, unitProduct: product(f => f.unit, 1), techProduct: product(f => f.tech, 1) },
      t2: {
        factors: t2,
        unitProduct: t2.reduce((p, f) => p * (1 - num(f.unit)), 1),
        techProduct: t2.reduce((p, f) => p * (1 - num(f.tech)), 1)
      }
    }
  })
  const context = CONTEXT_NODES.map(node => ({
    key: node.key, id: node.id, name: buffName(node.id), semantics: UNDECIDED,
    roleApplies: node.role === j,
    tech: tech.get(node.id)?.hasValue ? tech.get(node.id).value : null,
    unitValue: range(heroes.map(h => unitValue(h, node.id)))
  }))

  const counts = {
    techIds: tech.size,
    readIds: readIds.size,
    readEntries: read.length,
    unreadIds: unread.length,
    unreadByChannel: Object.fromEntries(TECH_CHANNELS.filter(c => c !== 'engine').map(c => [c, unread.filter(u => u.channel === c).length])),
    engineMismatches: mismatches.length,
    otherReaderDifferences: others.filter(o => !o.clamped).reduce((n, o) => n + o.different, 0),
    clampedDifferences: others.filter(o => o.clamped).reduce((n, o) => n + o.different, 0)
  }
  return {
    report: report.id, side: j, role: j === 0 ? 'attacker' : 'defender', type: report.type ?? null,
    techPower: side.tech ?? null, power: side.power ?? null,
    techIdList: [...tech.keys()].sort((a, b) => a - b), read, others, unread, products, context, counts, mismatches
  }
}

// ---------- corpus-level numbers ----------

// The unit effect list against the sum of every source the battle mail folds into the side.
export function foldingOf(reports) {
  const out = { comparisons: 0, equal: 0, unitAbove: 0, unitBelow: 0, unitMissing: 0, equalToTechOnly: 0, heroUnits: 0, heroesWithAnyTechId: 0 }
  for (const report of reports) {
    for (let j = 0; j < 2; j++) {
      const side = report.sides[j]
      const byId = new Map()
      const get = id => { let o = byId.get(id); if (!o) byId.set(id, o = { tech: 0, all: 0 }); return o }
      for (const e of side.scienceEffects || []) if (typeof e.val === 'number') get(e.id).tech += e.val
      for (const b of side.buffs || []) if (typeof b.val === 'number') get(b.id).all += b.val
      for (const u of report.units) {
        if (sideOfUnit(u) !== j || u.unitType !== 1) continue
        out.heroUnits++
        const ue = new Map((u.effects || []).map(e => [e.effectId, e.value]))
        let any = false
        for (const [id, o] of byId) {
          if (!ue.has(id)) { out.unitMissing++; continue }
          any = true
          out.comparisons++
          const d = ue.get(id) - o.all
          if (Math.abs(d) < 1e-4) out.equal++
          else if (d > 0) out.unitAbove++
          else out.unitBelow++
          if (Math.abs(ue.get(id) - o.tech) < 1e-4) out.equalToTechOnly++
        }
        if (any) out.heroesWithAnyTechId++
      }
    }
  }
  return out
}

// Two sides of the same account with the same line-up, the same configuration and the same
// other power sources, whose technology power differs: do the five power tabs move?
// The account key never leaves this function.
export function pairsOf(reports) {
  const sides = []
  for (const report of reports) {
    for (let j = 0; j < 2; j++) {
      const s = report.sides[j]
      const tab = Object.fromEntries((s.powerTabMap || []).map(t => [t.key, t.value]))
      sides.push({
        report: report.id, side: j, account: String(s.name) + '#' + String(s.server),
        tech: s.tech ?? null, power: s.power ?? null, tab,
        heroes: (s.heroes || []).map(h => ({
          id: h.id,
          config: [h.level, h.star, h.weapon, JSON.stringify(h.weaponStrengthen || []),
            JSON.stringify((h.gear || []).map(g => [g.equipId, g.equipLv, g.promote]).sort())].join('|')
        })),
        drone: s.drone, chip: s.chip,
        gorilla: s.gorilla ? [s.gorilla.id, s.gorilla.level, s.gorilla.rankLv].join('/') : null,
        soldiers: s.soldiers, maxSoldierCount: s.maxSoldierCount, form: s.form, decor: s.decor, card: s.card?.power
      })
    }
  }
  const byAccount = new Map()
  for (const s of sides) { if (!byAccount.has(s.account)) byAccount.set(s.account, []); byAccount.get(s.account).push(s) }
  const pairs = []
  const accountsSeen = new Set()
  for (const [account, group] of byAccount) {
    for (let a = 0; a < group.length; a++) for (let b = a + 1; b < group.length; b++) {
      const A = group[a], B = group[b]
      if (A.tech == null || B.tech == null) continue
      if (A.heroes.length !== B.heroes.length || !A.heroes.every((h, i) => h.id === B.heroes[i].id && h.config === B.heroes[i].config)) continue
      if (A.drone !== B.drone || A.chip !== B.chip || A.gorilla !== B.gorilla || A.soldiers !== B.soldiers ||
          A.maxSoldierCount !== B.maxSoldierCount || A.form !== B.form || A.decor !== B.decor || A.card !== B.card) continue
      if (A.tech === B.tech) continue
      accountsSeen.add(account)
      const tabDelta = [1, 2, 3, 4, 5].map(k => num(B.tab[k]) - num(A.tab[k]))
      pairs.push({
        a: { report: A.report, side: A.side }, b: { report: B.report, side: B.side },
        techPowerDelta: B.tech - A.tech, powerDelta: num(B.power) - num(A.power), tabDelta,
        tabsUnchanged: tabDelta.every(d => d === 0)
      })
    }
  }
  return { pairs, accounts: accountsSeen.size }
}

export function analyze(reports) {
  const sideViews = []
  for (const report of reports) for (let j = 0; j < 2; j++) sideViews.push(sideView(report, j))

  // Unit effect rows, and how many carry a `reasons` field.
  let units = 0, unitEffectRows = 0, rowsWithReasons = 0, nonFiniteValues = 0, duplicateIdUnits = 0
  for (const report of reports) {
    for (const u of report.units) {
      units++
      const ids = (u.effects || []).map(e => e.effectId)
      if (new Set(ids).size !== ids.length) duplicateIdUnits++
      for (const e of u.effects || []) {
        unitEffectRows++
        if (e.reasons !== undefined && e.reasons !== null) rowsWithReasons++
        if (typeof e.value !== 'number' || !Number.isFinite(e.value)) nonFiniteValues++
      }
    }
  }

  // Technology rows and ids.
  const idStats = new Map()
  let techRows = 0, techRowsWithValue = 0, techRowsWithoutValue = 0
  const perSideCounts = []
  for (const report of reports) {
    for (let j = 0; j < 2; j++) {
      const rows = report.sides[j].scienceEffects || []
      perSideCounts.push(rows.length)
      for (const e of rows) {
        techRows++
        if (typeof e.val !== 'number' || !Number.isFinite(e.val)) { techRowsWithoutValue++; continue }
        techRowsWithValue++
        let o = idStats.get(e.id)
        if (!o) idStats.set(e.id, o = { id: e.id, name: buffName(e.id), sides: 0, min: Infinity, max: -Infinity, values: new Set(), inUnitEffects: 0 })
        o.sides++; o.min = Math.min(o.min, e.val); o.max = Math.max(o.max, e.val); o.values.add(e.val.toFixed(4))
      }
    }
  }
  for (const report of reports) for (const u of report.units) for (const e of u.effects || []) {
    const o = idStats.get(e.effectId)
    if (o) o.inUnitEffects++
  }
  const techIds = [...idStats.values()].sort((a, b) => b.sides - a.sides || a.id - b.id)
    .map(o => ({ ...o, distinctValues: o.values.size, channel: techEffectClass(o.id).channel, inTable: Object.hasOwn(TECH_EFFECT_CLASS, o.id) }))

  // Power identities of section 3.
  let powerSides = 0, powerEqualsArmyStart = 0, tabSides = 0, powerEqualsTabs = 0, tab2EqualsSoldier = 0, soldierPowerSides = 0
  for (const report of reports) for (let j = 0; j < 2; j++) {
    const s = report.sides[j]
    if (s.power != null) { powerSides++; if (s.power === s.armyStartPower) powerEqualsArmyStart++ }
    const tab = Object.fromEntries((s.powerTabMap || []).map(t => [t.key, t.value]))
    if (Object.keys(tab).length) {
      tabSides++
      const sum = [1, 2, 3, 4, 5].reduce((n, k) => n + num(tab[k]), 0)
      if (Math.abs(sum - num(s.power)) <= 3) powerEqualsTabs++
      if (s.soldierPower != null) { soldierPowerSides++; if (tab[2] === s.soldierPower) tab2EqualsSoldier++ }
    }
  }

  const folding = foldingOf(reports)
  const { pairs, accounts } = pairsOf(reports)
  const four = [75153, 75154, 75155, REDUCE_TAKEN]
  const sidesWithFourInTech = sideViews.filter(v => four.every(id => v.techIdList.includes(id))).length
  const sidesWhereEveryHeroReadsItsTroopBoost = sideViews.filter(v =>
    v.products.length > 0 && new Set(v.read.filter(r => r.reader === 'lineUp4.boost').map(r => r.slot)).size === v.products.length).length
  const sidesWithTechRows = sideViews.filter(v => v.counts.techIds > 0).length

  const t1Unit = sideViews.flatMap(v => v.products.map(p => p.t1.unitProduct))
  const t1Tech = sideViews.flatMap(v => v.products.map(p => p.t1.techProduct))
  const t2Unit = sideViews.flatMap(v => v.products.map(p => p.t2.unitProduct))
  const t2Tech = sideViews.flatMap(v => v.products.map(p => p.t2.techProduct))
  const sortedCounts = [...perSideCounts].sort((a, b) => a - b)

  const summary = {
    reports: reports.length,
    sides: sideViews.length,
    units, unitEffectRows, rowsWithReasons, nonFiniteValues, duplicateIdUnits,
    techRows, techRowsWithValue, techRowsWithoutValue,
    techIds: techIds.length,
    techIdsInTable: techIds.filter(t => t.inTable).length,
    techIdsByChannel: Object.fromEntries(TECH_CHANNELS.map(c => [c, techIds.filter(t => t.channel === c).length])),
    techRowsPerSide: { min: sortedCounts[0], median: median(sortedCounts), max: sortedCounts[sortedCounts.length - 1] },
    sidesWithTechRows,
    sidesWithFourIdsInTech: sidesWithFourInTech,
    sidesWhereEveryHeroReadsItsTroopBoost,
    sidesWithReadTroopBoost: sideViews.filter(v => v.read.some(r => r.reader === 'lineUp4.boost')).length,
    sidesWithReadReduceTaken: sideViews.filter(v => v.read.some(r => r.reader === 'resistOf')).length,
    engineMismatches: sideViews.reduce((n, v) => n + v.counts.engineMismatches, 0),
    otherReaderDifferences: sideViews.reduce((n, v) => n + v.counts.otherReaderDifferences, 0),
    clampedDifferences: sideViews.reduce((n, v) => n + v.counts.clampedDifferences, 0),
    folding,
    pairs: pairs.length,
    pairAccounts: accounts,
    pairsTabsUnchanged: pairs.filter(p => p.tabsUnchanged).length,
    pairsTabsChanged: pairs.filter(p => !p.tabsUnchanged).length,
    pairsTabsChangedEqualPowerDelta: pairs.filter(p => !p.tabsUnchanged && p.tabDelta.reduce((n, d) => n + d, 0) === p.powerDelta).length,
    powerSides, powerEqualsArmyStart, tabSides, powerEqualsTabs, soldierPowerSides, tab2EqualsSoldier,
    unmodelledProducts: {
      semantics: UNDECIDED, stacking: STACKING, heroes: t1Unit.length,
      t1Unit: range(t1Unit), t1Tech: range(t1Tech), t2Unit: range(t2Unit), t2Tech: range(t2Tech),
      t1UnitMedian: median(t1Unit), t1TechMedian: median(t1Tech), t2UnitMedian: median(t2Unit), t2TechMedian: median(t2Tech)
    }
  }

  // The research report's published numbers next to what this corpus measures.
  const reproduction = [
    { metric: 'sides whose scienceEffects carry 75153/75154/75155/76050', report: '292/294', measured: `${sidesWithFourInTech}/${sideViews.length}`, match: sidesWithFourInTech === 292 && sideViews.length === 294 },
    { metric: '(unit, id) comparisons of a unit effect against the sum of its sources', report: '93117', measured: String(folding.comparisons), match: folding.comparisons === 93117 },
    { metric: 'of those, unit value == sum of sources (difference < 1e-4)', report: '64797', measured: String(folding.equal), match: folding.equal === 64797 },
    { metric: 'unit effect rows carrying a reasons field', report: '0/263098', measured: `${rowsWithReasons}/${unitEffectRows}`, match: rowsWithReasons === 0 && unitEffectRows === 263098 },
    { metric: 'same-account pairs whose technology power differs', report: '80', measured: String(pairs.length), match: pairs.length === 80 },
    { metric: 'of those pairs, five power tabs all unchanged', report: '80', measured: String(summary.pairsTabsUnchanged), match: summary.pairsTabsUnchanged === 80 },
    { metric: 'distinct technology effect ids', report: '78', measured: String(techIds.length), match: techIds.length === 78 },
    { metric: 'accounts behind those pairs', report: '6', measured: String(accounts), match: accounts === 6 },
    { metric: 'scienceEffects rows (projection of the decodable reports)', report: '17677', measured: String(techRows), match: techRows === 17677 },
    { metric: 'scienceEffects rows with a value', report: '17614', measured: String(techRowsWithValue), match: techRowsWithValue === 17614 },
    { metric: 'scienceEffects rows without a value', report: '476', measured: String(techRowsWithoutValue), match: techRowsWithoutValue === 476 }
  ]
  return { summary, reproduction, techIds, sideViews, pairs }
}

// ---------- output ----------

const pad = (s, n) => String(s).padEnd(n)
const lpad = (s, n) => String(s).padStart(n)

export function format(res, { summaryOnly = false } = {}) {
  const out = []
  const push = (...a) => out.push(...a)
  const s = res.summary
  if (s.listed != null) push(`listed ${s.listed} files, decoded ${s.reports}, rejected by read() ${s.rejected}`)
  push('== tech audit: summary ==')
  push(`reports ${s.reports}, sides ${s.sides}, units ${s.units}, unit effect rows ${s.unitEffectRows} (with reasons ${s.rowsWithReasons}, non-finite values ${s.nonFiniteValues}, units with a duplicate effect id ${s.duplicateIdUnits})`)
  push(`scienceEffects rows ${s.techRows}: with a value ${s.techRowsWithValue}, without a value ${s.techRowsWithoutValue}; distinct ids ${s.techIds} (in the channel table ${s.techIdsInTable}); rows per side min/median/max ${s.techRowsPerSide.min}/${s.techRowsPerSide.median}/${s.techRowsPerSide.max}`)
  push(`sides with scienceEffects rows ${s.sidesWithTechRows}; sides whose scienceEffects carry 75153/75154/75155/76050 ${s.sidesWithFourIdsInTech}; sides where every hero reads its own troop boost ${s.sidesWhereEveryHeroReadsItsTroopBoost}; sides with a troop boost read ${s.sidesWithReadTroopBoost}; sides with 76050 read ${s.sidesWithReadReduceTaken}`)
  push(`engine reader vs unit effect value mismatches (technology ids): ${s.engineMismatches}; other ids the engine reads, differences: ${s.otherReaderDifferences} (crit rate / crit damage, which the readers clamp: ${s.clampedDifferences})`)
  push(`ids by channel: ${JSON.stringify(s.techIdsByChannel)}`)
  push('')
  push('== reproduction of the research report\'s numbers (a mismatch is printed, never adjusted) ==')
  for (const r of res.reproduction) push(`${r.match ? 'match   ' : 'MISMATCH'}  ${pad(r.metric, 78)} report ${pad(r.report, 9)} measured ${r.measured}`)
  push('')
  push('== unit effect list vs the sum of its sources (all sides) ==')
  push(`hero units ${s.folding.heroUnits}, heroes carrying at least one id the side has a source for ${s.folding.heroesWithAnyTechId}`)
  push(`(unit, id) comparisons ${s.folding.comparisons}: equal (<1e-4) ${s.folding.equal}, unit above ${s.folding.unitAbove}, unit below ${s.folding.unitBelow}, unit missing ${s.folding.unitMissing}; equal to the technology value alone ${s.folding.equalToTechOnly}`)
  push('')
  push('== same-account pairs with a technology power change ==')
  push(`pairs ${s.pairs} over ${s.pairAccounts} accounts; five power tabs all unchanged ${s.pairsTabsUnchanged}; a tab changed ${s.pairsTabsChanged} (of which the tab change equals the power change ${s.pairsTabsChangedEqualPowerDelta})`)
  for (const p of res.pairs.filter(p => !p.tabsUnchanged)) {
    push(`  ${p.a.report}/${p.a.side} -> ${p.b.report}/${p.b.side}: technology power ${p.techPowerDelta}, power ${p.powerDelta}, tab deltas ${p.tabDelta.join('/')}`)
  }
  push('')
  push('== power identities (section 3) ==')
  push(`power == armyStartPower ${s.powerEqualsArmyStart}/${s.powerSides}; power == sum of five tabs (within 3) ${s.powerEqualsTabs}/${s.tabSides}; tab2 == soldierPower ${s.tab2EqualsSoldier}/${s.soldierPowerSides}`)
  push('')
  push(`== unmodelled products over ${s.unmodelledProducts.heroes} heroes (${UNDECIDED}; nothing here is applied) ==`)
  const u = s.unmodelledProducts
  push(`stacking ${u.stacking}`)
  push(`T1 own-troop + shared, unit values (all sources): min ${fx(u.t1Unit?.min)} median ${fx(u.t1UnitMedian)} max ${fx(u.t1Unit?.max)}`)
  push(`T1 own-troop + shared, technology values only:    min ${fx(u.t1Tech?.min)} median ${fx(u.t1TechMedian)} max ${fx(u.t1Tech?.max)}`)
  push(`T2 own-troop, unit values (all sources):          min ${fx(u.t2Unit?.min)} median ${fx(u.t2UnitMedian)} max ${fx(u.t2Unit?.max)}`)
  push(`T2 own-troop, technology values only:             min ${fx(u.t2Tech?.min)} median ${fx(u.t2TechMedian)} max ${fx(u.t2Tech?.max)}`)
  push('')
  push('== technology effect ids (side count, distinct values, range, channel, unit effect rows) ==')
  for (const t of res.techIds) {
    push(`${pad(t.id, 6)} ${lpad(t.sides, 3)} ${lpad(t.distinctValues, 3)} ${pad(fx(t.min), 9)} ${pad(fx(t.max), 9)} ${pad(t.channel, 13)} ${lpad(t.inUnitEffects, 5)}  ${t.name}`)
  }
  push('')
  if (summaryOnly) return out.join('\n') + '\n'

  push('== per side ==')
  for (const v of res.sideViews) {
    push(`-- report ${v.report} side ${v.side} (${v.role}, type ${v.type ?? 'none'}) tech ids ${v.counts.techIds}, read ids ${v.counts.readIds} (${v.counts.readEntries} entries), unread ids ${v.counts.unreadIds}, reader mismatches ${v.counts.engineMismatches}`)
    push('  engine-read technology ids (unit effect list; value = what the engine reads, tech = the scienceEffects value):')
    if (!v.read.length) push('    (none)')
    for (const r of v.read) {
      push(`    ${pad(r.unit === 'gorilla' ? 'gorilla' : 'hero ' + r.slot, 8)} #${pad(r.hero, 6)} ${pad(r.army ?? '-', 8)} ${pad(r.id, 6)} ${pad(r.name, 34)} value ${pad(fx(r.value), 8)} tech ${fx(r.techValue)}  [${r.reader}]`)
    }
    push('  other unit effect ids the engine reads (not technology ids):')
    for (const o of v.others) {
      if (!o.carried) continue
      push(`    ${pad(o.id, 6)} ${pad(o.name, 46)} heroes ${pad(o.carried.n, 2)} value ${pad(fx(o.carried.min), 12)}..${pad(fx(o.carried.max), 12)} [${o.reader}]`)
    }
    push('  technology ids no unit on this side reads:')
    if (!v.unread.length) push('    (none)')
    for (const x of v.unread) {
      const unit = x.unitValue ? `unit ${fx(x.unitValue.min)}..${fx(x.unitValue.max)} on ${x.unitValue.n} heroes` : 'unit -'
      push(`    ${pad(x.id, 6)} ${pad(x.name, 46)} tech ${pad(fx(x.techValue), 8)} ${pad(x.channel, 13)} ${pad(unit, 36)} ${x.reason}`)
    }
    push(`  unmodelled products (${UNDECIDED}; not applied):`)
    for (const p of v.products) {
      const f = p.t1.factors.filter(x => x.unit != null || x.tech != null)
        .map(x => `${x.id} unit ${fx(x.unit)} tech ${fx(x.tech)}`).join('; ')
      push(`    hero ${p.slot} #${pad(p.hero, 6)} ${pad(p.army ?? '-', 8)} T1 unit ${fx(p.t1.unitProduct)} tech ${fx(p.t1.techProduct)} | T2 unit ${fx(p.t2.unitProduct)} tech ${fx(p.t2.techProduct)}  ${UNDECIDED}`)
      if (f) push(`      T1 factors: ${f}`)
    }
    for (const c of v.context) {
      const unit = c.unitValue ? `unit ${fx(c.unitValue.min)}..${fx(c.unitValue.max)}` : 'unit -'
      push(`    context ${pad(c.key, 14)} ${pad(c.id, 6)} tech ${pad(fx(c.tech), 8)} ${pad(unit, 24)} role applies: ${c.roleApplies ? 'yes' : 'no'}  ${UNDECIDED}`)
    }
  }
  return out.join('\n') + '\n'
}

export function run(listPath, options = {}) {
  const corpus = loadCorpus(listPath)
  if (!corpus) return { skipped: true, text: 'skipped: no corpus list (pass a path as argv[2] or set WARLOG_TECH_LIST); nothing was read\n' }
  const res = analyze(corpus.reports)
  res.skipped = corpus.skipped
  res.summary.listed = corpus.listed
  res.summary.rejected = corpus.skipped.length
  return { skipped: false, res, text: format(res, options) }
}

const invokedDirectly = process.argv[1] && import.meta.url === `file://${process.argv[1]}`
if (invokedDirectly) {
  // Piping into `head` closes stdout early; treat EPIPE as a clean exit, not a crash.
  process.stdout.on('error', e => { if (e && e.code === 'EPIPE') process.exit(0); throw e })
  const args = process.argv.slice(2)
  const flags = new Set(args.filter(a => a.startsWith('--')))
  const list = resolveListPath(args.find(a => !a.startsWith('--')))
  const options = { summaryOnly: flags.has('--summary') }
  if (!list) {
    process.stdout.write('skipped: no corpus list (pass a path as argv[2] or set WARLOG_TECH_LIST); nothing was read\n')
    process.exitCode = 0
  } else {
    try {
      const { res, text } = run(list, options)
      process.stdout.write(flags.has('--json') ? JSON.stringify(res, null, 1) + '\n' : text)
    } catch (err) {
      // The path is deliberately not echoed: it is machine-specific.
      // Only the error code is printed: a Node message would repeat the absolute path.
      process.stderr.write(`cannot read the corpus: ${(err && err.code) || 'error'}\n`)
      process.exitCode = 1
    }
  }
}
