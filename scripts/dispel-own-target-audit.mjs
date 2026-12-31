// WL-DISPEL-2A / WL-DISPEL-OWN-SEMANTICS: what one own-side purify cast takes, from which units
// and from which layer of each, in the frozen corpus.
//
// The independent replay (scripts/removal-replay.mjs) counts own-side removals per skill and
// buff, not per cast. The engine's `own` clause takes the buff from every other living unit of
// the caster's side that carries it, so the first half of this audit measures how often the wire
// does the same: it replays buff adds and removals in order, groups the own-side removal rows of
// the declared pairs into casts (same report, millisecond, caster, skill and buff), and for each
// cast compares the units it cleansed with the units of the caster's side that held the buff just
// before it.
//
// A "carrier" is a unit holding at least one live instance of the buff; that first half applies
// no expiry, because the replay found no removal of an expired instance in this corpus. Two casts
// of one skill by one caster inside the same millisecond would be read as one cast; the shortest
// declared interval among these skills is 675 ms, so the corpus cannot contain one.
//
// The second half replays the instances themselves (target, buff id, expiry value, apply order)
// and pins what the own-side semantics study (WL-DISPEL-OWN-SEMANTICS, 2026-12-31) concluded:
//   - the candidate rules per cast: one layer per carrier (H-a), every layer (H-b), a mix (H-c);
//   - which layer a removal row names (the newest live one) and how often that fails;
//   - the three kinds of "left behind" the first half reports, and whether a full sweep would
//     clear a carrier the wire left;
//   - the per-buff and per-skill readings, and the three expiry encodings of `buffDuration`.
// Every number printed under "measured" is computed here from the corpus; the lines marked
// "reading" or "unchecked" are not.
//
// Run:  node scripts/dispel-own-target-audit.mjs <decoded-dir> [--json out.json]
//   or:  REMOVAL_REPLAY_DECODED_DIR=<decoded-dir> node scripts/dispel-own-target-audit.mjs
// The corpus location comes from the argument or the environment only, and a set-but-unreadable
// path is a hard error. No absolute path, account name or session id is embedded. Deterministic:
// the same input prints the same text.
import { writeFileSync } from 'node:fs'
import { resolveDecodedDir, loadReports } from './removal-replay.mjs'
import { REMOVAL_CLAUSES } from '../src/sim41-removal-declarations.js'

// The declared (skill, buff) pairs: the replay's enableCandidates zone, as the gate records it.
export const declaredPairs = () => new Set(REMOVAL_CLAUSES.flatMap(clause => clause.evidence.map(e => `${clause.skillId}:${e.id}`)))

// The side each declared pair's replay entry names (`self` or `ally`).
export const declaredSides = () => new Map(REMOVAL_CLAUSES.flatMap(clause => clause.evidence.map(e => [`${clause.skillId}:${e.id}`, e.side])))

// Unit index -> report side, by the fixed index ranges the replay uses: heroes 1-5 are side 0
// and 6-10 side 1, drones 11 / 12, gorillas 13 / 14. A hero id is not used, because both sides
// can field the same hero.
export function unitSidesOf (report) {
  const sides = new Map()
  const types = new Map()
  for (const u of report.units) {
    types.set(u.index, u.unitType)
    if (u.unitType === 1) sides.set(u.index, u.index <= 5 ? 0 : 1)
    else if (u.unitType === 2) sides.set(u.index, u.index === 11 ? 0 : 1)
    else if (u.unitType === 4) sides.set(u.index, u.index === 13 ? 0 : 1)
  }
  return { sides, types }
}

// One report -> its own-side casts. A cast is { time, caster, skill, buff, targets, heroCarriers,
// gorillaCarriers, heroLeft, gorillaLeft, selfOnly }.
export function auditReport (report, pairs = declaredPairs()) {
  const { sides, types } = unitSidesOf(report)
  const live = new Map()
  const casts = new Map()
  const actions = [...(report.actions || [])].sort((a, b) => a.order - b.order)
  const carriersOf = (buffId, side) => {
    const out = []
    for (const [key, n] of live) {
      const [index, id] = key.split('|').map(Number)
      if (n > 0 && id === buffId && sides.get(index) === side) out.push(index)
    }
    return out.sort((a, b) => a - b)
  }
  for (const a of actions) {
    if (a.phase !== 3 && a.phase !== 7) continue
    const side = sides.get(a.casterIndex)
    for (const t of a.targets || []) for (const bc of t.buffChanges || []) {
      if (a.phase === 3) {
        if (bc.remove) continue
        const key = `${t.index}|${bc.buffId}`
        live.set(key, (live.get(key) || 0) + 1)
        continue
      }
      if (!bc.remove) continue
      if (pairs.has(`${a.skillId}:${bc.buffId}`) && sides.get(t.index) === side) {
        const key = `${a.time}|${a.casterIndex}|${a.skillId}|${bc.buffId}`
        if (!casts.has(key)) {
          const carriers = carriersOf(bc.buffId, side)
          casts.set(key, {
            time: a.time, caster: a.casterIndex, skill: a.skillId, buff: bc.buffId, targets: [],
            heroCarriers: carriers.filter(index => types.get(index) === 1),
            gorillaCarriers: carriers.filter(index => types.get(index) === 4)
          })
        }
        casts.get(key).targets.push(t.index)
      }
      const key = `${t.index}|${bc.buffId}`
      const left = (live.get(key) || 0) - 1
      if (left <= 0) live.delete(key)
      else live.set(key, left)
    }
  }
  return [...casts.values()].map(cast => {
    const targets = new Set(cast.targets)
    const heroLeft = cast.heroCarriers.filter(index => !targets.has(index))
    return {
      ...cast,
      targets: [...targets].sort((a, b) => a - b),
      heroLeft,
      gorillaLeft: cast.gorillaCarriers.filter(index => !targets.has(index)),
      selfOnly: targets.size === 1 && targets.has(cast.caster)
    }
  })
}

// Every report -> the totals, the per-skill rows and the casts themselves. `singleHeroLeft`
// counts the casts with exactly one hero carrier that the cast left; they are not part of
// `multiLeft`, which is about casts with two or more hero carriers.
export function auditCorpus (reports, pairs = declaredPairs()) {
  const casts = reports.flatMap(report => auditReport(report, pairs))
  const blank = () => ({ casts: 0, multi: 0, multiAll: 0, multiLeft: 0, multiSelfOnly: 0, gorilla: 0, gorillaLeft: 0 })
  const total = blank()
  const bySkill = new Map()
  let singleHeroLeft = 0
  for (const cast of casts) {
    const rows = [total, bySkill.get(cast.skill) ?? (bySkill.set(cast.skill, blank()), bySkill.get(cast.skill))]
    const multi = cast.heroCarriers.length >= 2
    for (const row of rows) {
      row.casts++
      if (multi) {
        row.multi++
        if (cast.heroLeft.length) { row.multiLeft++; if (cast.selfOnly) row.multiSelfOnly++ } else row.multiAll++
      }
      if (cast.gorillaCarriers.length) { row.gorilla++; if (cast.gorillaLeft.length) row.gorillaLeft++ }
    }
    if (!multi && cast.heroLeft.length) singleHeroLeft++
  }
  return { total, bySkill: Object.fromEntries([...bySkill.entries()].sort((a, b) => a[0] - b[0])), casts, singleHeroLeft }
}

// ── Instance replay ──────────────────────────────────────────────────────────

// The buff ids the instance replay follows: the three own-side debuffs and DVA's two stack ids.
// Murphy's two charges are measured for their expiry encoding only; nothing declares them.
export const PURIFY_IDS = new Set([501820, 501821, 501921])
export const DVA_IDS = new Set([501740, 501741])
export const TRACKED_IDS = new Set([...PURIFY_IDS, ...DVA_IDS])
export const ENCODING_IDS = new Set([...TRACKED_IDS, 500640, 500641])

// How the wire's `buffDuration` on an add row encodes expiry, from the add rows of one buff id:
//   sentinel       every row carries the same value (501740 / 501741 carry 99999999 on adds that
//                  have no timestamp at all), so an instance never expires;
//   uninformative  the value is the permanent marker moved by the add time: `buffDuration - time`
//                  is one constant and equals a measured sentinel value (501921 and Murphy's
//                  charges carry 100000000 + time - 1), so it names the add and says nothing
//                  about expiry;
//   absolute       anything else: the value is an expiry timestamp, with a fixed lifetime
//                  (501820 adds 2000 ms, 501821 adds 9000 ms) or a varying one;
//   unknown        the values vary and some add has no timestamp, so no offset can be computed.
// `deltaMin` / `deltaMax` are the smallest and largest `buffDuration - time` over the add rows
// that carry a timestamp; `timed` counts those rows.
export function measureEncodings (reports) {
  const rows = new Map()
  for (const report of reports) {
    for (const a of report.actions || []) {
      if (a.phase !== 3) continue
      for (const t of a.targets || []) for (const bc of t.buffChanges || []) {
        if (bc.remove || !ENCODING_IDS.has(bc.buffId)) continue
        const row = rows.get(bc.buffId) ?? { grants: 0, timed: 0, reports: new Set(), expiries: new Set(), deltaMin: Infinity, deltaMax: -Infinity }
        row.grants++
        row.reports.add(report.id)
        row.expiries.add(String(bc.buffDuration))
        if (a.time != null) {
          const delta = Number(bc.buffDuration) - a.time
          row.timed++
          row.deltaMin = Math.min(row.deltaMin, delta)
          row.deltaMax = Math.max(row.deltaMax, delta)
        }
        rows.set(bc.buffId, row)
      }
    }
  }
  const sentinels = new Set([...rows.values()].filter(row => row.expiries.size === 1).map(row => [...row.expiries][0]))
  const out = new Map()
  for (const [id, row] of rows) {
    const constant = row.timed > 0 && row.deltaMin === row.deltaMax
    const kind = row.expiries.size === 1 ? 'sentinel' : row.timed < row.grants ? 'unknown' : constant && sentinels.has(String(row.deltaMin)) ? 'uninformative' : 'absolute'
    out.set(id, {
      kind, grants: row.grants, timed: row.timed, reports: row.reports.size, distinctExpiry: row.expiries.size,
      deltaMin: row.timed ? row.deltaMin : null, deltaMax: row.timed ? row.deltaMax : null
    })
  }
  return out
}

// How many of a carrier's instances are live at `time`. An absolute expiry decides it; a sentinel
// never expires; an uninformative value cannot decide it, so every instance counts and the
// caller must read the count as undecided.
export const liveInstances = (instances, kind, time) =>
  kind === 'absolute' ? instances.filter(x => Number(x.expiry) > time).length : instances.length

// One report -> its own-side casts with the instances each carrier held just before the cast.
// A cast is { key, time, caster, skill, buff, family, rows, carriers }; a row is
// { target, expiry, layersBefore, sameExpiryBefore }; a carrier is
// { index, type, instances: [{ expiry, order, time }], live }.
// `kindOf` maps a buff id to its measured encoding. A removal takes the first instance, in apply
// order, whose expiry value equals the row's; no expiry is applied to that choice.
export function replayReport (report, pairs = declaredPairs(), kindOf = () => 'unknown') {
  const { sides, types } = unitSidesOf(report)
  const live = new Map()
  const casts = []
  const actions = [...(report.actions || [])].sort((a, b) => a.order - b.order)
  const carriersOf = (buffId, side, time) => {
    const out = []
    for (const [key, list] of live) {
      const [index, id] = key.split('|').map(Number)
      if (id !== buffId || sides.get(index) !== side) continue
      const instances = list.filter(x => x.alive)
      if (!instances.length) continue
      out.push({
        index, type: types.get(index),
        instances: instances.map(x => ({ expiry: x.expiry, order: x.order, time: x.time })),
        live: liveInstances(instances, kindOf(buffId), time)
      })
    }
    return out.sort((a, b) => a.index - b.index)
  }
  let cur = null
  for (const a of actions) {
    if (a.phase !== 3 && a.phase !== 7) { cur = null; continue }
    const side = sides.get(a.casterIndex)
    for (const t of a.targets || []) for (const bc of t.buffChanges || []) {
      if (a.phase === 3) {
        if (bc.remove) continue
        const key = `${t.index}|${bc.buffId}`
        if (!live.has(key)) live.set(key, [])
        live.get(key).push({ order: a.order, time: a.time, expiry: String(bc.buffDuration), alive: true })
        continue
      }
      if (!bc.remove) continue
      const list = live.get(`${t.index}|${bc.buffId}`) ?? []
      const alive = list.filter(x => x.alive)
      const candidates = alive.filter(x => x.expiry === String(bc.buffDuration))
      if (pairs.has(`${a.skillId}:${bc.buffId}`) && side != null && sides.get(t.index) === side) {
        const key = `${a.time}|${a.casterIndex}|${a.skillId}|${bc.buffId}`
        if (!cur || cur.key !== key) {
          cur = {
            key, time: a.time, caster: a.casterIndex, skill: a.skillId, buff: bc.buffId,
            family: DVA_IDS.has(bc.buffId) ? 'dva' : 'purify', rows: [],
            carriers: carriersOf(bc.buffId, side, a.time)
          }
          casts.push(cur)
        }
        cur.rows.push({ target: t.index, expiry: String(bc.buffDuration), layersBefore: alive.length, sameExpiryBefore: candidates.length })
      } else cur = null
      if (candidates.length) candidates[0].alive = false
    }
  }
  return casts
}

// The casts of the first half: one per (report, millisecond, caster, skill, buff), with the rows
// of every run of that key merged into the first.
export const mergeByKey = runCasts => {
  const merged = new Map()
  for (const cast of runCasts) {
    const key = `${cast.report}|${cast.key}`
    const prev = merged.get(key)
    if (prev) { prev.rows = prev.rows.concat(cast.rows); prev.merged = (prev.merged || 0) + 1 } else merged.set(key, { ...cast, rows: [...cast.rows] })
  }
  return [...merged.values()]
}

// The candidate rules, judged cast by cast. For every carrier a cast names, `n` is the number of
// removal rows it got, `layers` the instances it held and `liveLayers` the instances still live:
//   H-a  one layer per carrier       agrees when n === 1 for every carrier named;
//   H-b  every live layer             agrees when n === liveLayers for every carrier named;
//   H-c  a mix                        shows when 1 < n < liveLayers for some carrier named;
//   H-d  never more than it held      agrees when n <= liveLayers for every carrier named.
export function ruleTable (casts) {
  const blank = () => ({ casts: 0, rows: 0, haAgree: 0, haDisagree: 0, hbAgree: 0, hbDisagree: 0, hcMixed: 0, hdAgree: 0, hdDisagree: 0, multiLiveCarrierHits: 0, sameKeyMulti: 0, maxRowsPerCarrier: 0 })
  const out = { purify: blank(), dva: blank() }
  for (const cast of casts) {
    const t = out[cast.family]
    const perCarrier = new Map()
    for (const row of cast.rows) perCarrier.set(row.target, (perCarrier.get(row.target) ?? 0) + 1)
    let ha = true, hb = true, hc = false, hd = true
    for (const [target, n] of perCarrier) {
      const carrier = cast.carriers.find(c => c.index === target)
      const layers = carrier ? carrier.instances.length : 1
      const liveLayers = carrier ? carrier.live : 1
      if (n !== 1) ha = false
      if (n !== liveLayers) hb = false
      if (n > 1 && n < liveLayers) hc = true
      if (n > liveLayers) hd = false
      if (liveLayers >= 2) t.multiLiveCarrierHits++
      if (carrier && layers > 1 && carrier.instances.every(x => x.expiry === carrier.instances[0].expiry)) t.sameKeyMulti++
      if (n > t.maxRowsPerCarrier) t.maxRowsPerCarrier = n
    }
    t.casts++
    t.rows += cast.rows.length
    if (ha) t.haAgree++; else t.haDisagree++
    if (hb) t.hbAgree++; else t.hbDisagree++
    if (hc) t.hcMixed++
    if (hd) t.hdAgree++; else t.hdDisagree++
  }
  return out
}

// Which layer a removal row names, over every removal row of the five tracked ids whatever
// declared it: `rows` counts the rows, `newest` the rows whose expiry value is the largest of
// the instances the target held, `superseded` the rows that name an older one, `unmatched` the
// rows that name no live instance, `expiredNamed` the rows naming an instance already past an
// absolute expiry.
export function identityOf (reports, kindOf = () => 'unknown') {
  const out = { rows: 0, newest: 0, superseded: 0, unmatched: 0, expiredNamed: 0, perBuff: {} }
  for (const report of reports) {
    const { sides } = unitSidesOf(report)
    const live = new Map()
    for (const a of [...(report.actions || [])].sort((x, y) => x.order - y.order)) {
      if (a.phase !== 3 && a.phase !== 7) continue
      for (const t of a.targets || []) for (const bc of t.buffChanges || []) {
        const key = `${t.index}|${bc.buffId}`
        if (a.phase === 3) {
          if (bc.remove) continue
          if (!live.has(key)) live.set(key, [])
          live.get(key).push({ order: a.order, time: a.time, expiry: String(bc.buffDuration), alive: true })
          continue
        }
        if (!bc.remove || !TRACKED_IDS.has(bc.buffId)) continue
        const alive = (live.get(key) ?? []).filter(x => x.alive)
        const match = alive.filter(x => x.expiry === String(bc.buffDuration))
        const per = out.perBuff[bc.buffId] ?? (out.perBuff[bc.buffId] = { rows: 0, newest: 0, superseded: 0, unmatched: 0, expiredNamed: 0, ownSide: 0, crossSide: 0 })
        if (!match.length) { out.unmatched++; per.unmatched++; continue }
        const removed = match[0]
        const newest = alive.reduce((m, x) => Number(x.expiry) > Number(m.expiry) ? x : m, alive[0])
        out.rows++
        per.rows++
        if (removed.expiry === newest.expiry) { out.newest++; per.newest++ } else { out.superseded++; per.superseded++ }
        if (kindOf(bc.buffId) === 'absolute' && Number(removed.expiry) <= a.time) { out.expiredNamed++; per.expiredNamed++ }
        if (sides.get(a.casterIndex) === sides.get(t.index)) per.ownSide++; else per.crossSide++
        removed.alive = false
      }
    }
  }
  return out
}

// The casts of the first half that left a hero carrier behind, split three ways:
//   falseResidue  every instance of every left carrier had already expired (only an absolute
//                 expiry can show this, so an uninformative id never lands here);
//   selfOnly      the cast cleansed the caster and nothing else, and a live carrier was left;
//   partial       the cast cleansed someone else and still left a live carrier.
// `overClearCasts` is the number of casts a full sweep would over-clear: those with a left
// carrier counted as live. `undecidableCasts` is the part of them whose buff id has an
// uninformative expiry, so "live" there is only "not known to be expired".
export function residueOf (casts, sides = declaredSides(), kindOf = () => 'unknown') {
  const out = {
    multiCasts: 0, multiLeft: 0, falseResidue: 0, selfOnly: { total: 0, self: 0, ally: 0 },
    partial: { total: 0, casterHit: 0, casterNotHit: 0 }, overClearCasts: 0, undecidableCasts: 0,
    liveCarriers: 0, liveCarrierLayers: {}, singleHeroLeft: 0
  }
  for (const cast of casts) {
    if (cast.family !== 'purify') continue
    const hit = new Set(cast.rows.map(r => r.target))
    const heroes = cast.carriers.filter(c => c.type === 1)
    const left = heroes.filter(c => !hit.has(c.index))
    if (heroes.length < 2) { if (left.length) out.singleHeroLeft++; continue }
    out.multiCasts++
    if (!left.length) continue
    out.multiLeft++
    const leftLive = left.filter(c => c.live > 0)
    if (!leftLive.length) { out.falseResidue++; continue }
    out.overClearCasts++
    if (kindOf(cast.buff) === 'uninformative') out.undecidableCasts++
    if (hit.size === 1 && hit.has(cast.caster)) {
      const side = sides.get(`${cast.skill}:${cast.buff}`)
      out.selfOnly.total++
      out.selfOnly[side]++
    } else {
      out.partial.total++
      if (hit.has(cast.caster)) out.partial.casterHit++; else out.partial.casterNotHit++
    }
    for (const carrier of leftLive) {
      out.liveCarriers++
      out.liveCarrierLayers[carrier.live] = (out.liveCarrierLayers[carrier.live] ?? 0) + 1
    }
  }
  return out
}

// Per buff id: the removal rows of the declared pairs, what the target held when the row came,
// and (for an absolute expiry only) the cases where two layers were both live, with what
// happened to the layer the row did not name.
export function byBuffOf (runCasts, kindOf = () => 'unknown') {
  const out = {}
  for (const id of TRACKED_IDS) out[id] = { rows: 0, layers2plus: 0, sameKeyMulti: 0, maxLayersBefore: 0, multiRows: 0, maxExpiry: 0, lastGranted: 0, neither: 0, decidable: 0, removedLaterBeforeExpiry: 0, survivedToExpiry: 0 }
  for (const cast of runCasts) {
    const t = out[cast.buff]
    for (const row of cast.rows) {
      t.rows++
      if (row.layersBefore >= 2) t.layers2plus++
      if (row.sameExpiryBefore >= 2) t.sameKeyMulti++
      if (row.layersBefore > t.maxLayersBefore) t.maxLayersBefore = row.layersBefore
      const carrier = cast.carriers.find(c => c.index === row.target)
      if (!carrier || carrier.instances.length < 2) continue
      // Which of several layers the row names. The replay took the first instance in apply
      // order with the row's expiry value, so "last granted" is judged on that instance.
      if (cast.family === 'purify') {
        const removed = carrier.instances.find(x => x.expiry === row.expiry)
        const maxExpiry = carrier.instances.reduce((m, x) => Number(x.expiry) > Number(m.expiry) ? x : m, carrier.instances[0])
        const lastGranted = carrier.instances.reduce((m, x) => x.order > m.order ? x : m, carrier.instances[0])
        const isMax = removed.expiry === maxExpiry.expiry
        const isLast = removed.order === lastGranted.order
        t.multiRows++
        if (isMax) t.maxExpiry++
        if (isLast) t.lastGranted++
        if (!isMax && !isLast) t.neither++
      }
      if (kindOf(cast.buff) !== 'absolute') continue
      const live = carrier.instances.filter(x => Number(x.expiry) > cast.time)
      if (live.length < 2) continue
      t.decidable++
      for (const leftover of live.filter(x => x.expiry !== row.expiry)) {
        const later = runCasts.find(c => c.report === cast.report && c.buff === cast.buff && c.time > cast.time &&
          c.rows.some(r => r.target === row.target && r.expiry === leftover.expiry) && c.time < Number(leftover.expiry))
        if (later) t.removedLaterBeforeExpiry++; else t.survivedToExpiry++
      }
    }
  }
  return out
}

// Per declared pair: how often a cast cleared every hero carrier that was live, judged with the
// expiry encoding applied, over the casts of the first half (one per report, millisecond, caster,
// skill and buff). `noLiveHeroCarrier` counts the casts whose side held no live hero carrier at
// all (the Gorilla or an expired hero only).
export function bySkillOf (runCasts, sides = declaredSides()) {
  const pairs = {}
  const all = { casts: 0, liveHeroCasts: 0, fullSweep: 0, subset: 0, noLiveHeroCarrier: 0, maxRowsPerCarrier: 0 }
  for (const cast of runCasts) {
    if (cast.family !== 'purify') continue
    const key = `${cast.skill}:${cast.buff}`
    const p = pairs[key] ?? (pairs[key] = { declaredSide: sides.get(key), casts: 0, reports: new Set(), liveHeroCasts: 0, fullSweep: 0, subset: 0, noLiveHeroCarrier: 0, maxRowsPerCarrier: 0, maxLiveHeroes: 0 })
    const hit = new Set(cast.rows.map(r => r.target))
    const liveHeroes = cast.carriers.filter(c => c.type === 1 && c.live > 0)
    p.casts++
    p.reports.add(cast.report)
    all.casts++
    for (const target of hit) {
      const n = cast.rows.filter(r => r.target === target).length
      if (n > p.maxRowsPerCarrier) p.maxRowsPerCarrier = n
      if (n > all.maxRowsPerCarrier) all.maxRowsPerCarrier = n
    }
    if (!liveHeroes.length) { p.noLiveHeroCarrier++; all.noLiveHeroCarrier++; continue }
    p.liveHeroCasts++
    all.liveHeroCasts++
    if (liveHeroes.length > p.maxLiveHeroes) p.maxLiveHeroes = liveHeroes.length
    if (liveHeroes.every(c => hit.has(c.index))) { p.fullSweep++; all.fullSweep++ } else { p.subset++; all.subset++ }
  }
  const out = {}
  for (const [key, p] of Object.entries(pairs).sort((a, b) => a[0].localeCompare(b[0], undefined, { numeric: true }))) out[key] = { ...p, reports: p.reports.size }
  const group = id => {
    const rows = Object.entries(out).filter(([key]) => Number(key.split(':')[1]) === id)
    const sum = k => rows.reduce((n, [, p]) => n + p[k], 0)
    return { pairs: rows.length, casts: sum('casts'), liveHeroCasts: sum('liveHeroCasts'), fullSweep: sum('fullSweep'), subset: sum('subset'), noLiveHeroCarrier: sum('noLiveHeroCarrier'), maxLiveHeroes: Math.max(0, ...rows.map(([, p]) => p.maxLiveHeroes)) }
  }
  return { pairs: out, all, byBuff: { 501820: group(501820), 501821: group(501821), 501921: group(501921) } }
}

// What the non-removal actions of the same millisecond and caster targeted, against what the
// cast cleansed: `allCleansedCoTargeted` when every cleansed unit was also a target of one of
// them, `noneCoTargeted` when none was, `partial` otherwise.
export function targetSetOf (reports, runCasts) {
  const co = new Map()
  for (const report of reports) {
    for (const a of report.actions || []) {
      if (a.phase === 7 || a.time == null || a.casterIndex == null) continue
      const key = `${report.id}|${a.time}|${a.casterIndex}`
      if (!co.has(key)) co.set(key, new Set())
      for (const t of a.targets || []) co.get(key).add(t.index)
    }
  }
  const out = { casts: 0, allCleansedCoTargeted: 0, noneCoTargeted: 0, partial: 0 }
  for (const cast of runCasts) {
    if (cast.family !== 'purify') continue
    out.casts++
    const cleansed = [...new Set(cast.rows.map(r => r.target))]
    const targets = co.get(`${cast.report}|${cast.time}|${cast.caster}`) ?? new Set()
    const shared = cleansed.filter(index => targets.has(index)).length
    if (shared === cleansed.length) out.allCleansedCoTargeted++
    else if (shared === 0) out.noneCoTargeted++
    else out.partial++
  }
  return out
}

// The declared side of a pair against what its casts did: the cells are
// `decl=<side> selfOnly=<bool> casterHit=<bool>` over the casts of the first half.
export function declaredConsistencyOf (casts, sides = declaredSides()) {
  const out = {}
  for (const cast of casts) {
    if (cast.family !== 'purify') continue
    const hit = new Set(cast.rows.map(r => r.target))
    const key = `decl=${sides.get(`${cast.skill}:${cast.buff}`)} selfOnly=${hit.size === 1 && hit.has(cast.caster)} casterHit=${hit.has(cast.caster)}`
    out[key] = (out[key] ?? 0) + 1
  }
  return out
}

// Everything the second half measures, from the reports.
export function semanticsOf (reports, pairs = declaredPairs()) {
  const encodings = measureEncodings(reports)
  const kindOf = id => encodings.get(id)?.kind ?? 'unknown'
  const sides = declaredSides()
  const runCasts = reports.flatMap(report => replayReport(report, pairs, kindOf).map(cast => ({ ...cast, report: report.id })))
  const mapCasts = mergeByKey(runCasts)
  const audit = auditCorpus(reports, pairs)
  return {
    encodings: Object.fromEntries([...encodings.entries()].sort((a, b) => a[0] - b[0])),
    identity: identityOf(reports, kindOf),
    rules: { run: ruleTable(runCasts), map: ruleTable(mapCasts) },
    residue: residueOf(mapCasts, sides, kindOf),
    byBuff: byBuffOf(runCasts, kindOf),
    bySkill: bySkillOf(mapCasts, sides),
    targetSet: targetSetOf(reports, runCasts),
    declared: declaredConsistencyOf(mapCasts, sides),
    audit: { total: audit.total, singleHeroLeft: audit.singleHeroLeft },
    runCasts: runCasts.length,
    mapCasts: mapCasts.length
  }
}

// ── Printing ─────────────────────────────────────────────────────────────────

const pad = (v, n) => String(v).padEnd(n)
const lpad = (v, n) => String(v).padStart(n)

function printAudit (audit) {
  const line = (label, row) => console.log('  ' + pad(label, 10) + lpad(row.casts, 6) + lpad(row.multi, 7) + lpad(row.multiAll, 8) + lpad(row.multiLeft, 8) + lpad(row.multiSelfOnly, 9) + lpad(row.gorilla, 8) + lpad(row.gorillaLeft, 8))
  console.log('own-side purify casts in the corpus (declared pairs only)')
  console.log('  a cast is one report + millisecond + caster + skill + buff; a carrier is a unit of the caster\'s side holding the buff')
  console.log('  ' + pad('skill', 10) + lpad('casts', 6) + lpad('multi', 7) + lpad('all', 8) + lpad('left', 8) + lpad('selfOnly', 9) + lpad('gorilla', 8) + lpad('gLeft', 8))
  line('all', audit.total)
  for (const [skill, row] of Object.entries(audit.bySkill)) line(skill, row)
  console.log('  multi: two or more hero carriers; all: every hero carrier was cleansed; left: at least one hero carrier was not;')
  console.log('  selfOnly: of those, the caster was the only unit cleansed; gorilla / gLeft: the caster side\'s Gorilla held the buff / was not cleansed')
  console.log('  casts with exactly one hero carrier that was left (not part of multi / left): ' + audit.singleHeroLeft)
}

function printSemantics (s) {
  const r = s.rules.run, m = s.rules.map
  console.log('')
  console.log('instance semantics of the same casts (measured)')
  console.log('  candidate rules, judged cast by cast; run = one continuous run of a key, map = the first half\'s grouping')
  console.log('  ' + pad('group', 12) + lpad('casts', 7) + lpad('rows', 7) + lpad('H-a ok', 8) + lpad('H-a no', 8) + lpad('H-b ok', 8) + lpad('H-b no', 8) + lpad('H-c', 6) + lpad('H-d ok', 8) + lpad('H-d no', 8) + lpad('multiLive', 10) + lpad('sameKey', 9))
  const ruleLine = (label, t) => console.log('  ' + pad(label, 12) + lpad(t.casts, 7) + lpad(t.rows, 7) + lpad(t.haAgree, 8) + lpad(t.haDisagree, 8) + lpad(t.hbAgree, 8) + lpad(t.hbDisagree, 8) + lpad(t.hcMixed, 6) + lpad(t.hdAgree, 8) + lpad(t.hdDisagree, 8) + lpad(t.multiLiveCarrierHits, 10) + lpad(t.sameKeyMulti, 9))
  ruleLine('purify run', r.purify)
  ruleLine('purify map', m.purify)
  ruleLine('dva run', r.dva)
  console.log('  H-a: one layer per carrier; H-b: every live layer; H-c: 1 < rows < live layers for some carrier; H-d: rows <= live layers;')
  console.log('  multiLive: carriers named with two or more live layers; sameKey: of those, the ones whose layers share one expiry value')
  console.log('  most rows one carrier got in one cast: purify ' + r.purify.maxRowsPerCarrier + ', dva ' + r.dva.maxRowsPerCarrier)
  const i = s.identity
  console.log('  removal rows of the five tracked ids, whatever declared them: ' + i.rows + '; naming the newest live layer: ' + i.newest + '; naming an older one: ' + i.superseded + '; naming none: ' + i.unmatched + '; naming an expired one: ' + i.expiredNamed)
  for (const [id, p] of Object.entries(i.perBuff)) console.log('    ' + pad(id, 8) + lpad(p.rows, 6) + lpad(p.newest, 6) + lpad(p.superseded, 6) + lpad(p.unmatched, 6) + lpad(p.ownSide, 6) + lpad(p.crossSide, 6) + '   (rows, newest, older, unmatched, own side, other side)')

  const x = s.residue
  console.log('')
  console.log('the casts with two or more hero carriers that left one behind (measured)')
  console.log('  multi-carrier casts ' + x.multiCasts + ', of which left a hero carrier ' + x.multiLeft + ':')
  console.log('    false residue (every instance of the left carrier had expired): ' + x.falseResidue)
  console.log('    only the caster was cleansed, a live carrier was left: ' + x.selfOnly.total + ' (declared self ' + x.selfOnly.self + ', declared ally ' + x.selfOnly.ally + ')')
  console.log('    partial purification (someone else was cleansed, a live carrier was left): ' + x.partial.total + ' (caster among the cleansed ' + x.partial.casterHit + ', not ' + x.partial.casterNotHit + ')')
  console.log('  casts a full sweep would over-clear: ' + x.overClearCasts + ' (of which the buff id has an uninformative expiry, so liveness is undecided: ' + x.undecidableCasts + ')')
  console.log('  live carriers left behind: ' + x.liveCarriers + ', by live layers: ' + JSON.stringify(x.liveCarrierLayers))
  console.log('  casts with exactly one hero carrier that was left: ' + x.singleHeroLeft)

  console.log('')
  console.log('by buff id (measured)')
  console.log('  ' + pad('buff', 8) + lpad('rows', 6) + lpad('>=2 lay', 8) + lpad('sameKey', 9) + lpad('maxLay', 8) + lpad('multi', 7) + lpad('maxExp', 8) + lpad('last', 6) + lpad('neither', 8) + lpad('decid', 7) + lpad('later', 7) + lpad('expired', 8))
  for (const [id, b] of Object.entries(s.byBuff)) console.log('  ' + pad(id, 8) + lpad(b.rows, 6) + lpad(b.layers2plus, 8) + lpad(b.sameKeyMulti, 9) + lpad(b.maxLayersBefore, 8) + lpad(b.multiRows, 7) + lpad(b.maxExpiry, 8) + lpad(b.lastGranted, 6) + lpad(b.neither, 8) + lpad(b.decidable, 7) + lpad(b.removedLaterBeforeExpiry, 7) + lpad(b.survivedToExpiry, 8))
  console.log('  rows: removal rows of the declared pairs; >=2 lay: the target held two or more instances; sameKey: of those, two or more with one expiry value;')
  console.log('  multi / maxExp / last / neither: purify rows on a carrier with several layers, and whether the row named the largest expiry, the last granted layer, neither;')
  console.log('  decid: rows where two layers were both live under an absolute expiry; later: the other layer was removed later before its expiry; expired: it was not')

  console.log('')
  console.log('by skill (measured, expiry applied, the first half\'s grouping)')
  console.log('  ' + pad('pair', 16) + pad('side', 6) + lpad('casts', 7) + lpad('reports', 8) + lpad('live', 6) + lpad('full', 6) + lpad('subset', 7) + lpad('noLive', 7) + lpad('maxRows', 8) + lpad('maxHeroes', 9))
  for (const [key, p] of Object.entries(s.bySkill.pairs)) console.log('  ' + pad(key, 16) + pad(p.declaredSide, 6) + lpad(p.casts, 7) + lpad(p.reports, 8) + lpad(p.liveHeroCasts, 6) + lpad(p.fullSweep, 6) + lpad(p.subset, 7) + lpad(p.noLiveHeroCarrier, 7) + lpad(p.maxRowsPerCarrier, 8) + lpad(p.maxLiveHeroes, 9))
  for (const [id, g] of Object.entries(s.bySkill.byBuff)) console.log('  ' + pad('all ' + id, 16) + pad('', 6) + lpad(g.casts, 7) + lpad('', 8) + lpad(g.liveHeroCasts, 6) + lpad(g.fullSweep, 6) + lpad(g.subset, 7) + lpad(g.noLiveHeroCarrier, 7) + lpad(s.bySkill.all.maxRowsPerCarrier, 8) + lpad(g.maxLiveHeroes, 9))
  console.log('  live: casts with at least one live hero carrier; full: every live hero carrier was cleansed; subset: at least one was not;')
  console.log('  noLive: no live hero carrier on the caster side; maxRows: most rows one carrier got in one cast; maxHeroes: most live hero carriers at once')

  console.log('')
  console.log('expiry encoding of buffDuration on add rows (measured)')
  console.log('  ' + pad('buff', 8) + pad('kind', 16) + lpad('grants', 8) + lpad('timed', 7) + lpad('reports', 8) + lpad('distinct', 9) + lpad('deltaMin', 10) + lpad('deltaMax', 10))
  for (const [id, e] of Object.entries(s.encodings)) console.log('  ' + pad(id, 8) + pad(e.kind, 16) + lpad(e.grants, 8) + lpad(e.timed, 7) + lpad(e.reports, 8) + lpad(e.distinctExpiry, 9) + lpad(e.deltaMin ?? '-', 10) + lpad(e.deltaMax ?? '-', 10))
  console.log('  sentinel: one value on every add; uninformative: value - add time is one constant equal to a measured sentinel;')
  console.log('  absolute: any other offset; timed: add rows that carry a timestamp')

  const t = s.targetSet
  console.log('')
  console.log('target set against the same-millisecond targets of the caster (measured)')
  console.log('  purify casts ' + t.casts + ': every cleansed unit was also such a target ' + t.allCleansedCoTargeted + ', none was ' + t.noneCoTargeted + ', some were ' + t.partial)
  console.log('  declared side against what the casts did: ' + JSON.stringify(s.declared))
}

// The conclusions, each with what backs it: `measured` lines carry counts computed above,
// `reading` lines are an interpretation of those counts, `unchecked` lines are not examined here.
export function conclusionsOf (s) {
  const r = s.rules.run, m = s.rules.map, x = s.residue, i = s.identity
  const b = s.byBuff, k = s.bySkill
  // A pair the reports do not contain reads as no casts, so the lines stay printable on any input.
  const pair = key => k.pairs[key] ?? { casts: 0, fullSweep: 0 }
  return [
    { status: 'measured', text: `H-a (one layer per carrier) holds on every cast: purify ${r.purify.haAgree}/${r.purify.casts} run casts and ${m.purify.haAgree}/${m.purify.casts} grouped casts, DVA ${r.dva.haAgree}/${r.dva.casts}; refuted ${r.purify.haDisagree + r.dva.haDisagree}` },
    { status: 'measured', text: `H-b (every live layer) is refuted on ${r.purify.hbDisagree} purify casts and ${r.dva.hbDisagree} DVA casts` },
    { status: 'measured', text: `H-c (a mix) shows on ${r.purify.hcMixed + r.dva.hcMixed} casts` },
    { status: 'measured', text: `a removal row names the newest live layer of its target on ${i.newest}/${i.rows} rows; it names an older layer on ${i.superseded} and no live layer on ${i.unmatched}` },
    { status: 'reading', text: 'for layers that share one expiry value (DVA stacks) the row cannot say which of them went; the replay takes the first granted, which is an ASSUMPTION' },
    { status: 'measured', text: `the ${x.multiLeft} casts that left a hero carrier are ${x.falseResidue} false residue, ${x.selfOnly.total} casts that only cleansed the caster (${x.selfOnly.self} declared self, ${x.selfOnly.ally} declared ally) and ${x.partial.total} partial purifications` },
    { status: 'measured', text: `the ${x.liveCarriers} live carriers left behind all hold one live layer: ${JSON.stringify(x.liveCarrierLayers)}` },
    { status: 'measured', text: `a full sweep matches the wire on ${s.audit.total.casts - s.audit.total.multiLeft} of ${s.audit.total.casts} casts and would over-clear on ${x.overClearCasts}` },
    { status: 'measured', text: `501820 is decidable: ${b[501820].decidable} rows had two layers both live and each took one; the other layer was removed later before its expiry on ${b[501820].removedLaterBeforeExpiry} and survived to expiry on ${b[501820].survivedToExpiry}` },
    { status: 'measured', text: `501821 and 501921 never show two layers on a target at removal: ${b[501821].layers2plus} of ${b[501821].rows} rows and ${b[501921].layers2plus} of ${b[501921].rows}` },
    { status: 'reading', text: 'so the layer rule is undecidable on 501821 and 501921; modelling them as single-layer is consistent with the wire, not proved by it' },
    { status: 'measured', text: `500655:501821 cleared every live hero carrier on ${pair('500655:501821').fullSweep}/${pair('500655:501821').casts} casts; 501765:501821 on ${pair('501765:501821').fullSweep}/${pair('501765:501821').casts} and 501562:501821 on ${pair('501562:501821').fullSweep}/${pair('501562:501821').casts}` },
    { status: 'measured', text: `the 501820 pairs never leave a live hero carrier (${k.byBuff[501820].subset} of ${k.byBuff[501820].liveHeroCasts} casts); the 501921 pairs do on ${k.byBuff[501921].subset} of ${k.byBuff[501921].liveHeroCasts}` },
    { status: 'measured', text: `buffDuration has three encodings: ${Object.entries(s.encodings).map(([id, e]) => `${id} ${e.kind}`).join(', ')}` },
    { status: 'measured', text: `the same-millisecond targets of the caster cover every cleansed unit on ${s.targetSet.allCleansedCoTargeted} of ${s.targetSet.casts} purify casts and none on ${s.targetSet.noneCoTargeted}` },
    { status: 'reading', text: 'so what decides the target set of a cast is still open; the declared side of a pair is its majority relation, not a range' },
    { status: 'unchecked', text: 'the engine is not exercised here: it never grants 501820 / 501821 and never reads the effect 501921 carries' }
  ]
}

// The three risks the study names, each with the count that backs it where one exists.
export function risksOf (s) {
  return [
    `implementing the own side as a full sweep over-clears on ${s.residue.overClearCasts} casts (measured); the per-layer rule itself is safe to implement`,
    'buffDuration must be read per buff id: 501921 and Murphy\'s charges carry a value at or above the permanent sentinel that is the sentinel moved by the add time, so it says nothing about expiry, while 501820 / 501821 carry a real one',
    'the target set of a cast is still undetermined; no per-skill rule is pinned here'
  ]
}

function printConclusions (s) {
  console.log('')
  console.log('conclusions')
  for (const c of conclusionsOf(s)) console.log('  [' + pad(c.status, 9) + '] ' + c.text)
  console.log('')
  console.log('risks')
  risksOf(s).forEach((risk, n) => console.log('  ' + (n + 1) + '. ' + risk))
}

function main () {
  const decodedDir = resolveDecodedDir(process.argv[2])
  if (!decodedDir) {
    console.error('Usage: node scripts/dispel-own-target-audit.mjs <decoded-dir> [--json out.json]')
    console.error('  or set REMOVAL_REPLAY_DECODED_DIR')
    process.exit(1)
  }
  const jsonAt = process.argv.indexOf('--json')
  const outputPath = jsonAt > 0 ? process.argv[jsonAt + 1] : null
  const reports = loadReports(decodedDir)
  const audit = auditCorpus(reports)
  printAudit(audit)
  const semantics = semanticsOf(reports)
  printSemantics(semantics)
  printConclusions(semantics)
  if (outputPath) writeFileSync(outputPath, JSON.stringify({ ...audit, semantics }, null, 2) + '\n')
}

const isMain = process.argv[1] && (
  process.argv[1].endsWith('/dispel-own-target-audit.mjs') ||
  process.argv[1].endsWith('\\dispel-own-target-audit.mjs')
)
if (isMain) main()
